/* Invitations made in the builder, their payments and their guests' RSVPs.
   Same SQLite database as the leads. Server only. */
import crypto from "node:crypto";
import { getDb } from "@/lib/db";
import { SAMPLES } from "@/lib/samples";
import { normalize, type InviteData } from "@/lib/builder/types";
import { templateOrDefault } from "@/lib/builder/templates";
import { blankData, type Mark } from "@/lib/builder/guide";
import { findDesign, type Config } from "@/lib/builder/designs";
import { cleanConfig, startingConfig, studioSummary } from "@/lib/builder/studio";
import { INR_PER, isCurrency, type Currency } from "@/lib/money";

export type SiteStatus = "draft" | "live" | "paused";
export type Site = {
  id: string;
  created_at: string;
  updated_at: string;
  template: string;
  data: string;
  live_data: string | null;
  status: SiteStatus;
  slug: string | null;
  contact_name: string | null;
  email: string | null;
  phone: string | null;
  token_v: number;
  paid_at: string | null;
  amount: number | null;
  payment_ref: string | null;
  payment_method: string | null;
  publish_requested_at: string | null;
  published_at: string | null;
  lead_id: number | null;
  views: number;
  ip: string | null; // the device that started it; only for rate limits and counting people
  claim_ref: string | null; // UPI transaction id the couple gave us
  claimed_at: string | null;
  addons: string | null; // JSON: add-ons chosen (before paying) or bought (after)
  links: string | null; // JSON: guest links
  live_until: string | null; // the invitation stays live until this date
  occasion: string | null; // no longer used: one price covers every function
  currency: string | null; // what they pay (or paid) in; null: rupees
  coupon: string | null; // first-timer code used at checkout
  team: number | null; // 1: started by us (a test), kept out of the scorecard
  src: string | null; // where the couple first came from: instagram, whatsapp, invite…
  completed_at: string | null; // when their names and date first replaced the sample
  checkout_at: string | null; // when they first opened the publish page
  account_id: string | null; // who it belongs to, if they logged in (see lib/accounts.ts)
  guide: string | null; // the guided builder's question they are on; null: made in the full editor
};

export type Rsvp = {
  id: number;
  site_id: string;
  created_at: string;
  name: string;
  phone: string | null;
  attending: "yes" | "no" | "wish"; // "wish": a blessing or message, not a reply
  guests: number;
  events: string | null;
  message: string | null;
  via: string | null; // which guest link the reply came through
};

export type Order = { id: string; site_id: string; amount: number; currency: string | null; status: "created" | "paid"; payment_id: string | null; created_at: string; paid_at: string | null };
export type LibraryTrack = { id: string; title: string; by: string; file: string; created_at: string };

