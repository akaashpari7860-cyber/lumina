import { NextResponse } from "next/server";
import { getCurrentAuthState } from "@/lib/data/auth";
import { deleteArticle, updateArticle } from "@/lib/data/articles";
import type { ArticleInput } from "@/lib/types";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await getCurrentAuthState();
  if (!auth.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  let body: Partial<ArticleInput>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const updates: Partial<ArticleInput> = { ...body };
  if (auth.user.role !== "admin") {
    delete updates.featured;
  }

  const { article, error } = await updateArticle(id, updates, auth.user);
  if (error || !article) {
    const status = error === "Forbidden." ? 403 : error === "Article not found." ? 404 : 400;
    return NextResponse.json({ error: error || "Update failed" }, { status });
  }

  return NextResponse.json({ article });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await getCurrentAuthState();
  if (!auth.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const { success, error } = await deleteArticle(id, auth.user);
  if (!success) {
    const status = error === "Forbidden." ? 403 : error === "Article not found." ? 404 : 400;
    return NextResponse.json({ error: error || "Delete failed" }, { status });
  }

  return NextResponse.json({ success: true });
}
