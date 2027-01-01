/* The guided builder: six small questions that fill in an invitation (components/builder/guided.tsx).
   What each answer changes in the couple's InviteData lives here, so it can be used on the server and in the browser. */
import { newId, type InviteData, type InviteEvent } from "@/lib/builder/types";
import type { Template } from "@/lib/builder/templates";

export const STEPS = ["names", "date", "functions", "places", "photo", "words", "ready"] as const;
export type Step = (typeof STEPS)[number];
export const STEP_LABEL: Record<Step, string> = { names: "Names", date: "Date", functions: "Functions", places: "Places", photo: "Photo", words: "Words", ready: "Open it" };
export const isStep = (x: unknown): x is Step => STEPS.includes(x as Step);

/** What we count for the scorecard: each question passed, then the big moment and what they did next. */
export const MARKS = ["names", "date", "functions", "places", "photo", "words", "opened", "watched", "family", "settings"] as const;
export type Mark = (typeof MARKS)[number];
export const isMark = (x: unknown): x is Mark => MARKS.includes(x as Mark);

/* ---------- a new draft ---------- */
const blankEvent = (name: string, date = ""): InviteEvent => ({ id: newId(), name, date, time: "", venue: "", address: "", map: "", note: "" });
const mainName = (t: Template) => (t.id === "verse" ? "Holy Mass" : "The Wedding");

/** A draft with the design's wording but none of the sample couple: no borrowed names, families, places or love story. */
export function blankData(t: Template, palette?: string): InviteData {
  const s = t.sample;
  return {
    ...s,
    one: "",
    two: "",
    families: { one: "", two: "" },
    date: "",
    time: "",
    city: "",
    events: [blankEvent(mainName(t))],
    story: [],
    cover: "",
    gallery: [],
    hashtag: "",
    rsvp: { on: true, deadline: "", whatsapp: "", note: "" },
    style: { ...s.style, palette: palette && t.palettes.some((p) => p.id === palette) ? palette : s.style.palette },
  };
}

/** Another of the simple designs, keeping everything the couple wrote. Wording and music they never changed follow the design. */
export function restyle(d: InviteData, from: Template, to: Template): InviteData {
  const a = from.sample;
  const b = to.sample;
  const out = { ...d, style: { ...b.style, scale: d.style.scale } };
  for (const k of ["eyebrow", "invite", "closing", "signoff"] as const) if (d[k] === a[k]) out[k] = b[k];
  if (d.blessing === a.blessing && d.blessingRef === a.blessingRef) Object.assign(out, { blessing: b.blessing, blessingRef: b.blessingRef });
  if (d.music.track === a.music.track) out.music = b.music;
  return out;
}

/* ---------- functions ---------- */
const ORDER = ["Betrothal", "Engagement", "Madhuram Vepp", "Haldi", "Mehendi", "Sangeet", "Cocktail", "Holy Mass", "Nikah", "The Wedding", "Reception"];
const WEDDINGS = ["the wedding", "wedding", "holy mass", "nikah", "anand karaj", "the ceremony", "ceremony"];
const PROMISES = ["engagement", "betrothal", "roka"];
const low = (s: string) => s.trim().toLowerCase();

export function suggestions(t: Template) {
  if (t.id === "verse") return ["Betrothal", "Madhuram Vepp", "Haldi", "Holy Mass", "Reception"];
  if (t.id === "thamara") return ["Engagement", "Haldi", "Mehendi", "Sangeet", "The Wedding", "Reception"];
  return ["Engagement", "Haldi", "Mehendi", "Sangeet", "The Wedding", "Nikah", "Reception"];
}

/** The function the date, countdown and first screen belong to. */
export function mainEvent(d: InviteData): InviteEvent | undefined {
  const find = (names: string[]) => names.map((n) => d.events.find((e) => low(e.name) === n)).find(Boolean);
  return find(WEDDINGS) ?? find(PROMISES) ?? find(["reception"]) ?? d.events[0];
}

