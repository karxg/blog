---
title: Adding search to a static blog with Pagefind
description: No database, no hosted service — Pagefind indexes the built site and ships a tiny client-side search UI.
pubDate: 2026-07-01
tags: [web-dev, tooling]
---

Search is the one "dynamic" feature that usually pushes people toward a backend. [Pagefind](https://pagefind.app) avoids that entirely: it crawls the built `dist/` folder after `astro build`, generates a search index as static files, and ships a small WASM-backed client to query it in the browser.

## Wiring it up

The whole integration is a postbuild step:

```json
{
  "scripts": {
    "build": "astro build && pagefind --site dist --output-path dist/pagefind"
  }
}
```

Then on the `/search` page, the bundled `PagefindUI` widget mounts into a container and handles the rest — debounced queries, result excerpts, and highlighting — reading our theme's CSS variables so it matches light, dark, and every accent theme without extra styling.

## Why not Algolia or a hosted service

For a personal blog, Pagefind is enough: no monthly cost, no API keys, no third-party request on every keystroke. The tradeoff is that it only indexes what's in the build output, and only becomes available after a full build — which is fine for content that doesn't change every minute.
