import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Lock } from "lucide-react";
import { WriteEditorClient } from "@/components/WriteEditorClient";
import { getArticleById } from "@/lib/data/articles";
import { getCurrentAuthState } from "@/lib/data/auth";

export const metadata: Metadata = {
  title: "Write",
  description: "Compose and publish a new story on Lumina.",
  robots: { index: false, follow: false },
};

interface WritePageProps {
  searchParams: Promise<{ id?: string }>;
}

async function WriteContent({ searchParams }: WritePageProps) {
  const [{ id }, auth] = await Promise.all([
    searchParams,
    getCurrentAuthState(),
  ]);

  if (!auth.user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center sm:px-6">
        <div className="rounded-3xl border border-stone-200 bg-white p-8 shadow-2xs">
          <Lock className="mx-auto h-8 w-8 text-amber-700" />
          <h1 className="mt-4 font-serif text-2xl font-semibold text-zinc-900">
            Sign in to start writing
          </h1>
          <p className="mt-2 text-sm text-zinc-600">
            Authenticate with Google (or launch Demo Mode) to create drafts and
            publish articles on Lumina.
          </p>
          <Link
            href="/login?next=/write"
            className="mt-6 inline-flex items-center rounded-full bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800"
          >
            Go to Sign In
          </Link>
        </div>
      </div>
    );
  }

  let articleToEdit = null;
  if (id) {
    const found = await getArticleById(id);
    if (
      found &&
      (found.authorId === auth.user.id || auth.user.role === "admin")
    ) {
      articleToEdit = found;
    }
  }

  return <WriteEditorClient initialArticle={articleToEdit} />;
}

export default function WritePage(props: WritePageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
          <div className="h-96 animate-pulse rounded-3xl bg-stone-200" />
        </div>
      }
    >
      <WriteContent searchParams={props.searchParams} />
    </Suspense>
  );
}
