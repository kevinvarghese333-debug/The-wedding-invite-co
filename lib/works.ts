/* The gallery at /work: invitations we've made, in the order they appear. Stored in the same SQLite database as the leads
   and edited in Admin → Our work. Each one can point to a builder design, so a visitor who likes it can start from it.
   A work without a link of its own opens the design's sample, which is how real couples' private invitations are shown. */
import { getDb } from "@/lib/db";
import { getSettings, setSetting } from "@/lib/settings";
import { deletePhoto } from "@/lib/couples";
import { designThumb, findDesign } from "@/lib/builder/designs";
import { findTemplate } from "@/lib/builder/templates";
import { builderUrl } from "@/lib/config";

export type Work = {
  id: number;
  created_at: string;
  slug: string; // its address on the page: /work#slug. For the first ones, also the name of the picture in public/work
  names: string;
  note: string | null; // one line about it
  link: string | null; // the live invitation, or nothing to open the design's sample
  design: string | null; // builder design id
  photo: string | null; // uploaded picture, a file name in DATA_DIR/photos
  wide: 0 | 1; // runs across both columns
  status: "published" | "hidden";
  sort: number; // lowest first
};

/** What the page needs to show one work. */
export type WorkCard = { slug: string; names: string; note: string; src: string; wide: boolean; poster: string; posterSet?: string; widePoster?: string; stills: string[]; tryUrl: string; designName: string };

type Seed = [slug: string, names: string, design: string, link: string, note: string, wide?: 1, status?: "hidden"];
/* The invitations from the Notion page, in the same order, then the ones finished since.
   No link = the design's sample is shown, with sample names: the couple's own invitation is private, closed or not ours to show. */
