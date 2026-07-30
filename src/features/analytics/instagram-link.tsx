"use client";

import { trackEvent } from "./client";

export function InstagramLink({ href }: { href: string }) {
  return (
    <a
      className="font-bold text-[var(--pink-dark)] underline"
      href={href}
      target="_blank"
      rel="noreferrer"
      onClick={() => trackEvent("instagram_clicked", { source: "footer" })}
    >
      Instagram
    </a>
  );
}
