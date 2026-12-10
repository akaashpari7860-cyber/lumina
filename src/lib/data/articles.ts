import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { INITIAL_MOCK_ARTICLES } from "@/lib/data/mock-articles";
import type { Article, ArticleInput, AuthorProfile } from "@/lib/types";
import { estimateReadingTime, slugify } from "@/lib/utils";

declare global {
  var __luminaMockArticles: Article[] | undefined;
}

function getMockStore(): Article[] {
  if (!globalThis.__luminaMockArticles) {
    globalThis.__luminaMockArticles = INITIAL_MOCK_ARTICLES.map((item) => ({
      ...item,
      tags: [...item.tags],
    }));
  }
  return globalThis.__luminaMockArticles;
}

const TONES: Article["coverTone"][] = [
  "amber",
  "indigo",
  "emerald",
  "rose",
  "slate",
];

function toneFromCategory(category: string): Article["coverTone"] {
  switch (category) {
    case "Design":
      return "amber";
    case "Engineering":
      return "indigo";
    case "Architecture":
      return "emerald";
    case "Culture":
      return "rose";
    default:
      return "slate";
  }
}

interface SupabaseArticleRow {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  category: string;
  tags: string[] | null;
  cover_image: string | null;
  status: "draft" | "published";
  featured: boolean;
  reading_time_minutes: number | null;
  author_id: string;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  profiles?:
    | {
        full_name?: string | null;
        avatar_url?: string | null;
        bio?: string | null;
      }
    | Array<{
        full_name?: string | null;
        avatar_url?: string | null;
        bio?: string | null;
      }>
    | null;
}

function mapSupabaseRow(row: SupabaseArticleRow, index = 0): Article {
  const profile = Array.isArray(row.profiles)
    ? row.profiles[0]
    : row.profiles;

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    content: row.content,
    category: row.category || "Design",
    tags: Array.isArray(row.tags) ? row.tags : [],
    coverImage: row.cover_image,
    coverTone: toneFromCategory(row.category || "Design") || TONES[index % TONES.length],
    status: row.status,
    featured: Boolean(row.featured),
    readingTimeMinutes:
      row.reading_time_minutes || estimateReadingTime(row.content || ""),
    authorId: row.author_id,
    authorName: profile?.full_name || "Lumina Writer",
    authorAvatar: profile?.avatar_url || null,
    authorBio: profile?.bio || null,
    publishedAt: row.published_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function sortByNewest(articles: Article[]): Article[] {
  return [...articles].sort((a, b) => {
    const aTime = new Date(a.publishedAt || a.updatedAt).getTime();
    const bTime = new Date(b.publishedAt || b.updatedAt).getTime();
    return bTime - aTime;
  });
}

export async function getPublishedArticles(): Promise<Article[]> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      if (supabase) {
        const { data, error } = await supabase
          .from("articles")
          .select("*, profiles(full_name, avatar_url, bio)")
          .eq("status", "published")
          .order("published_at", { ascending: false });

        if (!error && data) {
          return (data as SupabaseArticleRow[]).map((r, i) => mapSupabaseRow(r, i));
        }
      }
    } catch {
      // Fall back to mock articles if Supabase schema is not provisioned yet.
    }
  }

  return sortByNewest(
    getMockStore().filter((article) => article.status === "published")
  );
}

export async function getArticleBySlug(slug: string): Promise<Article | null> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      if (supabase) {
        const { data, error } = await supabase
          .from("articles")
          .select("*, profiles(full_name, avatar_url, bio)")
          .eq("slug", slug)
          .maybeSingle();

        if (!error && data) {
          return mapSupabaseRow(data as SupabaseArticleRow);
        }
      }
    } catch {
      // Fall back to mock store.
    }
  }

  return getMockStore().find((article) => article.slug === slug) || null;
}

