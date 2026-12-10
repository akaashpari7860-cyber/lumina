import type { Article, AuthorProfile } from "@/lib/types";

export const DEMO_AUTHOR: AuthorProfile = {
  id: "demo-author-1",
  email: "elena@lumina.blog",
  fullName: "Elena Vance",
  avatarUrl: null,
  bio: "Design engineer and essayist exploring calm software, typography, and resilient web systems.",
  role: "user",
};

export const DEMO_ADMIN: AuthorProfile = {
  id: "demo-admin-1",
  email: "marcus@lumina.blog",
  fullName: "Marcus Chen",
  avatarUrl: null,
  bio: "Managing editor at Lumina. Previously distributed systems lead.",
  role: "admin",
};

export const ARTICLE_CATEGORIES = [
  "Design",
  "Engineering",
  "Architecture",
  "Culture",
  "AI & Craft",
] as const;

export const INITIAL_MOCK_ARTICLES: Article[] = [
  {
    id: "art-1",
    slug: "quiet-interfaces-in-an-age-of-noise",
    title: "Quiet Interfaces in an Age of Perpetual Noise",
    excerpt:
      "Why the best digital tools feel like well-lit reading rooms rather than slot machines—and how restraint creates lasting trust.",
    content: `Every software product competes on two axes: capability and attention. Over the last decade, most consumer platforms optimized aggressively for the second, leaving users exhausted by badges, popovers, and synthetic urgency.

Yet the tools we genuinely love returning to—a crisp text editor, a thoughtfully typeset journal, a keyboard-driven terminal—share an entirely different quality. They **step back** so your own thinking can step forward.

## Three Principles of Calm Software

1. **Hierarchy through typography, not chrome.** Before reaching for another card border or tinted pill, ask what size, weight, and whitespace can communicate on their own.
2. **Predictable state transitions.** Users build confidence when controls behave identically across viewports and never shift layout mid-read.
3. **Respect for reading rhythm.** Generous line height, measured line lengths (~65–72 characters), and high-contrast ink make long-form writing effortless on mobile and desktop alike.

> "Clarity is not the absence of complexity; it is the presence of deliberate structure."

## Designing Lumina

When shaping Lumina's reading room, we started with paper-warm surfaces, crisp ink contrast, and zero interstitial distractions. When an article loads, the words arrive immediately—no spinner walls, no newsletter modals blocking the first paragraph.

Good interfaces don't beg to be noticed. They simply make the work feel lighter.`,
    category: "Design",
    tags: ["typography", "ux", "editorial", "calm-tech"],
    coverImage: null,
    coverTone: "amber",
    status: "published",
    source: "human",
    featured: true,
    readingTimeMinutes: 4,
    authorId: DEMO_AUTHOR.id,
    authorName: DEMO_AUTHOR.fullName,
    authorAvatar: null,
    authorBio: DEMO_AUTHOR.bio,
    adminNote: null,
    moderatedBy: DEMO_ADMIN.id,
    moderatedByName: DEMO_ADMIN.fullName,
    moderatedAt: "2026-11-28T09:50:00.000Z",
    publishedAt: "2026-11-28T10:00:00.000Z",
    createdAt: "2026-11-27T14:20:00.000Z",
    updatedAt: "2026-11-28T10:00:00.000Z",
  },
  {
    id: "art-2",
    slug: "server-components-and-edge-auth-patterns",
    title: "Server Components, SSR Cookies, and Resilient Auth",
    excerpt:
      "A practical blueprint for pairing Next.js App Router with Supabase SSR sessions—including graceful fallbacks before your database is live.",
    content: `Modern full-stack React blurs the boundary between client interactivity and server rendering. That flexibility is liberating until authentication cookies enter the picture.

If a Server Component reads a session cookie while a client component mutates state, both sides need a single source of truth. With \`@supabase/ssr\`, cookies flow cleanly from the browser through the Next.js request proxy into Server Components.

## Keeping Builds Deterministic

One subtle trap during early product development is coupling every route build to live environment variables. Instead, guard client creation behind a lightweight configuration check:

\`\`\`ts
export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  return Boolean(url && key);
}
\`\`\`

With that guard in place:

- **CI and local previews never crash** when \`.env.local\` still holds placeholders.
- **Public pages remain fast and indexable** with deterministic metadata and sitemaps.
- **Switching to production** is simply populating the environment variables and applying the SQL schema.

## Session Refresh at the Edge

By refreshing OAuth tokens in the Next.js \`proxy.ts\` layer before routes render, Server Components receive fresh credentials without triggering client-side flicker.`,
    category: "Engineering",
    tags: ["nextjs", "supabase", "ssr", "authentication"],
    coverImage: null,
    coverTone: "indigo",
    status: "published",
    source: "human",
    featured: false,
    readingTimeMinutes: 5,
    authorId: DEMO_ADMIN.id,
    authorName: DEMO_ADMIN.fullName,
    authorAvatar: null,
    authorBio: DEMO_ADMIN.bio,
    adminNote: null,
    moderatedBy: DEMO_ADMIN.id,
    moderatedByName: DEMO_ADMIN.fullName,
    moderatedAt: "2026-12-02T09:20:00.000Z",
    publishedAt: "2026-12-02T09:30:00.000Z",
    createdAt: "2026-12-01T18:10:00.000Z",
    updatedAt: "2026-12-02T09:30:00.000Z",
  },
  {
    id: "art-3",
    slug: "why-rss-and-sitemaps-still-matter",
    title: "Why RSS Feeds and Clean Sitemaps Still Win the Open Web",
    excerpt:
      "Algorithms come and go, but structured XML syndication and semantic HTML remain the most durable distribution channel for independent writers.",
    content: `Every few years, writers are told to abandon their own domain and publish exclusively inside a closed social feed. And every few years, those feeds throttle outbound links or change the rules overnight.

Owning your URLs—and exposing them cleanly through \`sitemap.xml\`, \`robots.txt\`, and \`rss.xml\`—gives your writing compounding durability.

## What Search Engines and Readers Actually Reward

- **Canonical URLs and descriptive metadata** so every article previews cleanly when shared.
- **Structured JSON-LD** that tells crawlers the author, publish timestamp, and headline unambiguously.
- **Fast first paint** without shipping megabytes of client JavaScript just to render paragraphs.

> Independent publishing thrives when the protocol belongs to everyone.

Whether a reader discovers your essay via search, a friend's group chat, or their morning RSS reader, clean web standards ensure the story arrives intact.`,
    category: "Architecture",
    tags: ["seo", "rss", "open-web", "publishing"],
    coverImage: null,
    coverTone: "emerald",
    status: "published",
    source: "human",
    featured: false,
    readingTimeMinutes: 3,
    authorId: DEMO_AUTHOR.id,
    authorName: DEMO_AUTHOR.fullName,
    authorAvatar: null,
    authorBio: DEMO_AUTHOR.bio,
    adminNote: null,
    moderatedBy: DEMO_ADMIN.id,
    moderatedByName: DEMO_ADMIN.fullName,
    moderatedAt: "2026-12-05T11:00:00.000Z",
    publishedAt: "2026-12-05T11:15:00.000Z",
    createdAt: "2026-12-04T20:00:00.000Z",
    updatedAt: "2026-12-05T11:15:00.000Z",
  },
  {
    id: "art-4",
    slug: "writing-software-with-editorial-taste",
    title: "Writing Software with Editorial Taste",
    excerpt:
      "Great engineering teams borrow more from magazine editors than assembly lines: knowing what to cut is half the craft.",
    content: `Codebases grow heavier for the same reason drafts grow bloated: every individual addition seems harmless in isolation. A helper here, a configuration flag there, an extra abstraction "just in case."

Editorial taste is the discipline of subtracting everything that doesn't serve the reader—or the next engineer opening the file six months later.

## Questions Worth Asking Before Shipping

- Can two similar components share one parameterized primitive?
- Does this state really need synchronization, or can it be derived?
- If an external service isn't configured yet, does the app fail loudly with gibberish or guide the developer clearly?

Software ages gracefully when clarity is treated as a first-class feature.`,
    category: "Culture",
    tags: ["craft", "engineering-culture", "simplicity"],
    coverImage: null,
    coverTone: "rose",
    status: "published",
    source: "human",
    featured: false,
    readingTimeMinutes: 3,
    authorId: "demo-author-2",
    authorName: "Sora Takahashi",
    authorAvatar: null,
    authorBio: "Staff product designer and amateur bookbinder in Kyoto.",
    adminNote: null,
    moderatedBy: DEMO_ADMIN.id,
    moderatedByName: DEMO_ADMIN.fullName,
    moderatedAt: "2026-12-08T07:45:00.000Z",
    publishedAt: "2026-12-08T08:00:00.000Z",
    createdAt: "2026-12-07T16:40:00.000Z",
    updatedAt: "2026-12-08T08:00:00.000Z",
  },
  {
    id: "art-5",
    slug: "notes-on-human-in-the-loop-drafting",
    title: "Notes on Human-in-the-Loop Drafting",
    excerpt:
      "Tools can accelerate structure and research, yet voice and conviction still require a writer willing to take a stand.",
    content: `Drafting is rarely blocked by typing speed. It is blocked by deciding what you actually believe.

When writers treat tools as sounding boards rather than ghostwriters, the resulting essays retain sharp edges, lived examples, and real accountability.

## Working Notes

- Start from an observation you witnessed firsthand.
- Trim generic throat-clearing in the opening two paragraphs.
- Leave room for nuance—readers notice when an argument respects their intelligence.`,
    category: "AI & Craft",
    tags: ["writing", "voice", "ai-tools"],
    coverImage: null,
    coverTone: "slate",
    status: "draft",
    source: "human",
    featured: false,
    readingTimeMinutes: 2,
    authorId: DEMO_AUTHOR.id,
    authorName: DEMO_AUTHOR.fullName,
    authorAvatar: null,
    authorBio: DEMO_AUTHOR.bio,
    adminNote: null,
    moderatedBy: null,
    moderatedByName: null,
    moderatedAt: null,
    publishedAt: null,
    createdAt: "2026-12-09T19:15:00.000Z",
    updatedAt: "2026-12-09T19:15:00.000Z",
  },
  {
    id: "art-6",
    slug: "field-notes-on-ai-assisted-literature-reviews",
    title: "Field Notes on AI-Assisted Literature Reviews",
    excerpt:
      "How transparent disclosure and primary-source verification keep AI-assisted technical summaries trustworthy.",
    content: `Synthesis tools can surface connections across dozens of engineering postmortems in minutes, yet every claim still demands manual verification against the original artifact.

## Transparent Provenance

Labeling AI-assisted synthesis clearly gives readers accurate context on how a piece was researched and edited—while keeping human judgment accountable for every published sentence.

- Always inspect cited benchmarks directly.
- Separate observed metrics from speculative commentary.
- Edit ruthlessly for concision and precision.`,
    category: "AI & Craft",
    tags: ["ai-assisted", "research", "editorial"],
    coverImage: null,
    coverTone: "slate",
    status: "published",
    source: "ai",
    featured: false,
    readingTimeMinutes: 3,
    authorId: DEMO_ADMIN.id,
    authorName: DEMO_ADMIN.fullName,
    authorAvatar: null,
    authorBio: DEMO_ADMIN.bio,
    adminNote: null,
    moderatedBy: DEMO_ADMIN.id,
    moderatedByName: DEMO_ADMIN.fullName,
    moderatedAt: "2026-12-09T11:30:00.000Z",
    publishedAt: "2026-12-09T12:00:00.000Z",
    createdAt: "2026-12-09T10:00:00.000Z",
    updatedAt: "2026-12-09T12:00:00.000Z",
  },
];
