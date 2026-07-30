# blog

A minimal, fast personal blog built with [Astro](https://astro.build). Static output, zero client-side JS beyond a few small interactive widgets (theme switcher, search).

## Features

- **Multi-theme design system** — light/dark mode combined with 5 accent themes (Default, Sunset, Forest, Ocean, Grape), no flash-of-wrong-theme on load, preference persisted in `localStorage`
- **Content collections** — type-safe Markdown/MDX posts with a Zod schema (title, description, dates, tags, hero image, draft flag)
- **Blog listing with pagination**, **tag index + per-tag pages**, reading time, RSS feed, XML sitemap
- **Full SEO/OG meta tags** per page, canonical URLs
- **Static search** via [Pagefind](https://pagefind.app) — no backend required
- **Comments** via [giscus](https://giscus.app) (GitHub Discussions), theme-synced with the site's light/dark mode
- **Accessible by default** — skip link, visible focus states, `prefers-reduced-motion` support, semantic HTML
- Syntax highlighting (Shiki) with matching light/dark code themes

## Getting started

```bash
npm install
npm run dev
```

Open http://localhost:4321.

## Writing posts

Add a Markdown or MDX file under `src/content/blog/`, either as a flat file (`my-post.md`) or a folder with co-located images (`my-post/index.md` + `my-post/hero.svg`). Frontmatter:

```yaml
---
title: My post title
description: One or two sentences for previews, SEO, and RSS.
pubDate: 2026-07-30
updatedDate: 2026-08-01 # optional
heroImage: ./hero.png # optional, relative to the post file
heroImageAlt: Alt text for the hero image
tags: [astro, web-dev]
draft: false
---
```

Set `draft: true` to keep a post out of the listing, RSS feed, sitemap, and tag pages while you're still writing it.

## Site configuration

Edit `src/lib/site.ts` for the site title, description, nav links, and social links. Update `site` in `astro.config.mjs` to your real domain (used to generate canonical URLs, the sitemap, and RSS).

## Theming

Colors live entirely in CSS custom properties in `src/styles/global.css`, scoped by `[data-theme="..."]` and `.dark[data-theme="..."]` selectors. To add a new accent theme:

1. Add a `[data-theme="name"]` block (light values) and a `.dark[data-theme="name"]` block (dark values) in `src/styles/global.css`, defining `--bg`, `--bg-subtle`, `--fg`, `--fg-muted`, `--border`, `--accent`, `--accent-fg`, `--selection`.
2. Add `{ id: 'name', label: 'Name' }` to `THEMES` in `src/lib/theme.ts`.
3. Add a matching `[data-swatch='name']` color rule in `src/components/ThemeToggle.astro`.

## Comments (giscus)

Comments are disabled until configured:

1. Make sure the target GitHub repo is public, then enable **Discussions** in its repo settings.
2. Install the [giscus app](https://github.com/apps/giscus) on that repo.
3. Go to https://giscus.app, fill in your repo, pick a category (a "Comments" discussion category works well), and copy the generated `data-repo-id` / `data-category-id`.
4. Paste them into `src/lib/giscus.ts` and set `enabled: true`.

## Search

Search indexing runs as a postbuild step (`pagefind --site dist`), so it only works against a production build:

```bash
npm run build
npm run preview
```

It won't return results during `npm run dev` — the search page shows a note explaining this.

## Deploying to Cloudflare Pages

This is a fully static site (no server adapter needed).

**Via the Cloudflare dashboard (recommended):**

1. Push this repo to GitHub (already done if you're reading this from the repo).
2. In the Cloudflare dashboard: **Workers & Pages → Create → Pages → Connect to Git**, select this repo.
3. Build settings:
   - Framework preset: `Astro`
   - Build command: `npm run build`
   - Build output directory: `dist`
4. Deploy. Every push to the connected branch gets a build + preview URL.

**Via Wrangler CLI:**

```bash
npm run build
npx wrangler pages deploy dist
```

`wrangler.toml` at the repo root sets `pages_build_output_dir = "dist"`, so Cloudflare knows where the static output lives even if the dashboard's "Build output directory" field is left blank or wrong — if you ever hit `Could not detect a directory containing static files`, that's the field to check (or just make sure `wrangler.toml` is present and the build command is `npm run build`).

## Project structure

```
src/
  components/     UI components (Header, Footer, ThemeToggle, PostCard, Comments, ...)
  content/blog/   Markdown/MDX posts
  content.config.ts  Content collection schema
  layouts/        BaseLayout (shell + SEO) and BlogPost (article layout)
  lib/            Site config, theme constants, giscus config, small helpers
  pages/          Routes: /, /blog, /blog/[slug], /tags, /tags/[tag], /about, /search, /rss.xml
  styles/         Tailwind + theme CSS variables
```

## Notes / next steps

- `og-default.svg` is a placeholder social share image — swap it (or generate real per-post OG images, e.g. with `@vercel/og` or `astro-og-canvas`) for best compatibility with platforms that don't render SVG previews.
- Update the domain in `astro.config.mjs` (`site`) and `src/lib/site.ts` before deploying.
