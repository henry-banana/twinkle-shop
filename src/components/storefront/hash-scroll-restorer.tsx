"use client";

import { useEffect } from "react";

export function HashScrollRestorer() {
  useEffect(() => {
    let targetId: string;
    try {
      targetId = decodeURIComponent(window.location.hash.slice(1));
    } catch {
      return;
    }
    if (!targetId) return;

    function scrollToTarget() {
      const target = document.getElementById(targetId);
      if (!target) return false;
      window.requestAnimationFrame(() =>
        target.scrollIntoView({ block: "start" }),
      );
      return true;
    }

    if (scrollToTarget()) return;
    const observer = new MutationObserver(() => {
      if (scrollToTarget()) observer.disconnect();
    });
    observer.observe(document.body, { childList: true, subtree: true });
    const timeout = window.setTimeout(() => observer.disconnect(), 5_000);
    return () => {
      observer.disconnect();
      window.clearTimeout(timeout);
    };
  }, []);

  return null;
}
