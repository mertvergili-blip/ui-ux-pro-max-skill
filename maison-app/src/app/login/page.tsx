"use client";

import { useState } from "react";
import { glow } from "@/components/gauge";

export default function LoginPage() {
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: password.trim() }),
      });
      if (res.ok) {
        window.location.href = "/";
        return;
      }
      const data = await res.json().catch(() => null);
      setError(data?.error ?? "Şifre yanlış.");
    } catch {
      setError("Bağlantı kurulamadı, tekrar dene.");
    }
    setLoading(false);
  };

  return (
    <main className="relative flex min-h-dvh items-center justify-center px-6">
      <form onSubmit={submit} className="glow alive w-full max-w-[360px] p-6 pt-9" style={glow("var(--color-blue)")}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icon" alt="" width={84} height={84} className="mx-auto mb-5 rounded-[24px]" />
        <h1 className="mb-7 text-center text-[34px] font-medium tracking-[-0.04em]">Maison</h1>
        <label htmlFor="password" className="sr-only">
          Şifre
        </label>
        <div className="relative">
          <input
            id="password"
            type={visible ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoFocus
            autoComplete="current-password"
            aria-invalid={Boolean(error)}
            aria-describedby={error ? "login-error" : undefined}
            placeholder="Şifre"
            className="field !min-h-14 !rounded-full !bg-black/45 !pl-6 pr-20"
          />
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            className="absolute inset-y-0 right-0 px-5 text-[15px] text-white/85"
          >
            {visible ? "Gizle" : "Göster"}
          </button>
        </div>
        {error && (
          <p id="login-error" role="alert" className="mt-2 text-[14px] text-danger">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={loading || !password}
          className="mt-3 h-14 w-full rounded-full bg-tint font-semibold text-black disabled:bg-white/12 disabled:text-white disabled:opacity-60 active:opacity-60"
        >
          {loading ? "Giriliyor…" : "Giriş yap"}
        </button>
      </form>
    </main>
  );
}
