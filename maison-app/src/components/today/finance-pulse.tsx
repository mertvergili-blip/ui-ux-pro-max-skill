"use client";

import { useEffect, useState } from "react";
import { Balance, Figure, glow } from "@/components/gauge";

const COINS = [
  { id: "bitcoin", name: "Bitcoin", rim: "var(--color-gold)" },
  { id: "ethereum", name: "Ethereum", rim: "#5b5bf0" },
  { id: "solana", name: "Solana", rim: "var(--color-sage)" },
] as const;

type Prices = Partial<Record<(typeof COINS)[number]["id"], { usd: number; usd_24h_change: number }>>;

export function FinancePulse() {
  const [prices, setPrices] = useState<Prices>({});
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch("/api/finance");
        if (!res.ok) throw new Error();
        const data = await res.json();
        if (cancelled || !data.prices) return;
        setPrices(data.prices);
        setFailed(false);
      } catch {
        if (!cancelled) setFailed(true);
      }
    };
    load();
    const interval = setInterval(load, 60000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  return (
    <>
      <ul className="grid grid-cols-2 gap-2.5">
        {COINS.map(({ id, name, rim }, i) => {
          const coin = prices[id];
          const change = coin?.usd_24h_change;
          return (
            <li key={id} className={`glow flex min-h-[132px] flex-col p-5 ${i === 0 ? "col-span-2" : ""}`} style={glow(rim)}>
              <span className="flex justify-between gap-2 text-[15px] font-medium">
                {name}
                {change !== undefined && <span className="tabular-nums">{change >= 0 ? "+" : "−"}%{Math.abs(change).toFixed(1).replace(".", ",")}</span>}
              </span>
              <span className={`mt-auto pt-4 leading-none ${i === 0 ? "text-[44px]" : "text-[29px]"}`}>
                {coin ? <Figure text={coin.usd.toLocaleString("tr-TR", { maximumFractionDigits: coin.usd > 100 ? 0 : 2 })} /> : "–"}
                <span className="sr-only"> dolar</span>
              </span>
              <span className="mt-3 block"><Balance value={change ?? 0} range={10} /></span>
            </li>
          );
        })}
      </ul>
      {failed && <p className="mt-2 px-1 text-[14px] text-ink-3">Fiyatlar şu an güncellenemiyor.</p>}
    </>
  );
}
