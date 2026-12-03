/* What couples can add when they publish, and the guest links every plan includes.
   Client-safe: prices come from the server (Admin → Settings) as a prop. */

import type { Currency } from "@/lib/money";

export type AddonId = "domain" | "year" | "build" | "links" | "language" | "colours" | "seal" | "custom";

export type Addon = {
  id: AddonId;
  title: string;
  blurb: string;
  /** Admin → Settings key holding the price in rupees */
  setting: "addon_b_domain" | "addon_b_year" | "addon_b_build" | "addon_b_links" | "addon_b_language" | "addon_b_colours" | "addon_b_seal" | "addon_b_custom";
  price: number;
  /** Done by hand by our team after payment (the alert says what to do) */
  team?: boolean;
  /** The price is a starting price ("+₹5,999 onwards"): the team agrees the details, bigger changes cost more */
  from?: boolean;
  /** false: no longer sold, but kept so invitations that already have it still show it */
  offered?: boolean;
};

export const ADDONS: Addon[] = [
  { id: "links", title: "A personal link for every guest", blurb: "Up to 50 separate links. Each opens with “Dear Sharma family” and shows only the functions you pick for them.", setting: "addon_b_links", price: 999 },
  { id: "domain", title: "Your own web address", blurb: "A .in or .com of your own, like annaandjoel.in, set up by our team. Subject to availability.", setting: "addon_b_domain", price: 1599, team: true },
  { id: "year", title: "One more year live", blurb: "Keep the invitation, photos and replies online for a second year.", setting: "addon_b_year", price: 499 },
  { id: "language", title: "A second language", blurb: "We add Malayalam, Hindi or any language they choose, with a switch for guests.", setting: "addon_b_language", price: 799, team: true },
  { id: "colours", title: "Colours to match their outfits", blurb: "They send their colours and we recolour the design to match.", setting: "addon_b_colours", price: 699, team: true },
  { id: "seal", title: "A wax seal with their initials", blurb: "The opening gets a wax seal made with their initials.", setting: "addon_b_seal", price: 499, team: true },
  { id: "custom", title: "Customised entirely for you by our team", blurb: "We rework the whole design around you: layout, colours, photos, wording and the opening. We agree the details on WhatsApp first; bigger changes may cost more. Includes 2 rounds of changes after your preview.", setting: "addon_b_custom", price: 5999, team: true, from: true },
  { id: "build", title: "We build it from your WhatsApp messages", blurb: "Too busy? Send us your details and photos on WhatsApp and we put it all together for you.", setting: "addon_b_build", price: 2999, offered: false },
];

/** What couples can choose now. Team setup ("build") is The Studio package on the main site instead. */
export const OFFERED = ADDONS.filter((a) => a.offered !== false);
export const isAddon = (x: unknown): x is AddonId => ADDONS.some((a) => a.id === x);
export const isOffered = (x: unknown): x is AddonId => OFFERED.some((a) => a.id === x);
/** Add-ons from a form or request. Only ones on sale, unless `all` (Admin, and what's already stored). */
export const cleanAddons = (v: unknown, all = false): AddonId[] => (Array.isArray(v) ? Array.from(new Set(v.filter(all ? isAddon : isOffered))) : []);
export const parseAddons = (raw: string | null | undefined): AddonId[] => {
  try {
    return cleanAddons(JSON.parse(raw || "[]"), true);
  } catch {
    return [];
  }
};

/** Prices for one design in one currency. `was` is a struck-through earlier price (rupees only). */
export type Prices = { base: number; was: number; cur: Currency } & Record<AddonId, number>;
export const discount = (p: Pick<Prices, "base" | "was">) => (p.was > p.base ? Math.round((1 - p.base / p.was) * 100) : 0);
export const totalFor = (prices: Prices, addons: AddonId[]) => prices.base + addons.reduce((n, a) => n + (prices[a] || 0), 0);

/* ---------- guest links ----------
   Every plan: up to 3 links, each showing some of the functions (family sees all, friends see a few…).
   With the "links" add-on: up to 50, and each can greet the guest by name. */
export type GuestLink = { code: string; label: string; greeting: string; events: string[] };
export const GROUP_LINKS = 3;
export const PERSONAL_LINKS = 50;
export const linkLimit = (addons: AddonId[]) => (addons.includes("links") ? PERSONAL_LINKS : GROUP_LINKS);

const CODE = /^[a-z0-9]{4,12}$/;
const str = (v: unknown, n: number) => (typeof v === "string" ? v.replace(/[\u0000-\u001F\u007F<>]/g, "").trim().slice(0, n) : "");

export function cleanLinks(v: unknown, addons: AddonId[]): GuestLink[] {
  const personal = addons.includes("links");
  const out: GuestLink[] = [];
  for (const x of Array.isArray(v) ? v : []) {
    if (!x || typeof x !== "object") continue;
    const o = x as Record<string, unknown>;
    const code = typeof o.code === "string" && CODE.test(o.code) ? o.code : Math.random().toString(36).slice(2, 8);
    if (out.some((l) => l.code === code)) continue;
    out.push({
      code,
      label: str(o.label, 60) || `Link ${out.length + 1}`,
      greeting: personal ? str(o.greeting, 60) : "",
      events: Array.isArray(o.events) ? o.events.map((e) => str(e, 80)).filter(Boolean).slice(0, 20) : [],
    });
    if (out.length >= linkLimit(addons)) break;
  }
  return out;
}

export const parseLinks = (raw: string | null | undefined, addons: AddonId[]) => {
  try {
    return cleanLinks(JSON.parse(raw || "[]"), addons);
  } catch {
    return [];
  }
};
