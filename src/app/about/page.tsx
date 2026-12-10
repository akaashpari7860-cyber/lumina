import type { Metadata } from "next";
import Link from "next/link";
import { Compass, Feather, ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "About",
  description:
    "Learn about Lumina's editorial mission, publishing standards, and commitment to calm, independent writing.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-widest text-amber-800">
          About Lumina
        </p>
        <h1 className="mt-3 font-serif text-4xl font-semibold tracking-tight text-zinc-900 sm:text-5xl">
          An unhurried home for thoughtful technical writing.
        </h1>
        <p className="mt-5 text-base leading-relaxed text-zinc-600 sm:text-lg">
          Lumina was created for engineers, designers, and independent writers
          who want their ideas to live on fast, accessible, and durable web
          pages—free from noisy popups or algorithmic clutter.
        </p>
      </div>

      <div className="mt-12 grid gap-6 sm:grid-cols-3">
        {[
          {
            icon: Feather,
            title: "Editorial Clarity",
            body: "Every story is typeset for long-form comfort across phones, tablets, and desktop displays.",
          },
          {
            icon: Compass,
            title: "Open Web Standards",
            body: "Clean semantic HTML, structured metadata, XML sitemaps, and first-class RSS syndication.",
          },
          {
            icon: ShieldCheck,
            title: "Reader Respect",
            body: "Zero intrusive trackers, fast initial loads, and transparent privacy practices.",
          },
        ].map((item) => (
          <div
            key={item.title}
            className="rounded-2xl border border-stone-200 bg-white p-6"
          >
            <item.icon className="h-6 w-6 text-amber-700" />
            <h2 className="mt-4 font-serif text-xl font-semibold text-zinc-900">
              {item.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-zinc-600">
              {item.body}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-12 rounded-3xl border border-stone-200 bg-white p-8">
        <h2 className="font-serif text-2xl font-semibold text-zinc-900">
          Contribute to Lumina
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-zinc-600">
          Have an essay, architectural retrospective, or design note you would
          like to publish? Sign in to draft your piece or reach out to our
          editorial team.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/write"
            className="rounded-full bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800"
          >
            Start Writing
          </Link>
          <Link
            href="/contact"
            className="rounded-full border border-stone-200 px-5 py-2.5 text-sm font-medium text-zinc-700 hover:bg-stone-50"
          >
            Contact Editors
          </Link>
        </div>
      </div>
    </div>
  );
}