let ready = false;
function db() {
  const d = getDb();
  if (!ready) {
    d.exec(`
      CREATE TABLE IF NOT EXISTS sites (
        id TEXT PRIMARY KEY,
        created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
        updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
        template TEXT NOT NULL,
        data TEXT NOT NULL,
        live_data TEXT,
        status TEXT NOT NULL DEFAULT 'draft',
        slug TEXT UNIQUE,
        contact_name TEXT,
        email TEXT,
        phone TEXT,
        token_v INTEGER NOT NULL DEFAULT 1,
        paid_at TEXT,
        amount INTEGER,
        payment_ref TEXT,
        payment_method TEXT,
        publish_requested_at TEXT,
        published_at TEXT,
        lead_id INTEGER,
        views INTEGER NOT NULL DEFAULT 0,
        ip TEXT
      );
      CREATE INDEX IF NOT EXISTS idx_sites_status ON sites(status);
      CREATE INDEX IF NOT EXISTS idx_sites_email ON sites(email);
      CREATE TABLE IF NOT EXISTS site_orders (
        id TEXT PRIMARY KEY,
        site_id TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
        amount INTEGER NOT NULL,
        status TEXT NOT NULL DEFAULT 'created',
        payment_id TEXT,
        created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
        paid_at TEXT
      );
      CREATE TABLE IF NOT EXISTS site_rsvps (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        site_id TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
        created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
        name TEXT NOT NULL,
        phone TEXT,
        attending TEXT NOT NULL,
        guests INTEGER NOT NULL DEFAULT 1,
        events TEXT,
        message TEXT
      );
      CREATE INDEX IF NOT EXISTS idx_rsvps_site ON site_rsvps(site_id);
      CREATE TABLE IF NOT EXISTS site_steps (
        site_id TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
        mark TEXT NOT NULL,
        answered INTEGER NOT NULL DEFAULT 1,
        at TEXT NOT NULL,
        PRIMARY KEY (site_id, mark)
      );
      CREATE TABLE IF NOT EXISTS builder_music (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        by TEXT NOT NULL DEFAULT '',
        file TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
      );
    `);
    ready = true;
    const cols = (d.prepare("PRAGMA table_info(sites)").all() as { name: string }[]).map((c) => c.name);
    if (!cols.includes("claim_ref")) d.exec("ALTER TABLE sites ADD COLUMN claim_ref TEXT");
    if (!cols.includes("claimed_at")) d.exec("ALTER TABLE sites ADD COLUMN claimed_at TEXT");
    for (const c of ["addons", "links", "live_until", "occasion", "currency", "coupon", "src", "completed_at", "checkout_at", "account_id", "guide"]) if (!cols.includes(c)) d.exec(`ALTER TABLE sites ADD COLUMN ${c} TEXT`);
    if (!cols.includes("team")) d.exec("ALTER TABLE sites ADD COLUMN team INTEGER");
    const ocols = (d.prepare("PRAGMA table_info(site_orders)").all() as { name: string }[]).map((c) => c.name);
    if (!ocols.includes("currency")) d.exec("ALTER TABLE site_orders ADD COLUMN currency TEXT");
    const rcols = (d.prepare("PRAGMA table_info(site_rsvps)").all() as { name: string }[]).map((c) => c.name);
    if (!rcols.includes("via")) d.exec("ALTER TABLE site_rsvps ADD COLUMN via TEXT");
  }
  return d;
}

const now = () => new Date().toISOString();

/* ---------- sites ---------- */
export function newSiteId() {
  return crypto.randomBytes(8).toString("base64url").replace(/[-_]/g, "x").slice(0, 10).toLowerCase();
}

export function createSite(templateId: string, ip: string, palette?: string, addons: string[] = [], from: { team?: boolean; src?: string } = {}) {
  const id = newSiteId();
  const withAddons = () => {
    if (addons.length) setAddons(id, addons);
    if (from.team || from.src) db().prepare("UPDATE sites SET team = ?, src = ? WHERE id = ?").run(from.team ? 1 : null, from.src || null, id);
  };
  const design = findDesign(templateId);
  if (design) {
    db().prepare("INSERT INTO sites (id, template, data, ip) VALUES (?, ?, ?, ?)").run(id, design.id, JSON.stringify(startingConfig(design)), ip);
    withAddons();
    return id;
  }
  const t = templateOrDefault(templateId);
  // The simple designs start in the guided builder, with none of the sample couple's details in them.
  db().prepare("INSERT INTO sites (id, template, data, ip, guide) VALUES (?, ?, ?, ?, 'names')").run(id, t.id, JSON.stringify(blankData(t, palette)), ip);
  withAddons();
  return id;
}

export function countRecentByIp(ip: string, minutes: number) {
  return (db().prepare("SELECT COUNT(*) n FROM sites WHERE ip = ? AND created_at >= ?").get(ip, new Date(Date.now() - minutes * 60_000).toISOString()) as { n: number }).n;
}

export function getSite(id: string): Site | undefined {
  if (!/^[a-z0-9]{6,16}$/.test(id)) return undefined;
  return db().prepare("SELECT * FROM sites WHERE id = ?").get(id) as Site | undefined;
}

export function getSiteBySlug(slug: string): Site | undefined {
  return db().prepare("SELECT * FROM sites WHERE slug = ?").get(slug) as Site | undefined;
}

/** A studio design (one of our real invitations) rather than a builder template? */
export const isStudio = (s: Pick<Site, "template">) => !!findDesign(s.template);

/** The settings of a studio design site: the working copy, or what guests see. */
export function studioConfig(s: Site, which: "draft" | "live" = "draft"): Config | null {
  const design = findDesign(s.template);
  const raw = which === "live" ? s.live_data : s.data;
  if (!design || !raw) return null;
  try {
    return cleanConfig(design, JSON.parse(raw));
  } catch {
    return null;
  }
}

