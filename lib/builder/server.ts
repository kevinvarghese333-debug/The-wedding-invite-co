/* Server helpers for the builder: who may edit a site, the music library, prices and paths. */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { cookies, headers } from "next/headers";
import { isAdmin } from "@/lib/auth";
import { TEAM_COOKIE, cookieDomain } from "@/lib/analytics";
import { DRAFTS_COOKIE } from "@/lib/drafts-cookie";
import { currentAccount, type Account } from "@/lib/accounts";
import { builderUrl, publicWhatsApp, siteUrl } from "@/lib/config";
import { ADDONS, parseAddons, totalFor, type AddonId, type Prices } from "@/lib/builder/addons";
import { OFFER_COOKIE } from "@/lib/builder/offer";
import { usableCode } from "@/lib/builder/codes";
import { DEFAULT_PRICES, applyCode, isCurrency, parsePriceLines, type CodeInfo, type Currency, type PriceRow } from "@/lib/money";
import { getLang } from "@/lib/builder/locale";
import { getSettings } from "@/lib/settings";
import { BUILT_IN, trackSrc, type Track } from "@/lib/builder/music";
import { listByAccount, listByIds, listLibraryTracks, setAccount, siteData, siteSummary, studioConfig, liveData, type Site } from "@/lib/builder/sites";
import { findDesign, designThumb } from "@/lib/builder/designs";
import { greetingBanner, onlyEvents, renderStudio, studioEvents } from "@/lib/builder/studio";
import type { GuestLink } from "@/lib/builder/addons";
import { dayMonth } from "@/lib/builder/render";
import { templateOrDefault } from "@/lib/builder/templates";
import { renderDocument, type RenderMode } from "@/lib/builder/render";
import type { InviteData } from "@/lib/builder/types";
import { withWatermark } from "@/lib/builder/watermark";

/* ---------- ownership ----------
   No account needed: whoever holds a site's edit link may edit it. The link carries an HMAC of the site id,
   so nothing secret is stored in the database, and Admin can revoke old links by bumping token_v.
   Someone logged in may also edit the designs in their account (lib/accounts.ts), on any device. */
const COOKIE = (id: string) => `wicb_${id}`;
const YEAR = 365 * 24 * 60 * 60;

function secret() {
  const s = process.env.SESSION_SECRET || process.env.ADMIN_PASSWORD;
  if (!s) throw new Error("Set SESSION_SECRET (or ADMIN_PASSWORD) in .env");
  return s;
}

export function editToken(s: Pick<Site, "id" | "token_v">) {
  return crypto.createHmac("sha256", secret()).update(`site:${s.id}:${s.token_v}`).digest("base64url").slice(0, 32);
}

