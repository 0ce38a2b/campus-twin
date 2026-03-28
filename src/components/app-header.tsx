"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { House } from "lucide-react";

const navItems = [
  { href: "/build", label: "Build" },
  { href: "/reach", label: "Reach" },
];

export function AppHeader() {
  const pathname = usePathname();

  return (
    <header className="grid grid-cols-[3.25rem_1fr_7rem] items-center border-2 border-black bg-[var(--surface-strong)]">
      <Link
        href="/"
        aria-label="Go home"
        className="flex h-12 w-12 items-center justify-center border-r-2 border-black bg-[var(--yellow)] text-black transition hover:bg-black hover:text-[var(--yellow)]"
      >
        <House className="size-4" />
      </Link>

      <nav className="flex items-center justify-center gap-0">
        {navItems.map((item) => {
          const active = pathname === item.href;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`border-r-2 border-black px-6 py-3 text-sm font-semibold uppercase tracking-[0.2em] transition last:border-r-0 ${
                active ? "bg-black text-[var(--yellow)]" : "bg-[var(--surface-strong)] text-black hover:bg-[var(--yellow)]"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="hidden h-12 items-center justify-end px-4 text-[11px] font-semibold uppercase tracking-[0.26em] text-black/48 sm:flex">
        Campus Twin
      </div>
    </header>
  );
}
