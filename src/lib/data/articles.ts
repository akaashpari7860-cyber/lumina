import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { INITIAL_MOCK_ARTICLES } from "@/lib/data/mock-articles";
import type {
  Article,
  ArticleInput,
  ArticleSource,
  ArticleStatus,
  AuthorProfile,
} from "@/lib/types";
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

export function toneFromCategory(category: string): Article["coverTone"] {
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

export interface SupabaseProfileJoin {
  full_name?: string | null;
  avatar_url?: string | null;
  bio?: string | null;
}

export interface SupabaseModeratorJoin {
  full_name?: string | null;
}

export interface SupabaseArticleRow {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  category: string;
  tags: string[] | null;
  cover_image: string | null;
  status: ArticleStatus;
  source?: ArticleSource | null;
  featured: boolean;
  reading_time_minutes: number | null;
  author_id: string;
  admin_note?: string | null;
  moderated_by?: string | null;
  moderated_at?: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  author?: SupabaseProfileJoin | SupabaseProfileJoin[] | null;
  moderator?: SupabaseModeratorJoin | SupabaseModeratorJoin[] | null;
  profiles?: SupabaseProfileJoin | SupabaseProfileJoin[] | null;
}

export const ARTICLE_SELECT_COLUMNS =
  "id, slug, title, excerpt, content, category, tags, cover_image, status, source, featured, reading_time_minutes, author_id, admin_note, moderated_by, moderated_at, published_at, created_at, updated_at, author:profiles!author_id(full_name, avatar_url, bio), moderator:profiles!moderated_by(full_name)";

export function mapSupabaseRow(row: SupabaseArticleRow, index = 0): Article {
  const rawAuthor = row.author ?? row.profiles;
  const profile = Array.isArray(rawAuthor) ? rawAuthor[0] : rawAuthor;
  const moderator = Array.isArray(row.moderator)
    ? row.moderator[0]
    : row.moderator;

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    content: row.content,
    category: row.category || "Design",
    tags: Array.isArray(row.tags) ? row.tags : [],
    coverImage: row.cover_image,
    coverTone:
      toneFromCategory(row.category || "Design") || TONES[index % TONES.length],
    status: row.status,
    source: row.source === "ai" ? "ai" : "human",
    featured: Boolean(row.featured),
    readingTimeMinutes:
      row.reading_time_minutes || estimateReadingTime(row.content || ""),
    authorId: row.author_id,
    authorName: profile?.full_name || "Lumina Writer",
    authorAvatar: profile?.avatar_url || null,
    authorBio: profile?.bio || null,
    adminNote: row.admin_note ?? null,
    moderatedBy: row.moderated_by ?? null,
    moderatedByName: moderator?.full_name ?? null,
    moderatedAt: row.moderated_at ?? null,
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

function toSafeDatabaseErrorMessage(
  err: { code?: string; message?: string } | null | undefined,
  fallback: string
): string {
  const msg = err?.message || "";
  if (msg.includes("Daily submission limit")) {
    return "You have reached the limit of 5 article submissions per day. You can still save drafts and submit again tomorrow.";
  }
  if (msg.includes("rejection note")) {
    return "Please provide a clear admin note when rejecting an article.";
  }
  if (err?.code === "23505") {
    return "An article with this URL slug already exists. Please choose a different slug.";
  }
  if (err?.code === "42501") {
    return "You do not have permission to perform this action.";
  }
  if (err?.code === "22023") {
    return "One or more fields exceed the allowed format or length limits.";
  }
  return fallback;
}

export async function getPublishedArticles(): Promise<Article[]> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      if (supabase) {
        const { data, error } = await supabase
          .from("articles")
          .select(ARTICLE_SELECT_COLUMNS)
          .eq("status", "published")
          .order("published_at", { ascending: false });

        if (!error && data) {
          return (data as unknown as SupabaseArticleRow[]).map((r, i) =>
            mapSupabaseRow(r, i)
          );
        }
      }
    } catch {
      // Handled below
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
          .select(ARTICLE_SELECT_COLUMNS)
          .eq("slug", slug)
          .maybeSingle();

        if (!error && data) {
          return mapSupabaseRow(data as unknown as SupabaseArticleRow);
        }
        return null;
      }
    } catch {
      return null;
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
          .select(ARTICLE_SELECT_COLUMNS)
          .eq("id", id)
          .maybeSingle();

        if (!error && data) {
          return mapSupabaseRow(data as unknown as SupabaseArticleRow);
        }
        return null;
      }
    } catch {
      return null;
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
          .select(ARTICLE_SELECT_COLUMNS)
          .eq("author_id", authorId)
          .order("updated_at", { ascending: false });

        if (!error && data) {
          return (data as unknown as SupabaseArticleRow[]).map((r, i) =>
            mapSupabaseRow(r, i)
          );
        }
        return [];
      }
    } catch {
      return [];
    }
  }

  return sortByNewest(
    getMockStore().filter((article) => article.authorId === authorId)
  );
}

