import { z } from "zod";

export const checkoutSchema = z
  .object({
    recipientName: z.string().trim().min(2).max(160),
    phone: z
      .string()
      .trim()
      .regex(/^[+0-9][0-9 .()-]{7,20}$/, "Số điện thoại không hợp lệ."),
    address: z.string().trim().max(500).nullable(),
    deliveryMethod: z.enum(["PICKUP", "INNER_CITY", "OUTER_CITY"]),
    paymentMethod: z.enum(["COD", "BANK_TRANSFER"]),
    paymentProofAssetId: z.string().uuid().nullable(),
    idempotencyKey: z.string().uuid(),
    items: z
      .array(
        z.object({
          productId: z.string().uuid(),
          variantId: z.string().uuid().nullable(),
          quantity: z.number().int().min(1),
        }),
      )
      .min(1),
  })
  .superRefine((value, context) => {
    if (value.deliveryMethod !== "PICKUP" && !value.address)
      context.addIssue({
        code: "custom",
        path: ["address"],
        message: "Địa chỉ giao hàng là bắt buộc.",
      });
    if (value.paymentMethod === "BANK_TRANSFER" && !value.paymentProofAssetId)
      context.addIssue({
        code: "custom",
        path: ["paymentProofAssetId"],
        message: "Vui lòng tải ảnh chuyển khoản.",
      });
  });
export type CheckoutInput = z.infer<typeof checkoutSchema>;
