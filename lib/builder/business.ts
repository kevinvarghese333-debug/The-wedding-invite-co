/* Gift cards that businesses (and families) buy for couples: an order for a number of invitations of one kind, paid by
   UPI or over WhatsApp, marked paid in Admin → Gifts, which makes the codes. Each code covers one invitation: the couple
   types it at publishing (or opens /gift/<code>) and pays nothing, or only the difference for a dearer design and add-ons.
   One price per card, and 25% less while the offer is on (48 hours on, 24 off). Server only. */
import crypto from "node:crypto";
import { getDb } from "@/lib/db";
import { getSettings, setSetting } from "@/lib/settings";
import { roundAmount, type Currency } from "@/lib/money";
import { randomPart } from "@/lib/builder/gifts";

export type Tier = "simple" | "studio";
export const isTier = (v: unknown): v is Tier => v === "simple" || v === "studio";
export const TIER_NAME: Record<Tier, string> = { simple: "Simple design", studio: "Studio design" };
export const MAX_CODES = 200;
/** A code works for a year from the day it was paid for. */
const VALID = 365 * 86_400_000;

export type GiftOrder = {
  id: string;
  token: string;
  created_at: string;
  giver: string;
  couple: string | null;
  contact: string;
  phone: string;
  email: string;
  tier: Tier;
  qty: number;
  percent: number;
  amount: number;
  currency: Currency;
  claim_ref: string | null;
  paid_at: string | null;
  paid_ref: string | null;
  cancelled_at: string | null;
  lead_id: number | null;
  team: number | null;
};
export type BusinessCode = { code: string; order_id: string; used_at: string | null; site_id: string | null };
export type CodeWithOrder = BusinessCode & Pick<GiftOrder, "giver" | "couple" | "tier" | "paid_at" | "cancelled_at">;

let ready = false;
function db() {
  const d = getDb();
  if (!ready) {
    d.exec(`
      CREATE TABLE IF NOT EXISTS gift_orders (
        id TEXT PRIMARY KEY,
        token TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
        giver TEXT NOT NULL,
        couple TEXT,
        contact TEXT NOT NULL,
        phone TEXT NOT NULL,
        email TEXT NOT NULL,
        tier TEXT NOT NULL,
        qty INTEGER NOT NULL,
        percent INTEGER NOT NULL,
        amount REAL NOT NULL,
        currency TEXT NOT NULL,
        claim_ref TEXT,
        paid_at TEXT,
        paid_ref TEXT,
        cancelled_at TEXT,
        lead_id INTEGER,
        team INTEGER
      );
      CREATE TABLE IF NOT EXISTS gift_codes (
        code TEXT PRIMARY KEY,
        order_id TEXT NOT NULL,
        used_at TEXT,
        site_id TEXT
      );
      CREATE INDEX IF NOT EXISTS gift_codes_order ON gift_codes (order_id);
      CREATE INDEX IF NOT EXISTS gift_orders_phone ON gift_orders (phone);
    `);
    ready = true;
  }
  return d;
}

/* ---------- prices ---------- */
/** The gift card offer: 48 hours at the lower price, 24 hours at the usual one, and round again until it's stopped in
    Admin → Gifts. Worked out from when it was started, so each end is real, the same for everyone, and the price
    does go back up. Because it comes back, never call it "last chance" or "one time only". */
export const OFFER = { percent: 25, hours: 48, pause: 24 };
const HOUR = 3_600_000;

/** Null when it's stopped. `on` is false during a break, and `next` is when the following 48 hours start. */
export function offerCycle(from = getSettings().gift_offer_from, now = Date.now()): { on: boolean; ends: number; next: number } | null {
  const start = Date.parse(from || "");
  if (!(start <= now)) return null;
  const round = (OFFER.hours + OFFER.pause) * HOUR;
  const began = start + Math.floor((now - start) / round) * round;
  const ends = began + OFFER.hours * HOUR;
  return { on: now < ends, ends, next: began + round };
}
export function giftOffer(): { percent: number; ends: number } | null {
  const c = offerCycle();
  return c?.on ? { percent: OFFER.percent, ends: c.ends } : null;
}
export const startGiftOffer = () => setSetting("gift_offer_from", new Date().toISOString());
export const stopGiftOffer = () => setSetting("gift_offer_from", null);

export const cardPrice = (unit: number, percent: number, cur: Currency) => roundAmount(unit * (1 - percent / 100), cur);
export const orderTotal = (unit: number, qty: number, percent: number, cur: Currency) => roundAmount(cardPrice(unit, percent, cur) * qty, cur);