export async function getAllArticlesForAdmin(
  actor: AuthorProfile
): Promise<Article[]> {
  if (actor.role !== "admin") {
    throw new Error("Forbidden: Admin access required.");
  }

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      if (supabase) {
        const { data, error } = await supabase
          .from("articles")
          .select(ARTICLE_SELECT_COLUMNS)
          .order("updated_at", { ascending: false });

        if (!error && data) {
          return (data as unknown as SupabaseArticleRow[]).map((r, i) =>
            mapSupabaseRow(r, i)
          );
        }
        return [];
      }
    } catch {
      return [];
    }
  }

  return sortByNewest(getMockStore());
}

export async function createArticle(
  input: ArticleInput,
  author: AuthorProfile
): Promise<{ article: Article | null; error?: string; statusCode?: number }> {
  const isAdmin = author.role === "admin";

  // Server-side authorization: non-admins may only create draft or pending human articles.
  const targetStatus: ArticleStatus = isAdmin
    ? input.status
    : input.status === "pending"
    ? "pending"
    : "draft";

  if (!isAdmin && (input.status === "published" || input.status === "rejected")) {
    return {
      article: null,
      error: "Only administrators can publish or reject articles.",
      statusCode: 403,
    };
  }

  const targetSource: ArticleSource =
    isAdmin && input.source === "ai" ? "ai" : "human";
  const targetFeatured = isAdmin ? Boolean(input.featured) : false;

  const baseSlug =
    slugify(input.slug || input.title) || `article-${Date.now()}`;
  const readingTime = estimateReadingTime(input.content);
  const now = new Date().toISOString();
  const publishedAt = targetStatus === "published" ? now : null;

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
          status: targetStatus,
          source: targetSource,
          featured: targetFeatured,
          reading_time_minutes: readingTime,
          author_id: author.id,
          published_at: publishedAt,
          ...(isAdmin && (targetStatus === "published" || targetStatus === "rejected")
            ? {
                moderated_by: author.id,
                moderated_at: now,
                admin_note: input.adminNote?.trim() || null,
              }
            : {}),
        });

        let { data, error } = await supabase
          .from("articles")
          .insert(insertPayload(baseSlug))
          .select(ARTICLE_SELECT_COLUMNS)
          .single();

        if (error?.code === "23505" && !input.slug) {
          const retrySlug = `${baseSlug.slice(0, 72)}-${Date.now().toString().slice(-4)}`;
          const retry = await supabase
            .from("articles")
            .insert(insertPayload(retrySlug))
            .select(ARTICLE_SELECT_COLUMNS)
            .single();
          data = retry.data;
          error = retry.error;
        }

        if (!error && data) {
          return {
            article: mapSupabaseRow(data as unknown as SupabaseArticleRow),
          };
        }
        return {
          article: null,
          error: toSafeDatabaseErrorMessage(error, "Could not create article."),
          statusCode: error?.code === "42501" ? 403 : 400,
        };
      }
    } catch {
      return {
        article: null,
        error: "Unable to save article right now. Please try again.",
        statusCode: 500,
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
    status: targetStatus,
    source: targetSource,
    featured: targetFeatured,
    readingTimeMinutes: readingTime,
    authorId: author.id,
    authorName: author.fullName,
    authorAvatar: author.avatarUrl,
    authorBio: author.bio,
    adminNote: isAdmin ? input.adminNote?.trim() || null : null,
    moderatedBy:
      isAdmin && (targetStatus === "published" || targetStatus === "rejected")
        ? author.id
        : null,
    moderatedByName:
      isAdmin && (targetStatus === "published" || targetStatus === "rejected")
        ? author.fullName
        : null,
    moderatedAt:
      isAdmin && (targetStatus === "published" || targetStatus === "rejected")
        ? now
        : null,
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
): Promise<{
  article: Article | null;
  previousSlug?: string;
  error?: string;
  statusCode?: number;
}> {
  const isAdmin = actor.role === "admin";
  const now = new Date().toISOString();

  if (!isAdmin) {
    if (updates.status === "published" || updates.status === "rejected") {
      return {
        article: null,
        error: "Only administrators can publish or reject articles.",
        statusCode: 403,
      };
    }
    if (
      updates.source !== undefined ||
      updates.featured !== undefined ||
      updates.adminNote !== undefined
    ) {
      return {
        article: null,
        error: "Only administrators can modify moderation or source fields.",
        statusCode: 403,
      };
    }
  }

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      if (supabase) {
        const { data: existingRow, error: fetchError } = await supabase
          .from("articles")
          .select(ARTICLE_SELECT_COLUMNS)
          .eq("id", id)
          .maybeSingle();

        if (fetchError) {
          return {
            article: null,
            error: "Unable to load article for update.",
            statusCode: 500,
          };
        }
        if (!existingRow) {
          return { article: null, error: "Article not found.", statusCode: 404 };
        }

        const existing = mapSupabaseRow(
          existingRow as unknown as SupabaseArticleRow
        );

        if (!isAdmin) {
          if (existing.authorId !== actor.id) {
            return { article: null, error: "Forbidden.", statusCode: 403 };
          }
          if (existing.status === "published") {
            return {
              article: null,
              error:
                "Published articles cannot be edited by authors. Contact an editor to request changes.",
              statusCode: 403,
            };
          }
        }

        const payload: Record<string, unknown> = { updated_at: now };
        if (updates.title !== undefined) payload.title = updates.title.trim();
        if (updates.slug !== undefined) {
          const nextSlug = slugify(updates.slug);
          if (nextSlug) payload.slug = nextSlug;
        }
        if (updates.excerpt !== undefined)
          payload.excerpt = updates.excerpt.trim();
        if (updates.content !== undefined) {
          payload.content = updates.content;
          payload.reading_time_minutes = estimateReadingTime(updates.content);
        }
        if (updates.category !== undefined) payload.category = updates.category;
        if (updates.tags !== undefined) payload.tags = updates.tags;
        if (updates.coverImage !== undefined) {
          payload.cover_image = updates.coverImage?.trim() || null;
        }
        if (updates.status !== undefined) {
          payload.status = updates.status;
          if (isAdmin) {
            if (updates.status === "published") {
              payload.published_at = existing.publishedAt || now;
              payload.moderated_by = actor.id;
              payload.moderated_at = now;
            } else if (updates.status === "rejected") {
              payload.published_at = null;
              payload.moderated_by = actor.id;
              payload.moderated_at = now;
            } else if (existing.status === "published") {
              payload.published_at = null;
              payload.moderated_by = actor.id;
              payload.moderated_at = now;
            }
          }
        }
        if (isAdmin) {
          if (updates.featured !== undefined) payload.featured = updates.featured;
          if (updates.source !== undefined) payload.source = updates.source;
          if (updates.adminNote !== undefined) {
            payload.admin_note = updates.adminNote?.trim() || null;
          }
        }

        const { data, error } = await supabase
          .from("articles")
          .update(payload)
          .eq("id", id)
          .select(ARTICLE_SELECT_COLUMNS)
          .single();

        if (!error && data) {
          return {
            article: mapSupabaseRow(data as unknown as SupabaseArticleRow),
            previousSlug: existing.slug,
          };
        }
        return {
          article: null,
          error: toSafeDatabaseErrorMessage(error, "Could not update article."),
          statusCode: error?.code === "42501" ? 403 : 400,
        };
      }
    } catch {
      return {
        article: null,
        error: "Unable to update article right now. Please try again.",
        statusCode: 500,
      };
    }
  }

  const store = getMockStore();
  const idx = store.findIndex((item) => item.id === id);
  if (idx === -1) {
    return { article: null, error: "Article not found.", statusCode: 404 };
  }

  const existing = store[idx];
  if (!isAdmin) {
    if (existing.authorId !== actor.id) {
      return { article: null, error: "Forbidden.", statusCode: 403 };
    }
    if (existing.status === "published") {
      return {
        article: null,
        error: "Published articles cannot be edited by authors.",
        statusCode: 403,
      };
    }
  }

  const nextStatus = updates.status ?? existing.status;
  if (isAdmin && nextStatus === "rejected") {
    const note =
      updates.adminNote !== undefined ? updates.adminNote : existing.adminNote;
    if (!note?.trim()) {
      return {
        article: null,
        error: "A rejection note is required when rejecting an article.",
        statusCode: 400,
      };
    }
  }

  const nextContent = updates.content ?? existing.content;
  const nextCategory = updates.category ?? existing.category;
  const moderatedNow =
    isAdmin &&
    updates.status !== undefined &&
    updates.status !== existing.status &&
    (nextStatus === "published" ||
      nextStatus === "rejected" ||
      existing.status === "published");

  const updated: Article = {
    ...existing,
    title: updates.title !== undefined ? updates.title.trim() : existing.title,
    slug:
      updates.slug !== undefined
        ? slugify(updates.slug) || existing.slug
        : existing.slug,
    excerpt:
      updates.excerpt !== undefined ? updates.excerpt.trim() : existing.excerpt,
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
    source:
      isAdmin && updates.source !== undefined ? updates.source : existing.source,
    featured:
      isAdmin && updates.featured !== undefined
        ? updates.featured
        : existing.featured,
    adminNote:
      isAdmin && updates.adminNote !== undefined
        ? updates.adminNote?.trim() || null
        : existing.adminNote,
    moderatedBy: moderatedNow ? actor.id : existing.moderatedBy,
    moderatedByName: moderatedNow ? actor.fullName : existing.moderatedByName,
    moderatedAt: moderatedNow ? now : existing.moderatedAt,
    readingTimeMinutes: estimateReadingTime(nextContent),
    publishedAt:
      nextStatus === "published" ? existing.publishedAt || now : null,
    updatedAt: now,
  };

  store[idx] = updated;
  return { article: updated, previousSlug: existing.slug };
}

