import type { Article } from "@/lib/types";
import { cn } from "@/lib/utils";

const TONE_CLASSES: Record<Article["coverTone"], string> = {
  amber:
    "from-amber-100 via-orange-50 to-stone-100 border-amber-200/70 text-amber-900",
  indigo:
    "from-indigo-100 via-slate-50 to-stone-100 border-indigo-200/70 text-indigo-900",
  emerald:
    "from-emerald-100 via-teal-50 to-stone-100 border-emerald-200/70 text-emerald-900",
  rose: "from-rose-100 via-orange-50 to-stone-100 border-rose-200/70 text-rose-900",
  slate:
    "from-stone-200 via-zinc-100 to-stone-50 border-stone-300/70 text-zinc-800",
};

interface ArticleCoverProps {
  article: Pick<Article, "title" | "category" | "coverImage" | "coverTone">;
  className?: string;
}

export function ArticleCover({ article, className }: ArticleCoverProps) {
  if (article.coverImage) {
    return (
      <div
        className={cn(
          "relative overflow-hidden rounded-2xl border border-stone-200 bg-stone-100",
          className
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={article.coverImage}
          alt={article.title}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "relative flex items-end overflow-hidden rounded-2xl border bg-gradient-to-br p-6",
        TONE_CLASSES[article.coverTone || "amber"],
        className
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-white/45 blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-3 right-5 font-serif text-7xl font-bold opacity-10 select-none"
      >
        L
      </div>
      <span className="relative inline-flex rounded-full bg-white/80 px-3 py-1 text-xs font-semibold uppercase tracking-wider backdrop-blur-sm">
        {article.category}
      </span>
    </div>
  );
}
