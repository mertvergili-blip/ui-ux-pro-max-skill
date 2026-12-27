"use client";

import { resizeImageFile } from "./image-resize";

// Photos live in their own table and the app state only holds their URL.
// Embedding them in the state would push it past the request size limit
// after a couple of dozen photos, and then nothing at all could be saved.
export async function uploadImage(file: File): Promise<string> {
  const dataUrl = await resizeImageFile(file, 1400);
  const res = await fetch("/api/images", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ dataUrl }),
  });
  if (!res.ok) throw new Error("upload failed");
  const { url } = await res.json();
  return url;
}

export async function imageAsDataUrl(src: string): Promise<string> {
  if (src.startsWith("data:")) return src;
  const blob = await (await fetch(src)).blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
