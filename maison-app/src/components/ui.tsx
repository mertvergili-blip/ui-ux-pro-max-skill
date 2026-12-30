"use client";

import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Plus, Search } from "lucide-react";
import { useStore } from "@/lib/store";

const VARIANTS = {
  primary: "bg-tint text-black",
  quiet: "bg-white/12 text-ink",
  text: "text-ink-2",
  danger: "text-danger",
} as const;

export function Button({
  variant = "quiet",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof VARIANTS }) {
  const plain = variant === "text" || variant === "danger";
  return (
    <button
      type="button"
      {...props}
      className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full text-[16px] transition-[opacity,scale] active:scale-[0.97] active:opacity-60 ${
        plain ? "px-2.5" : "px-5 font-semibold"
      } ${VARIANTS[variant]} ${className}`}
    />
  );
}

export function IconButton({
  label,
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      {...props}
      className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink transition-[opacity,scale] active:scale-95 active:opacity-50 ${className}`}
    />
  );
}

export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  className = "",
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <div role="group" aria-label={label} className={`relative flex rounded-full bg-[#161618] p-1 shadow-[inset_0_1px_2px_rgb(0_0_0/0.6)] ${className}`}>
      <span
        aria-hidden
        className="absolute inset-y-1 left-1 rounded-full bg-white transition-transform duration-[380ms] ease-(--spring)"
        style={{ width: `calc((100% - 8px) / ${options.length})`, transform: `translateX(${options.findIndex((o) => o.value === value) * 100}%)` }}
      />
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={`relative min-h-9 min-w-0 flex-1 rounded-full px-3 text-[14px] transition-colors after:absolute after:-inset-y-1.5 after:inset-x-0 ${
            value === o.value ? "font-semibold text-black" : "font-medium text-ink-2"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

// Large title that hands over to a compact one as the page scrolls under it.
// On a phone, adding lives in the dock.
export function PageHeader({
  title,
  eyebrow,
  leading,
  actions,
}: {
  title: string;
  eyebrow?: string;
  leading?: ReactNode;
  actions?: ReactNode;
}) {
  const setCaptureOpen = useStore((s) => s.setCaptureOpen);
  const setSearchOpen = useStore((s) => s.setSearchOpen);
  const mark = useRef<HTMLDivElement>(null);
  const [compact, setCompact] = useState(false);

  useEffect(() => {
    const el = mark.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setCompact(!entry.isIntersecting), {
      rootMargin: "-56px 0px 0px 0px",
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <div
        className={`sticky top-0 z-10 -mx-4 flex items-center px-4 pt-[env(safe-area-inset-top)] lg:-mx-10 lg:px-10 ${
          compact ? "bar" : ""
        }`}
      >
        <div className="flex min-h-[60px] min-w-0 flex-1 items-center">{leading}</div>
        <span
          aria-hidden
          className={`max-w-[45%] truncate font-semibold transition-opacity duration-200 ${compact ? "opacity-100" : "opacity-0"}`}
        >
          {title}
        </span>
        <div className="flex flex-1 items-center justify-end gap-2">
          {actions}
          <IconButton label="Ara" onClick={() => setSearchOpen(true)} className="bg-white/10 lg:hidden">
            <Search size={19} />
          </IconButton>
          <IconButton label="Ekle" title="Kısayol: N" onClick={() => setCaptureOpen(true)} className="!hidden bg-tint !text-black lg:!inline-flex">
            <Plus size={22} strokeWidth={2.2} />
          </IconButton>
        </div>
      </div>
      <header className="mb-3">
        {eyebrow && <p className="text-[15px] font-semibold text-ink-3">{eyebrow}</p>}
        <h1 className="text-[40px] font-medium leading-[1.08] tracking-[-0.045em]">{title}</h1>
        <div ref={mark} />
      </header>
    </>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-1.5 flex min-h-11 px-1 items-center justify-between gap-3">
      <h2 className="text-[20px] font-medium tracking-[-0.025em]">{children}</h2>
      {action}
    </div>
  );
}

// ContentUnavailableView: one symbol, one line, one action.
export function Empty({ icon, title, action }: { icon: ReactNode; title: string; action?: ReactNode }) {
  return (
    <div className="flex min-h-[46dvh] flex-col items-center justify-center gap-3 text-center">
      <span className="text-ink-3">{icon}</span>
      <p className="text-[20px] font-medium tracking-[-0.025em]">{title}</p>
      {action}
    </div>
  );
}

// A native modal dialog, so focus trap, Escape and the inert background come
// from the browser. Rises as a sheet on a phone, centred window from sm up.
export function Dialog({
  title,
  onClose,
  children,
  closeLabel = "Bitti",
  action,
  wide,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  closeLabel?: string;
  action?: ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (el && !el.open) el.showModal();
  }, []);

  const close = <Button variant="text" onClick={onClose} className={action ? "" : "font-semibold"}>{closeLabel}</Button>;

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className={`m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto rounded-t-[36px] bg-paper p-0 text-ink sm:m-auto sm:rounded-[36px] ${
        wide ? "sm:max-w-[760px]" : "sm:max-w-[500px]"
      }`}
    >
      <div className="bar sticky top-0 z-10 grid min-h-16 grid-cols-[1fr_auto_1fr] items-center px-3">
        <div className="justify-self-start">{action && close}</div>
        <h2 className="font-semibold">{title}</h2>
        <div className="justify-self-end">{action ?? close}</div>
      </div>
      <div className="px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-2">{children}</div>
    </dialog>
  );
}