export type Summary = { one: string; two: string; names: string; date: string; place: string; events: string[] };

/** Names, date and place, whichever kind of design the site uses. */
export function siteSummary(s: Site): Summary {
  const design = findDesign(s.template);
  if (design) {
    const c = studioConfig(s) ?? design.sample;
    const x = studioSummary(design, c);
    const evs = (c as Record<string, unknown>).events;
    const events = Array.isArray(evs) ? evs.map((e) => String((e as Record<string, unknown>)?.name ?? (e as Record<string, unknown>)?.title ?? "")).filter(Boolean) : [];
    return { ...x, names: [x.one, x.two].filter(Boolean).join(" & ") || "Our wedding", events };
  }
  const d = siteData(s);
  return { one: d.one, two: d.two, names: [d.one.trim(), d.two.trim()].filter(Boolean).join(" & ") || "Our wedding", date: d.date, place: d.city, events: d.events.map((e) => e.name).filter(Boolean) };
}

/** The couple's working copy, cleaned (builder templates only; see studioConfig for studio designs). */
export function siteData(s: Site): InviteData {
  const t = templateOrDefault(s.template);
  try {
    return normalize(JSON.parse(s.data), t.sample);
  } catch {
    return t.sample;
  }
}

/** What guests see. */
export function liveData(s: Site): InviteData | null {
  if (!s.live_data) return null;
  const t = templateOrDefault(s.template);
  try {
    return normalize(JSON.parse(s.live_data), t.sample);
  } catch {
    return null;
  }
}

export function saveDraft(id: string, template: string, data: InviteData | Config) {
  db().prepare("UPDATE sites SET template = ?, data = ?, updated_at = ? WHERE id = ?").run(template, JSON.stringify(data), now(), id);
  const s = getSite(id);
  if (s && !s.completed_at && draftStage(s) === "complete") db().prepare("UPDATE sites SET completed_at = ? WHERE id = ?").run(now(), id);
}

/** How far a draft has got: still the sample, being edited, or with the couple's own names and date in. */
export function draftStage(s: Site): "untouched" | "editing" | "complete" {
  const mine = siteSummary(s);
  if (s.guide) {
    // Guided drafts start blank, so anything in them is the couple's own.
    const named = !!(mine.one.trim() && mine.two.trim());
    return named && mine.date ? "complete" : named || mine.date || s.updated_at !== s.created_at ? "editing" : "untouched";
  }
  const design = findDesign(s.template);
  const sample = siteSummary({ ...s, data: JSON.stringify(design ? startingConfig(design) : templateOrDefault(s.template).sample) });
  const named = !!(mine.one.trim() && mine.two.trim()) && mine.names !== sample.names;
  const dated = !!mine.date && mine.date !== sample.date;
  if (named && dated) return "complete";
  return named || dated || s.updated_at !== s.created_at ? "editing" : "untouched";
}

/** The couple opened the publish page: they mean to buy. Only the first time counts. */
export function markCheckout(id: string) {
  db().prepare("UPDATE sites SET checkout_at = ? WHERE id = ? AND checkout_at IS NULL").run(now(), id);
}

/** The guided builder: which question they're on, so they can come back to it on any device. */
export function setGuide(id: string, step: string) {
  db().prepare("UPDATE sites SET guide = ? WHERE id = ? AND guide IS NOT NULL").run(step, id);
}

/** A question passed or a moment reached. The first time counts; a skipped question answered later becomes answered. */
export function markStep(id: string, mark: Mark, answered: boolean) {
  db()
    .prepare("INSERT INTO site_steps (site_id, mark, answered, at) VALUES (?, ?, ?, ?) ON CONFLICT(site_id, mark) DO UPDATE SET answered = excluded.answered")
    .run(id, mark, answered ? 1 : 0, now());
}

export function allSteps() {
  return db().prepare("SELECT site_id, mark, answered FROM site_steps").all() as { site_id: string; mark: Mark; answered: number }[];
}

/** Mark a draft as one of our own tests (kept out of the scorecard), or undo that. */
export function setTeam(id: string, on: boolean) {
  db().prepare("UPDATE sites SET team = ? WHERE id = ?").run(on ? 1 : null, id);
}

