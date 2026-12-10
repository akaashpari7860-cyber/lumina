import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { DEMO_COOKIE_NAME } from "@/lib/data/auth";

export async function POST(request: Request) {
  if (isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Demo mode is disabled when Supabase is configured." },
      { status: 403 }
    );
  }

  let role: string | null = null;
  try {
    const body = await request.json();
    role = typeof body.role === "string" ? body.role : null;
  } catch {
    role = null;
  }

  const response = NextResponse.json({ ok: true, role });

  if (role === "author" || role === "admin") {
    response.cookies.set(DEMO_COOKIE_NAME, role, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
  } else {
    response.cookies.delete(DEMO_COOKIE_NAME);
  }

  return response;
}
