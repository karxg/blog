/**
 * Fill these in after enabling Discussions on your GitHub repo and
 * installing the giscus app: https://giscus.app
 *
 * Leave `enabled: false` to hide comments until configured.
 */
export const GISCUS = {
  enabled: false,
  repo: 'karxg/blog' as `${string}/${string}`,
  repoId: 'REPLACE_WITH_REPO_ID',
  category: 'Comments',
  categoryId: 'REPLACE_WITH_CATEGORY_ID',
  mapping: 'pathname' as const,
  strict: false,
  reactionsEnabled: true,
  emitMetadata: false,
  inputPosition: 'top' as const,
  lightTheme: 'light',
  darkTheme: 'dark_dimmed',
};
