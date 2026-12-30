import { requireSession } from "@/lib/auth";
import { saveImage } from "@/lib/db";

const MAX_BYTES = 3 * 1024 * 1024;

export async function POST(request: Request) {
  const unauthorized = await requireSession();
  if (unauthorized) return unauthorized;

  const { dataUrl } = (await request.json()) as { dataUrl?: string };
  const match = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl ?? "");
  if (!match) return Response.json({ error: "invalid image" }, { status: 400 });

  const bytes = Buffer.from(match[1], "base64");
  if (bytes.length > MAX_BYTES) return Response.json({ error: "too large" }, { status: 413 });

  const id = crypto.randomUUID();
  await saveImage(id, bytes);
  return Response.json({ url: `/api/images/${id}` });
}
