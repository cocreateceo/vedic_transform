"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { cn } from "@/lib/utils/cn";
import { SITE_NAV, SIGNUP_HREF, isActiveSection } from "./site-nav";

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const { user, isLoading } = useAuth();

  const account = !isLoading && user ? (
    <Link href="/dashboard/" className="site-btn site-btn-dark">
      Open the app
    </Link>
  ) : (
    <>
      <Link href="/login/" className="text-sm font-semibold text-site-ink hover:text-site-clay-text">
        Sign in
      </Link>
      <Link href={SIGNUP_HREF} className="site-btn site-btn-primary">
        Start free
      </Link>
    </>
  );

  return (
    <header className="sticky top-0 z-50 border-b border-site-line bg-site-canvas/95 backdrop-blur">
      <div className="site-wrap flex h-[72px] items-center gap-6">
        <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label="10X Vedic home">
          <Image src="/images/logo.jpg" alt="" width={38} height={38} className="rounded-full" />
          <span className="font-[family-name:var(--font-site-serif)] text-[26px] leading-none tracking-tight text-site-ink">
            10X Vedic
          </span>
        </Link>

        <nav aria-label="Main" className="ml-auto hidden items-center gap-7 md:flex">
          {SITE_NAV.map((item) => {
            const active = isActiveSection(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative py-2.5 text-sm font-semibold text-site-ink hover:text-site-clay-text",
                  active && "after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-site-clay",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-4 border-l border-site-line pl-5 md:flex">{account}</div>

        <button
          type="button"
          className="ml-auto inline-flex min-h-11 items-center gap-2 rounded-full border border-site-line bg-site-paper px-4 text-sm font-semibold text-site-ink md:hidden"
          aria-expanded={open}
          aria-controls="site-mobile-menu"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="h-4 w-4" aria-hidden="true" /> : <Menu className="h-4 w-4" aria-hidden="true" />}
          Menu
        </button>
      </div>

      {open && (
        <nav
          id="site-mobile-menu"
          aria-label="Main"
          className="border-t border-site-line bg-site-canvas md:hidden"
          onClick={(e) => {
            if ((e.target as HTMLElement).closest("a")) setOpen(false);
          }}
        >
          <div className="site-wrap flex flex-col py-3">
            {SITE_NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActiveSection(pathname, item.href) ? "page" : undefined}
                className="border-b border-site-line/70 py-3.5 text-base font-semibold text-site-ink"
              >
                {item.label}
              </Link>
            ))}
            <div className="flex items-center gap-4 pt-4">{account}</div>
          </div>
        </nav>
      )}
    </header>
  );
}
