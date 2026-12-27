"use client";

import { useSaveStatus } from "./save-status";

const CACHE_KEY = "maison-cache-v2";
const PENDING_KEY = "maison-pending-v2";
const DEBOUNCE_MS = 700;
const RETRY_MS = 15_000;

// Nothing may be written until the saved state has been read. The store
// boots with empty defaults, and persist() writes on every set(), so an
// early write would replace the user's data with those defaults.
let ready = false;
let lastValue: string | null = null;
let queued: string | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
let pushing: Promise<void> | null = null;

function writeLocal(key: string, value: string | null) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // Quota or private mode: the server copy is still the source of truth.
  }
}

function readLocal(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

// A failed save stays reported until one succeeds.
function markSaving() {
  const { status, setStatus } = useSaveStatus.getState();
  if (status !== "error") setStatus("saving");
}

async function put(value: string): Promise<boolean> {
  try {
    const res = await fetch("/api/state", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: value,
      // Browsers cap keepalive bodies at 64KB.
      keepalive: value.length < 20_000,
    });
    if (res.status === 401) window.location.href = "/login";
    return res.ok;
  } catch {
    return false;
  }
}

// One request at a time, always the newest value, so a slow early write can
// never land on top of a later one.
async function drain() {
  while (queued !== null) {
    const value = queued;
    queued = null;
    markSaving();
    if (await put(value)) {
      if (queued === null) {
        writeLocal(PENDING_KEY, null);
        useSaveStatus.getState().setStatus("saved");
      }
    } else {
      queued ??= value;
      useSaveStatus.getState().setStatus("error");
      clearTimeout(timer);
      timer = setTimeout(() => void flushPendingWrite(), RETRY_MS);
      return;
    }
  }
}

export function flushPendingWrite(): Promise<void> {
  clearTimeout(timer);
  pushing ??= drain().finally(() => {
    pushing = null;
  });
  return pushing;
}

export const hasPendingWrite = () => queued !== null || pushing !== null;

export function setBaseline(value: string) {
  lastValue = value;
}

if (typeof window !== "undefined") {
  window.addEventListener("online", () => void flushPendingWrite());
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") void flushPendingWrite();
  });
}

export const dbStorage = {
  getItem: async (): Promise<string | null> => {
    // An edit that never reached the server is newer than what is there.
    const pending = readLocal(PENDING_KEY);
    if (pending) {
      ready = true;
      queued = pending;
      void flushPendingWrite();
      return pending;
    }
    try {
      const res = await fetch("/api/state", { cache: "no-store" });
      if (res.status === 401) window.location.href = "/login";
      if (!res.ok) throw new Error(`state ${res.status}`);
      const { data } = await res.json();
      ready = true;
      if (!data) return null;
      const value = JSON.stringify(data);
      writeLocal(CACHE_KEY, value);
      return value;
    } catch {
      const cached = readLocal(CACHE_KEY);
      if (!cached) throw new Error("state unavailable");
      ready = true;
      return cached;
    }
  },

  setItem: (_name: string, value: string): void => {
    if (!ready || value === lastValue) return;
    lastValue = value;
    queued = value;
    writeLocal(CACHE_KEY, value);
    writeLocal(PENDING_KEY, value);
    markSaving();
    clearTimeout(timer);
    timer = setTimeout(() => void flushPendingWrite(), DEBOUNCE_MS);
  },

  removeItem: (): void => {},
};
