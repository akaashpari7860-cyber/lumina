"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  LogIn,
  LogOut,
  Menu,
  PenSquare,
  Shield,
  X,
} from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { AuthorProfile } from "@/lib/types";
import { cn, getInitials } from "@/lib/utils";

interface SiteHeaderClientProps {
  user: AuthorProfile | null;
  mode: "supabase" | "demo" | "unauthenticated";
  supabaseConfigured: boolean;
}

export function SiteHeaderClient({
  user,
  mode,
}: SiteHeaderClientProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const navItems = [
    { href: "/", label: "Articles" },
    { href: "/about", label: "About" },
    { href: "/contact", label: "Contact" },
  ];

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      if (mode === "supabase") {
        const supabase = createSupabaseBrowserClient();
        await supabase?.auth.signOut();
      } else {
        await fetch("/api/auth/demo", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ role: null }),
        });
      }
      setMobileOpen(false);
      router.push("/");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200/80 bg-[#faf9f6]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-8">
          <Link
            href="/"
            className="flex items-center gap-2.5 group"
            onClick={() => setMobileOpen(false)}
          >
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-900 font-serif text-lg font-semibold text-amber-300 transition-transform group-hover:scale-105">
              L
            </span>
            <span className="font-serif text-xl font-semibold tracking-tight text-zinc-900">
              Lumina
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-6">
            {navItems.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/" || pathname.startsWith("/articles")
                  : pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "text-sm font-medium transition-colors",
                    active
                      ? "text-zinc-900"
                      : "text-zinc-500 hover:text-zinc-900"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="hidden md:flex items-center gap-3">
          {user ? (
            <>
              <Link
                href="/write"
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors",
                  pathname === "/write"
                    ? "bg-amber-700 text-white"
                    : "bg-zinc-900 text-white hover:bg-zinc-800"
                )}
              >
                <PenSquare className="h-3.5 w-3.5" />
                Write
              </Link>
              <Link
                href="/my-articles"
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition-colors",
                  pathname === "/my-articles"
                    ? "bg-stone-200 text-zinc-900"
                    : "text-zinc-600 hover:bg-stone-100 hover:text-zinc-900"
                )}
              >
                <BookOpen className="h-3.5 w-3.5" />
                My Articles
              </Link>
              {user.role === "admin" && (
                <Link
                  href="/admin"
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition-colors",
                    pathname === "/admin"
                      ? "bg-amber-100 text-amber-900"
                      : "text-zinc-600 hover:bg-stone-100 hover:text-zinc-900"
                  )}
                >
                  <Shield className="h-3.5 w-3.5" />
                  Admin
                </Link>
              )}
              <div className="ml-1 flex items-center gap-2 border-l border-stone-200 pl-3">
                <span
                  title={`${user.fullName} (${mode === "demo" ? "Demo" : user.role})`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-amber-100 text-xs font-semibold text-amber-900"
                >
                  {getInitials(user.fullName)}
                </span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={signingOut}
                  className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-medium text-zinc-500 transition-colors hover:bg-stone-100 hover:text-zinc-900 disabled:opacity-50"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </button>
              </div>
            </>
          ) : (
            <>
              <Link
                href="/write"
                className="text-sm font-medium text-zinc-600 transition-colors hover:text-zinc-900 px-2 py-1.5"
              >
                Write
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 rounded-full bg-zinc-900 px-4 py-1.5 text-sm font-medium text-white transition-colors hover:bg-zinc-800"
              >
                <LogIn className="h-3.5 w-3.5" />
                Sign in
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          aria-label="Toggle navigation menu"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-stone-200 text-zinc-700 md:hidden hover:bg-stone-100"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-stone-200 bg-[#faf9f6] px-4 py-4 md:hidden">
          <div className="flex flex-col gap-1.5">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "rounded-lg px-3 py-2 text-sm font-medium",
                  pathname === item.href
                    ? "bg-stone-200/70 text-zinc-900"
                    : "text-zinc-700 hover:bg-stone-100"
                )}
              >
                {item.label}
              </Link>
            ))}

            <div className="my-2 border-t border-stone-200" />

            {user ? (
              <>
                <div className="px-3 py-1.5 text-xs font-medium text-zinc-500">
                  Signed in as <span className="text-zinc-900">{user.fullName}</span>{" "}
                  ({mode === "demo" ? "Demo" : user.role})
                </div>
                <Link
                  href="/write"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-zinc-800 hover:bg-stone-100"
                >
                  <PenSquare className="h-4 w-4" />
                  Write Article
                </Link>
                <Link
                  href="/my-articles"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-zinc-800 hover:bg-stone-100"
                >
                  <BookOpen className="h-4 w-4" />
                  My Articles
                </Link>
                {user.role === "admin" && (
                  <Link
                    href="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-zinc-800 hover:bg-stone-100"
                  >
                    <Shield className="h-4 w-4" />
                    Admin Console
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={signingOut}
                  className="mt-1 inline-flex items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-rose-700 hover:bg-rose-50"
                >
                  <LogOut className="h-4 w-4" />
                  Sign out
                </button>
              </>
            ) : (
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white"
              >
                <LogIn className="h-4 w-4" />
                Sign in with Google
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
