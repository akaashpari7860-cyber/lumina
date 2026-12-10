import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { getCurrentAuthState } from "@/lib/data/auth";
import { deleteArticle, updateArticle } from "@/lib/data/articles";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  articleUpdateSchema,
  formatZodError,
  uuidSchema,
} from "@/lib/validation";

interface RouteContext {
  params: Promise<{ id: string }>;
}

function revalidatePublicRoutes(slugs: Array<string | undefined>) {
  revalidateTag("articles", "max");
  revalidatePath("/");
  revalidatePath("/sitemap.xml");
  revalidatePath("/rss.xml");
  for (const slug of slugs) {
    if (slug) {
      revalidateTag(`article:${slug}`, "max");
      revalidatePath(`/articles/${slug}`);
    }
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await getCurrentAuthState();
  if (!auth.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (isSupabaseConfigured() && !uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid article ID." }, { status: 400 });
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = articleUpdateSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: formatZodError(parsed.error),
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const updates = parsed.data;
  const isAdmin = auth.user.role === "admin";

  if (!isAdmin) {
    if (updates.status === "published" || updates.status === "rejected") {
      return NextResponse.json(
        { error: "Only administrators can publish or reject articles." },
        { status: 403 }
      );
    }
    if (
      updates.featured !== undefined ||
      updates.source !== undefined ||
      updates.adminNote !== undefined
    ) {
      return NextResponse.json(
        { error: "Only administrators can modify moderation or source fields." },
        { status: 403 }
      );
    }
  }

  const { article, previousSlug, error, statusCode } = await updateArticle(
    id,
    updates,
    auth.user
  );

  if (error || !article) {
    return NextResponse.json(
      { error: error || "Update failed." },
      { status: statusCode || 400 }
    );
  }

  revalidatePublicRoutes([article.slug, previousSlug]);

  return NextResponse.json({ article });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await getCurrentAuthState();
  if (!auth.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (isSupabaseConfigured() && !uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid article ID." }, { status: 400 });
  }

  const { success, deletedSlug, wasPublished, error, statusCode } =
    await deleteArticle(id, auth.user);

  if (!success) {
    return NextResponse.json(
      { error: error || "Delete failed." },
      { status: statusCode || 400 }
    );
  }

  if (wasPublished) {
    revalidatePublicRoutes([deletedSlug]);
  }

  return NextResponse.json({ success: true });
}
