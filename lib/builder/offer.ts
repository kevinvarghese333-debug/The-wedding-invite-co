/* The first-timer offer: 10% off one invitation. Couples give their names, WhatsApp number and email (and, if they
   like, their wedding date), become a lead in Admin, and get a code like TWIC-7KQ2MX. One code per phone number;
   asking again with the same number shows the same code. The code is used up when an invitation is paid for with it.
   Server only. */
import crypto from "node:crypto";
import { getDb } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { FIRST_OFFER_PERCENT } from "@/lib/money";

export type Coupon = {
  code: string;
  created_at: string;
  lead_id: number | null;
  phone: string;
  email: string | null;
  names: string | null;
  wedding_date: string | null;
  percent: number;
  used_at: string | null;
  site_id: string | null;
  ip: string | null;
};

let ready = false;
function db() {
  const d = getDb();
  if (!ready) {
    d.exec(`
      CREATE TABLE IF NOT EXISTS builder_coupons (
        code TEXT PRIMARY KEY,
        created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
        lead_id INTEGER,
        phone TEXT NOT NULL,
        email TEXT,
        names TEXT,
        wedding_date TEXT,
        percent INTEGER NOT NULL,
        used_at TEXT,
        site_id TEXT,
        ip TEXT
      );
      CREATE INDEX IF NOT EXISTS builder_coupons_phone ON builder_coupons (phone);
    `);
    ready = true;
  }
  return d;
}

/** The code, saved in the browser once revealed, so the publish page can fill it in. */
export const OFFER_COOKIE = "twic_offer";

export const offerOn = () => getSettings().first_offer !== "off";

// No 0/O, 1/I/L: codes get read out and typed from WhatsApp.
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
function newCode() {
  for (;;) {
    const bytes = crypto.randomBytes(6);
    const code = "TWIC-" + Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
    if (!getCoupon(code)) return code;
  }
}

export const cleanCode = (v: unknown) => (typeof v === "string" ? v.trim().toUpperCase().replace(/\s+/g, "").slice(0, 16) : "");

export function getCoupon(code: string): Coupon | undefined {
  if (!/^TWIC-[A-Z0-9]{6}$/.test(code)) return undefined;
  return db().prepare("SELECT * FROM builder_coupons WHERE code = ?").get(code) as Coupon | undefined;
}

export function couponForPhone(phone: string): Coupon | undefined {
  return db().prepare("SELECT * FROM builder_coupons WHERE phone = ? ORDER BY created_at DESC LIMIT 1").get(phone) as Coupon | undefined;
}

export function createCoupon(c: { phone: string; email: string; names: string; wedding_date: string | null; lead_id: number | null; ip: string }) {
  const code = newCode();
  db()
    .prepare("INSERT INTO builder_coupons (code, lead_id, phone, email, names, wedding_date, percent, ip) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
    .run(code, c.lead_id, c.phone, c.email, c.names, c.wedding_date, FIRST_OFFER_PERCENT, c.ip);
  return getCoupon(code)!;
}

/** The wedding date, given on the second screen. Also goes on their lead. */
export function setCouponDate(code: string, date: string) {
  const c = getCoupon(code);
  if (!c) return;
  db().prepare("UPDATE builder_coupons SET wedding_date = ? WHERE code = ?").run(date, code);
  if (c.lead_id) getDb().prepare("UPDATE leads SET wedding_date = COALESCE(wedding_date, ?) WHERE id = ?").run(date, c.lead_id);
}

/** A code that can still be used for this invitation: not used yet, or used for this same one.
    Codes already given out keep working if the offer is later switched off. */
export function usableCoupon(code: unknown, siteId?: string): Coupon | undefined {
  const c = getCoupon(cleanCode(code));
  if (!c) return undefined;
  if (c.used_at && c.site_id !== siteId) return undefined;
  return c;
}

export function markCouponUsed(code: string, siteId: string) {
  db().prepare("UPDATE builder_coupons SET used_at = COALESCE(used_at, strftime('%Y-%m-%dT%H:%M:%fZ','now')), site_id = ? WHERE code = ? AND (used_at IS NULL OR site_id = ?)").run(siteId, code, siteId);
}

export function listCoupons(limit = 200): Coupon[] {
  return db().prepare("SELECT * FROM builder_coupons ORDER BY created_at DESC LIMIT ?").all(limit) as Coupon[];
}

/** The code saved in this browser, if it can still be used: for the bar, the design page and the publish page. */
export async function savedOffer(): Promise<{ code: string; percent: number } | null> {
  const { cookies } = await import("next/headers");
  const c = usableCoupon((await cookies()).get(OFFER_COOKIE)?.value);
  return c ? { code: c.code, percent: c.percent } : null;
}
