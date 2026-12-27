"use client";

import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Plus, Search } from "lucide-react";
import { useStore } from "@/lib/store";

const VARIANTS = {
  primary: "bg-tint text-white hover:bg-tint-press",
  quiet: "bg-sunk text-tint",
  text: "text-tint",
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
      className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-control text-[17px] transition-opacity active:opacity-50 ${
        plain ? "px-2" : "px-4 font-semibold"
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
      className={`inline-flex h-11 w-11 shrink-0 items-center justify-center text-tint transition-opacity active:opacity-40 ${className}`}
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
    <div role="group" aria-label={label} className={`flex rounded-[9px] bg-sunk p-[2px] ${className}`}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={`relative min-h-8 min-w-0 flex-1 rounded-[7px] px-3 text-[14px] transition-colors after:absolute after:-inset-y-1.5 after:inset-x-0 ${
            value === o.value ? "bg-(--raised) font-semibold shadow-[0_1px_4px_rgb(0_0_0/0.14)]" : "font-medium"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

// Large title that hands over to a compact one in a translucent bar as the
// page scrolls under it.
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
        className={`sticky top-0 z-10 -mx-4 flex items-center px-2 pt-[env(safe-area-inset-top)] lg:-mx-10 lg:px-8 ${
          compact ? "bar shadow-[0_0.5px_0_var(--separator)]" : ""
        }`}
      >
        <div className="flex min-h-[52px] min-w-0 flex-1 items-center">{leading}</div>
        <span
          aria-hidden
          className={`max-w-[45%] truncate font-semibold transition-opacity duration-200 ${compact ? "opacity-100" : "opacity-0"}`}
        >
          {title}
        </span>
        <div className="flex flex-1 items-center justify-end">
          {actions}
          <IconButton label="Ara" onClick={() => setSearchOpen(true)} className="lg:hidden">
            <Search size={22} />
          </IconButton>
          <IconButton label="Ekle" title="Kısayol: N" onClick={() => setCaptureOpen(true)}>
            <Plus size={26} strokeWidth={1.9} />
          </IconButton>
        </div>
      </div>
      <header className="mb-4">
        {eyebrow && <p className="text-[15px] font-semibold text-ink-3">{eyebrow}</p>}
        <h1 className="text-[34px] font-bold leading-[1.2] tracking-[-0.022em]">{title}</h1>
        <div ref={mark} />
      </header>
    </>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-1 flex min-h-11 items-center justify-between gap-3">
      <h2 className="text-[22px] font-bold tracking-[-0.018em]">{children}</h2>
      {action}
    </div>
  );
}

// ContentUnavailableView: one symbol, one line, one action.
export function Empty({ icon, title, action }: { icon: ReactNode; title: string; action?: ReactNode }) {
  return (
    <div className="flex min-h-[46dvh] flex-col items-center justify-center gap-3 text-center">
      <span className="text-ink-3">{icon}</span>
      <p className="text-[22px] font-bold tracking-[-0.018em]">{title}</p>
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
      className={`m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto rounded-t-[14px] bg-paper p-0 text-ink sm:m-auto sm:rounded-[14px] sm:shadow-2xl ${
        wide ? "sm:max-w-[760px]" : "sm:max-w-[500px]"
      }`}
    >
      <div className="bar sticky top-0 z-10 grid min-h-14 grid-cols-[1fr_auto_1fr] items-center px-2">
        <div className="justify-self-start">{action && close}</div>
        <h2 className="font-semibold">{title}</h2>
        <div className="justify-self-end">{action ?? close}</div>
      </div>
      <div className="px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-2">{children}</div>
    </dialog>
  );
}
