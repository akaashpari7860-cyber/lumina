import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Lock } from "lucide-react";
import { MyArticlesClient } from "@/components/MyArticlesClient";
import { getArticlesByAuthor } from "@/lib/data/articles";
import { getCurrentAuthState } from "@/lib/data/auth";

export const metadata: Metadata = {
  title: "My Articles",
  description: "View and manage your drafts and published stories on Lumina.",
  robots: { index: false, follow: false },
};

async function MyArticlesContent() {
  const auth = await getCurrentAuthState();

  if (!auth.user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center sm:px-6">
        <div className="rounded-3xl border border-stone-200 bg-white p-8 shadow-2xs">
          <Lock className="mx-auto h-8 w-8 text-amber-700" />
          <h1 className="mt-4 font-serif text-2xl font-semibold text-zinc-900">
            Sign in to view your articles
          </h1>
          <p className="mt-2 text-sm text-zinc-600">
            Access your drafts, edit published stories, and track your writing.
          </p>
          <Link
            href="/login?next=/my-articles"
            className="mt-6 inline-flex items-center rounded-full bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800"
          >
            Sign in with Google
          </Link>
        </div>
      </div>
    );
  }

  const articles = await getArticlesByAuthor(auth.user.id);
  return (
    <MyArticlesClient
      initialArticles={articles}
      authorName={auth.user.fullName}
    />
  );
}

export default function MyArticlesPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
          <div className="h-80 animate-pulse rounded-3xl bg-stone-200" />
        </div>
      }
    >
      <MyArticlesContent />
    </Suspense>
  );
}
