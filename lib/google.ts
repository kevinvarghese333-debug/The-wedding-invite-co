/* "Continue with Google" and the one-tap box both hand the browser an ID token: a note signed by Google saying who the
   person is. This checks the note is really from Google, meant for us, and still fresh. No Google library or secret needed:
   Google publishes the keys its signatures are checked with. Server only. */
import crypto from "node:crypto";

const CERTS = "https://www.googleapis.com/oauth2/v3/certs";
const ISSUERS = ["https://accounts.google.com", "accounts.google.com"];

export type GoogleKey = { kid: string; kty: string; n: string; e: string; alg?: string; use?: string };
export type GoogleUser = { sub: string; email: string; name: string; picture: string };

export const isClientId = (v: unknown): v is string => typeof v === "string" && /^\d+-[a-z0-9]+\.apps\.googleusercontent\.com$/.test(v);

let cache: { keys: GoogleKey[]; until: number } | null = null;
async function googleKeys(refresh = false): Promise<GoogleKey[]> {
  if (!refresh && cache && cache.until > Date.now()) return cache.keys;
  const r = await fetch(CERTS, { signal: AbortSignal.timeout(8000), cache: "no-store" });
  if (!r.ok) throw new Error(`Google keys: ${r.status}`);
  const keys = ((await r.json()) as { keys: GoogleKey[] }).keys;
  const age = Number((r.headers.get("cache-control") || "").match(/max-age=(\d+)/)?.[1] || 3600);
  cache = { keys, until: Date.now() + Math.min(age, 86_400) * 1000 };
  return keys;
}

const part = (s: string) => JSON.parse(Buffer.from(s, "base64url").toString("utf8")) as Record<string, unknown>;

/** The person in a Google ID token, or null when anything about it is off. `keys` is only passed in tests. */
export async function verifyGoogleToken(token: string, clientId: string, keys?: GoogleKey[]): Promise<GoogleUser | null> {
  const bits = token.split(".");
  if (bits.length !== 3 || token.length > 4096) return null;
  let head: Record<string, unknown>, body: Record<string, unknown>;
  try {
    head = part(bits[0]);
    body = part(bits[1]);
  } catch {
    return null;
  }
  if (head.alg !== "RS256" || typeof head.kid !== "string") return null;
  const find = (list: GoogleKey[]) => list.find((k) => k.kid === head.kid && k.kty === "RSA");
  // Google changes its keys every few days: look again once before giving up.
  const key = keys ? find(keys) : find(await googleKeys()) ?? find(await googleKeys(true));
  if (!key) return null;
  const signed = crypto.verify(
    "RSA-SHA256",
    Buffer.from(`${bits[0]}.${bits[1]}`),
    crypto.createPublicKey({ key: { kty: key.kty, n: key.n, e: key.e }, format: "jwk" }),
    Buffer.from(bits[2], "base64url"),
  );
  if (!signed) return null;
  const now = Date.now() / 1000;
  if (!ISSUERS.includes(String(body.iss)) || body.aud !== clientId) return null;
  if (typeof body.exp !== "number" || body.exp < now - 30 || typeof body.iat !== "number" || body.iat > now + 300) return null;
  if (body.email_verified !== true || typeof body.email !== "string" || typeof body.sub !== "string" || !body.sub) return null;
  const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const picture = text(body.picture, 400);
  return { sub: body.sub, email: body.email.trim().toLowerCase(), name: text(body.name, 80), picture: /^https:\/\/[a-z0-9.-]+\.googleusercontent\.com\//.test(picture) ? picture : "" };
}
