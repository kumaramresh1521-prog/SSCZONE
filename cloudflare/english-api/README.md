# SSCZone English Studio & Dictionary API (Cloudflare Worker + D1)

Isolated backend for SSCZone's **English Studio**, **A–Z Dictionary**, and **Editorial / RC Passages**.
Core SSCZone data (Exams, Topics, `7,391+` English PYQs, Shift Papers, Blogs, Auth, Toolkit, SEO) remains untouched in **Supabase**.

## Deployed Resources
- **Cloudflare D1 Database:** `ssczone-english-db` (`8ba1bb62-a89c-4f2d-b456-88d4c4ccc54a`, region: `APAC`)
- **Cloudflare Worker:** `ssczone-english-api`
- **Custom Domain:** `https://english-api.ssczone.com`
- **Bindings:**
  - `DB` → D1 database `ssczone-english-db`
  - `ADMIN_API_SECRET` → Secret text (must match `ENGLISH_CF_API_SECRET` in `.env.local` and Cloud Run env)
- **Media Storage:** Existing Cloudflare R2 bucket `ssczone-assets` (`https://doc.ssczone.com/english/vocab/...`)

## Required App Environment Variables (Local `.env.local` & Cloud Run)
```env
ENGLISH_CF_API_URL=https://english-api.ssczone.com
ENGLISH_CF_API_SECRET=<same value as Worker secret ADMIN_API_SECRET>
```

## Rotate Secret Anytime
```bash
npx wrangler secret put ADMIN_API_SECRET --name ssczone-english-api
```
Then update `ENGLISH_CF_API_SECRET` in `.env.local` and Cloud Run.

## Public Endpoints
- `GET /health`
- `GET /studio?limit=60`
- `GET /words?letter=A&category=daily&q=abate&page=1&limit=48`
- `GET /words/:slug`
- `GET /sitemap-slugs?offset=0&limit=1000`
- `GET /passages`

## Admin Endpoints (`Authorization: Bearer <ADMIN_API_SECRET>`)
- `POST /admin/words` (single upsert by `slug`)
- `POST /admin/words/bulk` (batch upsert up to 250 words per request)
- `DELETE /admin/words/:slug`
- `POST /admin/passages`
- `POST /admin/passages/bulk` (batch upsert up to 100 passages per request)
- `DELETE /admin/passages/:id`
