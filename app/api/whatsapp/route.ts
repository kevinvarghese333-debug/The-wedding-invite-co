import { after } from "next/server";
import { genuine, handleWhatsApp, replyReady, verifyToken } from "@/lib/whatsapp-reply";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* WhatsApp calls this address for every message to our number. Meta checks it once with GET when it's connected. */
export function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  if (q.get("hub.mode") === "subscribe" && verifyToken(q.get("hub.verify_token"))) return new Response(q.get("hub.challenge") || "", { headers: { "Content-Type": "text/plain" } });
  return new Response("Not found", { status: 404 });
}

export async function POST(req: Request) {
  if (!replyReady()) return new Response("Not found", { status: 404 });
  const raw = await req.text();
  if (raw.length > 512_000 || !genuine(raw, req.headers)) return new Response("Not allowed", { status: 401 });
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return new Response("Bad request", { status: 400 });
  }
  // Answered at once; the reply goes out right after, so WhatsApp never thinks we missed it.
  after(() => handleWhatsApp(body));
  return new Response("ok");
}
