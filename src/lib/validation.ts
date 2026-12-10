import { z } from "zod";
import { slugify } from "@/lib/utils";

export const ARTICLE_LIMITS = {
  TITLE_MIN: 3,
  TITLE_MAX: 160,
  SLUG_MIN: 3,
  SLUG_MAX: 100,
  EXCERPT_MAX: 320,
  CONTENT_MIN_SUBMIT: 20,
  CONTENT_MAX: 100_000,
  TAGS_MAX: 10,
  TAG_MAX_LENGTH: 32,
  ADMIN_NOTE_MAX: 1000,
} as const;

export const ALLOWED_CATEGORIES = [
  "Design",
  "Engineering",
  "Architecture",
  "Culture",
  "AI & Craft",
] as const;

export const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const uuidSchema = z.string().uuid("Invalid identifier format.");

export function isValidHttpsUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function isSafeLinkHref(href: string | undefined): boolean {
  if (!href) return false;
  const trimmed = href.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("#")) return true;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//") && !trimmed.startsWith("/\\")) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function sanitizeRedirectPath(
  nextParam: string | null | undefined,
  fallback = "/my-articles"
): string {
  if (!nextParam) return fallback;
  const trimmed = nextParam.trim();

  // Reject empty, control chars, backslashes, protocol-relative URLs, and non-leading-slash paths.
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\") ||
    trimmed.includes("\\") ||
    /[\u0000-\u001f\u007f]/.test(trimmed)
  ) {
    return fallback;
  }

  try {
    const parsed = new URL(trimmed, "https://lumina.invalid");
    if (parsed.origin !== "https://lumina.invalid") {
      return fallback;
    }
    if (!parsed.pathname.startsWith("/") || parsed.pathname.startsWith("//")) {
      return fallback;
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}

const tagsSchema = z
  .array(
    z
      .string()
      .trim()
      .min(1, "Tags cannot be empty.")
      .max(
        ARTICLE_LIMITS.TAG_MAX_LENGTH,
        `Each tag must be at most ${ARTICLE_LIMITS.TAG_MAX_LENGTH} characters.`
      )
  )
  .max(ARTICLE_LIMITS.TAGS_MAX, `Maximum ${ARTICLE_LIMITS.TAGS_MAX} tags allowed.`);

const coverImageSchema = z
  .string()
  .trim()
  .max(500, "Cover image URL is too long.")
  .refine(
    (val) => val === "" || isValidHttpsUrl(val),
    "Cover image must be a valid https:// URL."
  )
  .nullable()
  .optional()
  .transform((val) => (val && val.trim() ? val.trim() : null));

const slugFieldSchema = z
  .string()
  .trim()
  .transform((val) => slugify(val))
  .refine(
    (val) =>
      val.length === 0 ||
      (val.length >= ARTICLE_LIMITS.SLUG_MIN &&
        val.length <= ARTICLE_LIMITS.SLUG_MAX &&
        SLUG_REGEX.test(val)),
    `Slug must be ${ARTICLE_LIMITS.SLUG_MIN}-${ARTICLE_LIMITS.SLUG_MAX} lowercase letters, numbers, and hyphens.`
  );

export const articleCreateSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(
        ARTICLE_LIMITS.TITLE_MIN,
        `Title must be at least ${ARTICLE_LIMITS.TITLE_MIN} characters.`
      )
      .max(
        ARTICLE_LIMITS.TITLE_MAX,
        `Title cannot exceed ${ARTICLE_LIMITS.TITLE_MAX} characters.`
      ),
    slug: slugFieldSchema.optional(),
    excerpt: z
      .string()
      .trim()
      .max(
        ARTICLE_LIMITS.EXCERPT_MAX,
        `Excerpt cannot exceed ${ARTICLE_LIMITS.EXCERPT_MAX} characters.`
      )
      .optional()
      .default(""),
    content: z
      .string()
      .max(
        ARTICLE_LIMITS.CONTENT_MAX,
        `Content cannot exceed ${ARTICLE_LIMITS.CONTENT_MAX.toLocaleString()} characters.`
      ),
    category: z.enum(ALLOWED_CATEGORIES).default("Design"),
    tags: tagsSchema.optional().default([]),
    coverImage: coverImageSchema,
    status: z.enum(["draft", "pending", "published", "rejected"]).default("draft"),
    source: z.enum(["human", "ai"]).optional(),
    featured: z.boolean().optional(),
    adminNote: z
      .string()
      .trim()
      .max(
        ARTICLE_LIMITS.ADMIN_NOTE_MAX,
        `Admin note cannot exceed ${ARTICLE_LIMITS.ADMIN_NOTE_MAX} characters.`
      )
      .nullable()
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (
      (data.status === "pending" || data.status === "published") &&
      data.content.trim().length < ARTICLE_LIMITS.CONTENT_MIN_SUBMIT
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["content"],
        message: `Article content must be at least ${ARTICLE_LIMITS.CONTENT_MIN_SUBMIT} characters to submit or publish.`,
      });
    }
    if (data.status === "rejected" && !data.adminNote?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["adminNote"],
        message: "A rejection note is required when rejecting an article.",
      });
    }
  });

