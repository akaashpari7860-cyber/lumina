import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { getCurrentAuthState } from "@/lib/data/auth";
import {
  createArticle,
  getAllArticlesForAdmin,
  getArticlesByAuthor,
  getPublishedArticles,
} from "@/lib/data/articles";
import {
  articleCreateSchema,
  formatZodError,
} from "@/lib/validation";

function revalidatePublicRoutes(slug?: string) {
  revalidateTag("articles", "max");
  revalidatePath("/");
  revalidatePath("/sitemap.xml");
  revalidatePath("/rss.xml");
  if (slug) {
    revalidateTag(`article:${slug}`, "max");
    revalidatePath(`/articles/${slug}`);
  }
}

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
    const articles = await getAllArticlesForAdmin(auth.user);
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

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = articleCreateSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: formatZodError(parsed.error),
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const isAdmin = auth.user.role === "admin";

  if (!isAdmin && (data.status === "published" || data.status === "rejected")) {
    return NextResponse.json(
      { error: "Only administrators can publish or reject articles." },
      { status: 403 }
    );
  }

  const autoExcerpt =
    data.excerpt.trim() ||
    data.content
      .replace(/[#>*_`[\]()!]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 160);

  const { article, error, statusCode } = await createArticle(
    {
      title: data.title,
      slug: data.slug,
      excerpt: autoExcerpt,
      content: data.content,
      category: data.category,
      tags: data.tags,
      coverImage: data.coverImage ?? null,
      status: isAdmin
        ? data.status
        : data.status === "pending"
        ? "pending"
        : "draft",
      source: isAdmin ? data.source : "human",
      featured: isAdmin ? Boolean(data.featured) : false,
      adminNote: isAdmin ? data.adminNote ?? null : null,
    },
    auth.user
  );

  if (error || !article) {
    return NextResponse.json(
      { error: error || "Could not create article." },
      { status: statusCode || 400 }
    );
  }

  if (article.status === "published") {
    revalidatePublicRoutes(article.slug);
  }

  return NextResponse.json({ article }, { status: 201 });
}