export function setContact(id: string, c: { name: string; email: string; phone: string }) {
  db().prepare("UPDATE sites SET contact_name = ?, email = ?, phone = ?, updated_at = ? WHERE id = ?").run(c.name, c.email || null, c.phone || null, now(), id);
}

export function setLead(id: string, leadId: number) {
  db().prepare("UPDATE sites SET lead_id = ? WHERE id = ?").run(leadId, id);
}

/* ---------- web addresses ---------- */
const RESERVED = new Set(["admin", "api", "build", "i", "new", "edit", "preview", "www", "help", "about", ...SAMPLES.map((s) => s.slug)]);

export function cleanSlug(s: string) {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/&/g, "-")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

export function slugProblem(slug: string, siteId: string): string | null {
  if (slug.length < 3) return "Use at least 3 letters or numbers.";
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return "Use only letters, numbers and dashes.";
  if (RESERVED.has(slug)) return "That address is taken. Try adding your wedding year.";
  const other = getSiteBySlug(slug);
  if (other && other.id !== siteId) return "That address is taken. Try adding your wedding year.";
  return null;
}

export function suggestSlug(d: Pick<Summary, "one" | "two" | "date">, siteId: string) {
  const a = cleanSlug(d.one);
  const b = cleanSlug(d.two);
  const year = d.date ? d.date.slice(0, 4) : "";
  const options = [[a, b].filter(Boolean).join("-weds-"), [a, b].filter(Boolean).join("-and-"), [a, b, year].filter(Boolean).join("-")].map(cleanSlug).filter(Boolean);
  for (const o of options) if (!slugProblem(o, siteId)) return o;
  return `${options[0] || "our-wedding"}-${siteId.slice(0, 4)}`;
}

export function setSlug(id: string, slug: string) {
  db().prepare("UPDATE sites SET slug = ?, updated_at = ? WHERE id = ?").run(slug, now(), id);
}

/* ---------- publishing ---------- */
export function requestPublish(id: string) {
  db().prepare("UPDATE sites SET publish_requested_at = COALESCE(publish_requested_at, ?) WHERE id = ?").run(now(), id);
}

/** The couple says they paid by UPI; we check the bank and publish from Admin. */
export function claimPayment(id: string, ref: string) {
  db().prepare("UPDATE sites SET claim_ref = ?, claimed_at = ?, publish_requested_at = COALESCE(publish_requested_at, ?) WHERE id = ?").run(ref, now(), now(), id);
}

/** Another invitation that gave us, or was paid with, the same transaction ID: one payment can't cover two. */
export function sameRef(ref: string | null, id: string) {
  if (!ref) return undefined;
  return db().prepare("SELECT * FROM sites WHERE id != ? AND (UPPER(claim_ref) = UPPER(?) OR UPPER(payment_ref) = UPPER(?)) LIMIT 1").get(id, ref, ref) as Site | undefined;
}

/** Marks the site paid and puts the current design live. Safe to call twice. */
export function markPaid(id: string, p: { amount: number; ref: string; method: "razorpay" | "manual" | "free"; addons?: string[]; currency?: string }) {
  const s = getSite(id);
  if (!s) return undefined;
  if (s.paid_at) return s;
  const t = now();
  const addons = p.addons ?? JSON.parse(s.addons || "[]");
  const until = new Date();
  until.setFullYear(until.getFullYear() + (addons.includes("year") ? 2 : 1)); // a year live, two with the add-on
  db()
    .prepare(
      "UPDATE sites SET paid_at = ?, amount = ?, currency = COALESCE(?, currency), payment_ref = ?, payment_method = ?, status = 'live', live_data = data, published_at = COALESCE(published_at, ?), addons = ?, live_until = COALESCE(live_until, ?), updated_at = ? WHERE id = ?"
    )
    .run(t, p.amount, p.currency ?? null, p.ref, p.method, t, JSON.stringify(addons), until.toISOString().slice(0, 10), t, id);
  return getSite(id);
}

/** What they'll pay in, and the first-timer code they're using, set at checkout. */
export function setCheckout(id: string, c: { currency: string; coupon: string | null }) {
  db().prepare("UPDATE sites SET currency = ?, coupon = ? WHERE id = ? AND paid_at IS NULL").run(c.currency, c.coupon, id);
}

