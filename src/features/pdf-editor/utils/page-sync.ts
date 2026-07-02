export function clampPage(page: number, numPages: number): number {
  if (!Number.isFinite(page) || numPages < 1) return 1;
  return Math.min(numPages, Math.max(1, Math.round(page)));
}

export type PageVisibility = {
  pageNumber: number;
  ratio: number;
};

/** Pick the page with the largest visible intersection ratio. */
export function pickDominantPage(visibilities: PageVisibility[]): number | null {
  if (visibilities.length === 0) return null;

  let best = visibilities[0];
  for (let i = 1; i < visibilities.length; i++) {
    if (visibilities[i].ratio > best.ratio) {
      best = visibilities[i];
    }
  }

  return best.ratio > 0.1 ? best.pageNumber : null;
}
