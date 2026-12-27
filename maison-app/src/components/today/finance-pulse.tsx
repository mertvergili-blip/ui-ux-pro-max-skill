"use client";

import { useEffect, useState } from "react";

const COINS = [
  { id: "bitcoin", symbol: "BTC", name: "Bitcoin" },
  { id: "ethereum", symbol: "ETH", name: "Ethereum" },
  { id: "solana", symbol: "SOL", name: "Solana" },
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
      <ul className="sheet tabular-nums">
        {COINS.map(({ id, symbol, name }) => {
          const coin = prices[id];
          const change = coin?.usd_24h_change;
          return (
            <li key={id} className="ml-4 flex items-center border-b border-rule py-2.5 pr-4 last:border-0">
              <span className="flex-1"><span className="block font-semibold">{symbol}</span><span className="block text-[13px] text-ink-3">{name}</span></span>
              <span className="font-semibold">
                {coin ? `$${coin.usd.toLocaleString("tr-TR", { maximumFractionDigits: coin.usd > 100 ? 0 : 2 })}` : "–"}
              </span>
              <span className={`ml-4 min-w-[72px] rounded-[6px] px-2 py-1 text-right text-[15px] font-semibold ${change === undefined ? "" : change >= 0 ? "bg-[#1f7d35] text-white" : "bg-[#d1261d] text-white"}`}>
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
