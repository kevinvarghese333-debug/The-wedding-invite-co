/* Dated gift boxes: one opens each day from 16 December 2026 to 1 January 2027 (Indian time), each with a discount code
   of at most 10%. A box opens only on its own date, everybody who opens the same box gets the same gift (so it isn't a
   prize draw), and every code ends with the season. The percentages are in Admin → Settings. Server only. */
import crypto from "node:crypto";
import { getDb } from "@/lib/db";
import { getSettings } from "@/lib/settings";

export const GIFT_START = "2026-12-16";
export const GIFT_END = "2027-01-01";
export const GIFT_MAX = 10;
/** The last moment a code works: midnight at the end of 1 January, Indian time. */
export const GIFT_EXPIRES = Date.parse("2027-01-01T23:59:59+05:30");
/** An order placed in time but paid a little later (a UPI payment we still have to see) keeps its code. */
const GRACE = 3 * 86_400_000;

const DEFAULT: Record<string, number> = {
  "2026-12-16": 8, "2026-12-17": 5, "2026-12-18": 7, "2026-12-19": 10, "2026-12-20": 6, "2026-12-21": 8, "2026-12-22": 5, "2026-12-23": 7, "2026-12-24": 10,
  "2026-12-25": 10, "2026-12-26": 6, "2026-12-27": 8, "2026-12-28": 5, "2026-12-29": 7, "2026-12-30": 8, "2026-12-31": 10, "2027-01-01": 10,
};
export const GIFT_DAYS = Object.keys(DEFAULT);

/** Today's date in India. On our own computers GIFT_TODAY=2026-12-24 stands in for it, to look at other days. */
export function istToday(now = Date.now()) {
  if (process.env.NODE_ENV !== "production" && /^\d{4}-\d{2}-\d{2}$/.test(process.env.GIFT_TODAY || "")) return process.env.GIFT_TODAY!;
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** What's in a day's box: from Admin → Settings ("2026-12-24 10", one a line), never above 10. */
export function giftPercent(day: string) {
  const line = (getSettings().gift_days || "").split(/\r?\n/).find((l) => l.trim().startsWith(day));
  const n = line ? Number(line.trim().slice(10).replace(/[^\d.]/g, "")) : NaN;
  return Math.min(GIFT_MAX, Math.max(1, Math.round(Number.isFinite(n) && n > 0 ? n : DEFAULT[day] ?? 5)));
}

/** The season, or null when it's over, hasn't begun or is switched off. */
export function giftSeason() {
  const today = istToday();
  if (getSettings().gift_boxes === "off" || today < GIFT_START || today > GIFT_END) return null;
  return { today, closes: Date.parse(`${today}T23:59:59+05:30`) };
}

export type GiftCode = { code: string; day: string; percent: number; created_at: string; used_at: string | null; site_id: string | null; ip: string | null; team: number | null };

let ready = false;
function db() {
  const d = getDb();
  if (!ready) {
    d.exec(`
      CREATE TABLE IF NOT EXISTS gift_boxes (
        code TEXT PRIMARY KEY,
        day TEXT NOT NULL,
        percent INTEGER NOT NULL,
        created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
        used_at TEXT,
        site_id TEXT,
        ip TEXT,
        team INTEGER
      );
      CREATE INDEX IF NOT EXISTS gift_boxes_day ON gift_boxes (day);
    `);
    ready = true;
  }
  return d;
}

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no 0/O, 1/I/L: codes get read out and typed
export const randomPart = () => Array.from(crypto.randomBytes(6), (b) => ALPHABET[b % ALPHABET.length]).join("");

export function getGift(code: string): GiftCode | undefined {
  if (!/^GIFT-[A-Z0-9]{6}$/.test(code)) return undefined;
  return db().prepare("SELECT * FROM gift_boxes WHERE code = ?").get(code) as GiftCode | undefined;
}

/** Opens today's box for someone: their own code. */
export function openGift(day: string, ip: string, team: boolean): GiftCode {
  let code = `GIFT-${randomPart()}`;
  while (getGift(code)) code = `GIFT-${randomPart()}`;
  db().prepare("INSERT INTO gift_boxes (code, day, percent, ip, team) VALUES (?, ?, ?, ?, ?)").run(code, day, giftPercent(day), ip, team ? 1 : null);
  return getGift(code)!;
}

/** A gift code that still works: not used on another invitation, and not past the season. */
export function usableGift(code: string, siteId?: string): GiftCode | undefined {
  const g = getGift(code);
  if (!g || (g.used_at && g.site_id !== siteId)) return undefined;
  const left = GIFT_EXPIRES - Date.now();
  if (left < 0 && !(siteId && g.site_id === siteId && left > -GRACE)) return undefined;
  return g;
}

/** At checkout: remembers which invitation the code is for, so a payment we see a day late still counts. */
export function holdGift(code: string, siteId: string) {
  db().prepare("UPDATE gift_boxes SET site_id = ? WHERE code = ? AND used_at IS NULL").run(siteId, code);
}

export function markGift(code: string, siteId: string) {
  return db().prepare("UPDATE gift_boxes SET used_at = COALESCE(used_at, strftime('%Y-%m-%dT%H:%M:%fZ','now')), site_id = ? WHERE code = ? AND (used_at IS NULL OR site_id = ?)").run(siteId, code, siteId).changes > 0;
}

/** For Admin: how many opened each box and used what was in it (our own tests left out). */
export function giftStats() {
  const rows = db().prepare("SELECT day, COUNT(*) opened, SUM(used_at IS NOT NULL) used FROM gift_boxes WHERE team IS NULL GROUP BY day").all() as { day: string; opened: number; used: number }[];
  return GIFT_DAYS.map((day) => ({ day, percent: giftPercent(day), opened: rows.find((r) => r.day === day)?.opened ?? 0, used: rows.find((r) => r.day === day)?.used ?? 0 }));
}

/* ---------- this browser's opened boxes ---------- */
export const GIFT_COOKIE = "twic_gifts";
/** The cookie holds the codes opened here, e.g. "GIFT-7KQ2MX.GIFT-…". The database says which day each is. */
export function openedHere(cookie: string | undefined): GiftCode[] {
  return (cookie || "")
    .split(".")
    .slice(0, 20)
    .map((c) => getGift(c))
    .filter((g): g is GiftCode => !!g);
}
