import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { DEMO_COOKIE_NAME } from "@/lib/data/auth";
import { demoRoleSchema, formatZodError } from "@/lib/validation";

export async function POST(request: Request) {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }
  if (isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Demo mode is disabled when Supabase is configured." },
      { status: 403 }
    );
  }

  let rawBody: unknown = { role: null };
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = demoRoleSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: formatZodError(parsed.error) },
      { status: 400 }
    );
  }

  const { role } = parsed.data;
  const response = NextResponse.json({ ok: true, role });

  if (role === "user" || role === "admin") {
    response.cookies.set(DEMO_COOKIE_NAME, role, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
  } else {
    response.cookies.delete(DEMO_COOKIE_NAME);
  }

  return response;
}
