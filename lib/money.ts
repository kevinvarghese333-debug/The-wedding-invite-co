/* Currencies the builder sells in, the country each visitor's currency comes from, and the prices we set by hand
   for each one (not converted: $29 is a price we chose, not ₹1,999 at today's rate).
   Rupee prices come from Admin → Settings; the others can be changed there too ("Prices in other currencies").
   Client-safe: no Node imports. */

export const CURRENCIES = [
  "INR", "USD", "EUR", "GBP", "AED", "SAR", "QAR", "KWD", "OMR", "BHD",
  "CAD", "AUD", "NZD", "SGD", "MYR", "HKD", "CHF", "SEK", "NOK", "DKK", "JPY", "ZAR",
] as const;
export type Currency = (typeof CURRENCIES)[number];
export const isCurrency = (v: unknown): v is Currency => typeof v === "string" && (CURRENCIES as readonly string[]).includes(v);

/** Shown in the currency menu: flag of the main country, and the name. */
export const CURRENCY_INFO: Record<Currency, { flag: string; name: string }> = {
  INR: { flag: "🇮🇳", name: "Indian rupee" },
  USD: { flag: "🇺🇸", name: "US dollar" },
  EUR: { flag: "🇪🇺", name: "Euro" },
  GBP: { flag: "🇬🇧", name: "British pound" },
  AED: { flag: "🇦🇪", name: "UAE dirham" },
  SAR: { flag: "🇸🇦", name: "Saudi riyal" },
  QAR: { flag: "🇶🇦", name: "Qatari riyal" },
  KWD: { flag: "🇰🇼", name: "Kuwaiti dinar" },
  OMR: { flag: "🇴🇲", name: "Omani rial" },
  BHD: { flag: "🇧🇭", name: "Bahraini dinar" },
  CAD: { flag: "🇨🇦", name: "Canadian dollar" },
  AUD: { flag: "🇦🇺", name: "Australian dollar" },
  NZD: { flag: "🇳🇿", name: "New Zealand dollar" },
  SGD: { flag: "🇸🇬", name: "Singapore dollar" },
  MYR: { flag: "🇲🇾", name: "Malaysian ringgit" },
  HKD: { flag: "🇭🇰", name: "Hong Kong dollar" },
  CHF: { flag: "🇨🇭", name: "Swiss franc" },
  SEK: { flag: "🇸🇪", name: "Swedish krona" },
  NOK: { flag: "🇳🇴", name: "Norwegian krone" },
  DKK: { flag: "🇩🇰", name: "Danish krone" },
  JPY: { flag: "🇯🇵", name: "Japanese yen" },
  ZAR: { flag: "🇿🇦", name: "South African rand" },
};

/* Which currency a country pays in. Anywhere not listed pays in US dollars. */
const EURO = "AT BE CY DE EE ES FI FR GR HR IE IT LT LU LV MT NL PT SI SK AD MC SM VA ME XK";
const BY_COUNTRY: Record<string, Currency> = {
  IN: "INR",
  GB: "GBP", IM: "GBP", JE: "GBP", GG: "GBP", GI: "GBP",
  AE: "AED", SA: "SAR", QA: "QAR", KW: "KWD", OM: "OMR", BH: "BHD",
  CA: "CAD", AU: "AUD", NZ: "NZD", SG: "SGD", MY: "MYR", HK: "HKD",
  CH: "CHF", LI: "CHF", SE: "SEK", NO: "NOK", DK: "DKK", GL: "DKK", FO: "DKK", JP: "JPY", ZA: "ZAR",
};
for (const c of EURO.split(" ")) BY_COUNTRY[c] = "EUR";

export function currencyForCountry(country: string | null | undefined): Currency | null {
  const c = (country || "").toUpperCase();
  if (!/^[A-Z]{2}$/.test(c) || c === "ZZ") return null;
  return BY_COUNTRY[c] ?? "USD";
}

/* ---------- prices ---------- */
export const PRICE_KEYS = ["simple", "story", "studio", "signature", "links", "domain", "year", "language", "colours", "seal", "custom", "custom_simple"] as const;
export type PriceKey = (typeof PRICE_KEYS)[number];
export type PriceRow = Record<PriceKey, number>;

/** simple: the simpler designs · story: our studio designs · studio, signature: the team-made packages (from) ·
    links, domain, year, language, colours, seal: add-ons · custom, custom_simple: "customised entirely by our team"
    on a studio design and on a simpler design (starting prices). */
