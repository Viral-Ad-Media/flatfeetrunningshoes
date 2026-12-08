# Flat Feet Running Shoes

Clean rebuild of flatfeetrunningshoes.com in Next.js 15, Tailwind CSS 4, Neon Postgres (Drizzle ORM) and Better Auth.

The old WordPress site was hacked (spam pages, cloaking code and a hidden admin backdoor), and its database was lost. This rebuild carries over **no code** from the old site. What came across:

- **Site structure and URLs**, recovered from the Rank Math sitemaps in the backup, so existing links and rankings keep working.
- **Images**, checked to be real image files, in `public/uploads/` with the same paths as before.
- **Articles**, rewritten from scratch in `content/posts/` because the original text was in the lost database.

## How it works

- Public pages read articles from Neon when `DATABASE_URL` is set, and fall back to the Markdown files in `content/posts/` otherwise. Pages are statically generated and refresh every 5 minutes, or straight away when you save in the admin.
- `/admin/` is a WordPress-style admin panel protected by Better Auth (email and password). Only emails listed in `ADMIN_EMAILS` can register themselves; everyone else is added under Users. See [The admin panel](#the-admin-panel).
- Old spam URLs (`/women/…`, `/kids/…`) and WordPress endpoints return **410 Gone**. Old article slugs the attacker reused get a **permanent redirect** to the matching new article (see `next.config.ts` and `src/middleware.ts`).
- `/wp-content/uploads/...` image links redirect to `/uploads/...`.

## Setup

```bash
npm install
cp .env.example .env.local   # fill in Neon URL, auth secret, admin email
npm run db:push              # create tables (or apply drizzle/0000_init.sql then 0001_wp_admin.sql)
npm run db:seed              # load the articles from content/posts
npm run dev
```

Then open http://localhost:3000/admin/ and create the admin account with an email from `ADMIN_EMAILS`.

## The admin panel

Laid out like WordPress: dark sidebar, admin bar, and the same screens.

- **Posts / Pages**: list with bulk actions and Bulk Edit (categories, tags, status), classic editor with Visual/Text tabs, Add Media, Gallery, Columns, Button, Embed Video and Affiliate Product buttons, Excerpt, Categories, Tags, Featured image and a **Table of Contents** on/off box.
- **Revisions and autosave**: every save keeps a revision (Browse, compare and Restore); drafts autosave every minute.
- **Rank Math SEO panel** on every post: focus keywords, live 0 to 100 score with the Rank Math checks, snippet preview, SEO title/description, canonical, robots, schema and social tabs. Rank Math SEO menu: overview of every post's score, Titles & Meta templates, Redirections.
- **Affiliate Products**: name, link, image (from the media library or a URL), price, rating, badge, pros/cons, button text, and a layout/colour designer with live preview. Insert into posts with `[product id="..."]`.
- **Media**: drag-and-drop uploads up to 64 MB (sent in 3 MB chunks), crop, rotate, flip and scale images, edit alt text.
- **Appearance**: Menus (header and footer links) and Widgets (article sidebar and footer).
- **Users**: Administrator, Editor, Author, Contributor and Subscriber roles. **Lost your password?** emails a reset link through [Resend](https://resend.com) when `RESEND_API_KEY` is set (otherwise the link is printed to the server log).
- **Tools**: Export to JSON and Import from JSON.
- **Settings**: General, Reading (including "Discourage search engines"), Permalinks.

`npm run seo:audit` scores every article in `content/posts` with the same checks (`-- --fails` lists what to fix).

## Deploying

Any Next.js host works (for example Vercel). Set the same environment variables there, with `BETTER_AUTH_URL` and `NEXT_PUBLIC_SITE_URL` set to the live domain.

## Content

Articles are general information and include a medical disclaimer. Product mentions are about long-running shoe and insole lines rather than specific model-year specs. Please review them before going live.

## Automation API

`/api/automation` is a small JSON API for scheduled jobs: list and read articles, add affiliate products, update an article body, save a new draft, and refresh cached pages. It is off until `AUTOMATION_TOKEN` is set (32+ characters, `openssl rand -hex 32`); callers send `Authorization: Bearer <token>`.

It never publishes, unpublishes, deletes or renames anything. Body updates return the previous body, and a body more than 40% shorter than the current one is refused unless `allowShrink` is sent. The routes are listed at the top of `src/lib/automation/handler.ts`, which is the same file in every site in the network; `src/lib/automation/site.ts` holds what is specific to this site.
