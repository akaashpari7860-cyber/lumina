import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginClient } from "@/components/LoginClient";
import { getCurrentAuthState } from "@/lib/data/auth";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to Lumina with Google to write and manage articles.",
  robots: { index: false, follow: false },
};

async function LoginContent() {
  const auth = await getCurrentAuthState();
  return (
    <LoginClient
      supabaseConfigured={auth.supabaseConfigured}
      currentUser={auth.user}
      authMode={auth.mode}
    />
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md px-4 py-20">
          <div className="h-96 animate-pulse rounded-3xl bg-stone-200" />
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
