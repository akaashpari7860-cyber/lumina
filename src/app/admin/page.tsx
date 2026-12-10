import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ShieldAlert } from "lucide-react";
import { AdminDashboardClient } from "@/components/AdminDashboardClient";
import { getAllArticlesForAdmin } from "@/lib/data/articles";
import { getCurrentAuthState } from "@/lib/data/auth";

export const metadata: Metadata = {
  title: "Admin",
  description: "Editorial moderation and publishing controls for Lumina.",
  robots: { index: false, follow: false },
};

async function AdminContent() {
  const auth = await getCurrentAuthState();

  if (!auth.user || auth.user.role !== "admin") {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center sm:px-6">
        <div className="rounded-3xl border border-stone-200 bg-white p-8 shadow-2xs">
          <ShieldAlert className="mx-auto h-9 w-9 text-amber-700" />
          <h1 className="mt-4 font-serif text-2xl font-semibold text-zinc-900">
            Admin Access Required
          </h1>
          <p className="mt-2 text-sm text-zinc-600">
            {auth.user
              ? `Signed in as ${auth.user.fullName} (${auth.user.role}). Only administrators can moderate all site publications.`
              : "Sign in with an administrator account to access the editorial console."}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/login?next=/admin"
              className="inline-flex items-center rounded-full bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800"
            >
              Sign in as Admin
            </Link>
            <Link
              href="/"
              className="inline-flex items-center rounded-full border border-stone-200 px-5 py-2.5 text-sm font-medium text-zinc-700 hover:bg-stone-50"
            >
              Back Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const articles = await getAllArticlesForAdmin(auth.user);
  return <AdminDashboardClient initialArticles={articles} />;
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="h-96 animate-pulse rounded-3xl bg-stone-200" />
        </div>
      }
    >
      <AdminContent />
    </Suspense>
  );
}
