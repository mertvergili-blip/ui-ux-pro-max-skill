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

// Positions are rounded so the server and the browser print the same markup.
const at = (cx: number, cy: number, r: number, deg: number) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return [Math.round((cx + r * Math.cos(a)) * 100) / 100, Math.round((cy + r * Math.sin(a)) * 100) / 100];
};

function Ticks({ cx, cy, r, from, sweep, count, lit }: { cx: number; cy: number; r: number; from: number; sweep: number; count: number; lit: number }) {
  const step = sweep / count;
  return Array.from({ length: sweep === 360 ? count : count + 1 }, (_, i) => {
    const hand = i === Math.round(lit);
    const long = i % 5 === 0;
    const [x1, y1] = at(cx, cy, r, from + i * step);
    const [x2, y2] = at(cx, cy, r - (hand ? 24 : long ? 15 : 9), from + i * step);
    return (
      <line
        key={i}
        x1={x1} y1={y1} x2={x2} y2={y2}
        strokeLinecap="round"
        strokeWidth={hand ? 3.5 : 1.3}
        stroke={hand ? "var(--tint)" : "white"}
        strokeOpacity={hand || i < lit ? 1 : 0.28}
        className="transition-[stroke-opacity] duration-200"
      />
    );
  });
}

// Half a clock face you can drag: how long to work, in five-minute steps.
export function MinutesDial({ value, onChange }: { value: number; onChange: (minutes: number) => void }) {
  return (
    <div className="relative mx-auto w-full max-w-[300px] rounded-[24px] has-focus-visible:outline-2 has-focus-visible:outline-tint">
      <svg viewBox="0 0 300 138" aria-hidden className="block w-full">
        <path d="M46 134 A104 104 0 0 1 254 134" fill="none" stroke="white" strokeOpacity="0.4" strokeWidth="1.4" strokeDasharray="0.1 7" strokeLinecap="round" />
        <Ticks cx={150} cy={134} r={130} from={-90} sweep={180} count={60} lit={value} />
      </svg>
      <p aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center">
        <span className="dot text-[62px]">{value}</span>
        <span className="mt-1 text-[14px] text-white/80">dakika</span>
      </p>
      <input
        type="range"
        min={5}
        max={60}
        step={5}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label="Odak süresi"
        aria-valuetext={`${value} dakika`}
        className="absolute inset-0 h-full w-full cursor-grab touch-pan-y opacity-0 active:cursor-grabbing"
      />
    </div>
  );
}

// A full hour as a clock face; the hand runs back as the time does.
export function Countdown({ seconds, text }: { seconds: number; text: string }) {
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[272px]">
      <svg viewBox="0 0 272 272" aria-hidden className="block w-full">
        <circle cx="136" cy="136" r="104" fill="none" stroke="white" strokeOpacity="0.35" strokeWidth="1.4" strokeDasharray="0.1 7" strokeLinecap="round" />
        <Ticks cx={136} cy={136} r={133} from={0} sweep={360} count={60} lit={Math.min(59, Math.ceil(seconds / 60))} />
      </svg>
      <p className="absolute inset-0 flex items-center justify-center"><Figure text={text} className="text-[60px]" /></p>
    </div>
  );
}

// The day travels along the arc and sets on the right.
export function SunArc({ value }: { value: number }) {
  const v = Math.max(0, Math.min(1, value));
  const x = Math.round((8 + v * 124) * 100) / 100;
  const y = Math.round((44 - Math.sqrt(Math.max(0, 1 - ((x - 70) / 62) ** 2)) * 36) * 100) / 100;
  return (
    <svg viewBox="0 0 140 52" preserveAspectRatio="xMinYMid meet" aria-hidden className="block h-[52px] w-full max-w-[180px]">
      <path d="M8 44 A62 36 0 0 1 132 44" fill="none" stroke="white" strokeOpacity="0.75" strokeWidth="1.3" strokeDasharray="0.1 5" strokeLinecap="round" />
      <path d="M0 44 H140" stroke="white" strokeOpacity="0.35" strokeWidth="0.8" />
      <circle cx={x} cy={y} r="8" fill="var(--tint)" opacity="0.25" />
      <circle cx={x} cy={y} r="4.2" fill="var(--tint)" />
    </svg>
  );
}
