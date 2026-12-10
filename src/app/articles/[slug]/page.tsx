import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, Calendar, Clock, Tag } from "lucide-react";
import { ArticleCover } from "@/components/ArticleCover";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";
import { ShareButton } from "@/components/ShareButton";
import { getArticleBySlug, getPublishedArticles } from "@/lib/data/articles";
import { getCurrentAuthState } from "@/lib/data/auth";
import { getSiteUrl } from "@/lib/supabase/config";
import { formatDate, getInitials } from "@/lib/utils";

interface ArticlePageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ArticlePageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);

  if (!article || article.status !== "published") {
    return {
      title: "Article Not Found",
    };
  }

  const siteUrl = getSiteUrl();
  const articleUrl = `${siteUrl}/articles/${article.slug}`;

  return {
    title: article.title,
    description: article.excerpt,
    authors: [{ name: article.authorName }],
    keywords: article.tags,
    alternates: {
      canonical: `/articles/${article.slug}`,
    },
    openGraph: {
      type: "article",
      url: articleUrl,
      title: article.title,
      description: article.excerpt,
      publishedTime: article.publishedAt || article.createdAt,
      modifiedTime: article.updatedAt,
      authors: [article.authorName],
      tags: article.tags,
    },
    twitter: {
      card: "summary_large_image",
      title: article.title,
      description: article.excerpt,
    },
  };
}

async function ArticleContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [article, auth, allPublished] = await Promise.all([
    getArticleBySlug(slug),
    getCurrentAuthState(),
    getPublishedArticles(),
  ]);

  if (!article) {
    notFound();
  }

  const canPreviewDraft =
    article.status === "published" ||
    (auth.user &&
      (auth.user.id === article.authorId || auth.user.role === "admin"));

  if (!canPreviewDraft) {
    notFound();
  }

  const relatedArticles = allPublished
    .filter((item) => item.id !== article.id)
    .slice(0, 3);

  const siteUrl = getSiteUrl();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.excerpt,
    datePublished: article.publishedAt || article.createdAt,
    dateModified: article.updatedAt,
    author: {
      "@type": "Person",
      name: article.authorName,
    },
    publisher: {
      "@type": "Organization",
      name: "Lumina",
    },
    mainEntityOfPage: `${siteUrl}/articles/${article.slug}`,
  };

  return (
    <article className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="mb-8 flex items-center justify-between gap-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-600 transition-colors hover:text-zinc-900"
        >
          <ArrowLeft className="h-4 w-4" />
          All articles
        </Link>
        <ShareButton title={article.title} />
      </div>

      {article.status === "draft" && (
        <div className="mb-6 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          This article is currently a <strong>draft</strong> and is only visible
          to you and administrators.{" "}
          <Link href={`/write?id=${article.id}`} className="underline">
            Edit draft
          </Link>
        </div>
      )}

      <header className="space-y-5">
        <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-zinc-500">
          <span className="rounded-full bg-stone-200/70 px-3 py-1 text-zinc-800">
            {article.category}
          </span>
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5" />
            {formatDate(article.publishedAt || article.updatedAt)}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            {article.readingTimeMinutes} min read
          </span>
        </div>

        <h1 className="font-serif text-3xl font-semibold tracking-tight text-zinc-900 sm:text-5xl sm:leading-[1.12]">
          {article.title}
        </h1>

        <p className="text-lg leading-relaxed text-zinc-600 sm:text-xl">
          {article.excerpt}
        </p>

        <div className="flex items-center gap-3 pt-2">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-zinc-900 text-xs font-semibold text-amber-200">
            {getInitials(article.authorName)}
          </span>
          <div>
            <p className="text-sm font-semibold text-zinc-900">
              {article.authorName}
            </p>
            {article.authorBio && (
              <p className="text-xs text-zinc-500">{article.authorBio}</p>
            )}
          </div>
        </div>
      </header>

      <ArticleCover article={article} className="my-9 h-60 w-full sm:h-80" />

      <div className="mx-auto max-w-3xl">
        <MarkdownRenderer content={article.content} />

        {article.tags.length > 0 && (
          <div className="mt-12 flex flex-wrap items-center gap-2 border-t border-stone-200 pt-6">
            <Tag className="h-4 w-4 text-zinc-400" />
            {article.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-stone-200 bg-white px-3 py-1 text-xs font-medium text-zinc-600"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}
      </div>

      {relatedArticles.length > 0 && (
        <section className="mt-16 border-t border-stone-200 pt-10">
          <h2 className="font-serif text-2xl font-semibold text-zinc-900">
            More from Lumina
          </h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-3">
            {relatedArticles.map((related) => (
              <Link
                key={related.id}
                href={`/articles/${related.slug}`}
                className="group rounded-2xl border border-stone-200 bg-white p-4 transition-all hover:border-stone-300 hover:shadow-sm"
              >
                <span className="text-xs font-medium text-amber-800">
                  {related.category}
                </span>
                <h3 className="mt-1.5 font-serif text-lg font-semibold text-zinc-900 group-hover:text-amber-800">
                  {related.title}
                </h3>
                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-zinc-600">
                  {related.excerpt}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </article>
  );
}

export default function ArticlePage({ params }: ArticlePageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
          <div className="h-10 w-3/4 animate-pulse rounded-lg bg-stone-200" />
          <div className="mt-6 h-72 animate-pulse rounded-2xl bg-stone-200" />
        </div>
      }
    >
      <ArticleContent params={params} />
    </Suspense>
  );
}
