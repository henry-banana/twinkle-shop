"use client";

import { useEffect } from "react";
import { trackEvent } from "./client";

export function ProductViewTracker({ productId }: { productId: string }) {
  useEffect(() => {
    trackEvent("product_view", { productId });
  }, [productId]);
  return null;
}
