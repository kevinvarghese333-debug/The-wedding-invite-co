/* Couples' accounts. Optional: anyone can still make an invitation without one. Logging in keeps their designs together and
   opens them on any phone or computer. There are no passwords: they log in with Google, or with a 6-digit code we email.
   Same SQLite database as everything else. Server only. */
import crypto from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { getDb } from "@/lib/db";
import { siteUrl } from "@/lib/config";
import { cookieDomain } from "@/lib/analytics";
import { getSettings } from "@/lib/settings";
import { isClientId, type GoogleUser } from "@/lib/google";

export type Account = {
  id: string;
  email: string;
  name: string;
  picture: string;
  google_sub: string | null;
  created_at: string;
  seen_at: string;
};

const COOKIE = "twic_account";
const NINETY_DAYS = 90 * 24 * 60 * 60;
const CODE_MINUTES = 15;
const CODE_TRIES = 5;

let ready = false;
function db() {
  const d = getDb();
  if (!ready) {
    d.exec(`
      CREATE TABLE IF NOT EXISTS accounts (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL DEFAULT '',
        picture TEXT NOT NULL DEFAULT '',
        google_sub TEXT UNIQUE,
        created_at TEXT NOT NULL,
        seen_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS account_codes (
        email TEXT PRIMARY KEY,
        hash TEXT NOT NULL,
        expires_at INTEGER NOT NULL,
        tries INTEGER NOT NULL DEFAULT 0
      );
    `);
    ready = true;
  }
  return d;
}

const now = () => new Date().toISOString();
const sign = (text: string) => {
  const s = process.env.SESSION_SECRET || process.env.ADMIN_PASSWORD;
  if (!s) throw new Error("Set SESSION_SECRET (or ADMIN_PASSWORD) in .env");
  return crypto.createHmac("sha256", s).update(text).digest("base64url");
};
const same = (a: string, b: string) => {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

/** The Google client ID from Admin → Settings (or .env). It isn't a secret. Empty: the Google buttons don't show. */
export function googleClientId() {
  const v = (process.env.GOOGLE_CLIENT_ID || getSettings().google_client_id || "").trim();
  return isClientId(v) ? v : "";
}

/* ---------- people ---------- */
const byId = (id: string) => db().prepare("SELECT * FROM accounts WHERE id = ?").get(id) as Account | undefined;
const byEmail = (email: string) => db().prepare("SELECT * FROM accounts WHERE email = ?").get(email) as Account | undefined;

function create(email: string, g?: GoogleUser) {
  const id = crypto.randomBytes(12).toString("hex");
  db().prepare("INSERT INTO accounts (id, email, name, picture, google_sub, created_at, seen_at) VALUES (?, ?, ?, ?, ?, ?, ?)").run(id, email, g?.name ?? "", g?.picture ?? "", g?.sub ?? null, now(), now());
  return byId(id)!;
}

/** The account of someone Google vouched for. An account they made earlier with an emailed code is the same account. */
export function accountForGoogle(g: GoogleUser): Account {
  const found = (db().prepare("SELECT * FROM accounts WHERE google_sub = ?").get(g.sub) as Account | undefined) ?? byEmail(g.email);
  if (!found) return create(g.email, g);
  db().prepare("UPDATE accounts SET google_sub = ?, name = CASE WHEN ? != '' THEN ? ELSE name END, picture = ?, seen_at = ? WHERE id = ?").run(g.sub, g.name, g.name, g.picture, now(), found.id);
  return byId(found.id)!;
}

/** The account of someone who proved this email is theirs. */
export function accountForEmail(email: string): Account {
  const found = byEmail(email);
  if (!found) return create(email);
  db().prepare("UPDATE accounts SET seen_at = ? WHERE id = ?").run(now(), found.id);
  return found;
}

/** Forgets the person. Their invitations stay, reached by their private links. */
export function deleteAccount(a: Account) {
  const d = db();
  d.transaction(() => {
    d.prepare("UPDATE sites SET account_id = NULL WHERE account_id = ?").run(a.id);
    d.prepare("DELETE FROM account_codes WHERE email = ?").run(a.email);
    d.prepare("DELETE FROM accounts WHERE id = ?").run(a.id);
  })();
}

export const getAccount = (id: string | null) => (id ? byId(id) : undefined);

/* ---------- emailed codes ---------- */
export function newCode(email: string) {
  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
  db()
    .prepare("INSERT INTO account_codes (email, hash, expires_at, tries) VALUES (?, ?, ?, 0) ON CONFLICT(email) DO UPDATE SET hash = excluded.hash, expires_at = excluded.expires_at, tries = 0")
    .run(email, sign(`code:${email}:${code}`), Date.now() + CODE_MINUTES * 60_000);
  return code;
}

/** Each code works once, for 15 minutes, with 5 tries. */
export function checkCode(email: string, code: string): "ok" | "wrong" | "old" {
  const d = db();
  const row = d.prepare("SELECT * FROM account_codes WHERE email = ?").get(email) as { hash: string; expires_at: number; tries: number } | undefined;
  if (!row || row.expires_at < Date.now() || row.tries >= CODE_TRIES) return "old";
  if (!same(row.hash, sign(`code:${email}:${code}`))) {
    d.prepare("UPDATE account_codes SET tries = tries + 1 WHERE email = ?").run(email);
    return row.tries + 1 >= CODE_TRIES ? "old" : "wrong";
  }
  d.prepare("DELETE FROM account_codes WHERE email = ?").run(email);
  return "ok";
}

/* ---------- being logged in ---------- */
const cookieOptions = (maxAge: number) => ({ httpOnly: true, sameSite: "lax" as const, secure: siteUrl().startsWith("https://"), path: "/", maxAge, domain: cookieDomain() });

export async function logIn(a: Account) {
  const exp = Math.floor(Date.now() / 1000) + NINETY_DAYS;
  (await cookies()).set(COOKIE, `${a.id}.${exp}.${sign(`account:${a.id}:${exp}`)}`, cookieOptions(NINETY_DAYS));
}

export async function logOut() {
  (await cookies()).set(COOKIE, "", cookieOptions(0));
}

/** Who is logged in on this browser, if anyone. */
export const currentAccount = cache(async (): Promise<Account | undefined> => {
  const [id, exp, sig] = ((await cookies()).get(COOKIE)?.value || "").split(".");
  if (!id || !exp || !sig || !(Number(exp) > Date.now() / 1000)) return undefined;
  return same(sig, sign(`account:${id}:${exp}`)) ? byId(id) : undefined;
});

/** What pages show about the person logged in. */
export type Me = { email: string; name: string; picture: string };
export async function me(): Promise<Me | null> {
  const a = await currentAccount();
  return a ? { email: a.email, name: a.name, picture: a.picture } : null;
}