export async function deleteArticle(
  id: string,
  actor: AuthorProfile
): Promise<{
  success: boolean;
  deletedSlug?: string;
  wasPublished?: boolean;
  error?: string;
  statusCode?: number;
}> {
  const isAdmin = actor.role === "admin";

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      if (supabase) {
        const { data: existingRow } = await supabase
          .from("articles")
          .select("id, slug, status, author_id")
          .eq("id", id)
          .maybeSingle();

        if (!existingRow) {
          return {
            success: false,
            error: "Article not found.",
            statusCode: 404,
          };
        }
        if (!isAdmin) {
          if (existingRow.author_id !== actor.id) {
            return { success: false, error: "Forbidden.", statusCode: 403 };
          }
          if (existingRow.status === "published") {
            return {
              success: false,
              error: "Published articles can only be deleted by administrators.",
              statusCode: 403,
            };
          }
        }

        const { error } = await supabase.from("articles").delete().eq("id", id);
        if (!error) {
          return {
            success: true,
            deletedSlug: existingRow.slug,
            wasPublished: existingRow.status === "published",
          };
        }
        return {
          success: false,
          error: toSafeDatabaseErrorMessage(error, "Could not delete article."),
          statusCode: error.code === "42501" ? 403 : 400,
        };
      }
    } catch {
      return {
        success: false,
        error: "Unable to delete article right now. Please try again.",
        statusCode: 500,
      };
    }
  }

  const store = getMockStore();
  const idx = store.findIndex((item) => item.id === id);
  if (idx === -1) {
    return { success: false, error: "Article not found.", statusCode: 404 };
  }
  const target = store[idx];
  if (!isAdmin) {
    if (target.authorId !== actor.id) {
      return { success: false, error: "Forbidden.", statusCode: 403 };
    }
    if (target.status === "published") {
      return {
        success: false,
        error: "Published articles can only be deleted by administrators.",
        statusCode: 403,
      };
    }
  }

  store.splice(idx, 1);
  return {
    success: true,
    deletedSlug: target.slug,
    wasPublished: target.status === "published",
  };
}
