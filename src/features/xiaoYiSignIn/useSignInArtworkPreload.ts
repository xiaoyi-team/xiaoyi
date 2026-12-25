import { useEffect, type RefObject } from "react";
import {
  calendarPaper, coverFold, coverLeft, coverRight, iris, photoCover,
  quotePaper, rewardsPaper, rewardsPaperMobile, titlePaper,
} from "./sign-in-critical-artwork";
import { readBoardScale } from "./sign-in-viewport";

export function useSignInArtworkPreload(enabled: boolean, opened: RefObject<boolean>) {
  useEffect(() => {
    if (!enabled || opened.current) return;

    let active = true;
    let frame: number;
    let cancelIdle: (() => void) | undefined;
    const images: HTMLImageElement[] = [];
    const batches = [
      () => [iris, photoCover, calendarPaper],
      () => [coverLeft, coverRight, quotePaper],
      () => [coverFold, titlePaper, readBoardScale() === null ? rewardsPaperMobile : rewardsPaper],
    ];
    const remaining = batches.values();

    function scheduleBatch() {
      if (!active || opened.current) return;
      const { value: batch } = remaining.next();
      if (!batch) return;

      const loadBatch = () => {
        if (!active || opened.current || document.visibilityState !== "visible") return;
        const decoding = batch().map((src) => {
          const image = new Image();
          image.fetchPriority = "low";
          image.src = src;
          images.push(image);
          return image.decode();
        });
        void Promise.allSettled(decoding).then(scheduleBatch);
      }

      if (typeof window.requestIdleCallback === "function") {
        const id = window.requestIdleCallback(loadBatch);
        cancelIdle = () => window.cancelIdleCallback(id);
      } else {
        const id = window.setTimeout(loadBatch, 100);
        cancelIdle = () => window.clearTimeout(id);
      }
    }

    // Allow the visible scene commit a paint opportunity before scheduling artwork.
    frame = window.requestAnimationFrame(() => {
      frame = window.requestAnimationFrame(scheduleBatch);
    });

    return () => {
      active = false;
      window.cancelAnimationFrame(frame);
      cancelIdle?.();
      // Leave in-flight requests available to the board's own image elements.
      images.length = 0;
    };
  }, [enabled, opened]);
}
