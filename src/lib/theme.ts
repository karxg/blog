export const THEMES = [
  { id: 'default', label: 'Default' },
  { id: 'sunset', label: 'Sunset' },
  { id: 'forest', label: 'Forest' },
  { id: 'ocean', label: 'Ocean' },
  { id: 'grape', label: 'Grape' },
] as const;

export type ThemeId = (typeof THEMES)[number]['id'];

/**
 * Inlined into <head> so theme + light/dark mode apply before first paint.
 * Kept as a string (not a module import) so Astro can inject it verbatim
 * into a blocking inline <script>.
 */
export const noFlashScript = `
(function () {
  try {
    var root = document.documentElement;
    var storedMode = localStorage.getItem('mode');
    var storedTheme = localStorage.getItem('theme');
    var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    var mode = storedMode || (prefersDark ? 'dark' : 'light');
    root.classList.toggle('dark', mode === 'dark');
    root.setAttribute('data-theme', storedTheme || 'default');
  } catch (e) {}
})();
`;
