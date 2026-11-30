"use client";

import { useMemo } from "react";
import { useStore } from "@/lib/store";
import { selectMoodRgb } from "@/lib/mood-accent";

// A faint, full-viewport wash in the active collection's color — the part
// of the color-bleed system that reaches views ImagePanel never covers
// (collections, materials, and anything else full-width), so switching
// collections changes the whole room, not just the 40% panel. Deliberately
// subtler than ImagePanel's own glow: this is ambient, not a focal point.
export function MoodAtmosphere() {
  const collections = useStore((s) => s.collections);
  const moodRgb = useMemo(() => selectMoodRgb(collections), [collections]);

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-0"
      style={{
        background: `radial-gradient(ellipse 1400px 900px at 15% -10%, rgba(${moodRgb},0.1), transparent 60%)`,
        transition: "background 1.2s ease",
      }}
    />
  );
}
