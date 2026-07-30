---
title: A practical guide to Astro content collections
description: How type-safe content collections keep frontmatter honest and make querying posts a one-liner.
pubDate: 2026-06-14
tags: [astro, web-dev]
---

Astro's content collections give every Markdown file a schema, checked at build time. If a post is missing a `pubDate` or has `tags` as a string instead of an array, the build fails loudly instead of shipping a broken page.

## Defining a schema

```ts
// src/content.config.ts
import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const blog = defineCollection({
  loader: glob({ base: './src/content/blog', pattern: '**/*.{md,mdx}' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
  }),
});

export const collections = { blog };
```

## Querying posts

Once defined, `getCollection` gives you fully typed entries:

```ts
import { getCollection } from 'astro:content';

const posts = await getCollection('blog', ({ data }) => !data.draft);
```

Combine that with `Astro.props` and `paginate()` in `getStaticPaths` and you get a paginated blog index with almost no boilerplate — see `src/pages/blog/index.astro` in this repo for the full implementation.

## Drafts

Setting `draft: true` in frontmatter excludes a post from collection queries used across the site (index, listing, tags, RSS, sitemap) without deleting the file — handy for writing in public without publishing early.
