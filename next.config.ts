import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

function getSupabaseOrigin(): string {
  const raw = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (!raw) return "";
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.origin;
    }
  } catch {
    // Ignore invalid placeholder values
  }
  return "";
}

function getSupabaseWsOrigin(httpOrigin: string): string {
  if (!httpOrigin) return "";
  if (httpOrigin.startsWith("https://")) {
    return httpOrigin.replace("https://", "wss://");
  }
  if (httpOrigin.startsWith("http://")) {
    return httpOrigin.replace("http://", "ws://");
  }
  return "";
}

const supabaseOrigin = getSupabaseOrigin();
const supabaseWsOrigin = getSupabaseWsOrigin(supabaseOrigin);

const connectSrcSources = [
  "'self'",
  "https://*.supabase.co",
  "wss://*.supabase.co",
  "https://accounts.google.com",
  supabaseOrigin,
  supabaseWsOrigin,
]
  .filter(Boolean)
  .join(" ");

const formActionSources = [
  "'self'",
  "https://*.supabase.co",
  "https://accounts.google.com",
  supabaseOrigin,
]
  .filter(Boolean)
  .join(" ");

const cspHeader = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self'",
  `connect-src ${connectSrcSources}`,
  `form-action ${formActionSources}`,
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
].join("; ");

const securityHeaders = [
  {
    key: "Content-Security-Policy",
    value: cspHeader,
  },
  {
    key: "X-Frame-Options",
    value: "DENY",
  },
  {
    key: "X-Content-Type-Options",
    value: "nosniff",
  },
  {
    key: "Referrer-Policy",
    value: "strict-origin-when-cross-origin",
  },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), interest-cohort=()",
  },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
