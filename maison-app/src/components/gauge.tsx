import type { CSSProperties, ReactNode } from "react";

// Warm rims turn towards red at the far corner, blue ones towards violet.
const BLUES = ["var(--color-blue)", "#3f74ff", "#5b5bf0"];
export const glow = (rim: string) => ({ "--rim": rim, "--turn": BLUES.includes(rim) ? 34 : -30 }) as CSSProperties;

// A ruler of hairlines, lit up to `value` (0 to 1) with a lime marker there.
export function Ruler({ value, count = 41, className = "" }: { value: number; count?: number; className?: string }) {
  const at = Math.round(Math.max(0, Math.min(1, value)) * (count - 1));
  return (
    <span aria-hidden className={`flex h-7 items-end justify-between ${className}`}>
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          className={i === at ? "tick h-full w-[3px] rounded-full bg-tint shadow-[0_0_10px_var(--tint)]" : `w-px ${i % 5 === 0 ? "h-[70%]" : "h-[42%]"} ${i < at ? "bg-white" : "bg-white/30"}`}
        />
      ))}
    </span>
  );
}

// The dot face draws "." and ":" as crosses, so those are set as plain dots,
// and decimals drop to small text.
export function Figure({ text, className = "" }: { text: string; className?: string }) {
  const [whole, fraction] = text.split(",");
  return (
    <span className={`inline-flex items-baseline ${className}`}>
      <span className="sr-only">{text}</span>
      <span aria-hidden className="dot inline-flex items-baseline">
        {[...whole].map((c, i) =>
          c === "." ? (
            <span key={i} className="mx-[0.07em] h-[0.09em] w-[0.09em] rounded-full bg-current" />
          ) : c === ":" ? (
            <span key={i} className="mx-[0.12em] flex h-[0.42em] flex-col justify-between self-center">
              <span className="h-[0.09em] w-[0.09em] rounded-full bg-current" />
              <span className="h-[0.09em] w-[0.09em] rounded-full bg-current" />
            </span>
          ) : (
            <span key={i}>{c}</span>
          )
        )}
      </span>
      {fraction && <span aria-hidden className="ml-1 text-[0.5em] font-medium tabular-nums">,{fraction}</span>}
    </span>
  );
}

// One dot per item, filled when done.
export function Dots({ done, total }: { done: number; total: number }) {
  const shown = Math.min(total, 14);
  const filled = total ? Math.round((done / total) * shown) : 0;
  return (
    <span aria-hidden className="flex h-3 items-center gap-[5px]">
      {Array.from({ length: shown }, (_, i) => (
        <span key={i} className={`h-[6px] w-[6px] rounded-full ${i < filled ? "bg-tint" : "bg-white/25"}`} />
      ))}
    </span>
  );
}

// A centred scale: the marker sits left or right of zero.
export function Balance({ value, range }: { value: number; range: number }) {
  const at = 50 + (Math.max(-range, Math.min(range, value)) / range) * 50;
  return (
    <span aria-hidden className="relative block h-4">
      <span className="absolute inset-x-0 top-[11px] h-px bg-gradient-to-r from-white/10 via-white/80 to-white/10" />
      <span className="absolute left-1/2 top-[8px] h-[7px] w-px bg-white/80" />
      <span
        className="absolute top-0 -ml-[6px] border-x-[6px] border-t-[9px] border-x-transparent border-t-tint transition-[left] duration-500"
        style={{ left: `clamp(6px, ${at}%, calc(100% - 6px))` }}
      />
    </span>
  );
}

export function Stat({ rim, label, value, unit, children, className = "" }: { rim: string; label: string; value: ReactNode; unit?: string; children?: ReactNode; className?: string }) {
  return (
    <div className={`glow flex min-h-[148px] flex-col p-5 text-left ${className}`} style={glow(rim)}>
      <span className="line-clamp-2 text-[15px] leading-snug">{label}</span>
      <span className="mt-auto flex items-baseline gap-1.5 pt-3">
        <span className="dot text-[46px]">{value}</span>
        {unit && <span className="text-[14px] text-white/80">{unit}</span>}
      </span>
      {children && <span className="mt-3 block">{children}</span>}
    </div>
  );
}
