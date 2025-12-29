"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

const STEPS: Array<{ href: string; label: string }> = [
  { href: "/", label: "Home" },
  { href: "/trucks", label: "Trucks" },
  { href: "/packages", label: "Packages" },
  { href: "/cities", label: "Cities" },
  { href: "/settings", label: "Settings" },
  { href: "/results", label: "Results" },
  { href: "/compare", label: "Compare" },
];

function stepIndex(pathname: string) {
  const idx = STEPS.findIndex((s) => s.href === pathname);
  return idx >= 0 ? idx : 0;
}

export function WizardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  // Intentionally delay pathname-dependent UI until after hydration.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setMounted(true), []);

  const safePath = mounted ? pathname : "";
  const idx = stepIndex(safePath);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-7xl px-6 py-8">
        <header className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-xl font-semibold tracking-tight">VRP Morocco — MEREA</h1>
            <div className="text-xs text-zinc-500">
              Step {mounted ? Math.min(idx + 1, STEPS.length) : 1}/{STEPS.length}
            </div>
          </div>

          <nav className="mt-2 flex flex-wrap gap-2">
            {STEPS.map((s, i) => {
              const active = mounted ? pathname === s.href : false;
              const done = mounted ? i < idx : false;
              return (
                <Link
                  key={s.href}
                  href={s.href}
                  className={
                    "rounded-full px-3 py-1 text-sm transition-colors " +
                    (active
                      ? "bg-foreground text-background"
                      : done
                        ? "border border-black/10 text-zinc-700 hover:bg-black/4 dark:border-white/15 dark:text-zinc-300 dark:hover:bg-white/10"
                        : "border border-black/10 text-zinc-500 hover:bg-black/4 dark:border-white/15 dark:hover:bg-white/10")
                  }
                >
                  {s.label}
                </Link>
              );
            })}
          </nav>
        </header>

        <AnimatePresence mode="wait">
          <motion.main
            key={pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="mt-8"
          >
            {children}
          </motion.main>
        </AnimatePresence>
      </div>
    </div>
  );
}

export function WizardNavButtons({ backHref, nextHref, nextDisabled }: { backHref?: string; nextHref?: string; nextDisabled?: boolean }) {
  return (
    <div className="mt-8 flex items-center justify-between">
      {backHref ? (
        <Link
          href={backHref}
          className="rounded-md border border-black/10 px-4 py-2 text-sm font-medium hover:bg-black/4 dark:border-white/15 dark:hover:bg-white/10"
        >
          Back
        </Link>
      ) : (
        <div />
      )}

      {nextHref ? (
        <Link
          href={nextHref}
          aria-disabled={Boolean(nextDisabled)}
          className={
            "rounded-md bg-foreground px-4 py-2 text-sm font-medium text-background hover:opacity-90 " +
            (nextDisabled ? "pointer-events-none opacity-50" : "")
          }
        >
          Next
        </Link>
      ) : null}
    </div>
  );
}
