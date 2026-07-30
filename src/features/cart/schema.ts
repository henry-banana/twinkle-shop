import { z } from "zod";

export const cartItemSchema = z.object({
  productId: z.string().uuid(),
  variantId: z.string().uuid().nullable(),
  quantity: z.number().int().min(1),
  maxQuantity: z.number().int().min(1),
  display: z.object({
    name: z.string().min(1),
    variantName: z.string().nullable(),
    unitPrice: z.number().int().nonnegative(),
    imageUrl: z.string().url().nullable(),
  }),
});

export const cartEnvelopeSchema = z.object({
  version: z.literal(1),
  items: z.array(cartItemSchema),
});
export type CartItem = z.infer<typeof cartItemSchema>;
export type CartState = z.infer<typeof cartEnvelopeSchema>;
export const emptyCart: CartState = { version: 1, items: [] };
export const cartIdentity = (item: Pick<CartItem, "productId" | "variantId">) =>
  `${item.productId}:${item.variantId ?? "default"}`;
