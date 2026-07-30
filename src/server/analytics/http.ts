import { and, eq } from "drizzle-orm";
import { z } from "zod";

import type { PgliteAppDatabase } from "@/db/client";
import { productCategories, products } from "@/db/schema";
import { apiFailure, apiSuccess } from "@/lib/contracts/api";
import { getCurrentUser } from "@/server/auth/current-user";
import { errorResponse, json, readJson } from "@/server/auth/http";
import { enforceRateLimit, requestIdentity } from "@/server/rate-limit";
import { analyticsEventNameSchema, browserEventNames } from "./events";
import { recordAnalyticsEvent } from "./writer";

const analyticsSessionCookie = "twinkle_analytics_session";

function readCookie(request: Request, name: string) {
  const prefix = `${name}=`;
  return request.headers
    .get("cookie")
    ?.split(";")
    .map((value) => value.trim())
    .find((value) => value.startsWith(prefix))
    ?.slice(prefix.length);
}

function trustedPath(request: Request) {
  const referer = request.headers.get("referer");
  if (!referer) return null;
  try {
    const source = new URL(referer);
    if (source.origin !== new URL(request.url).origin) return null;
    return source.pathname.slice(0, 500);
  } catch {
    return null;
  }
}

export async function handleBrowserAnalyticsRequest(
  request: Request,
  db: PgliteAppDatabase,
) {
  try {
    enforceRateLimit(`analytics:${requestIdentity(request)}`, 120, 60_000);
    const body = (await readJson(request)) as Record<string, unknown>;
    const eventName = analyticsEventNameSchema.safeParse(body.eventName);
    const eventId = z.string().uuid().safeParse(body.eventId);
    if (!eventName.success || !browserEventNames.has(eventName.data))
      return json(
        apiFailure("EVENT_NOT_ALLOWED", "Sự kiện không được phép."),
        422,
      );
    if (!eventId.success)
      return json(
        apiFailure("VALIDATION_ERROR", "Mã sự kiện không hợp lệ."),
        400,
      );

    let productId: string | null = null;
    if (
      ["product_view", "add_to_cart", "remove_from_cart"].includes(
        eventName.data,
      )
    ) {
      const parsedProductId = z.string().uuid().safeParse(body.productId);
      if (!parsedProductId.success)
        return json(
          apiFailure("PRODUCT_REFERENCE_INVALID", "Sản phẩm không hợp lệ."),
          422,
        );
      const [product] = await db
        .select({ id: products.id })
        .from(products)
        .innerJoin(
          productCategories,
          eq(products.categoryId, productCategories.id),
        )
        .where(
          and(
            eq(products.id, parsedProductId.data),
            eq(products.isActive, true),
            eq(productCategories.isActive, true),
          ),
        )
        .limit(1);
      if (!product)
        return json(
          apiFailure("PRODUCT_REFERENCE_INVALID", "Sản phẩm không hợp lệ."),
          422,
        );
      productId = product.id;
    }

    const currentSession = z
      .string()
      .uuid()
      .safeParse(readCookie(request, analyticsSessionCookie));
    const sessionId = currentSession.success
      ? currentSession.data
      : crypto.randomUUID();
    const user = await getCurrentUser(request, db);
    const result = await recordAnalyticsEvent(db, {
      eventId: eventId.data,
      eventName: eventName.data,
      sessionId,
      userId: user?.id,
      path: trustedPath(request),
      productId,
      metadata: body.metadata ?? {
        variantId: body.variantId,
        quantity: body.quantity,
        source: body.source,
      },
    });
    const response = json(apiSuccess(result), result.recorded ? 201 : 202);
    if (!currentSession.success) {
      response.headers.append(
        "set-cookie",
        `${analyticsSessionCookie}=${sessionId}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000${process.env.NODE_ENV === "production" ? "; Secure" : ""}`,
      );
    }
    return response;
  } catch (error) {
    return errorResponse(error);
  }
}