export async function getArticleById(id: string): Promise<Article | null> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      if (supabase) {
        const { data, error } = await supabase
          .from("articles")
          .select("*, profiles(full_name, avatar_url, bio)")
          .eq("id", id)
          .maybeSingle();

        if (!error && data) {
          return mapSupabaseRow(data as SupabaseArticleRow);
        }
      }
    } catch {
      // Fall back to mock store.
    }
  }

  return getMockStore().find((article) => article.id === id) || null;
}

export async function getArticlesByAuthor(authorId: string): Promise<Article[]> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      if (supabase) {
        const { data, error } = await supabase
          .from("articles")
          .select("*, profiles(full_name, avatar_url, bio)")
          .eq("author_id", authorId)
          .order("updated_at", { ascending: false });

        if (!error && data) {
          return (data as SupabaseArticleRow[]).map((r, i) => mapSupabaseRow(r, i));
        }
      }
    } catch {
      // Fall back to mock store.
    }
  }

  return sortByNewest(
    getMockStore().filter((article) => article.authorId === authorId)
  );
}

export async function getAllArticlesForAdmin(): Promise<Article[]> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      if (supabase) {
        const { data, error } = await supabase
          .from("articles")
          .select("*, profiles(full_name, avatar_url, bio)")
          .order("updated_at", { ascending: false });

        if (!error && data) {
          return (data as SupabaseArticleRow[]).map((r, i) => mapSupabaseRow(r, i));
        }
      }
    } catch {
      // Fall back to mock store.
    }
  }

  return sortByNewest(getMockStore());
}

export async function createArticle(
  input: ArticleInput,
  author: AuthorProfile
): Promise<{ article: Article | null; error?: string }> {
  const baseSlug = slugify(input.slug || input.title) || `article-${Date.now()}`;
  const readingTime = estimateReadingTime(input.content);
  const now = new Date().toISOString();
  const publishedAt = input.status === "published" ? now : null;

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      if (supabase) {
        await supabase.from("profiles").upsert(
          {
            id: author.id,
            email: author.email || null,
            full_name: author.fullName,
            avatar_url: author.avatarUrl,
          },
          { onConflict: "id", ignoreDuplicates: true }
        );

        const insertPayload = (slugValue: string) => ({
          slug: slugValue,
          title: input.title.trim(),
          excerpt: input.excerpt.trim(),
          content: input.content,
          category: input.category || "Design",
          tags: input.tags,
          cover_image: input.coverImage || null,
          status: input.status,
          featured: Boolean(input.featured),
          reading_time_minutes: readingTime,
          author_id: author.id,
          published_at: publishedAt,
        });

        let { data, error } = await supabase
          .from("articles")
          .insert(insertPayload(baseSlug))
          .select("*, profiles(full_name, avatar_url, bio)")
          .single();

        if (error?.code === "23505") {
          const retrySlug = `${baseSlug}-${Date.now().toString().slice(-4)}`;
          const retry = await supabase
            .from("articles")
            .insert(insertPayload(retrySlug))
            .select("*, profiles(full_name, avatar_url, bio)")
            .single();
          data = retry.data;
          error = retry.error;
        }

        if (!error && data) {
          return { article: mapSupabaseRow(data as SupabaseArticleRow) };
        }
        if (error && error.code !== "PGRST205" && error.code !== "42P01") {
          return { article: null, error: error.message };
        }
      }
    } catch (err) {
      return {
        article: null,
        error: err instanceof Error ? err.message : "Failed to save article.",
      };
    }
  }

  const store = getMockStore();
  let uniqueSlug = baseSlug;
  let counter = 2;
  while (store.some((item) => item.slug === uniqueSlug)) {
    uniqueSlug = `${baseSlug}-${counter++}`;
  }

  const created: Article = {
    id: `art-${Date.now()}`,
    slug: uniqueSlug,
    title: input.title.trim(),
    excerpt: input.excerpt.trim(),
    content: input.content,
    category: input.category || "Design",
    tags: input.tags,
    coverImage: input.coverImage?.trim() || null,
    coverTone: input.coverTone || toneFromCategory(input.category),
    status: input.status,
    featured: Boolean(input.featured),
    readingTimeMinutes: readingTime,
    authorId: author.id,
    authorName: author.fullName,
    authorAvatar: author.avatarUrl,
    authorBio: author.bio,
    publishedAt,
    createdAt: now,
    updatedAt: now,
  };

  store.unshift(created);
  return { article: created };
}

