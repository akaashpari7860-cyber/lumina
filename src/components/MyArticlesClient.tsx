"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Edit3,
  ExternalLink,
  FileText,
  PenSquare,
  Trash2,
} from "lucide-react";
import type { Article } from "@/lib/types";
import { cn, formatDate } from "@/lib/utils";

interface MyArticlesClientProps {
  initialArticles: Article[];
  authorName: string;
}

export function MyArticlesClient({
  initialArticles,
  authorName,
}: MyArticlesClientProps) {
  const router = useRouter();
  const [articles, setArticles] = useState<Article[]>(initialArticles);
  const [filter, setFilter] = useState<"all" | "published" | "draft">("all");
  const [busyId, setBusyId] = useState<string | null>(null);

  const visibleArticles = articles.filter((item) =>
    filter === "all" ? true : item.status === filter
  );

  const handleToggleStatus = async (article: Article) => {
    const nextStatus = article.status === "published" ? "draft" : "published";
    setBusyId(article.id);
    try {
      const res = await fetch(`/api/articles/${article.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.ok) {
        const { article: updated } = await res.json();
        setArticles((prev) =>
          prev.map((a) => (a.id === article.id ? updated : a))
        );
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    try {
      const res = await fetch(`/api/articles/${id}`, { method: "DELETE" });
      if (res.ok) {
        setArticles((prev) => prev.filter((a) => a.id !== id));
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-12">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-zinc-900">
            My Articles
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Manage drafts and published stories by {authorName}.
          </p>
        </div>

        <Link
          href="/write"
          className="inline-flex items-center justify-center gap-2 rounded-full bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800"
        >
          <PenSquare className="h-4 w-4 text-amber-300" />
          New Article
        </Link>
      </div>

      <div className="mb-6 flex items-center gap-2">
        {(["all", "published", "draft"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-xs font-medium capitalize transition-colors",
              filter === tab
                ? "bg-zinc-900 text-white"
                : "border border-stone-200 bg-white text-zinc-600 hover:text-zinc-900"
            )}
          >
            {tab}
          </button>
        ))}
      </div>

      {visibleArticles.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-stone-300 bg-white px-6 py-14 text-center">
          <FileText className="mx-auto h-8 w-8 text-zinc-400" />
          <h2 className="mt-3 font-serif text-xl font-semibold text-zinc-900">
            No articles here yet
          </h2>
          <p className="mt-1.5 text-sm text-zinc-500">
            Start a fresh draft or publish your first essay to Lumina.
          </p>
          <Link
            href="/write"
            className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-zinc-900 px-4 py-2 text-xs font-semibold text-white"
          >
            Write now
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleArticles.map((article) => (
            <div
              key={article.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-stone-200 bg-white p-5 sm:flex-row sm:items-center"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium",
                      article.status === "published"
                        ? "bg-emerald-50 text-emerald-800"
                        : "bg-amber-50 text-amber-800"
                    )}
                  >
                    {article.status === "published" ? (
                      <CheckCircle2 className="h-3 w-3" />
                    ) : (
                      <FileText className="h-3 w-3" />
                    )}
                    {article.status}
                  </span>
                  <span className="text-xs text-zinc-500">
                    {article.category}
                  </span>
                  <span className="text-xs text-zinc-400">·</span>
                  <span className="text-xs text-zinc-500">
                    Updated {formatDate(article.updatedAt)}
                  </span>
                </div>

                <h2 className="font-serif text-xl font-semibold text-zinc-900">
                  {article.title}
                </h2>
                <p className="line-clamp-1 text-sm text-zinc-600">
                  {article.excerpt}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={`/articles/${article.slug}`}
                  className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-stone-50"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  View
                </Link>
                <Link
                  href={`/write?id=${article.id}`}
                  className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-stone-50"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit
                </Link>
                <button
                  type="button"
                  disabled={busyId === article.id}
                  onClick={() => handleToggleStatus(article)}
                  className="rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-stone-50 disabled:opacity-50"
                >
                  {article.status === "published" ? "Unpublish" : "Publish"}
                </button>
                <button
                  type="button"
                  disabled={busyId === article.id}
                  onClick={() => handleDelete(article.id)}
                  aria-label={`Delete ${article.title}`}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
