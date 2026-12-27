"use client";

import { useEffect, useState } from "react";

const COINS = [
  { id: "bitcoin", name: "Bitcoin" },
  { id: "ethereum", name: "Ethereum" },
  { id: "solana", name: "Solana" },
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
      <ul className="tabular-nums">
        {COINS.map(({ id, name }) => {
          const coin = prices[id];
          const change = coin?.usd_24h_change;
          return (
            <li key={id} className="flex items-baseline border-b border-rule py-2 last:border-0">
              <span className="flex-1">{name}</span>
              <span className="font-semibold">
                {coin ? `$${coin.usd.toLocaleString("tr-TR", { maximumFractionDigits: coin.usd > 100 ? 0 : 2 })}` : "–"}
              </span>
              <span className={`w-[72px] text-right text-[14px] ${change === undefined ? "" : change >= 0 ? "text-good" : "text-danger"}`}>
                {change !== undefined && `${change >= 0 ? "+" : "−"}%${Math.abs(change).toFixed(1).replace(".", ",")}`}
              </span>
            </li>
          );
        })}
      </ul>
      {failed && <p className="mt-1 text-[14px] text-ink-3">Fiyatlar şu an güncellenemiyor.</p>}
    </>
  );
}
