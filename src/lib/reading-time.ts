const WORDS_PER_MINUTE = 200;

export function readingMinutes(rawContent: string): number {
  const words = rawContent.trim().split(/\s+/).length;
  return Math.max(1, Math.round(words / WORDS_PER_MINUTE));
}

export function readingTime(rawContent: string): string {
  return `${readingMinutes(rawContent)} min read`;
}
