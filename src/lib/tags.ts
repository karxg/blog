import type { CollectionEntry } from 'astro:content';

/** Most frequent tags across posts, most-common first, capped at `limit`. */
export function topTags(posts: CollectionEntry<'blog'>[], limit = 4): string[] {
  const counts = new Map<string, number>();
  for (const post of posts) {
    for (const tag of post.data.tags) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([tag]) => tag);
}
