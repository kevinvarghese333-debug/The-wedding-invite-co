/* The visitor's language and currency on the builder. Server only.
   Language: the address prefix (/de, /hi…), which middleware.ts passes on as the x-twic-lang header.
   Currency: the one they picked (cookie twic_cur), else their country from their IP address, else the country in their
   browser language (en-GB → GBP), else rupees. */
import { cookies, headers } from "next/headers";
import { countryOf } from "@/lib/geo";
import { currencyForCountry, isCurrency, type Currency } from "@/lib/money";
import { isLang, translator, type Lang } from "@/lib/i18n/builder";

export const CUR_COOKIE = "twic_cur";
export const LANG_COOKIE = "twic_lang";

export async function getLang(): Promise<Lang> {
  const v = (await headers()).get("x-twic-lang");
  return isLang(v) ? v : "en";
}

export async function getT() {
  return translator(await getLang());
}

/** The two-letter country of this request, or "". */
export async function requestCountry() {
  const h = await headers();
  const ip = (h.get("x-forwarded-for") || "").split(",")[0].trim() || h.get("x-real-ip") || "";
  const geo = countryOf(ip);
  if (geo) return geo;
  // Fallback while the database loads, or for local addresses: the region in the browser's first language.
  const m = (h.get("accept-language") || "").split(",")[0].trim().match(/^[a-z]{2,3}-([A-Z]{2})\b/i);
  return m ? m[1].toUpperCase() : "";
}

export async function getCurrency(): Promise<Currency> {
  const picked = (await cookies()).get(CUR_COOKIE)?.value;
  if (isCurrency(picked)) return picked;
  return currencyForCountry(await requestCountry()) ?? "INR";
}

/** The currency of a request in a route handler: what the page showed (sent by the client) if valid, else the cookie. */
export function currencyFrom(sent: unknown, cookieValue: string | undefined): Currency {
  if (isCurrency(sent)) return sent;
  if (isCurrency(cookieValue)) return cookieValue;
  return "INR";
}
