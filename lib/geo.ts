/* Which country a visitor is in, from their IP address, so the builder can show prices in their currency.
   Uses DB-IP's free "IP to Country Lite" database (CC BY 4.0, credited in the builder footer), kept on our own
   server in DATA_DIR/geo: nothing about visitors is sent anywhere. It downloads by itself on first use and
   refreshes monthly. Until it's ready, lookups return "" and the site falls back to the browser's language.
   Server only. */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

type Db = { v4: Uint32Array; v4c: Uint8Array; v6hi: Uint32Array; v6lo: Uint32Array; v6c: Uint8Array; codes: string[] };

const g = globalThis as unknown as { __twicGeo?: { db: Db | null; loading: boolean; tried: number } };
const state = (g.__twicGeo ??= { db: null, loading: false, tried: 0 });

const dir = () => path.join(process.env.DATA_DIR || path.join(process.cwd(), "data"), "geo");
const FILE = "dbip-country-lite.csv.gz";
const MONTH = 31 * 24 * 60 * 60 * 1000;

function month(offset: number) {
  const d = new Date();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() - offset);
  return d.toISOString().slice(0, 7);
}

async function download(file: string) {
  for (const m of [month(0), month(1)]) {
    const r = await fetch(`https://download.db-ip.com/free/dbip-country-lite-${m}.csv.gz`, { signal: AbortSignal.timeout(60_000) }).catch(() => null);
    if (!r?.ok) continue;
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length < 1_000_000) continue;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file + ".tmp", buf);
    fs.renameSync(file + ".tmp", file);
    return true;
  }
  return false;
}

function v4(ip: string) {
  const p = ip.split(".");
  if (p.length !== 4) return -1;
  let n = 0;
  for (const x of p) {
    const b = Number(x);
    if (!/^\d{1,3}$/.test(x) || b > 255) return -1;
    n = n * 256 + b;
  }
  return n;
}

/** The first 64 bits of an IPv6 address as two numbers, or null. Country ranges never split a /64. */
function v6(ip: string): [number, number] | null {
  if (!ip.includes(":")) return null;
  const [head, tail = ""] = ip.split("::");
  const h = head ? head.split(":") : [];
  const t = ip.includes("::") && tail ? tail.split(":") : [];
  if (t.some((x) => x.includes(".")) || h.some((x) => x.includes("."))) return null;
  const groups = ip.includes("::") ? [...h, ...Array(Math.max(0, 8 - h.length - t.length)).fill("0"), ...t] : h;
  if (groups.length !== 8 || groups.some((x) => !/^[0-9a-f]{1,4}$/i.test(x))) return null;
  const n = groups.slice(0, 4).map((x) => parseInt(x, 16));
  return [(n[0] * 65536 + n[1]) >>> 0, (n[2] * 65536 + n[3]) >>> 0];
}

function parse(file: string): Db {
  const text = zlib.gunzipSync(fs.readFileSync(file)).toString("utf8");
  const codes: string[] = [];
  const idx = new Map<string, number>();
  const code = (c: string) => {
    let i = idx.get(c);
    if (i === undefined) {
      i = codes.length;
      codes.push(c);
      idx.set(c, i);
    }
    return i;
  };
  const a4: number[] = [], c4: number[] = [], hi: number[] = [], lo: number[] = [], c6: number[] = [];
  let at = 0;
  while (at < text.length) {
    let end = text.indexOf("\n", at);
    if (end < 0) end = text.length;
    const line = text.slice(at, end);
    at = end + 1;
    const c1 = line.indexOf(",");
    const c2 = line.indexOf(",", c1 + 1);
    if (c1 < 0 || c2 < 0) continue;
    const start = line.slice(0, c1);
    const cc = line.slice(c2 + 1).trim().replace(/"/g, "");
    if (start.includes(":")) {
      const s = v6(start);
      if (!s) continue;
      hi.push(s[0]);
      lo.push(s[1]);
      c6.push(code(cc));
    } else {
      const s = v4(start);
      if (s < 0) continue;
      a4.push(s);
      c4.push(code(cc));
    }
  }
  return { v4: Uint32Array.from(a4), v4c: Uint8Array.from(c4), v6hi: Uint32Array.from(hi), v6lo: Uint32Array.from(lo), v6c: Uint8Array.from(c6), codes };
}

/** Starts loading (and if needed downloading) the database in the background. Never throws. */
function warm() {
  if (state.loading || state.db || Date.now() - state.tried < 10 * 60 * 1000) return;
  state.loading = true;
  state.tried = Date.now();
  const file = path.join(dir(), FILE);
  (async () => {
    try {
      const age = fs.existsSync(file) ? Date.now() - fs.statSync(file).mtimeMs : Infinity;
      if (age > MONTH) await download(file);
      if (fs.existsSync(file)) state.db = parse(file);
      if (state.db) console.log(`[geo] country database ready: ${state.db.v4.length} IPv4 and ${state.db.v6hi.length} IPv6 ranges`);
    } catch (e) {
      console.error("[geo] couldn't load the country database", e);
    } finally {
      state.loading = false;
    }
  })();
}

/** Two-letter country code for an IP address, or "" when unknown (private address, or the database isn't ready). */
export function countryOf(ip: string | null | undefined): string {
  warm();
  const db = state.db;
  const a = (ip || "").trim().replace(/^::ffff:/i, "");
  if (!db || !a) return "";
  let i = -1;
  const n4 = v4(a);
  if (n4 >= 0) {
    let l = 0, h = db.v4.length - 1;
    while (l <= h) {
      const m = (l + h) >> 1;
      if (db.v4[m] <= n4) (i = m), (l = m + 1);
      else h = m - 1;
    }
    return i >= 0 ? clean(db.codes[db.v4c[i]]) : "";
  }
  const n6 = v6(a);
  if (!n6) return "";
  let l = 0, h = db.v6hi.length - 1;
  while (l <= h) {
    const m = (l + h) >> 1;
    if (db.v6hi[m] < n6[0] || (db.v6hi[m] === n6[0] && db.v6lo[m] <= n6[1])) (i = m), (l = m + 1);
    else h = m - 1;
  }
  return i >= 0 ? clean(db.codes[db.v6c[i]]) : "";
}

const clean = (c: string | undefined) => (c && /^[A-Z]{2}$/.test(c) && c !== "ZZ" ? c : "");

/** Loads the database now, for the server to call once at start-up. */
export const warmGeo = warm;
