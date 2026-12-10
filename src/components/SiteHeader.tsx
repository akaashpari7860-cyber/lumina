import { getCurrentAuthState } from "@/lib/data/auth";
import { SiteHeaderClient } from "@/components/SiteHeaderClient";

export async function SiteHeader() {
  const auth = await getCurrentAuthState();

  return (
    <SiteHeaderClient
      user={auth.user}
      mode={auth.mode}
      supabaseConfigured={auth.supabaseConfigured}
    />
  );
}

export function SiteHeaderFallback() {
  return (
    <header className="sticky top-0 z-40 border-b border-stone-200/80 bg-[#faf9f6]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-900 font-serif text-lg font-semibold text-amber-300">
            L
          </span>
          <span className="font-serif text-xl font-semibold tracking-tight text-zinc-900">
            Lumina
          </span>
        </div>
        <div className="h-8 w-28 animate-pulse rounded-full bg-stone-200" />
      </div>
    </header>
  );
}
