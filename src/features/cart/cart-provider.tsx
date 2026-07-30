"use client";

import { createContext, useEffect, useMemo, useReducer, useState } from "react";
import { reduceCart } from "./reducer";
import {
  cartIdentity,
  emptyCart,
  type CartItem,
  type CartState,
} from "./schema";
import { CART_STORAGE_KEY, parseStoredCart, saveCart } from "./storage";
import { trackEvent } from "@/features/analytics/client";

type CartContextValue = {
  state: CartState;
  hydrated: boolean;
  notice: string;
  add(item: CartItem): void;
  setQuantity(identity: string, quantity: number): void;
  remove(identity: string): void;
  clear(): void;
};
export const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reduceCart, emptyCart);
  const [hydrated, setHydrated] = useState(false);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    const timer = window.setTimeout(() => {
      dispatch({
        type: "hydrate",
        state: parseStoredCart(localStorage.getItem(CART_STORAGE_KEY)),
      });
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (hydrated) saveCart(localStorage, state);
  }, [hydrated, state]);
  const value = useMemo<CartContextValue>(
    () => ({
      state,
      hydrated,
      notice,
      add(item) {
        dispatch({ type: "add", item });
        setNotice(`${item.display.name} đã được thêm vào giỏ.`);
        trackEvent("add_to_cart", {
          productId: item.productId,
          quantity: item.quantity,
        });
      },
      setQuantity(identity, quantity) {
        dispatch({ type: "setQuantity", identity, quantity });
      },
      remove(identity) {
        const item = state.items.find(
          (candidate) => cartIdentity(candidate) === identity,
        );
        dispatch({ type: "remove", identity });
        if (item)
          trackEvent("remove_from_cart", {
            productId: item.productId,
            variantId: item.variantId,
            quantity: item.quantity,
          });
      },
      clear() {
        dispatch({ type: "clear" });
      },
    }),
    [state, hydrated, notice],
  );
  return (
    <CartContext.Provider value={value}>
      {children}
      <span className="sr-only" aria-live="polite">
        {notice}
      </span>
    </CartContext.Provider>
  );
}

export { cartIdentity };