/* ---------- orders ---------- */
export function createOrder(o: Pick<GiftOrder, "giver" | "couple" | "contact" | "phone" | "email" | "tier" | "qty" | "percent" | "amount" | "currency"> & { team: boolean }): GiftOrder {
  const id = randomPart().toLowerCase() + randomPart().slice(0, 2).toLowerCase();
  db()
    .prepare("INSERT INTO gift_orders (id, token, giver, couple, contact, phone, email, tier, qty, percent, amount, currency, team) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
    .run(id, crypto.randomBytes(18).toString("base64url"), o.giver, o.couple, o.contact, o.phone, o.email, o.tier, o.qty, o.percent, o.amount, o.currency, o.team ? 1 : null);
  return getOrder(id)!;
}

export const getOrder = (id: string) => (/^[a-z0-9]{8}$/.test(id) ? (db().prepare("SELECT * FROM gift_orders WHERE id = ?").get(id) as GiftOrder | undefined) : undefined);
export const listOrders = () => db().prepare("SELECT * FROM gift_orders ORDER BY created_at DESC LIMIT 300").all() as GiftOrder[];
export const openOrders = () => (db().prepare("SELECT COUNT(*) n FROM gift_orders WHERE paid_at IS NULL AND cancelled_at IS NULL AND team IS NULL").get() as { n: number }).n;
export const orderCodes = (id: string) => db().prepare("SELECT * FROM gift_codes WHERE order_id = ? ORDER BY rowid").all(id) as BusinessCode[];
export const setOrderLead = (id: string, lead: number) => void db().prepare("UPDATE gift_orders SET lead_id = ? WHERE id = ?").run(lead, id);
export const claimOrder = (id: string, ref: string) => void db().prepare("UPDATE gift_orders SET claim_ref = ? WHERE id = ? AND paid_at IS NULL").run(ref, id);
/** Unpaid: the order is off. Paid (refunded): its unused codes stop working. */
export const cancelOrder = (id: string) => void db().prepare("UPDATE gift_orders SET cancelled_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?").run(id);

export function orderFor(id: string, token: string | undefined) {
  const o = getOrder(id);
  if (!o || !token) return undefined;
  const h = (s: string) => crypto.createHash("sha256").update(s).digest();
  return crypto.timingSafeEqual(h(token), h(o.token)) ? o : undefined;
}

/** "Anna's Photography" → ANNAS: the start of their codes, so the couple sees who it's from. */
function codePrefix(giver: string) {
  const words = giver.normalize("NFKD").replace(/[̀-ͯ'’]/g, "").toUpperCase().split(/[^A-Z0-9]+/).filter(Boolean);
  const first = (words[0] ?? "").length >= 3 ? words[0] : words.join("");
  const p = first.slice(0, 10);
  return p.length < 2 || p === "TWIC" || p === "GIFT" ? "PRESENT" : p;
}

/** Payment seen: makes the codes. Safe to press twice. */
export function payOrder(id: string, ref: string) {
  const d = db();
  return d.transaction(() => {
    const o = getOrder(id);
    if (!o || o.paid_at || o.cancelled_at) return false;
    d.prepare("UPDATE gift_orders SET paid_at = strftime('%Y-%m-%dT%H:%M:%fZ','now'), paid_ref = ? WHERE id = ?").run(ref || null, id);
    const prefix = codePrefix(o.giver);
    const add = d.prepare("INSERT OR IGNORE INTO gift_codes (code, order_id) VALUES (?, ?)");
    for (let made = 0; made < o.qty; ) made += add.run(`${prefix}-${randomPart()}`, id).changes;
    return true;
  })();
}

/* ---------- codes ---------- */
export function getBusinessCode(code: string): CodeWithOrder | undefined {
  if (!/^[A-Z0-9]{2,10}-[A-Z0-9]{6}$/.test(code) || /^(TWIC|GIFT)-/.test(code)) return undefined;
  return db()
    .prepare("SELECT c.*, o.giver, o.couple, o.tier, o.paid_at, o.cancelled_at FROM gift_codes c JOIN gift_orders o ON o.id = c.order_id WHERE c.code = ?")
    .get(code) as CodeWithOrder | undefined;
}

export const codeExpires = (paidAt: string) => new Date(Date.parse(paidAt) + VALID);

export function usableBusinessCode(code: string, siteId?: string) {
  const c = getBusinessCode(code);
  if (!c || !c.paid_at) return undefined;
  if (c.used_at) return c.site_id === siteId ? c : undefined;
  return c.cancelled_at || codeExpires(c.paid_at).getTime() < Date.now() ? undefined : c;
}

/** Uses a code for one invitation. False when another invitation got there first. */
export function markBusinessCode(code: string, siteId: string) {
  return db().prepare("UPDATE gift_codes SET used_at = COALESCE(used_at, strftime('%Y-%m-%dT%H:%M:%fZ','now')), site_id = ? WHERE code = ? AND (used_at IS NULL OR site_id = ?)").run(siteId, code, siteId).changes > 0;
}
