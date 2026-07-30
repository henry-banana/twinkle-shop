import { z } from "zod";

const variantInputSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1, "Tên phiên bản là bắt buộc.").max(120),
  priceOverride: z.number().int().nonnegative().nullable(),
  isActive: z.boolean(),
});

export const productInputSchema = z.object({
  name: z.string().trim().min(1, "Tên sản phẩm là bắt buộc.").max(160),
  slug: z
    .string()
    .trim()
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Slug chỉ gồm chữ thường, số và dấu gạch ngang.",
    ),
  description: z.string().trim().min(1, "Mô tả là bắt buộc."),
  categoryId: z.string().uuid("Danh mục không hợp lệ."),
  basePrice: z.number().int().nonnegative(),
  isActive: z.boolean(),
  isBestSeller: z.boolean(),
  availabilityStatus: z.enum(["AVAILABLE", "MADE_TO_ORDER", "OUT_OF_STOCK"]),
  maxQuantityPerOrder: z.number().int().min(1).max(99),
  variants: z.array(variantInputSchema).max(50),
});

export type ProductInput = z.infer<typeof productInputSchema>;
