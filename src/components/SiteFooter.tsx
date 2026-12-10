import Link from "next/link";
import { Rss } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="border-t border-stone-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded bg-zinc-900 font-serif text-sm font-semibold text-amber-300">
              L
            </span>
            <span className="font-serif text-lg font-semibold text-zinc-900">
              Lumina
            </span>
          </div>
          <p className="text-sm text-zinc-500">
            Calm essays on software craft, interface design, and the open web.
          </p>
        </div>

        <nav className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-zinc-600">
          <Link href="/" className="hover:text-zinc-900">
            Articles
          </Link>
          <Link href="/about" className="hover:text-zinc-900">
            About
          </Link>
          <Link href="/privacy" className="hover:text-zinc-900">
            Privacy
          </Link>
          <Link href="/contact" className="hover:text-zinc-900">
            Contact
          </Link>
          <Link
            href="/rss.xml"
            className="inline-flex items-center gap-1.5 text-amber-700 hover:text-amber-900"
          >
            <Rss className="h-3.5 w-3.5" />
            RSS
          </Link>
          <Link href="/sitemap.xml" className="hover:text-zinc-900">
            Sitemap
          </Link>
        </nav>
      </div>
    </footer>
  );
}
