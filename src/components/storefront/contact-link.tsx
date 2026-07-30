"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { MouseEvent, ReactNode } from "react";

export function ContactLink({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const pathname = usePathname();

  function navigateToContact(event: MouseEvent<HTMLAnchorElement>) {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;

    if (pathname !== "/") {
      event.preventDefault();
      window.location.assign("/#contact");
      return;
    }

    window.requestAnimationFrame(() => {
      document.getElementById("contact")?.scrollIntoView({ block: "start" });
    });
  }

  return (
    <Link href="/#contact" className={className} onClick={navigateToContact}>
      {children}
    </Link>
  );
}