/** Add-ons chosen before paying (from the design page or the publish page). Locked once paid, except from Admin. */
export function setAddons(id: string, addons: string[]) {
  db().prepare("UPDATE sites SET addons = ? WHERE id = ?").run(JSON.stringify(addons), id);
}

export function setLinks(id: string, links: unknown[]) {
  db().prepare("UPDATE sites SET links = ?, updated_at = ? WHERE id = ?").run(JSON.stringify(links), now(), id);
}

export function setLiveUntil(id: string, date: string | null) {
  db().prepare("UPDATE sites SET live_until = ? WHERE id = ?").run(date, id);
}

/** Past its live-until date? */
export const expired = (s: Pick<Site, "live_until">) => !!s.live_until && s.live_until < new Date().toISOString().slice(0, 10);

/** Puts the latest edits live (only once paid). */
export function publishChanges(id: string) {
  const r = db().prepare("UPDATE sites SET live_data = data, updated_at = ? WHERE id = ? AND paid_at IS NOT NULL").run(now(), id);
  return r.changes > 0;
}

export function setStatus(id: string, status: SiteStatus) {
  db().prepare("UPDATE sites SET status = ?, updated_at = ? WHERE id = ?").run(status, now(), id);
}

export function revokeLinks(id: string) {
  db().prepare("UPDATE sites SET token_v = token_v + 1 WHERE id = ?").run(id);
}

export function deleteSite(id: string) {
  db().prepare("DELETE FROM sites WHERE id = ?").run(id);
}

export function countView(id: string) {
  db().prepare("UPDATE sites SET views = views + 1 WHERE id = ?").run(id);
}

export function hasUnpublishedChanges(s: Site) {
  return !!s.paid_at && s.live_data !== s.data;
}

export function listSites(opts: { filter?: string; q?: string } = {}): (Site & { rsvps: number })[] {
  const where: string[] = [];
  const params: Record<string, string> = {};
  if (opts.filter === "live") where.push("s.paid_at IS NOT NULL");
  else if (opts.filter === "requested") where.push("s.paid_at IS NULL AND s.publish_requested_at IS NOT NULL");
  else if (opts.filter === "contact") where.push("s.paid_at IS NULL AND (s.email IS NOT NULL OR s.phone IS NOT NULL)");
  else if (opts.filter === "draft") where.push("s.paid_at IS NULL");
  else if (opts.filter === "team") where.push("s.team = 1");
  // Our own test drafts stay out of the list (Team tests shows them); anything paid for always shows.
  if (opts.filter !== "team") where.push("(COALESCE(s.team, 0) = 0 OR s.paid_at IS NOT NULL)");
  if (opts.q) {
    where.push("(s.data LIKE @q OR s.email LIKE @q OR s.phone LIKE @q OR s.slug LIKE @q OR s.contact_name LIKE @q)");
    params.q = `%${opts.q}%`;
  }
  const sql = `SELECT s.*, (SELECT COUNT(*) FROM site_rsvps r WHERE r.site_id = s.id) AS rsvps FROM sites s ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY s.updated_at DESC LIMIT 500`;
  return db().prepare(sql).all(params) as (Site & { rsvps: number })[];
}

/** Every invitation, for the weekly scorecard. */
export function allSites(): Site[] {
  return db().prepare("SELECT * FROM sites ORDER BY created_at").all() as Site[];
}

export function listByEmail(email: string): Site[] {
  return db().prepare("SELECT * FROM sites WHERE lower(email) = lower(?) ORDER BY updated_at DESC LIMIT 20").all(email) as Site[];
}

/** Everything that belongs to someone logged in: made while logged in, or saved with their email. */
export function listByAccount(a: { id: string; email: string }): Site[] {
  return db().prepare("SELECT * FROM sites WHERE account_id = ? OR lower(email) = ? ORDER BY updated_at DESC LIMIT 100").all(a.id, a.email) as Site[];
}

export function setAccount(id: string, accountId: string) {
  db().prepare("UPDATE sites SET account_id = ? WHERE id = ? AND account_id IS NULL").run(accountId, id);
}

