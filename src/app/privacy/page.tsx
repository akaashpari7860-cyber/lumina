import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How Lumina handles authentication cookies, Google Sign-In data, and reader privacy.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <p className="text-xs font-semibold uppercase tracking-widest text-amber-800">
        Legal &amp; Trust
      </p>
      <h1 className="mt-3 font-serif text-4xl font-semibold tracking-tight text-zinc-900">
        Privacy Policy
      </h1>
      <p className="mt-2 text-sm text-zinc-500">
        Last updated: December 10, 2026
      </p>

      <div className="lumina-prose mt-8">
        <p>
          Lumina is designed to respect your attention and personal data.
          Reading published articles on Lumina does not require an account, and
          we do not sell or rent reader information to third parties.
        </p>

        <h2>1. Authentication &amp; Google Sign-In</h2>
        <p>
          Writers and editors may sign in using Google OAuth powered by
          Supabase Authentication. When you sign in, we receive your basic
          profile details (such as your name, email address, and profile avatar)
          solely to attribute articles you author and secure access to{" "}
          <code>/write</code>, <code>/my-articles</code>, and{" "}
          <code>/admin</code>.
        </p>

        <h2>2. Cookies</h2>
        <p>
          Lumina uses essential, HTTP-only session cookies to keep you signed
          in across page loads. We do not deploy third-party advertising cookies.
        </p>

        <h2>3. Published Content</h2>
        <p>
          Articles you explicitly publish become publicly accessible on Lumina,
          in our RSS feed (<code>/rss.xml</code>), and in our XML sitemap (
          <code>/sitemap.xml</code>). Draft articles remain private to you and
          site administrators.
        </p>

        <h2>4. Contact &amp; Data Requests</h2>
        <p>
          If you would like to update or remove your author account or ask a
          privacy question, please reach out via our{" "}
          <Link href="/contact">Contact page</Link>.
        </p>
      </div>
    </div>
  );
}
