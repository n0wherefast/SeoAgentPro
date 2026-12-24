/**
 * Thresholds of the backend rules (backend/app/modules/seo_detection_unified.py).
 * Keep the two files in sync: every scan and every view must judge a page the same way.
 */
export const SEO_RULES = {
  titleMin: 30,
  titleMax: 60,
  descriptionMin: 120,
  descriptionMax: 160,
  minWords: 300,
  minInternalLinks: 3,
} as const;

/** Words of visible text as counted by the backend scraper (fallback: paragraphs). */
export function pageWordCount(scrape: { word_count?: number | null; paragraphs?: string[] | null } | null | undefined): number {
  if (typeof scrape?.word_count === "number") return scrape.word_count;
  return (scrape?.paragraphs ?? []).join(" ").split(/\s+/).filter(Boolean).length;
}

/** Internal / external link counts, whatever shape the scan stored them in. */
export function linkCounts(scrape: any): { internal: number; external: number } {
  const links: any[] = Array.isArray(scrape?.links) ? scrape.links : [];
  const internal = scrape?.links_internal ?? links.filter((l) => l && !l.is_external).length;
  const external = scrape?.links_external ?? links.filter((l) => l?.is_external).length;
  return { internal, external };
}
