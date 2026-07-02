"use client";

import { useEffect, type RefObject } from "react";
import { clampPage, pickDominantPage } from "../utils/page-sync";

type Options = {
  scrollRef: RefObject<HTMLElement | null>;
  pageNumbers: number[];
  currentPage: number;
  numPages: number;
  scrollLocked: boolean;
  onPageVisible: (pageNumber: number) => void;
};

/** Updates current page from viewer scroll (IntersectionObserver). */
export function usePageScrollSync({
  scrollRef,
  pageNumbers,
  currentPage,
  numPages,
  scrollLocked,
  onPageVisible,
}: Options) {
  useEffect(() => {
    const root = scrollRef.current;
    if (!root || pageNumbers.length === 0) return;

    const ratios = new Map<number, number>();

    const observer = new IntersectionObserver(
      (entries) => {
        if (scrollLocked) return;

        for (const entry of entries) {
          const match = entry.target.id.match(/^pdf-page-(\d+)$/);
          if (!match) continue;
          ratios.set(Number(match[1]), entry.intersectionRatio);
        }

        const dominant = pickDominantPage(
          [...ratios.entries()].map(([pageNumber, ratio]) => ({ pageNumber, ratio }))
        );

        if (dominant !== null && dominant !== currentPage) {
          onPageVisible(clampPage(dominant, numPages));
        }
      },
      { root, threshold: [0, 0.15, 0.35, 0.55, 0.75, 1] }
    );

    for (const pageNumber of pageNumbers) {
      const el = document.getElementById(`pdf-page-${pageNumber}`);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [scrollRef, pageNumbers, numPages, onPageVisible, scrollLocked, currentPage]);
}
