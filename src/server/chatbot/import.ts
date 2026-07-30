import type { PgliteAppDatabase } from "@/db/client";
import { chatbotImportPreviews, chatbotKnowledge } from "@/db/schema";
import { and, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import type { PublicUser } from "@/server/auth/user-repository";
import { requireAdmin } from "@/server/auth/current-user";
import { AuthError } from "@/server/auth/service";
import { chatbotEntrySchema } from "./admin-service";
import { normalizeQuestion } from "./normalize";
import { invalidateChatbotKnowledgeCache } from "./repository";

type Row = {
  intentKey: string;
  canonicalQuestion: string;
  alternatives: string[];
  keywords: string[];
  answer: string;
  category: string;
  relatedProductIds: string[];
  priority: number;
  isActive: boolean;
};
type Preview = {
  rows: Row[];
  errors: Array<{ row: number; message: string }>;
};

function parseCsv(text: string) {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  const source = text.replace(/^\uFEFF/, "");
  for (let index = 0; index < source.length; index += 1) {
    const character = source[index];
    if (character === '"') {
      if (quoted && source[index + 1] === '"') {
        field += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
    } else if (character === "," && !quoted) {
      row.push(field.trim());
      field = "";
    } else if ((character === "\n" || character === "\r") && !quoted) {
      if (character === "\r" && source[index + 1] === "\n") index += 1;
      row.push(field.trim());
      if (row.some(Boolean)) rows.push(row);
      row = [];
      field = "";
    } else {
      field += character;
    }
  }
  row.push(field.trim());
  if (row.some(Boolean)) rows.push(row);
  if (quoted) throw new Error("CSV có dấu ngoặc kép chưa đóng.");
  return rows;
}

function parseText(text: string, type: string): unknown[] {
  if (type.includes("json")) {
    const value = JSON.parse(text);
    if (!Array.isArray(value)) throw new Error("JSON phải là một mảng.");
    return value;
  }
  const [headerRow, ...rows] = parseCsv(text);
  if (!headerRow) throw new Error("CSV không có tiêu đề.");
  const headers = headerRow.map((value) => value.trim());
  return rows.map((fields) =>
    Object.fromEntries(
      headers.map((header, index) => {
        let value: unknown = fields[index]?.trim() ?? "";
        if (
          header === "alternatives" ||
          header === "keywords" ||
          header === "relatedProductIds"
        )
          value = String(value).split("|").filter(Boolean);
        if (header === "priority") value = Number(value);
        if (header === "isActive")
          value = String(value).toLowerCase() !== "false";
        return [header, value];
      }),
    ),
  );
}

export async function previewChatbotImport(
  db: PgliteAppDatabase,
  actor: PublicUser | undefined,
  text: string,
  type: string,
) {
  const admin = requireAdmin(actor);
  const source = parseText(text, type);
  if (source.length > 5_000)
    throw new AuthError(
      "IMPORT_TOO_LARGE",
      "File nhập không được vượt quá 5.000 dòng.",
      413,
    );
  const rows: Row[] = [];
  const errors: Preview["errors"] = [];
  const intents = new Set<string>();
  source.forEach((value, index) => {
    const parsed = chatbotEntrySchema.safeParse(value);
    if (!parsed.success) {
      errors.push({
        row: index + 2,
        message: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ",
      });
      return;
    }
    if (intents.has(parsed.data.intentKey)) {
      errors.push({
        row: index + 2,
        message: "Intent key bị trùng trong file.",
      });
      return;
    }
    intents.add(parsed.data.intentKey);
    rows.push(parsed.data);
  });
  const [preview] = await db
    .insert(chatbotImportPreviews)
    .values({
      createdByUserId: admin.id,
      rows,
      errors,
      expiresAt: new Date(Date.now() + 10 * 60_000),
    })
    .returning({ token: chatbotImportPreviews.id });
  return { ...preview, valid: rows.length, invalid: errors.length, errors };
}

export async function confirmChatbotImport(
  db: PgliteAppDatabase,
  actor: PublicUser | undefined,
  token: string,
) {
  const admin = requireAdmin(actor);
  const parsedToken = z.string().uuid().safeParse(token);
  if (!parsedToken.success)
    throw new AuthError("IMPORT_EXPIRED", "Bản xem trước đã hết hạn.", 410);
  const [storedPreview] = await db
    .delete(chatbotImportPreviews)
    .where(
      and(
        eq(chatbotImportPreviews.id, parsedToken.data),
        eq(chatbotImportPreviews.createdByUserId, admin.id),
      ),
    )
    .returning();
  if (!storedPreview || storedPreview.expiresAt.getTime() < Date.now())
    throw new AuthError("IMPORT_EXPIRED", "Bản xem trước đã hết hạn.", 410);
  const storedRows = z.array(chatbotEntrySchema).safeParse(storedPreview.rows);
  if (!storedRows.success)
    throw new AuthError(
      "IMPORT_CORRUPTED",
      "Bản xem trước không còn hợp lệ.",
      409,
    );
  const preview: Preview = {
    rows: storedRows.data,
    errors: storedPreview.errors,
  };
  if (preview.errors.length)
    throw new AuthError(
      "IMPORT_HAS_ERRORS",
      "Hãy sửa các dòng lỗi trước khi nhập.",
      400,
    );
  const existing = preview.rows.length
    ? await db
        .select({ intentKey: chatbotKnowledge.intentKey })
        .from(chatbotKnowledge)
        .where(
          inArray(
            chatbotKnowledge.intentKey,
            preview.rows.map((row) => row.intentKey),
          ),
        )
    : [];
  const existingIntents = new Set(existing.map((row) => row.intentKey));
  const normalizedRows = preview.rows.map((row) => ({
    ...row,
    normalizedQuestion: normalizeQuestion(row.canonicalQuestion).unaccented,
    normalizedAlternatives: row.alternatives.map(
      (value) => normalizeQuestion(value).unaccented,
    ),
  }));
  await db.transaction(async (tx) => {
    for (let offset = 0; offset < normalizedRows.length; offset += 500) {
      await tx
        .insert(chatbotKnowledge)
        .values(normalizedRows.slice(offset, offset + 500))
        .onConflictDoUpdate({
          target: chatbotKnowledge.intentKey,
          set: {
            canonicalQuestion: sql`excluded.canonical_question`,
            normalizedQuestion: sql`excluded.normalized_question`,
            alternatives: sql`excluded.alternatives`,
            normalizedAlternatives: sql`excluded.normalized_alternatives`,
            keywords: sql`excluded.keywords`,
            answer: sql`excluded.answer`,
            category: sql`excluded.category`,
            relatedProductIds: sql`excluded.related_product_ids`,
            priority: sql`excluded.priority`,
            isActive: sql`excluded.is_active`,
            updatedAt: new Date(),
          },
        });
    }
  });
  invalidateChatbotKnowledgeCache(db);
  const updated = preview.rows.filter((row) =>
    existingIntents.has(row.intentKey),
  ).length;
  return { created: preview.rows.length - updated, updated, rejected: 0 };
}
