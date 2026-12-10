# Lumina

Lumina is a Next.js blog/publishing app deployed on Netlify. Articles, authentication and the admin dashboard are backed by Supabase. Without Supabase configured, the site runs in demo mode with built-in mock articles.

## Local development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

To use Netlify's local environment (including environment variables set on the project), run `netlify dev` instead.

## Configuration

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | For live data | Your Supabase project URL (`https://<project>.supabase.co`). |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | For live data | Your Supabase anon (public) key. |
| `NEXT_PUBLIC_SITE_URL` | No | Canonical site URL for metadata, sitemap and RSS. Defaults to the Netlify deploy URL. |

Both Supabase values are bundled into the browser code, so they're public by design. Don't mark them as secret on Netlify, because secret values found in the build output fail the build.

## Supabase setup

1. Create a Supabase project.
2. Run `supabase/schema.sql` in the Supabase SQL Editor.
3. In Supabase **Authentication → URL Configuration**, set the Site URL to your Netlify domain and add `https://<your-domain>/auth/callback` (and `http://localhost:3000/auth/callback` for local development) to the allowed redirect URLs.
4. Set the environment variables above on the Netlify project and redeploy.

## Deployment

Netlify builds the site from `netlify.toml` (`npm run build`, Node 24) and handles Next.js automatically through its Next.js runtime.