const rank = (e: InviteEvent) => {
  const i = ORDER.findIndex((n) => low(n) === low(e.name));
  return i < 0 ? ORDER.length - 2 : i;
};
/** The main function first, then the rest in their usual order. Doesn't move about while days and times are filled in. */
export function askingOrder(d: InviteData) {
  const m = mainEvent(d);
  const rest = d.events.filter((e) => e !== m).sort((a, b) => rank(a) - rank(b) || a.id.localeCompare(b.id));
  return m ? [m, ...rest] : [];
}

/** By day, then by time, then the usual order. A function without a day sits where it usually falls around the main one. */
export function sortEvents(d: InviteData): InviteEvent[] {
  const m = mainEvent(d);
  const day = (e: InviteEvent) => e.date || (m ? shift(m.date, e === m ? 0 : rank(e) < rank(m) ? -1 : 0) : "");
  const list = d.events.map((e, i) => ({ e, i, d: day(e), t: e.date && e.time ? e.time : "" }));
  return list.sort((a, b) => a.d.localeCompare(b.d) || (a.t && b.t ? a.t.localeCompare(b.t) : 0) || rank(a.e) - rank(b.e) || a.i - b.i).map((x) => x.e);
}

export function shift(date: string, days: number) {
  if (!date) return "";
  const x = new Date(`${date}T00:00:00Z`);
  x.setUTCDate(x.getUTCDate() + days);
  return x.toISOString().slice(0, 10);
}
export const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);

/** Keeps the first screen, the countdown and the headline in step with the main function.
    A town or time set by hand in "all settings" is left alone. */
function settle(d: InviteData, was: InviteData): InviteData {
  const m = mainEvent(d);
  if (!m) return d;
  const before = mainEvent(was);
  const town = (e?: InviteEvent) => (e?.address ?? "").slice(0, 80);
  const city = !was.city || was.city === town(before) ? town(m) : was.city;
  const time = !was.time || was.time === before?.time ? m.time : was.time;
  let events = d.events;
  let date = d.date;
  if (m.date) date = m.date;
  else if (d.date) events = events.map((e) => (e === m ? { ...e, date: d.date } : e));
  const heads = ["are getting married", "are getting engaged"];
  const headline = heads.includes(d.headline) ? heads[PROMISES.includes(low(m.name)) ? 1 : 0] : d.headline;
  const next = { ...d, events, date, headline, time, city };
  return { ...next, events: sortEvents(next) };
}

/** The big day. The other functions keep their distance from it. */
export function setDate(d: InviteData, date: string): InviteData {
  const m = mainEvent(d);
  const by = d.date && date ? daysBetween(d.date, date) : 0;
  const events = d.events.map((e) => (e === m ? { ...e, date } : { ...e, date: date && e.date ? shift(e.date, by) : "" }));
  return settle({ ...d, date, events }, d);
}

export function toggleFunction(d: InviteData, name: string): InviteData {
  const has = d.events.find((e) => low(e.name) === low(name));
  if (has && d.events.length === 1) return d;
  return settle({ ...d, events: has ? d.events.filter((e) => e !== has) : [...d.events, blankEvent(name)] }, d);
}
export const hasFunction = (d: InviteData, name: string) => d.events.some((e) => low(e.name) === low(name));

export function setEvent(d: InviteData, id: string, patch: Partial<InviteEvent>): InviteData {
  // A map link pasted in "all settings" belongs to the old place.
  const moved = "venue" in patch || "address" in patch;
  return settle({ ...d, events: d.events.map((e) => (e.id === id ? { ...e, ...(moved ? { map: "" } : {}), ...patch } : e)) }, d);
}

/* ---------- words ---------- */
export const LINES = [
  "With our families’ blessings, we’d love to have you with us.",
  "Come for the wedding. Stay for the dancing.",
  "You’ve been part of our story. Be there for this page too.",
];

/* ---------- what's in ---------- */
export function answered(d: InviteData): Record<Step, boolean> {
  const named = !!(d.one.trim() && d.two.trim());
  return {
    names: named,
    date: !!d.date,
    functions: d.events.length > 1,
    places: d.events.length > 0 && d.events.every((e) => !!e.venue.trim()),
    photo: !!d.cover,
    words: !!d.invite.trim(),
    ready: named && !!d.date,
  };
}