const row = (...n: number[]) => Object.fromEntries(PRICE_KEYS.map((k, i) => [k, n[i]])) as PriceRow;
export const DEFAULT_PRICES: Record<Currency, PriceRow> = {
  INR: row(1999, 2999, 4999, 8490, 999, 1599, 499, 799, 699, 499, 5999, 4999),
  USD: row(29, 39, 69, 119, 15, 25, 9, 12, 10, 7, 79, 69),
  EUR: row(27, 35, 59, 99, 14, 23, 8, 11, 9, 6, 69, 59),
  GBP: row(23, 29, 49, 99, 12, 19, 7, 9, 8, 5, 59, 49),
  AED: row(99, 149, 249, 399, 55, 89, 29, 45, 39, 25, 299, 249),
  SAR: row(109, 149, 259, 449, 55, 95, 35, 45, 39, 25, 309, 259),
  QAR: row(105, 145, 249, 439, 55, 89, 33, 45, 37, 25, 299, 249),
  KWD: row(9, 12, 21, 37, 5, 8, 3, 4, 3, 2, 25, 21),
  OMR: row(11, 15, 26, 46, 6, 10, 4, 5, 4, 3, 31, 26),
  BHD: row(11, 15, 26, 45, 6, 10, 4, 5, 4, 3, 31, 26),
  CAD: row(39, 54, 95, 165, 21, 35, 12, 17, 14, 10, 115, 95),
  AUD: row(45, 59, 105, 179, 23, 39, 14, 19, 15, 11, 125, 105),
  NZD: row(49, 65, 115, 199, 25, 42, 15, 20, 17, 12, 139, 115),
  SGD: row(39, 52, 89, 155, 20, 33, 12, 16, 13, 9, 109, 89),
  MYR: row(129, 175, 299, 529, 65, 109, 39, 53, 45, 31, 359, 299),
  HKD: row(229, 299, 539, 929, 119, 199, 69, 95, 79, 55, 649, 539),
  CHF: row(26, 35, 59, 99, 13, 22, 8, 10, 9, 6, 69, 59),
  SEK: row(299, 399, 699, 1190, 149, 249, 89, 119, 99, 69, 849, 699),
  NOK: row(299, 399, 699, 1190, 149, 249, 89, 119, 99, 69, 849, 699),
  DKK: row(199, 259, 449, 749, 99, 169, 59, 79, 69, 45, 539, 449),
  JPY: row(4400, 5900, 9900, 17800, 2200, 3700, 1300, 1800, 1500, 1000, 11900, 9900),
  ZAR: row(499, 699, 1190, 2090, 269, 449, 159, 209, 179, 119, 1390, 1190),
};

/** Rough rupees per unit, only to show foreign sales in rupees in Admin totals. Not used for any price. */
export const INR_PER: Record<Currency, number> = {
  INR: 1, USD: 88, EUR: 102, GBP: 117, AED: 24, SAR: 23.5, QAR: 24, KWD: 287, OMR: 229, BHD: 234,
  CAD: 63, AUD: 58, NZD: 52, SGD: 68, MYR: 20, HKD: 11.3, CHF: 110, SEK: 9.3, NOK: 8.7, DKK: 13.7, JPY: 0.58, ZAR: 5,
};

/** Admin → Settings "Prices in other currencies": one line per currency, like
    "USD simple 29, story 39, studio 69, signature 119, links 15, domain 25, year 9, language 12, colours 10, seal 7,
    custom 79, custom_simple 69".
    Anything missing keeps the default. */
export function parsePriceLines(text: string | undefined): Partial<Record<Currency, Partial<PriceRow>>> {
  const out: Partial<Record<Currency, Partial<PriceRow>>> = {};
  for (const line of (text || "").split(/\r?\n/)) {
    const m = line.trim().toUpperCase().match(/^([A-Z]{3})\b(.*)$/);
    if (!m || !isCurrency(m[1])) continue;
    const r: Partial<PriceRow> = {};
    for (const [, k, v] of m[2].matchAll(/([A-Z_]+)\s*[:=]?\s*([\d.,]+)/g)) {
      const key = k.toLowerCase() as PriceKey;
      const n = Number(v.replace(/,/g, ""));
      if ((PRICE_KEYS as readonly string[]).includes(key) && Number.isFinite(n) && n > 0) r[key] = n;
    }
    out[m[1]] = r;
  }
  return out;
}

export const priceLine = (c: Currency, r: PriceRow) => `${c} ${PRICE_KEYS.map((k) => `${k} ${r[k]}`).join(", ")}`;

/* ---------- functions ----------
   One price covers every function (engagement to reception) on one invitation. Names only, for the RSVP example. */
export const OCCASIONS = ["wedding", "engagement", "reception", "save-the-date", "haldi", "mehndi"] as const;
export type Occasion = (typeof OCCASIONS)[number];

/* ---------- amounts ---------- */
/** Smallest unit per main unit, as payment gateways count it. Razorpay wants three-decimal currencies
    (KWD, OMR, BHD) in thousandths with a 0 last digit, and yen as whole yen. */
export const minorUnits = (c: Currency) => (c === "JPY" ? 1 : ["KWD", "OMR", "BHD"].includes(c) ? 1000 : 100);
/** Rounds an amount to what can be charged: whole rupees and yen, cents elsewhere. */
export const roundAmount = (n: number, c: Currency) => (c === "INR" || c === "JPY" ? Math.round(n) : Math.round(n * 100) / 100);
export const toMinor = (n: number, c: Currency) => Math.round(roundAmount(n, c) * minorUnits(c));

/** ₹1,999 · $29 · 27 € (German) · AED 99. Decimals only when the amount has them. */
export function money(n: number | null | undefined, c: Currency = "INR", lang = "en") {
  if (n == null || !Number.isFinite(n)) return "";
  const whole = Number.isInteger(n);
  const locale = c === "INR" && (lang === "en" || lang === "hi" || lang === "ml") ? `${lang}-IN` : lang;
  try {
    return new Intl.NumberFormat(locale, { style: "currency", currency: c, minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: whole ? 0 : 2 }).format(n);
  } catch {
    return `${c} ${n}`;
  }
}

/* ---------- the first-timer offer ---------- */
export const FIRST_OFFER_PERCENT = 10;
/** A code as the pages see it: a percentage off the whole order or, from a business, an amount already paid. */
export type CodeInfo = { code: string; percent: number; value?: number; from?: string };
export const applyCode = (total: number, c: Pick<CodeInfo, "percent" | "value">, cur: Currency) => (c.value != null ? roundAmount(Math.max(0, total - c.value), cur) : afterCoupon(total, c.percent, cur));
export const afterCoupon = (total: number, percent: number, c: Currency) => roundAmount(total * (1 - percent / 100), c);
