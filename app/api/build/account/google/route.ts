import { json } from "@/lib/builder/api";
import { ownPage, refused, welcome } from "@/lib/builder/account-api";
import { clientIp } from "@/lib/builder/server";
import { accountForGoogle, googleClientId } from "@/lib/accounts";
import { verifyGoogleToken } from "@/lib/google";
import { rateLimited } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* "Continue with Google" and the one-tap box: checks Google's note, then logs them in. */
export async function POST(req: Request) {
  const b = await ownPage(req);
  if (!b) return refused();
  if (rateLimited(`google:${clientIp(req)}`, 30, 10 * 60_000)) return json({ ok: false, error: "wait" }, 429);
  const clientId = googleClientId();
  if (!clientId || typeof b.credential !== "string") return json({ ok: false, error: "google" }, 400);
  const person = await verifyGoogleToken(b.credential, clientId).catch((e) => {
    console.warn("[login] google", e instanceof Error ? e.message : e);
    return null;
  });
  if (!person) return json({ ok: false, error: "google" }, 401);
  return welcome(accountForGoogle(person));
}