export const articleUpdateSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(
        ARTICLE_LIMITS.TITLE_MIN,
        `Title must be at least ${ARTICLE_LIMITS.TITLE_MIN} characters.`
      )
      .max(
        ARTICLE_LIMITS.TITLE_MAX,
        `Title cannot exceed ${ARTICLE_LIMITS.TITLE_MAX} characters.`
      )
      .optional(),
    slug: z
      .string()
      .trim()
      .transform((val) => slugify(val))
      .refine(
        (val) =>
          val.length >= ARTICLE_LIMITS.SLUG_MIN &&
          val.length <= ARTICLE_LIMITS.SLUG_MAX &&
          SLUG_REGEX.test(val),
        `Slug must be ${ARTICLE_LIMITS.SLUG_MIN}-${ARTICLE_LIMITS.SLUG_MAX} lowercase letters, numbers, and hyphens.`
      )
      .optional(),
    excerpt: z
      .string()
      .trim()
      .max(
        ARTICLE_LIMITS.EXCERPT_MAX,
        `Excerpt cannot exceed ${ARTICLE_LIMITS.EXCERPT_MAX} characters.`
      )
      .optional(),
    content: z
      .string()
      .max(
        ARTICLE_LIMITS.CONTENT_MAX,
        `Content cannot exceed ${ARTICLE_LIMITS.CONTENT_MAX.toLocaleString()} characters.`
      )
      .optional(),
    category: z.enum(ALLOWED_CATEGORIES).optional(),
    tags: tagsSchema.optional(),
    coverImage: coverImageSchema,
    status: z.enum(["draft", "pending", "published", "rejected"]).optional(),
    source: z.enum(["human", "ai"]).optional(),
    featured: z.boolean().optional(),
    adminNote: z
      .string()
      .trim()
      .max(
        ARTICLE_LIMITS.ADMIN_NOTE_MAX,
        `Admin note cannot exceed ${ARTICLE_LIMITS.ADMIN_NOTE_MAX} characters.`
      )
      .nullable()
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (
      (data.status === "pending" || data.status === "published") &&
      data.content !== undefined &&
      data.content.trim().length < ARTICLE_LIMITS.CONTENT_MIN_SUBMIT
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["content"],
        message: `Article content must be at least ${ARTICLE_LIMITS.CONTENT_MIN_SUBMIT} characters to submit or publish.`,
      });
    }
    if (data.status === "rejected" && !data.adminNote?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["adminNote"],
        message: "A rejection note is required when rejecting an article.",
      });
    }
  });

export const demoRoleSchema = z.object({
  role: z.enum(["user", "admin"]).nullable(),
});

export const contactFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Please enter your name (at least 2 characters).")
    .max(100, "Name cannot exceed 100 characters."),
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address.")
    .max(254, "Email address is too long."),
  topic: z.enum([
    "Editorial Pitch",
    "Feedback",
    "Account & Privacy",
    "Press & Partnerships",
  ]),
  message: z
    .string()
    .trim()
    .min(10, "Message must be at least 10 characters.")
    .max(2000, "Message cannot exceed 2,000 characters."),
  website: z.string().max(0).optional().default(""), // Honeypot
});

export function formatZodError(error: z.ZodError): string {
  const first = error.issues[0];
  return first?.message || "Invalid input provided.";
}
