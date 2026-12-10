"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { AlertCircle, ArrowRight, Shield, UserCheck } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { AuthorProfile } from "@/lib/types";

interface LoginClientProps {
  supabaseConfigured: boolean;
  currentUser: AuthorProfile | null;
  authMode: "supabase" | "demo" | "unauthenticated";
}

export function LoginClient({
  supabaseConfigured,
  currentUser,
  authMode,
}: LoginClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextParam = searchParams.get("next");
  const nextPath =
    nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//")
      ? nextParam
      : "/my-articles";
  const urlError = searchParams.get("error");

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(urlError);

  const handleGoogleSignIn = async () => {
    setErrorMessage(null);
    if (!supabaseConfigured) {
      setErrorMessage(
        "Supabase credentials are empty in .env.local. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to enable live Google OAuth, or use Demo Mode below."
      );
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setErrorMessage("Could not initialize Supabase client.");
      return;
    }

    setLoading(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(
          nextPath
        )}`,
      },
    });

    if (error) {
      setErrorMessage(error.message);
      setLoading(false);
    }
  };

  const handleDemoLogin = async (role: "author" | "admin") => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const res = await fetch("/api/auth/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      if (!res.ok) {
        setErrorMessage("Could not start demo session.");
        return;
      }
      router.push(role === "admin" && !nextParam ? "/admin" : nextPath);
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-14 sm:px-6 sm:py-20">
      <div className="rounded-3xl border border-stone-200 bg-white p-7 shadow-xs sm:p-9">
        <div className="mb-6 text-center">
          <span className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-xl bg-zinc-900 font-serif text-xl font-semibold text-amber-300">
            L
          </span>
          <h1 className="mt-4 font-serif text-3xl font-semibold tracking-tight text-zinc-900">
            Sign in to Lumina
          </h1>
          <p className="mt-2 text-sm text-zinc-600">
            Publish essays, manage your drafts, and collaborate with the editorial
            team.
          </p>
        </div>

        {currentUser && (
          <div className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-sm text-emerald-900">
            <p className="font-medium">
              Currently signed in as {currentUser.fullName} (
              {authMode === "demo" ? "Demo" : currentUser.role})
            </p>
            <div className="mt-2 flex flex-wrap gap-3">
              <Link
                href="/my-articles"
                className="inline-flex items-center gap-1 font-medium underline"
              >
                Go to My Articles <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/write"
                className="inline-flex items-center gap-1 font-medium underline"
              >
                Write a story
              </Link>
            </div>
          </div>
        )}

        {errorMessage && (
          <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-950">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <span>{errorMessage}</span>
          </div>
        )}

        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={loading}
          className="flex w-full items-center justify-center gap-3 rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm font-semibold text-zinc-900 shadow-2xs transition-colors hover:bg-stone-50 disabled:opacity-60"
        >
          <svg
            aria-hidden="true"
            className="h-5 w-5"
            viewBox="0 0 24 24"
          >
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
            />
          </svg>
          {loading ? "Redirecting..." : "Sign in with Google"}
        </button>

        {!supabaseConfigured && (
          <div className="mt-6 border-t border-stone-200 pt-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Local Preview Mode
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-500">
              Supabase env vars in <code className="text-zinc-800">.env.local</code>{" "}
              are placeholders. Preview authoring and moderation with a local demo
              session:
            </p>
            <div className="mt-3 grid gap-2.5">
              <button
                type="button"
                onClick={() => handleDemoLogin("author")}
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-900 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-zinc-800 disabled:opacity-60"
              >
                <UserCheck className="h-4 w-4 text-amber-300" />
                Continue as Demo Author (Elena Vance)
              </button>
              <button
                type="button"
                onClick={() => handleDemoLogin("admin")}
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-stone-300 bg-stone-50 px-4 py-2.5 text-xs font-semibold text-zinc-800 transition-colors hover:bg-stone-100 disabled:opacity-60"
              >
                <Shield className="h-4 w-4 text-amber-700" />
                Continue as Demo Admin (Marcus Chen)
              </button>
            </div>
          </div>
        )}

        <p className="mt-6 text-center text-xs text-zinc-500">
          By signing in, you agree to our{" "}
          <Link href="/privacy" className="underline hover:text-zinc-800">
            Privacy Policy
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
