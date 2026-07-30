import Link from "next/link";
import type { ReactNode } from "react";

export function AuthFormShell({
  title,
  intro,
  children,
  alternateLabel,
  alternateHref,
}: {
  title: string;
  intro: string;
  children: ReactNode;
  alternateLabel: string;
  alternateHref: string;
}) {
  return (
    <main className="page-shell grid min-h-[calc(100vh-5rem)] place-items-center py-12">
      <section className="w-full max-w-md border border-pink-200 bg-white p-6 shadow-[0_16px_45px_rgba(107,64,74,0.08)] sm:p-8">
        <div className="mb-7 text-center">
          <p className="eyebrow">Twinkle Heart</p>
          <h1 className="mt-2 font-serif text-3xl text-stone-900">{title}</h1>
          <p className="mt-2 text-sm leading-6 text-stone-600">{intro}</p>
        </div>
        {children}
        <p className="mt-6 text-center text-sm text-stone-600">
          <Link
            className="font-semibold text-pink-800 underline-offset-4 hover:underline"
            href={alternateHref}
          >
            {alternateLabel}
          </Link>
        </p>
      </section>
    </main>
  );
}
