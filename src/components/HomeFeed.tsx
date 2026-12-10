"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Clock, Search, Sparkles } from "lucide-react";
import { ArticleCover } from "@/components/ArticleCover";
import type { Article } from "@/lib/types";
import { cn, formatDate, getInitials } from "@/lib/utils";

interface HomeFeedProps {
  articles: Article[];
}

export function HomeFeed({ articles }: HomeFeedProps) {
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  const categories = useMemo(() => {
    const unique = Array.from(new Set(articles.map((a) => a.category)));
    return ["All", ...unique];
  }, [articles]);

  const featuredArticle = useMemo(() => {
    return articles.find((a) => a.featured) || articles[0] || null;
  }, [articles]);

  const filteredArticles = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return articles.filter((article) => {
      const matchesCategory =
        selectedCategory === "All" || article.category === selectedCategory;
      if (!matchesCategory) return false;
      if (!normalizedQuery) return true;
      return (
        article.title.toLowerCase().includes(normalizedQuery) ||
        article.excerpt.toLowerCase().includes(normalizedQuery) ||
        article.authorName.toLowerCase().includes(normalizedQuery) ||
        article.tags.some((tag) => tag.toLowerCase().includes(normalizedQuery))
      );
    });
  }, [articles, query, selectedCategory]);

  const showFeaturedBanner =
    Boolean(featuredArticle) && selectedCategory === "All" && !query.trim();

  const gridArticles = showFeaturedBanner
    ? filteredArticles.filter((a) => a.id !== featuredArticle?.id)
    : filteredArticles;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      {/* Editorial Hero */}
      <section className="mb-12 max-w-3xl">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-900">
          <Sparkles className="h-3.5 w-3.5 text-amber-700" />
          Independent Journal
        </div>
        <h1 className="font-serif text-4xl font-semibold tracking-tight text-zinc-900 sm:text-5xl">
          Illuminating ideas on software, design, and deliberate craft.
        </h1>
        <p className="mt-4 text-base leading-relaxed text-zinc-600 sm:text-lg">
          Long-form essays and practical notes written by builders who care about
          clarity, speed, and enduring architecture.
        </p>
      </section>

      {/* Featured Article */}
      {showFeaturedBanner && featuredArticle && (
        <section className="mb-14">
          <Link
            href={`/articles/${featuredArticle.slug}`}
            className="group grid gap-6 overflow-hidden rounded-3xl border border-stone-200 bg-white p-5 shadow-xs transition-all hover:border-stone-300 hover:shadow-md md:grid-cols-12 md:p-7"
          >
            <div className="md:col-span-5">
              <ArticleCover
                article={featuredArticle}
                className="h-56 w-full md:h-full md:min-h-[260px]"
              />
            </div>
            <div className="flex flex-col justify-between md:col-span-7 md:py-2">
              <div>
                <div className="flex flex-wrap items-center gap-2.5 text-xs font-medium text-zinc-500">
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-amber-900">
                    Featured
                  </span>
                  <span>{featuredArticle.category}</span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {featuredArticle.readingTimeMinutes} min read
                  </span>
                </div>
                <h2 className="mt-3 font-serif text-2xl font-semibold tracking-tight text-zinc-900 transition-colors group-hover:text-amber-800 sm:text-3xl">
                  {featuredArticle.title}
                </h2>
                <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-zinc-600 sm:text-base">
                  {featuredArticle.excerpt}
                </p>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-stone-100 pt-4">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-zinc-900 text-xs font-semibold text-amber-200">
                    {getInitials(featuredArticle.authorName)}
                  </span>
                  <div>
                    <p className="text-sm font-medium text-zinc-900">
                      {featuredArticle.authorName}
                    </p>
                    <p className="text-xs text-zinc-500">
                      {formatDate(featuredArticle.publishedAt)}
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-sm font-medium text-amber-800 transition-transform group-hover:translate-x-1">
                  Read story
                  <ArrowRight className="h-4 w-4" />
                </span>
              </div>
            </div>
          </Link>
        </section>
      )}

      {/* Search & Category Filter */}
      <section className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setSelectedCategory(category)}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors sm:text-sm",
                selectedCategory === category
                  ? "bg-zinc-900 text-white"
                  : "border border-stone-200 bg-white text-zinc-600 hover:border-stone-300 hover:text-zinc-900"
              )}
            >
              {category}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search articles or tags..."
            aria-label="Search articles"
            className="w-full rounded-full border border-stone-200 bg-white py-2 pl-9 pr-4 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-amber-600 focus:outline-none"
          />
        </div>
      </section>

      {/* Articles Grid */}
      {gridArticles.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-14 text-center">
          <p className="font-serif text-xl font-medium text-zinc-900">
            No matching articles found
          </p>
          <p className="mt-2 text-sm text-zinc-500">
            Try clearing your search query or selecting another category.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {gridArticles.map((article) => (
            <Link
              key={article.id}
              href={`/articles/${article.slug}`}
              className="group flex flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white p-4 shadow-xs transition-all hover:border-stone-300 hover:shadow-md"
            >
              <ArticleCover article={article} className="h-44 w-full" />
              <div className="mt-4 flex flex-1 flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 text-xs text-zinc-500">
                    <span>{formatDate(article.publishedAt)}</span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {article.readingTimeMinutes} min
                    </span>
                  </div>
                  <h3 className="mt-2 font-serif text-xl font-semibold leading-snug text-zinc-900 transition-colors group-hover:text-amber-800">
                    {article.title}
                  </h3>
                  <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-zinc-600">
                    {article.excerpt}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-stone-100 pt-3">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-stone-100 text-[11px] font-semibold text-zinc-700">
                      {getInitials(article.authorName)}
                    </span>
                    <span className="text-xs font-medium text-zinc-700">
                      {article.authorName}
                    </span>
                  </div>
                  <span className="text-xs font-medium text-amber-800 group-hover:underline">
                    Read →
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
