import { cookies } from "next/headers";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { DEMO_ADMIN, DEMO_AUTHOR } from "@/lib/data/mock-articles";
import type { AuthorProfile, UserRole } from "@/lib/types";

export const DEMO_COOKIE_NAME = "lumina_demo_role";

export interface AuthState {
  user: AuthorProfile | null;
  mode: "supabase" | "demo" | "unauthenticated";
  supabaseConfigured: boolean;
}

export async function getCurrentAuthState(): Promise<AuthState> {
  const supabaseConfigured = isSupabaseConfigured();

  if (supabaseConfigured) {
    try {
      const supabase = await createSupabaseServerClient();
      if (supabase) {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          return { user: null, mode: "unauthenticated", supabaseConfigured: true };
        }

        const { data: profile } = await supabase
          .from("profiles")
          .select("id, email, full_name, avatar_url, bio, role")
          .eq("id", user.id)
          .maybeSingle();

        const role: UserRole =
          profile?.role === "admin" ? "admin" : "user";

        const fullName =
          profile?.full_name ||
          (typeof user.user_metadata?.full_name === "string"
            ? user.user_metadata.full_name
            : null) ||
          (typeof user.user_metadata?.name === "string"
            ? user.user_metadata.name
            : null) ||
          user.email?.split("@")[0] ||
          "Lumina Writer";

        return {
          user: {
            id: user.id,
            email: profile?.email || user.email || "",
            fullName,
            avatarUrl:
              profile?.avatar_url ||
              (typeof user.user_metadata?.avatar_url === "string"
                ? user.user_metadata.avatar_url
                : null),
            bio: profile?.bio || null,
            role,
          },
          mode: "supabase",
          supabaseConfigured: true,
        };
      }
    } catch {
      return { user: null, mode: "unauthenticated", supabaseConfigured: true };
    }
  }

  // Mock / Demo fallback when Supabase env vars are not yet configured.
  const cookieStore = await cookies();
  const demoRole = cookieStore.get(DEMO_COOKIE_NAME)?.value;

  if (demoRole === "admin") {
    return { user: DEMO_ADMIN, mode: "demo", supabaseConfigured: false };
  }
  if (demoRole === "user" || demoRole === "author") {
    return { user: DEMO_AUTHOR, mode: "demo", supabaseConfigured: false };
  }

  return { user: null, mode: "unauthenticated", supabaseConfigured: false };
}
