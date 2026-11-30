"use client";

import { useMemo, useState } from "react";
import type { Material } from "@/lib/store/types";

// What used to sit in this space on desktop: nothing — Materials is a
// full-width view (no ImagePanel), so once the grid ran out of cards the
// rest of the row was just dot-grid background. This turns that space into
// a read of the archive itself: real counts and a real supplier breakdown,
// not a decorative glow.
function StatsBody({
  materials,
  bySupplier,
  recent,
}: {
  materials: Material[];
  bySupplier: [string, number][];
  recent: Material[];
}) {
  const maxCount = bySupplier[0]?.[1] ?? 1;

  if (materials.length === 0) {
    return (
      <p className="max-w-[220px] text-[12px] leading-relaxed text-muted">
        Henüz kumaş yok. İlk kumaşını ekleyince tedarikçi dağılımı ve
        istatistiklerin burada toplanmaya başlayacak.
      </p>
    );
  }

  return (
    <>
      <div className="mb-7 flex gap-7">
        <div>
          <p className="font-serif text-[28px] italic leading-none text-bone">
            {materials.length}
          </p>
          <p className="mt-1 text-[10px] uppercase tracking-[1.5px] text-muted">
            toplam kumaş
          </p>
        </div>
        <div>
          <p className="font-serif text-[28px] italic leading-none text-bone">
            {bySupplier.length}
          </p>
          <p className="mt-1 text-[10px] uppercase tracking-[1.5px] text-muted">
            tedarikçi
          </p>
        </div>
      </div>

      {bySupplier.length > 0 && (
        <>
          <p className="mb-3 text-[9.5px] uppercase tracking-[2px] text-muted">
            Tedarikçiye göre dağılım
          </p>
          <div className="mb-7 flex flex-col gap-2.5">
            {bySupplier.map(([supplier, count]) => (
              <div key={supplier}>
                <div className="mb-1.5 flex items-center justify-between text-[11px] text-bone-dim">
                  <span className="truncate pr-2">{supplier}</span>
                  <span className="flex-shrink-0 text-muted">{count}</span>
                </div>
                <div className="h-1 rounded-full bg-white/5">
                  <div
                    className="h-full rounded-full bg-gold/70"
                    style={{ width: `${(count / maxCount) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {recent.length > 0 && (
        <>
          <p className="mb-3 text-[9.5px] uppercase tracking-[2px] text-muted">
            Son eklenen
          </p>
          <div className="flex flex-col gap-2">
            {recent.map((m) => (
              <div key={m.id} className="flex items-center justify-between text-[12px]">
                <span className="truncate pr-2 text-bone-dim">{m.name}</span>
                <span
                  className="h-2 w-2 flex-shrink-0 rounded-full ring-1 ring-white/15"
                  style={{ background: m.colorTag }}
                />
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
}

export function MaterialsStatsPanel({ materials }: { materials: Material[] }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const bySupplier = useMemo(() => {
    const counts = new Map<string, number>();
    for (const m of materials) {
      const key = m.supplier.trim() || "Tedarikçi belirtilmedi";
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [materials]);

  const recent = useMemo(
    () => [...materials].sort((a, b) => b.createdAt - a.createdAt).slice(0, 3),
    [materials]
  );

  return (
    <>
      {/* Mobile/tablet — the fixed sidebar below has no room here, so this
          collapses to a tap-to-expand summary instead of disappearing
          outright (which is what used to happen: the stats simply never
          rendered under lg). */}
      <div className="mt-8 border-t border-line pt-5 lg:hidden">
        <button
          onClick={() => setMobileOpen((v) => !v)}
          className="flex w-full items-center justify-between text-left"
          aria-expanded={mobileOpen}
        >
          <span className="text-[9.5px] uppercase tracking-[2.5px] text-muted">
            Materyal İstatistikleri · {materials.length}
          </span>
          <svg
            viewBox="0 0 24 24"
            className={`h-4 w-4 flex-shrink-0 text-muted transition-transform duration-250 ${mobileOpen ? "rotate-180" : ""}`}
            fill="none"
          >
            <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        {mobileOpen && (
          <div className="mt-5">
            <StatsBody materials={materials} bySupplier={bySupplier} recent={recent} />
          </div>
        )}
      </div>

      {/* Desktop sidebar — always visible, no disclosure needed at this width. */}
      <div className="hidden w-[300px] flex-shrink-0 pt-2 lg:block">
        <p className="mb-5 text-[9.5px] uppercase tracking-[2.5px] text-muted">
          Materyal İstatistikleri
        </p>
        <StatsBody materials={materials} bySupplier={bySupplier} recent={recent} />
      </div>
    </>
  );
}
