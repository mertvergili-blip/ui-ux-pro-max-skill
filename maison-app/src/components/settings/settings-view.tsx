"use client";

import { useEffect, useState } from "react";
import { subscribeUser, unsubscribeUser } from "@/app/actions";
import { useStore } from "@/lib/store";
import { compileYearArchive, downloadTextFile } from "@/lib/year-archive";
import { selectCurrentStreak } from "@/lib/streak";
import { dateKey } from "@/lib/dates";
import { Button, PageHeader } from "@/components/ui";

function Row({ title, detail, children }: { title: string; detail?: string; children: React.ReactNode }) {
  return (
    <li className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-rule px-5 py-4 last:border-0">
      <div className="min-w-[200px] flex-1">
        <h2 className="font-semibold">{title}</h2>
        {detail && <p className="text-[15px] text-ink-2">{detail}</p>}
      </div>
      {children}
    </li>
  );
}

function keyBytes(base64: string) {
  const raw = atob((base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

function Notifications() {
  const [state, setState] = useState<"unsupported" | "off" | "on" | "blocked">("unsupported");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) return;
    let cancelled = false;
    (async () => {
      const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });
      const sub = await reg.pushManager.getSubscription();
      if (!cancelled) setState(sub ? "on" : Notification.permission === "denied" ? "blocked" : "off");
    })().catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const toggle = async () => {
    setBusy(true);
    try {
      const reg = await navigator.serviceWorker.ready;
      if (state === "on") {
        const sub = await reg.pushManager.getSubscription();
        if (sub) {
          await unsubscribeUser(sub.endpoint);
          await sub.unsubscribe();
        }
        setState("off");
      } else {
        const sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: keyBytes(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? ""),
        });
        await subscribeUser(JSON.parse(JSON.stringify(sub)));
        setState("on");
      }
    } catch {
      setState(Notification.permission === "denied" ? "blocked" : "off");
    }
    setBusy(false);
  };

  const detail = {
    unsupported: "iPhone'da önce Paylaş menüsünden Ana Ekrana Ekle, sonra oradan aç.",
    blocked: "Tarayıcı ayarlarından bu siteye bildirim izni ver.",
    off: "Teslim tarihleri ve akşam günlük hatırlatması.",
    on: "Teslim tarihleri ve akşam günlük hatırlatması açık.",
  }[state];

  return (
    <Row title="Bildirimler" detail={detail}>
      {(state === "on" || state === "off") && (
        <Button onClick={toggle} disabled={busy}>{state === "on" ? "Kapat" : "Aç"}</Button>
      )}
    </Row>
  );
}

export function SettingsView() {
  const [leaving, setLeaving] = useState(false);

  const backup = async () => {
    const res = await fetch("/api/state");
    const { data } = await res.json();
    downloadTextFile(`maison-yedek-${dateKey()}.json`, JSON.stringify(data ?? {}, null, 2));
  };

  const year = () => {
    const s = useStore.getState();
    const y = new Date().getFullYear();
    downloadTextFile(
      `maison-${y}-arsiv.txt`,
      compileYearArchive({
        collections: s.collections,
        journalEntries: s.journalEntries.filter((e) => e.date.startsWith(String(y))),
        streak: selectCurrentStreak(s.journalEntries),
        year: y,
      })
    );
  };

  return (
    <div className="max-w-[720px]">
      <PageHeader title="Ayarlar" />
      <ul className="sheet">
        <Notifications />
        <Row title="Yedek" detail="Görev, not, günlük ve proje kayıtların. Fotoğraflar dahil değil.">
          <Button onClick={backup}>İndir</Button>
        </Row>
        <Row title="Yıl özeti" detail="Projelerin ve günlüğünden kısa bir metin dosyası.">
          <Button onClick={year}>İndir</Button>
        </Row>
        <Row title="Oturum">
          <Button
            disabled={leaving}
            onClick={async () => {
              setLeaving(true);
              await fetch("/api/logout", { method: "POST" }).catch(() => {});
              window.location.href = "/login";
            }}
          >
            Çıkış yap
          </Button>
        </Row>
      </ul>
    </div>
  );
}