const SEED: Seed[] = [
  ["tara-kabir", "Tara & Kabir", "receipts", "https://tara-kabir.vercel.app/", "A beach wedding in Goa. Untie the bow to open it.", 1],
  ["sachin-gil", "Sachin & Gil", "glass-raised", "https://sachin-gil.vercel.app/", "A toast, a rose-covered door and a church in watercolour."],
  ["cherry-blossom", "", "cherry-blossom", "", "Cherry blossom, all the way down."],
  ["church-bells", "", "church-bells", "", "Scroll to walk into the painted church."],
  ["ishani-rudra", "Ishani & Rudra", "ganesha-doors", "https://ishani-rudra.vercel.app/", "A temple wedding in the mountains."],
  ["ross-rachel", "Ross & Rachel", "floral-seal", "https://ross-and-rachel.vercel.app/", "Peonies, roses and a wax seal."],
  ["malavika-hari", "Malavika & Hari", "lotus-pond", "https://malavika-hari.vercel.app/", "Lotus on still water, for a Kerala wedding."],
  ["nila-aaron", "Nila & Aaron", "new-year-moon", "https://nila-aaron.vercel.app/", "New Year’s Eve in Kochi, under a full moon."],
  ["joel-anna", "Joel & Anna", "sea-lanterns", "https://abhishek-kanika.vercel.app/", "Lanterns by the sea."],
  ["vihaan-ananya", "Vihaan & Ananya", "lake-palace", "https://vihaan-ananya.vercel.app/", "The wedding boat crosses the lake as the sun goes down.", 1],
  ["veer-naina", "Veer & Naina", "palace-dusk", "https://veer-naina.vercel.app/", "A palace at dusk."],
  ["tara-advait", "Tara & Advait", "himalayan", "https://tara-advait.vercel.app/", "Temple bells in Rishikesh."],
  ["harman-simran", "Harman & Simran", "four-laavan", "https://harman-simran.vercel.app/", "The four laavan, told as one ring."],
  ["karthik-meenakshi", "Karthik & Meenakshi", "kolam", "https://karthik-meenakshi.vercel.app/", "A kolam that draws itself."],
  ["aarav-tanvi", "Aarav & Tanvi", "hill-station", "https://aarav-tanvi.vercel.app/", "A hill-station wedding, up above the clouds."],
  ["aditya-meher", "Aditya & Meher", "fort-gates", "https://aditya-meher.vercel.app/", "The fort gates open as you scroll."],
  ["mana-courtyard", "", "mana-courtyard", "", "Through the doors of an old Kerala home."],
  ["song-and-city", "", "song-and-city", "", "Two people, one song and a lot of city."],
  ["four-hearts", "Paul & Riya, Nevin & Sara", "four-hearts", "", "Two weddings, one day. Follow the doves.", 1],
  ["two-threads", "Paul & Riya, Nevin & Sara", "two-threads", "", "The same two weddings, sewn together in thread."],
  ["dove-and-lotus", "", "dove-and-lotus", "", "A dove, a lotus and a fort in Rajasthan."],
  ["sunset-soiree", "", "sunset-soiree", "", "An engagement party at golden hour."],
  ["jithin-christina", "Jithin & Christina", "bougainvillea", "https://jithin-christina.vercel.app/", "Scratch the gold card for the date."],
  ["through-the-arch", "", "through-the-arch", "", "A bottle-green card with an arch cut out."],
  ["gilded-arch", "", "gilded-arch", "", "The arch again, this time in gold."],
  ["meera-aarav", "Meera & Aarav", "follow-the-swans", "https://theweddinginviteco.xyz/meera-aarav/", "Lakeside in Udaipur. Follow the swans.", 1],
  ["garden-veil", "", "garden-veil", "", "Behind the veil, a whole garden."],
  ["dolly-kapil", "Dolly & Kapil", "thread-to-forever", "https://theweddinginviteco.xyz/dolly-kapil/", "Two days of celebrations, sealed in gold on wine red."],
  ["lara-lorenzo", "Lara & Lorenzo", "", "https://lara-lorenzo.vercel.app/", "Doodles, all over.", undefined, "hidden"],
];
/* Finished after the first list went live, so it has its own one-time step. They go in near the top, where they get seen. */
const SEED2: Seed[] = [
  ["temple-bell", "", "temple-bell", "", "Ring the bell, and four days of celebrations begin."],
  ["blue-envelope", "", "blue-envelope", "", "An engagement in powder blue. Break the seal to open it."],
  ["parents-story", "Basil & Tessa, Alan & Rhea", "parents-story", "", "Two weddings on one day, told by Appa and Amma."],
];
const SEED2_AT = 4;
/** The first works' pictures ship with the site (public/work): the opening, then two more moments the card fades through. */
const BUILT_IN = new Map([...SEED, ...SEED2].filter((s) => s[6] !== "hidden").map((s) => [s[0], !!s[5]]));

