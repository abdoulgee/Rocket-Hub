# Rocket Hub — 20GB data perk landing page + tracking admin

Static landing page with Cloudflare Pages Functions for tracking and admin,
and Upstash Redis for storage. There are no npm dependencies.

```
index.html          landing page (inline CSS/JS)
admin/index.html    admin dashboard  → /admin
functions/api/*     Cloudflare Pages API handlers
functions/go/[net].js  /go/mtn|airtel|glo → counts the click, then redirects
api/                legacy Vercel handlers (not used by Cloudflare Pages)
img/                logo sizes, favicon, real-SMS webp, og.jpg (WhatsApp/Facebook preview)
scripts/dev.js      local preview server (not deployed)
```



## Run locally

```
npm run dev        # http://localhost:3000  and  http://localhost:3000/admin
```

Locally, stats are kept in memory and reset when you stop the server.

## Deploy to Cloudflare Pages

1. Push this folder to GitHub, then create a Pages project from that repository.
   Choose **None** as the framework preset. Leave the build command empty and set
   the output directory to `/`.
2. In **Settings → Variables and Secrets**, add the Upstash REST URL and token:
   - `UPSTASH_REDIS_REST_URL`
   - `UPSTASH_REDIS_REST_TOKEN` (mark this as a secret)
3. Add your admin credentials:
   - `ADMIN_USER` = your username
   - `ADMIN_PASS` = a strong password
   - `ADMIN_SECRET` = any long random string (signs login sessions)
4. Redeploy so the variables take effect.
5. Open `https://your-site.pages.dev/admin`, sign in, then paste your MTN, Airtel and Glo offer links under **Campaign settings**.

If you skip the admin variables, the built-in login is `admin` / `demo`.
Set your own credentials before sharing the site.

The Pages Functions live in `functions/`; Cloudflare deploys them automatically
alongside the static files. The legacy `api/` files are retained for Vercel and
are not used by Cloudflare Pages.

## Tracking tips

- Add `?src=facebook`, `?src=tiktok`, `?src=whatsapp` and so on to the links you share.
  The admin dashboard will show visits and clicks per source.
  `utm_source`, `fbclid`, `ttclid` and `gclid` are detected automatically.
- Offer links can contain `{clickid}` and `{source}`. They are filled in on every click,
  so a postback or sub-ID report from your CPA network can be matched to the
  **Click ID** column in the admin.
- Bots and link-preview crawlers (WhatsApp, Facebook) are not counted.
- A button whose network has no link yet sends visitors back to the page with an
  "opens shortly" notice, so no click is lost to a dead link.

# Rocket-Hub
