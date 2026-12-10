export type ArticleStatus = "draft" | "published";

export type UserRole = "author" | "admin";

export interface AuthorProfile {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  bio: string | null;
  role: UserRole;
}

export interface Article {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  category: string;
  tags: string[];
  coverImage: string | null;
  coverTone: "amber" | "slate" | "emerald" | "indigo" | "rose";
  status: ArticleStatus;
  featured: boolean;
  readingTimeMinutes: number;
  authorId: string;
  authorName: string;
  authorAvatar: string | null;
  authorBio: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ArticleInput {
  title: string;
  slug?: string;
  excerpt: string;
  content: string;
  category: string;
  tags: string[];
  coverImage?: string | null;
  coverTone?: Article["coverTone"];
  status: ArticleStatus;
  featured?: boolean;
}
