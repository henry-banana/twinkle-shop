"use client";
import { useContext } from "react";
import { CartContext } from "./cart-provider";
export function useCart() {
  const value = useContext(CartContext);
  if (!value) throw new Error("useCart must be used within CartProvider");
  return value;
}