export function listByIds(ids: string[]): Site[] {
  if (!ids.length) return [];
  return db()
    .prepare(`SELECT * FROM sites WHERE id IN (${ids.map(() => "?").join(",")}) ORDER BY updated_at DESC`)
    .all(...ids) as Site[];
}

export function siteStats() {
  const one = (sql: string) => (db().prepare(sql).get() as { n: number | null }).n ?? 0;
  return {
    total: one("SELECT COUNT(*) n FROM sites WHERE COALESCE(team, 0) = 0"),
    team: one("SELECT COUNT(*) n FROM sites WHERE team = 1"),
    live: one("SELECT COUNT(*) n FROM sites WHERE paid_at IS NOT NULL"),
    requested: one("SELECT COUNT(*) n FROM sites WHERE paid_at IS NULL AND publish_requested_at IS NOT NULL"),
    claimed: one("SELECT COUNT(*) n FROM sites WHERE paid_at IS NULL AND claim_ref IS NOT NULL"),
    revenue: (db().prepare("SELECT amount, currency FROM sites WHERE paid_at IS NOT NULL AND amount IS NOT NULL").all() as { amount: number; currency: string | null }[]).reduce(
      (n, r) => n + Math.round(r.amount * (INR_PER[(isCurrency(r.currency) ? r.currency : "INR") as Currency] ?? 1)),
      0
    ),
    thisWeek: one(`SELECT COUNT(*) n FROM sites WHERE COALESCE(team, 0) = 0 AND created_at >= '${new Date(Date.now() - 7 * 86_400_000).toISOString()}'`),
  };
}

/* ---------- payments ---------- */
export function addOrder(o: { id: string; site_id: string; amount: number; currency: string }) {
  db().prepare("INSERT OR IGNORE INTO site_orders (id, site_id, amount, currency) VALUES (?, ?, ?, ?)").run(o.id, o.site_id, o.amount, o.currency);
}

export function getOrder(id: string): Order | undefined {
  return db().prepare("SELECT * FROM site_orders WHERE id = ?").get(id) as Order | undefined;
}

export function markOrderPaid(id: string, paymentId: string) {
  db().prepare("UPDATE site_orders SET status = 'paid', payment_id = ?, paid_at = ? WHERE id = ? AND status != 'paid'").run(paymentId, now(), id);
}

/* ---------- RSVPs ---------- */
export function addRsvp(r: Omit<Rsvp, "id" | "created_at">) {
  db()
    .prepare("INSERT INTO site_rsvps (site_id, name, phone, attending, guests, events, message, via) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
    .run(r.site_id, r.name, r.phone, r.attending, r.guests, r.events, r.message, r.via ?? null);
}

export function listRsvps(siteId: string): Rsvp[] {
  return db().prepare("SELECT * FROM site_rsvps WHERE site_id = ? ORDER BY created_at DESC").all(siteId) as Rsvp[];
}

export function listWishes(siteId: string, limit = 60) {
  return db()
    .prepare("SELECT name, message, created_at FROM site_rsvps WHERE site_id = ? AND attending = 'wish' AND message IS NOT NULL AND message != '' ORDER BY created_at DESC LIMIT ?")
    .all(siteId, limit) as { name: string; message: string; created_at: string }[];
}

export function deleteRsvp(siteId: string, id: number) {
  db().prepare("DELETE FROM site_rsvps WHERE site_id = ? AND id = ?").run(siteId, id);
}

/* ---------- music added by the studio ---------- */
export function listLibraryTracks(): LibraryTrack[] {
  return db().prepare("SELECT * FROM builder_music ORDER BY created_at DESC").all() as LibraryTrack[];
}

export function addLibraryTrack(t: { title: string; by: string; file: string }) {
  const id = "m" + crypto.randomBytes(5).toString("hex");
  db().prepare("INSERT INTO builder_music (id, title, by, file) VALUES (?, ?, ?, ?)").run(id, t.title, t.by, t.file);
  return id;
}

export function deleteLibraryTrack(id: string) {
  const t = db().prepare("SELECT * FROM builder_music WHERE id = ?").get(id) as LibraryTrack | undefined;
  db().prepare("DELETE FROM builder_music WHERE id = ?").run(id);
  return t;
}