export async function updateArticle(
  id: string,
  updates: Partial<ArticleInput>,
  actor: AuthorProfile
): Promise<{ article: Article | null; error?: string }> {
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      if (supabase) {
        const payload: Record<string, unknown> = { updated_at: now };
        if (updates.title !== undefined) payload.title = updates.title.trim();
        if (updates.slug !== undefined) payload.slug = slugify(updates.slug);
        if (updates.excerpt !== undefined) payload.excerpt = updates.excerpt.trim();
        if (updates.content !== undefined) {
          payload.content = updates.content;
          payload.reading_time_minutes = estimateReadingTime(updates.content);
        }
        if (updates.category !== undefined) payload.category = updates.category;
        if (updates.tags !== undefined) payload.tags = updates.tags;
        if (updates.coverImage !== undefined) {
          payload.cover_image = updates.coverImage?.trim() || null;
        }
        if (updates.featured !== undefined) payload.featured = updates.featured;
        if (updates.status !== undefined) {
          payload.status = updates.status;
          payload.published_at = updates.status === "published" ? now : null;
        }

        const { data, error } = await supabase
          .from("articles")
          .update(payload)
          .eq("id", id)
          .select("*, profiles(full_name, avatar_url, bio)")
          .single();

        if (!error && data) {
          return { article: mapSupabaseRow(data as SupabaseArticleRow) };
        }
        if (error) {
          return { article: null, error: error.message };
        }
      }
    } catch (err) {
      return {
        article: null,
        error: err instanceof Error ? err.message : "Failed to update article.",
      };
    }
  }

  const store = getMockStore();
  const idx = store.findIndex((item) => item.id === id);
  if (idx === -1) {
    return { article: null, error: "Article not found." };
  }

  const existing = store[idx];
  if (existing.authorId !== actor.id && actor.role !== "admin") {
    return { article: null, error: "Forbidden." };
  }

  const nextStatus = updates.status ?? existing.status;
  const nextContent = updates.content ?? existing.content;
  const nextCategory = updates.category ?? existing.category;

  const updated: Article = {
    ...existing,
    title: updates.title !== undefined ? updates.title.trim() : existing.title,
    slug: updates.slug !== undefined ? slugify(updates.slug) || existing.slug : existing.slug,
    excerpt: updates.excerpt !== undefined ? updates.excerpt.trim() : existing.excerpt,
    content: nextContent,
    category: nextCategory,
    tags: updates.tags ?? existing.tags,
    coverImage:
      updates.coverImage !== undefined
        ? updates.coverImage?.trim() || null
        : existing.coverImage,
    coverTone:
      updates.coverTone ||
      (updates.category ? toneFromCategory(nextCategory) : existing.coverTone),
    status: nextStatus,
    featured:
      updates.featured !== undefined ? updates.featured : existing.featured,
    readingTimeMinutes: estimateReadingTime(nextContent),
    publishedAt:
      nextStatus === "published"
        ? existing.publishedAt || now
        : null,
    updatedAt: now,
  };

  store[idx] = updated;
  return { article: updated };
}

export async function deleteArticle(
  id: string,
  actor: AuthorProfile
): Promise<{ success: boolean; error?: string }> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      if (supabase) {
        const { error } = await supabase.from("articles").delete().eq("id", id);
        if (!error) return { success: true };
        return { success: false, error: error.message };
      }
    } catch (err) {
      return {
        success: false,
        error: err instanceof Error ? err.message : "Failed to delete article.",
      };
    }
  }

  const store = getMockStore();
  const idx = store.findIndex((item) => item.id === id);
  if (idx === -1) {
    return { success: false, error: "Article not found." };
  }
  if (store[idx].authorId !== actor.id && actor.role !== "admin") {
    return { success: false, error: "Forbidden." };
  }

  store.splice(idx, 1);
  return { success: true };
}
