export type ArticleStatus = "draft" | "pending" | "published" | "rejected";

export type ArticleSource = "human" | "ai";

export type UserRole = "user" | "admin";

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
  source: ArticleSource;
  featured: boolean;
  readingTimeMinutes: number;
  authorId: string;
  authorName: string;
  authorAvatar: string | null;
  authorBio: string | null;
  adminNote: string | null;
  moderatedBy: string | null;
  moderatedByName: string | null;
  moderatedAt: string | null;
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
  source?: ArticleSource;
  featured?: boolean;
  adminNote?: string | null;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
