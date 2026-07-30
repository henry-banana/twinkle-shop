"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { trackEvent } from "./client";
export function PageTracker() {
  const pathname = usePathname();
  useEffect(() => {
    trackEvent("page_view");
  }, [pathname]);
  return null;
}
