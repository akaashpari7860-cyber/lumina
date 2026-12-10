import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center sm:px-6">
      <p className="font-mono text-xs font-semibold uppercase tracking-widest text-amber-800">
        404
      </p>
      <h1 className="mt-3 font-serif text-4xl font-semibold text-zinc-900">
        Page not found
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-zinc-600">
        The article or page you are looking for may have been moved or is still
        an unpublished draft.
      </p>
      <Link
        href="/"
        className="mt-7 inline-flex items-center rounded-full bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800"
      >
        Return to Lumina
      </Link>
    </div>
  );
}
