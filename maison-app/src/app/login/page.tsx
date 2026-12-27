"use client";

import { useState } from "react";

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
    <main className="flex min-h-dvh items-center justify-center px-6">
      <form onSubmit={submit} className="w-full max-w-[340px]">
        <h1 className="mb-8 font-serif text-[44px] italic leading-none">Maison</h1>
        <label htmlFor="password" className="mb-1.5 block text-[15px] font-medium">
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
            className="field pr-20"
          />
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            className="absolute inset-y-0 right-0 px-3 text-[14px] font-medium text-ink-2 hover:text-ink"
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
          className="mt-5 h-12 w-full rounded-control bg-chalk font-semibold text-white hover:bg-chalk-deep"
        >
          {loading ? "Giriliyor…" : "Giriş yap"}
        </button>
      </form>
    </main>
  );
}
