---
title: Building this blog with Astro
description: Why I picked Astro for a fast, minimal, content-first personal site — and how the theme system works under the hood.
pubDate: 2026-06-02
heroImage: ./hero.svg
heroImageAlt: Abstract gradient banner
tags: [astro, web-dev, meta]
---

I wanted a blog that gets out of the way: fast to load, pleasant to read, and simple to write for. After trying a few frameworks, I landed on [Astro](https://astro.build).

## Why Astro

Astro ships zero JavaScript by default and only hydrates the bits that actually need interactivity — the theme toggle, the search box. Everything else is plain HTML and CSS rendered at build time. For a content site like this, that's exactly the tradeoff I want.

## The theme system

Rather than a single light/dark toggle, this site supports a handful of accent themes (Default, Sunset, Forest, Ocean, Grape) layered on top of light/dark mode. It works with two independent state pieces stored in `localStorage`:

```ts
localStorage.setItem('mode', 'dark');   // light | dark
localStorage.setItem('theme', 'ocean'); // accent palette
```

A small inline script runs before first paint and applies both as attributes on `<html>`, so there's no flash of the wrong theme:

```html
<script>
  const root = document.documentElement;
  root.classList.toggle('dark', mode === 'dark');
  root.setAttribute('data-theme', theme);
</script>
```

Every color in the site is a CSS custom property scoped to that attribute combination, so switching themes is instant and requires no JavaScript re-render.

## What's next

I'm planning to write about the specific pieces — content collections, the search implementation with Pagefind, and wiring up comments with giscus. Stick around.
