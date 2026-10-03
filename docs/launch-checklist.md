# Launch checklist — SevaPremi Lite on Vercel

1. **New Vercel account** (separate from the one running the old site).
2. **Import** `ajaysanghani/sevapremi-lite` from GitHub.
3. **Root Directory:** `apps/web` (framework auto-detects Next.js; pnpm from the lockfile).
4. **Region:** Settings → Functions → `bom1` (Mumbai).
5. **Env vars** (Production + Preview), nothing else:
   - `NEXT_PUBLIC_SITE_URL` = `https://www.sevapremi.com`
   - `NEXT_PUBLIC_POSTHOG_KEY`, `NEXT_PUBLIC_POSTHOG_HOST`
6. **Deploy** (every push to `main` deploys to production), then run `node scripts/smoke.mjs https://<deployment>.vercel.app` — must pass.
7. **Firewall:** Bot Protection → On. Add one rate-limit rule (e.g. path `/*`, 300 requests / 60 s per IP → deny 429).
8. **Deployment Protection:** Vercel Authentication on for Preview deployments.
9. **Domains:** add `sevapremi.com` and `www.sevapremi.com` (www primary; apex redirects to it). If the old Vercel account still holds the domain, add the `_vercel` TXT record Vercel shows to verify, then point DNS as instructed.
10. **After DNS:** smoke against `https://www.sevapremi.com`; submit `https://www.sevapremi.com/sitemap.xml` in Google Search Console.

> **Plan:** Hobby is non-commercial only. Upgrade to **Pro** before charging for anything (membership, bazaar, paid blueprints).

## Manual steps for Ajay

Dashboard-only items:

- **Cloudflare:** DNS-only (grey cloud) for `sevapremi.com` + `www`, or SSL/TLS mode Full (strict).
- **Vercel Firewall:** Bot Protection on, plus one rate-limit rule.
- **Vercel Deployment Protection:** on for previews.
- **Google Search Console:** verify the domain, submit the sitemap, request indexing for `/smart-human`, `/smart-manav`, `/smart-manoos`, `/smart-manas` and `/kids-zero-mobile-phone`.
- **PostHog:** confirm events arrive from `www.sevapremi.com`.
