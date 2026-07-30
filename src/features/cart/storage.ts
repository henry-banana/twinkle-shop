import { cartEnvelopeSchema, emptyCart, type CartState } from "./schema";

export const CART_STORAGE_KEY = "twinkle-cart:v1";
export function parseStoredCart(raw: string | null): CartState {
  if (!raw) return emptyCart;
  try {
    const parsed = JSON.parse(raw);
    if (parsed?.version === 0 && Array.isArray(parsed.items))
      parsed.version = 1;
    if (parsed?.version !== 1 || !Array.isArray(parsed.items)) return emptyCart;
    const items = parsed.items.flatMap((item: unknown) => {
      const result = cartEnvelopeSchema.shape.items.element.safeParse(item);
      return result.success ? [result.data] : [];
    });
    return { version: 1, items };
  } catch {
    return emptyCart;
  }
}
export function saveCart(storage: Pick<Storage, "setItem">, state: CartState) {
  storage.setItem(CART_STORAGE_KEY, JSON.stringify(state));
}
