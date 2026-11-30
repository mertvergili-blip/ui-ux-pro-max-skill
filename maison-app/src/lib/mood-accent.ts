import type { CollectionFolder } from "./store/types";

// Collections already carry an `accent` as a CSS var reference (e.g.
// "var(--color-gold)") so swatches/borders can use it directly. The
// ambient atmosphere (ImagePanel glow, the app-wide wash) needs the same
// color as a raw rgb triple so it can be dropped into an alpha-varying
// radial-gradient — this is the one place that mapping lives.
const ACCENT_RGB: Record<string, string> = {
  "var(--color-gold)": "196,164,105",
  "var(--color-blue)": "61,90,108",
  "var(--color-rose)": "168,102,106",
  "var(--color-sage)": "92,107,82",
  "var(--color-wine)": "122,46,46",
};

const DEFAULT_RGB = ACCENT_RGB["var(--color-gold)"];

export function accentToRgb(accent: string | undefined): string {
  if (!accent) return DEFAULT_RGB;
  return ACCENT_RGB[accent] ?? DEFAULT_RGB;
}

// The collection that should color the room right now — whichever one
// isn't archived yet (there's normally exactly one "in progress" project),
// falling back to the most recent entry so an all-archived archive still
// has an atmosphere instead of none.
export function selectMoodCollection(
  collections: CollectionFolder[]
): CollectionFolder | undefined {
  return collections.find((c) => c.status !== "Archived") ?? collections[0];
}

export function selectMoodRgb(collections: CollectionFolder[]): string {
  return accentToRgb(selectMoodCollection(collections)?.accent);
}
