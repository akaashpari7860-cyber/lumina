"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Edit3, Star, Trash2 } from "lucide-react";
import type { Article } from "@/lib/types";
import { cn, formatDate } from "@/lib/utils";

interface AdminDashboardClientProps {
  initialArticles: Article[];
}

export function AdminDashboardClient({
  initialArticles,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [articles, setArticles] = useState<Article[]>(initialArticles);
  const [busyId, setBusyId] = useState<string | null>(null);

  const publishedCount = articles.filter((a) => a.status === "published").length;
  const draftCount = articles.filter((a) => a.status === "draft").length;
  const featuredCount = articles.filter((a) => a.featured).length;

  const patchArticle = async (id: string, body: Record<string, unknown>) => {
    setBusyId(id);
    try {
      const res = await fetch(`/api/articles/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        const { article: updated } = await res.json();
        setArticles((prev) => prev.map((a) => (a.id === id ? updated : a)));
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
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-zinc-900">
            Admin Editorial Console
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Moderate publications, toggle featured stories, and manage drafts.
          </p>
        </div>

        <Link
          href="/write"
          className="inline-flex items-center justify-center rounded-full bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800"
        >
          Compose Story
        </Link>
      </div>

      {/* Summary Metrics */}
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Total Articles", value: articles.length },
          { label: "Published", value: publishedCount },
          { label: "Drafts", value: draftCount },
          { label: "Featured", value: featuredCount },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-stone-200 bg-white p-5"
          >
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              {stat.label}
            </p>
            <p className="mt-2 font-serif text-3xl font-semibold text-zinc-900">
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      {/* Moderation Table */}
      <div className="overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-stone-200 bg-stone-50/80 text-xs font-semibold uppercase tracking-wider text-zinc-500">
              <tr>
                <th className="px-5 py-3.5">Article</th>
                <th className="px-5 py-3.5">Author</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Updated</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {articles.map((article) => (
                <tr key={article.id} className="hover:bg-stone-50/60">
                  <td className="px-5 py-4">
                    <Link
                      href={`/articles/${article.slug}`}
                      className="font-serif text-base font-semibold text-zinc-900 hover:text-amber-800"
                    >
                      {article.title}
                    </Link>
                    <p className="mt-0.5 text-xs text-zinc-500">
                      {article.category} · {article.readingTimeMinutes} min read
                    </p>
                  </td>
                  <td className="px-5 py-4 text-xs font-medium text-zinc-700">
                    {article.authorName}
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={cn(
                        "inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium",
                        article.status === "published"
                          ? "bg-emerald-50 text-emerald-800"
                          : "bg-amber-50 text-amber-800"
                      )}
                    >
                      {article.status}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-xs text-zinc-500">
                    {formatDate(article.updatedAt)}
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        disabled={busyId === article.id}
                        onClick={() =>
                          patchArticle(article.id, {
                            featured: !article.featured,
                          })
                        }
                        title={
                          article.featured ? "Remove featured" : "Mark featured"
                        }
                        className={cn(
                          "inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors",
                          article.featured
                            ? "border-amber-300 bg-amber-50 text-amber-800"
                            : "border-stone-200 text-zinc-600 hover:bg-stone-50"
                        )}
                      >
                        <Star
                          className={cn(
                            "h-3.5 w-3.5",
                            article.featured && "fill-amber-500 text-amber-600"
                          )}
                        />
                        {article.featured ? "Featured" : "Feature"}
                      </button>

                      <button
                        type="button"
                        disabled={busyId === article.id}
                        onClick={() =>
                          patchArticle(article.id, {
                            status:
                              article.status === "published"
                                ? "draft"
                                : "published",
                          })
                        }
                        className="rounded-lg border border-stone-200 px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-stone-50"
                      >
                        {article.status === "published"
                          ? "Unpublish"
                          : "Publish"}
                      </button>

                      <Link
                        href={`/write?id=${article.id}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-stone-50"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </Link>

                      <button
                        type="button"
                        disabled={busyId === article.id}
                        onClick={() => handleDelete(article.id)}
                        aria-label={`Delete ${article.title}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
