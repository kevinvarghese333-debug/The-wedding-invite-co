/* Our own visitor count for the weekly scorecard. No third party and nothing personal is stored:
   a visitor is a hash of IP + browser, salted with the week, so the same person counts once a week and can't be
   followed from one week to the next. Server only. */
import crypto from "node:crypto";
import { getDb } from "@/lib/db";
import { siteUrl } from "@/lib/config";

/** Set on the devices of the team (at admin login, or from the scorecard). Their visits and test drafts aren't counted. */
export const TEAM_COOKIE = "twic_team";
/** Where a visitor first came from (instagram, whatsapp, invite…), kept 90 days so an order can be traced back to it. */
export const SRC_COOKIE = "twic_src";

const IST = 330 * 60_000;
const DAY = 86_400_000;

/** The Monday (IST) of the week a moment falls in, as YYYY-MM-DD. Weeks run Monday to Sunday, India time. */
export function weekOf(when: string | number | Date = Date.now()) {
  const d = new Date(new Date(when).getTime() + IST);
  const back = (d.getUTCDay() + 6) % 7;
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - back)).toISOString().slice(0, 10);
}

/** A week's start and end as UTC ISO strings, for comparing with created_at columns. */
export function weekRange(week: string): [string, string] {
  const start = Date.parse(`${week}T00:00:00Z`) - IST;
  return [new Date(start).toISOString(), new Date(start + 7 * DAY).toISOString()];
}

/** The last n weeks, newest first, including the one under way. */
export function lastWeeks(n: number) {
  const start = Date.parse(`${weekOf()}T00:00:00Z`);
  return Array.from({ length: n }, (_, i) => new Date(start - i * 7 * DAY).toISOString().slice(0, 10));
}

/** The cookie domain that covers both the main site and build.<domain>; none on localhost. */
export function cookieDomain() {
  const host = new URL(siteUrl()).hostname.replace(/^www\./, "");
  return host === "localhost" || /^[\d.]+$/.test(host) || !host.includes(".") ? undefined : host;
}

let ready = false;
function db() {
  const d = getDb();
  if (!ready) {
    d.exec(`
      CREATE TABLE IF NOT EXISTS visits (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
        week TEXT NOT NULL,
        area TEXT NOT NULL,
        vid TEXT NOT NULL,
        path TEXT NOT NULL,
        src TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_visits_week ON visits(week);
    `);
    ready = true;
  }
  return d;
}

const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|headless|lighthouse|curl|wget|python|axios|node-fetch|go-http/i;
export const isBot = (ua: string) => !ua || BOT.test(ua);

const OWN = () => new URL(siteUrl()).hostname.replace(/^www\./, "");

/** One word for where a visit came from: instagram, facebook, whatsapp, google, search, invite, direct, internal, or the site's name. */
export function sourceOf(referrer: string, params: URLSearchParams) {
  const utm = (params.get("utm_source") || params.get("ref") || "").toLowerCase();
  if (utm) {
    if (/invite|credit|referr|friend/.test(utm)) return "invite";
    if (/^(ig|insta)/.test(utm)) return "instagram";
    if (/^(fb|facebook|meta)/.test(utm)) return "facebook";
    if (/whatsapp|^wa$/.test(utm)) return "whatsapp";
    if (/google/.test(utm)) return "google";
    return utm.replace(/[^a-z0-9-]/g, "").slice(0, 24) || "other";
  }
  let host = "";
  let path = "";
  try {
    const u = new URL(referrer);
    host = u.hostname.toLowerCase().replace(/^www\./, "");
    path = u.pathname;
  } catch {
    return referrer.startsWith("android-app://com.whatsapp") ? "whatsapp" : "direct";
  }
  const own = OWN();
  if (host === own || host.endsWith(`.${own}`)) {
    // A guest who tapped the credit on a couple's invitation.
    if (path.startsWith("/i/")) return "invite";
    return "internal";
  }
  if (host.includes("instagram")) return "instagram";
  if (host.includes("facebook") || host === "fb.com" || host === "m.me") return "facebook";
  if (host.includes("whatsapp") || host === "wa.me") return "whatsapp";
  if (host.startsWith("google.") || host.includes(".google.")) return "google";
  if (/bing\.|duckduckgo|yahoo|ecosia|search\.brave/.test(host)) return "search";
  if (host === "t.co" || host.includes("twitter") || host === "x.com") return "x";
  if (host.includes("youtube")) return "youtube";
  if (host.includes("pinterest")) return "pinterest";
  return host.slice(0, 40) || "direct";
}

export function recordVisit(v: { ip: string; ua: string; area: "site" | "builder"; path: string; src: string }) {
  const week = weekOf();
  const secret = process.env.SESSION_SECRET || process.env.ADMIN_PASSWORD || "twic";
  const vid = crypto.createHash("sha256").update(`${secret}|${week}|${v.ip}|${v.ua}`).digest("base64url").slice(0, 16);
  db().prepare("INSERT INTO visits (week, area, vid, path, src) VALUES (?, ?, ?, ?, ?)").run(week, v.area, vid, v.path.slice(0, 120), v.src);
}

export type WeekVisits = { visitors: number; site: number; builder: number; views: number; designViews: number; sources: [string, number][] };

export function visitsFor(week: string): WeekVisits {
  const d = db();
  const n = (sql: string, ...a: unknown[]) => (d.prepare(sql).get(week, ...a) as { n: number }).n;
  const sources = (
    d
      .prepare(
        // Each visitor once, by the first outside source they arrived from this week.
        `SELECT src, COUNT(*) n FROM (SELECT vid, src, MIN(id) first FROM visits WHERE week = ? AND src != 'internal' GROUP BY vid) GROUP BY src ORDER BY n DESC LIMIT 6`
      )
      .all(week) as { src: string; n: number }[]
  ).map((r) => [r.src, r.n] as [string, number]);
  return {
    visitors: n("SELECT COUNT(DISTINCT vid) n FROM visits WHERE week = ?"),
    site: n("SELECT COUNT(DISTINCT vid) n FROM visits WHERE week = ? AND area = 'site'"),
    builder: n("SELECT COUNT(DISTINCT vid) n FROM visits WHERE week = ? AND area = 'builder'"),
    views: n("SELECT COUNT(*) n FROM visits WHERE week = ?"),
    designViews: n("SELECT COUNT(DISTINCT vid) n FROM visits WHERE week = ? AND area = 'builder' AND (path LIKE '/d/%' OR path LIKE '/%/d/%' OR path LIKE '/build/d/%')"),
    sources,
  };
}

/** True once any visit has been recorded: before that, the scorecard says counting starts now rather than showing 0. */
export function countingSince(): string | null {
  const r = db().prepare("SELECT MIN(at) at FROM visits").get() as { at: string | null };
  return r.at;
}
