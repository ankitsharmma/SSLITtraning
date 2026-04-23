import Autoplay from "embla-carousel-autoplay";

/** Options so autoplay keeps running: links inside slides won't stop it; no stop at last snap when loop off */
const base = {
  playOnInit: true,
  stopOnInteraction: false,
  stopOnMouseEnter: false,
  stopOnFocusIn: false,
  stopOnLastSnap: false,
  jump: false,
} as const;

export function createCarouselAutoplay(delayMs: number) {
  return Autoplay({ ...base, delay: delayMs });
}

/**
 * Embla Autoplay only starts if scroll snaps > 1. Narrower % = peek of next slide → multiple snaps
 * even when 3 featured courses or 3 testimonials load.
 */
export const carouselItemPeek =
  "pl-3 min-w-0 shrink-0 grow-0 basis-[86%] min-[480px]:basis-[52%] md:basis-[44%] lg:basis-[38%] xl:basis-[34%]";