let ready = false;
function db() {
  const d = getDb();
  if (!ready) {
    d.exec(`
      CREATE TABLE IF NOT EXISTS works (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
        slug TEXT NOT NULL UNIQUE,
        names TEXT NOT NULL,
        note TEXT,
        link TEXT,
        design TEXT,
        photo TEXT,
        wide INTEGER NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'published',
        sort INTEGER NOT NULL DEFAULT 0
      );
    `);
    ready = true;
    // Each list is added once. Anything you change, hide or delete in Admin → Our work stays that way.
    const seeded = getSettings();
    const ins = d.prepare("INSERT OR IGNORE INTO works (slug, names, note, link, design, wide, status, sort) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
    const add = (list: Seed[], at: number) =>
      list.forEach(([slug, names, design, link, note, wide, status], i) => ins.run(slug, names || sampleNames(design), note, link || null, design || null, wide ?? 0, status ?? "published", at + i));
    if (!seeded.seed_works) {
      d.transaction(() => add(SEED, 1))();
      setSetting("seed_works", "1");
    }
    if (!seeded.seed_works2) {
      d.transaction(() => {
        d.prepare("UPDATE works SET sort = sort + ? WHERE sort >= ?").run(SEED2.length, SEED2_AT);
        add(SEED2, SEED2_AT);
      })();
      setSetting("seed_works2", "1");
    }
  }
  return d;
}

/** The two sample names a design comes with, e.g. "Maria & Tobin". */
function sampleNames(design: string) {
  const d = findDesign(design);
  if (!d) return "Sample";
  const get = (p: string) => p.replace(/\[(\d+)\]/g, ".$1").split(".").reduce<unknown>((o, k) => (o && typeof o === "object" ? (o as Record<string, unknown>)[k] : undefined), d.sample);
  return [get(d.one), get(d.two)].filter((x) => typeof x === "string" && x).join(" & ") || d.name;
}

export function listWorks(status?: Work["status"]): Work[] {
  return (status ? db().prepare("SELECT * FROM works WHERE status = ? ORDER BY sort, id").all(status) : db().prepare("SELECT * FROM works ORDER BY sort, id").all()) as Work[];
}
export const getWork = (id: number) => db().prepare("SELECT * FROM works WHERE id = ?").get(id) as Work | undefined;

const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/&/g, " ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "work";

export function createWork(w: Pick<Work, "names" | "note" | "link" | "design" | "photo" | "wide" | "status">, first = true) {
  const d = db();
  const base = slugify(w.names);
  let slug = base;
  for (let n = 2; d.prepare("SELECT 1 FROM works WHERE slug = ?").get(slug); n++) slug = `${base}-${n}`;
  const { lo, hi } = d.prepare("SELECT COALESCE(MIN(sort), 1) AS lo, COALESCE(MAX(sort), 0) AS hi FROM works").get() as { lo: number; hi: number };
  return Number(d.prepare("INSERT INTO works (slug, names, note, link, design, photo, wide, status, sort) VALUES (@slug, @names, @note, @link, @design, @photo, @wide, @status, @sort)").run({ ...w, slug, sort: first ? lo - 1 : hi + 1 }).lastInsertRowid);
}

export function updateWork(id: number, w: Partial<Pick<Work, "names" | "note" | "link" | "design" | "photo" | "wide" | "status">>) {
  const keys = Object.keys(w);
  if (keys.length) db().prepare(`UPDATE works SET ${keys.map((k) => `${k} = @${k}`).join(", ")} WHERE id = @id`).run({ ...w, id });
}

/** Moves a work one place up or down, or to the very top. */
export function moveWork(id: number, to: "up" | "down" | "top") {
  const ids = listWorks().map((w) => w.id);
  const i = ids.indexOf(id);
  if (i < 0) return;
  ids.splice(i, 1);
  ids.splice(to === "top" ? 0 : Math.max(0, i + (to === "up" ? -1 : 1)), 0, id);
  const d = db();
  const set = d.prepare("UPDATE works SET sort = ? WHERE id = ?");
  d.transaction(() => ids.forEach((x, n) => set.run(n + 1, x)))();
}

export function deleteWork(id: number) {
  const w = getWork(id);
  if (!w) return;
  db().prepare("DELETE FROM works WHERE id = ?").run(id);
  deletePhoto(w.photo);
}

/** The picture shown for a work: the uploaded one, the one that ships with the site, or the design's own. */
export function workPoster(w: Work): Pick<WorkCard, "poster" | "posterSet" | "widePoster" | "stills"> {
  if (w.photo) return { poster: `/api/photos/${w.photo}`, stills: [] };
  if (BUILT_IN.has(w.slug)) {
    const p = `/work/${w.slug}`;
    return { poster: `${p}-480.webp`, posterSet: `${p}-480.webp 480w, ${p}.webp 936w`, widePoster: w.wide && BUILT_IN.get(w.slug) ? `${p}-wide.webp` : undefined, stills: [`${p}-2.webp`, `${p}-3.webp`] };
  }
  return { poster: w.design && findDesign(w.design) ? designThumb(w.design) : "/og.jpg?v=2", stills: [] };
}

export function workCard(w: Work): WorkCard | null {
  const design = w.design ? findDesign(w.design) ?? findTemplate(w.design) : undefined;
  const src = w.link || (design ? `/build/thumb/${design.id}?full=1` : "");
  if (!src) return null;
  return { slug: w.slug, names: w.names, note: w.note || "", src, wide: !!w.wide, ...workPoster(w), tryUrl: design ? `${builderUrl()}/d/${design.id}` : "", designName: design?.name ?? "" };
}
