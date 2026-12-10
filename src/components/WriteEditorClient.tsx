"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Eye, PenLine, Save, Send } from "lucide-react";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";
import { ARTICLE_CATEGORIES } from "@/lib/data/mock-articles";
import type { Article, ArticleStatus } from "@/lib/types";
import { cn, estimateReadingTime, slugify } from "@/lib/utils";

interface WriteEditorClientProps {
  initialArticle?: Article | null;
}

export function WriteEditorClient({ initialArticle }: WriteEditorClientProps) {
  const router = useRouter();
  const isEditing = Boolean(initialArticle);

  const [title, setTitle] = useState(initialArticle?.title ?? "");
  const [slug, setSlug] = useState(initialArticle?.slug ?? "");
  const [slugEdited, setSlugEdited] = useState(Boolean(initialArticle));
  const [excerpt, setExcerpt] = useState(initialArticle?.excerpt ?? "");
  const [category, setCategory] = useState(
    initialArticle?.category ?? ARTICLE_CATEGORIES[0]
  );
  const [tagsText, setTagsText] = useState(
    initialArticle?.tags.join(", ") ?? ""
  );
  const [coverImage, setCoverImage] = useState(
    initialArticle?.coverImage ?? ""
  );
  const [content, setContent] = useState(initialArticle?.content ?? "");
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleTitleChange = (value: string) => {
    setTitle(value);
    if (!slugEdited) {
      setSlug(slugify(value));
    }
  };

  const handleSubmit = async (status: ArticleStatus) => {
    setError(null);
    if (!title.trim() || !content.trim()) {
      setError("Please add both a title and article content before saving.");
      return;
    }

    setSaving(true);
    try {
      const tags = tagsText
        .split(",")
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean);

      const payload = {
        title,
        slug: slug || slugify(title),
        excerpt,
        category,
        tags,
        coverImage: coverImage.trim() || null,
        content,
        status,
      };

      const res = await fetch(
        isEditing && initialArticle
          ? `/api/articles/${initialArticle.id}`
          : "/api/articles",
        {
          method: isEditing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not save article.");
        return;
      }

      const savedArticle = data.article as Article;
      if (status === "published") {
        router.push(`/articles/${savedArticle.slug}`);
      } else {
        router.push("/my-articles");
      }
      router.refresh();
    } catch {
      setError("Network error while saving your article.");
    } finally {
      setSaving(false);
    }
  };

  const readingMinutes = estimateReadingTime(content);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-12">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-zinc-900">
            {isEditing ? "Edit Article" : "Write a New Story"}
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Compose in Markdown · Estimated {readingMinutes} min read
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/my-articles"
            className="rounded-full border border-stone-200 bg-white px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-stone-50"
          >
            Cancel
          </Link>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSubmit("draft")}
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-zinc-800 transition-colors hover:bg-stone-50 disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" />
            Save Draft
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSubmit("published")}
            className="inline-flex items-center gap-1.5 rounded-full bg-zinc-900 px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-zinc-800 disabled:opacity-60"
          >
            <Send className="h-3.5 w-3.5 text-amber-300" />
            {saving ? "Saving..." : "Publish"}
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      <div className="space-y-6 rounded-3xl border border-stone-200 bg-white p-5 shadow-2xs sm:p-8">
        <div>
          <label
            htmlFor="article-title"
            className="block text-xs font-semibold uppercase tracking-wider text-zinc-500"
          >
            Title
          </label>
          <input
            id="article-title"
            type="text"
            value={title}
            onChange={(e) => handleTitleChange(e.target.value)}
            placeholder="An unforgettable headline..."
            className="mt-2 w-full border-0 border-b border-stone-200 pb-2 font-serif text-2xl font-semibold text-zinc-900 placeholder:text-zinc-300 focus:border-amber-600 focus:outline-none sm:text-3xl"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="article-slug"
              className="block text-xs font-semibold uppercase tracking-wider text-zinc-500"
            >
              URL Slug
            </label>
            <input
              id="article-slug"
              type="text"
              value={slug}
              onChange={(e) => {
                setSlugEdited(true);
                setSlug(slugify(e.target.value));
              }}
              placeholder="url-slug"
              className="mt-1.5 w-full rounded-xl border border-stone-200 bg-stone-50/50 px-3.5 py-2 font-mono text-xs text-zinc-800 focus:border-amber-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="article-category"
              className="block text-xs font-semibold uppercase tracking-wider text-zinc-500"
            >
              Category
            </label>
            <select
              id="article-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-stone-200 bg-stone-50/50 px-3.5 py-2 text-sm text-zinc-800 focus:border-amber-600 focus:bg-white focus:outline-none"
            >
              {ARTICLE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="article-tags"
              className="block text-xs font-semibold uppercase tracking-wider text-zinc-500"
            >
              Tags (comma-separated)
            </label>
            <input
              id="article-tags"
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="design, nextjs, typography"
              className="mt-1.5 w-full rounded-xl border border-stone-200 bg-stone-50/50 px-3.5 py-2 text-sm text-zinc-800 focus:border-amber-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="article-cover"
              className="block text-xs font-semibold uppercase tracking-wider text-zinc-500"
            >
              Cover Image URL (optional)
            </label>
            <input
              id="article-cover"
              type="url"
              value={coverImage}
              onChange={(e) => setCoverImage(e.target.value)}
              placeholder="https://..."
              className="mt-1.5 w-full rounded-xl border border-stone-200 bg-stone-50/50 px-3.5 py-2 text-sm text-zinc-800 focus:border-amber-600 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="article-excerpt"
            className="block text-xs font-semibold uppercase tracking-wider text-zinc-500"
          >
            Excerpt / Summary
          </label>
          <textarea
            id="article-excerpt"
            rows={2}
            value={excerpt}
            onChange={(e) => setExcerpt(e.target.value)}
            placeholder="A crisp 1-2 sentence summary for cards and SEO descriptions..."
            className="mt-1.5 w-full rounded-xl border border-stone-200 bg-stone-50/50 px-3.5 py-2 text-sm text-zinc-800 focus:border-amber-600 focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Story Content (Markdown)
            </span>
            <div className="inline-flex rounded-full border border-stone-200 bg-stone-50 p-0.5">
              <button
                type="button"
                onClick={() => setTab("write")}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium transition-colors",
                  tab === "write"
                    ? "bg-white text-zinc-900 shadow-2xs"
                    : "text-zinc-500 hover:text-zinc-800"
                )}
              >
                <PenLine className="h-3.5 w-3.5" />
                Write
              </button>
              <button
                type="button"
                onClick={() => setTab("preview")}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium transition-colors",
                  tab === "preview"
                    ? "bg-white text-zinc-900 shadow-2xs"
                    : "text-zinc-500 hover:text-zinc-800"
                )}
              >
                <Eye className="h-3.5 w-3.5" />
                Preview
              </button>
            </div>
          </div>

          {tab === "write" ? (
            <textarea
              aria-label="Article Markdown Content"
              rows={15}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={`Write your essay in Markdown...\n\n## Section Heading\n\nShare your perspective with clarity.`}
              className="w-full rounded-2xl border border-stone-200 bg-stone-50/40 p-4 font-mono text-sm leading-relaxed text-zinc-900 focus:border-amber-600 focus:bg-white focus:outline-none"
            />
          ) : (
            <div className="min-h-[340px] rounded-2xl border border-stone-200 bg-[#faf9f6] p-6">
              {content.trim() ? (
                <MarkdownRenderer content={content} />
              ) : (
                <p className="text-sm italic text-zinc-400">
                  Nothing to preview yet. Switch to Write and add Markdown text.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
