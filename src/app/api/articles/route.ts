import { NextResponse } from "next/server";
import { getCurrentAuthState } from "@/lib/data/auth";
import {
  createArticle,
  getAllArticlesForAdmin,
  getArticlesByAuthor,
  getPublishedArticles,
} from "@/lib/data/articles";
import type { ArticleInput } from "@/lib/types";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const scope = searchParams.get("scope") || "published";

  if (scope === "mine") {
    const auth = await getCurrentAuthState();
    if (!auth.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const articles = await getArticlesByAuthor(auth.user.id);
    return NextResponse.json({ articles });
  }

  if (scope === "admin") {
    const auth = await getCurrentAuthState();
    if (!auth.user || auth.user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const articles = await getAllArticlesForAdmin();
    return NextResponse.json({ articles });
  }

  const articles = await getPublishedArticles();
  return NextResponse.json({ articles });
}

export async function POST(request: Request) {
  const auth = await getCurrentAuthState();
  if (!auth.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: Partial<ArticleInput>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body.title?.trim() || !body.content?.trim()) {
    return NextResponse.json(
      { error: "Title and content are required." },
      { status: 400 }
    );
  }

  const input: ArticleInput = {
    title: body.title,
    slug: body.slug,
    excerpt:
      body.excerpt?.trim() ||
      body.content.replace(/[#>*_`[\]]/g, "").trim().slice(0, 160),
    content: body.content,
    category: body.category || "Design",
    tags: Array.isArray(body.tags) ? body.tags : [],
    coverImage: body.coverImage || null,
    status: body.status === "published" ? "published" : "draft",
    featured: auth.user.role === "admin" ? Boolean(body.featured) : false,
  };

  const { article, error } = await createArticle(input, auth.user);
  if (error || !article) {
    return NextResponse.json(
      { error: error || "Could not create article" },
      { status: 400 }
    );
  }

  return NextResponse.json({ article }, { status: 201 });
}