function same(a: string, b: string) {
  const ha = crypto.createHash("sha256").update(a).digest();
  const hb = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

export function tokenOk(s: Pick<Site, "id" | "token_v">, token: string | undefined | null) {
  return !!token && same(token, editToken(s));
}

export async function ownsSite(s: Site) {
  const jar = await cookies();
  if (tokenOk(s, jar.get(COOKIE(s.id))?.value)) return true;
  const a = await currentAccount();
  return !!a && belongsTo(s, a);
}

/** Made while logged in to this account, or saved with its email (which they've proved is theirs). */
const belongsTo = (s: Site, a: Account) => s.account_id === a.id || (!!s.email && s.email.toLowerCase() === a.email);

/** The couple who made it, or the studio. */
export async function canEdit(s: Site) {
  return (await ownsSite(s)) || (await isAdmin());
}

export async function rememberOwner(s: Site) {
  const jar = await cookies();
  jar.set(COOKIE(s.id), editToken(s), { httpOnly: true, sameSite: "lax", secure: siteUrl().startsWith("https://"), path: "/", maxAge: YEAR });
  jar.set(DRAFTS_COOKIE, "1", { sameSite: "lax", secure: siteUrl().startsWith("https://"), path: "/", maxAge: YEAR, domain: cookieDomain() });
}

/** Site ids this browser holds edit cookies for (not yet checked). */
export async function cookieSiteIds() {
  const jar = await cookies();
  return jar
    .getAll()
    .filter((c) => c.name.startsWith("wicb_"))
    .map((c) => c.name.slice(5))
    .filter((id) => /^[a-z0-9]{6,16}$/.test(id));
}

export async function mySites() {
  const jar = await cookies();
  const ids = await cookieSiteIds();
  const here = listByIds(ids).filter((s) => tokenOk(s, jar.get(COOKIE(s.id))?.value));
  const a = await currentAccount();
  if (!a) return here;
  const theirs = listByAccount(a);
  const seen = new Set(theirs.map((s) => s.id));
  return [...theirs, ...here.filter((s) => !seen.has(s.id))].sort((x, y) => y.updated_at.localeCompare(x.updated_at));
}

/** On logging in: the designs already made on this phone or computer join their account. Our own devices hold couples'
    edit links, so nothing is moved there. */
export async function keepDrafts(a: Account) {
  const jar = await cookies();
  if (jar.get(TEAM_COOKIE)?.value === "1" || (await isAdmin())) return;
  for (const s of listByIds(await cookieSiteIds())) if (tokenOk(s, jar.get(COOKIE(s.id))?.value)) setAccount(s.id, a.id);
}

/** On logging out: this browser forgets the designs that are safe in the account, in case the computer is shared. */
export async function forgetDrafts(a: Account) {
  const jar = await cookies();
  const here = listByIds(await cookieSiteIds());
  const safe = here.filter((s) => belongsTo(s, a));
  for (const s of safe) jar.delete(COOKIE(s.id));
  if (safe.length === here.length) jar.set(DRAFTS_COOKIE, "", { path: "/", maxAge: 0, domain: cookieDomain() });
}

/** The magic link we email: opens the editor on any device. */
export function editLink(s: Pick<Site, "id" | "token_v">) {
  return `${builderUrl()}/open/${s.id}?t=${editToken(s)}`;
}

/** A look-only link to the draft for the couple's families. It can't edit anything, and bumping token_v ends it too. */
export function familyToken(s: Pick<Site, "id" | "token_v">) {
  return crypto.createHmac("sha256", secret()).update(`look:${s.id}:${s.token_v}`).digest("base64url").slice(0, 24);
}
export const familyOk = (s: Pick<Site, "id" | "token_v">, token: string | null) => !!token && same(token, familyToken(s));
export const familyLink = (s: Pick<Site, "id" | "token_v">) => `${builderUrl()}/preview/${s.id}?look=${familyToken(s)}`;

/* ---------- paths ----------
   The builder answers on build.<domain> (where "/" is the builder home) and on <domain>/build. */
export function isBuilderHost(host: string | null) {
  if (!host) return false;
  const h = host.split(":")[0].toLowerCase();
  if (h.startsWith("build.")) return true;
  try {
    return !!process.env.BUILDER_URL && new URL(process.env.BUILDER_URL).hostname === h;
  } catch {
    return false;
  }
}

/** Where builder links start: "" or "/build", plus the language ("/de") when the page isn't in English. */
export async function getBase() {
  const lang = await getLang();
  return (await getRoot()) + (lang === "en" ? "" : `/${lang}`);
}

/** The builder's root without the language: for thumbnails and files that look the same in every language. */
export async function getRoot() {
  const h = await headers();
  return isBuilderHost(h.get("x-forwarded-host") || h.get("host")) ? "" : "/build";
}

export const liveUrl = (slug: string) => `${siteUrl()}/i/${slug}`;

/* ---------- money ---------- */
const num = (v: string | undefined, d: number) => {
  const n = Number(String(v || "").replace(/[^\d.]/g, ""));
  return Number.isFinite(n) && n > 0 ? n : d;
};

/** Every price in one currency: rupees from Admin → Settings, others from our defaults with any changes made in
    Admin → Settings "Prices in other currencies". */
export function priceRow(cur: Currency = "INR"): PriceRow {
  const s = getSettings();
  if (cur === "INR") {
    const d = DEFAULT_PRICES.INR;
    return {
      ...d,
      simple: simplePrice(),
      story: storyPrice(),
      links: num(s.addon_b_links, d.links),
      domain: num(s.addon_b_domain, d.domain),
      year: num(s.addon_b_year, d.year),
      language: num(s.addon_b_language, d.language),
      colours: num(s.addon_b_colours, d.colours),
      seal: num(s.addon_b_seal, d.seal),
      custom: num(s.addon_b_custom, d.custom),
      custom_simple: num(s.addon_b_custom_simple, d.custom_simple),
    };
  }
  return { ...DEFAULT_PRICES[cur], ...(parsePriceLines(s.intl_prices)[cur] ?? {}) };
}

/** Prices for one design (its own publish price), or the simpler designs' price when no design is given,
    in one currency. One price covers every function on the invitation. */
export function prices(template?: string, cur: Currency = "INR"): Prices {
  const s = getSettings();
  const r = priceRow(cur);
  const story = !!(template && findDesign(template));
  const base = story ? r.story : r.simple;
  const wasRaw = cur === "INR" ? String(s.builder_price_was ?? "").trim() : "";
  // A crossed-out "original" price only shows when one is set in Admin, and only in rupees.
  const was = wasRaw ? num(wasRaw, 0) : 0;
  const p = { base, was, cur } as Prices;
  for (const a of ADDONS) p[a.id] = a.id === "build" ? num(s.addon_b_build, a.price) : r[a.id as keyof PriceRow];
  // Customising a simpler design costs less than customising a studio design.
  p.custom = story ? r.custom : r.custom_simple;
  return p;
}

/** What publishing a site costs: in the currency they chose at checkout (or the one given),
    with its add-ons and their code, if they have one. `net` is what to charge. */
export function siteDue(s: Site, o: { cur?: Currency; addons?: AddonId[]; coupon?: string | null } = {}) {
  const cur: Currency = o.cur ?? (isCurrency(s.currency) ? s.currency : "INR");
  const pr = prices(s.template, cur);
  const addons = o.addons ?? parseAddons(s.addons);
  const total = totalFor(pr, addons);
  const c = usableCode(o.coupon !== undefined ? o.coupon : s.coupon, s.id, pr.base, priceRow(cur));
  const net = c ? applyCode(total, c, cur) : total;
  return { cur, prices: pr, addons, total, net, coupon: c ?? null };
}

/** The code saved in this browser, if it can still be used: for the bar, the design page and the gift boxes. */
export async function savedCode(cur: Currency, template?: string): Promise<CodeInfo | null> {
  const code = (await cookies()).get(OFFER_COOKIE)?.value;
  return (code && usableCode(code, undefined, prices(template, cur).base, priceRow(cur))) || null;
}

export type Support = { phone: string; hours: string; email: string; call: string };
/** How couples reach the studio, from Admin → Settings with sensible fallbacks. */
export function support(): Support {
  const s = getSettings();
  const phone = (s.support_phone || "").replace(/\D/g, "") || publicWhatsApp();
  // Never falls back to the alert address (NOTIFY_EMAIL): that one is somebody's own inbox.
  const email = (s.support_email || "").trim();
  return { phone, hours: s.support_hours?.trim() || "Mon to Sat, 10:00 AM to 7:00 PM IST", email, call: callLink(phone) };
}

/** "Book a free call": a booking link from Admin → Settings, or a WhatsApp message to the support number. */
export function callLink(phone = (getSettings().support_phone || "").replace(/\D/g, "") || publicWhatsApp()) {
  const l = getSettings().call_link;
  return l && /^https?:\/\//.test(l) ? l : `https://wa.me/${phone}?text=${encodeURIComponent("Hi! I'd like to book a free 15-minute call about the invitation builder.")}`;
}

/* Two prices: our studio designs, which carry a story line (₹2,999), and the simpler designs (₹1,999). */
const rupeesSetting = (v: string | undefined, d: number) => {
  const n = Number(String(v || "").replace(/[^\d]/g, ""));
  return Number.isFinite(n) && n > 0 ? n : d;
};
export const simplePrice = () => rupeesSetting(getSettings().builder_price, 1999);
export const storyPrice = () => rupeesSetting(getSettings().builder_price_story, 2999);
/** What publishing a design costs. Without a design: the lowest price ("from ₹1,999"). */
export function builderPrice(template?: string) {
  return template && findDesign(template) ? storyPrice() : simplePrice();
}

/* ---------- music ---------- */
export const MUSIC_RE = /^[a-f0-9]{24}\.(mp3|m4a|ogg)$/;
export const MAX_MUSIC_BYTES = 12 * 1024 * 1024;

export function musicDir() {
  const dir = path.join(process.env.DATA_DIR || path.join(process.cwd(), "data"), "music");
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

export async function saveMusic(file: File) {
  const ext = /\.(m4a|aac)$/i.test(file.name) || file.type === "audio/mp4" || file.type === "audio/x-m4a" ? "m4a" : /\.ogg$/i.test(file.name) || file.type === "audio/ogg" ? "ogg" : "mp3";
  if (!file.type.startsWith("audio/") && !/\.(mp3|m4a|aac|ogg)$/i.test(file.name)) throw new Error("Please choose an MP3 or M4A song.");
  if (file.size > MAX_MUSIC_BYTES) throw new Error("That song is over 12 MB. Please choose a shorter or smaller file.");
  const buf = Buffer.from(await file.arrayBuffer());
  const name = `${crypto.randomBytes(12).toString("hex")}.${ext}`;
  fs.writeFileSync(path.join(musicDir(), name), buf);
  return name;
}

/** Built-in tracks plus anything added in Admin → Music. */
export function library(): Track[] {
  const added = listLibraryTracks().map((t) => ({ id: t.id, title: t.title, by: t.by, src: `/api/build/music/${t.file}` }));
  return [...added, ...BUILT_IN];
}

/* ---------- rendering ---------- */
const htmlCache = new Map<string, string>();
/** The original page of a studio design, as shipped in public/builder/designs/<id>/index.html. */
export function designHtml(id: string) {
  if (!/^[a-z0-9-]+$/.test(id)) return "";
  const hit = htmlCache.get(id);
  if (hit !== undefined && process.env.NODE_ENV === "production") return hit;
  const file = path.join(process.cwd(), "public", "builder", "designs", id, "index.html");
  const html = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
  htmlCache.set(id, html);
  return html;
}

/** A site as a full HTML page: its draft (previews) or its published copy (live). Empty when there's nothing to show.
    Previews of a site that isn't paid for carry a watermark. */
export function renderSite(s: Site, mode: RenderMode, link?: GuestLink) {
  const html = siteHtml(s, mode, link);
  return mode !== "live" && !s.paid_at ? withWatermark(html) : html;
}

function siteHtml(s: Site, mode: RenderMode, link?: GuestLink) {
  const which = mode === "live" ? "live" : "draft";
  const design = findDesign(s.template);
  const rsvpUrl = s.slug ? `/api/build/rsvp/${s.slug}${link ? `?via=${link.code}` : ""}` : "";
  if (design) {
    let config = studioConfig(s, which);
    if (!config) return "";
    if (link) config = onlyEvents(design, config, link.events);
    const x = siteSummary(s);
    const names = [x.one, x.two].filter(Boolean).join(" & ") || "Our wedding";
    return renderStudio(design, designHtml(design.id), config, {
      mode,
      title: x.date ? `${names} · ${dayMonth(x.date)}` : names,
      description: `${names} invite you to celebrate their wedding${x.date ? " on " + dayMonth(x.date) : ""}${x.place ? " in " + x.place : ""}. Tap to open.`,
      image: `${siteUrl()}${designThumb(design.id).replace(".jpg", "-og.jpg")}`,
      pageUrl: s.slug ? liveUrl(s.slug) + (link ? `/${link.code}` : "") : undefined,
      rsvpUrl,
      brandUrl: mode === "live" ? `${siteUrl()}/?utm_source=invite&utm_medium=credit&utm_campaign=${design.id}` : undefined,
    }).replace(/<\/body>/i, `${link?.greeting ? greetingBanner(link.greeting) : ""}</body>`);
  }
  let data = which === "live" ? liveData(s) : siteData(s);
  if (!data) return "";
  if (link?.events.length) data = { ...data, events: data.events.filter((e) => link.events.includes(e.name)) };
  return renderEngine(s, data, mode, link, rsvpUrl);
}

/** The functions a site has, by name: what guest links choose from. */
export function siteEvents(s: Site) {
  const design = findDesign(s.template);
  if (design) return studioEvents(design, studioConfig(s) ?? design.sample);
  return siteData(s).events.map((e) => e.name).filter(Boolean);
}


function renderEngine(s: Site, data: InviteData, mode: RenderMode, link?: GuestLink, rsvpUrl?: string) {
  const t = templateOrDefault(s.template);
  return renderDocument(t, data, {
    mode,
    musicSrc: mode === "thumb" ? "" : trackSrc(data.music.track, library()),
    rsvpUrl,
    greeting: link?.greeting,
    siteUrl: siteUrl(),
    builderUrl: builderUrl(),
    pageUrl: mode === "live" && s.slug ? liveUrl(s.slug) + (link ? `/${link.code}` : "") : undefined,
  });
}

export function clientIp(req: Request) {
  return (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || req.headers.get("x-real-ip") || "local";
}
