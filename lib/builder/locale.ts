/* The visitor's language and currency on the builder. Server only.
   Language: the address prefix (/de, /hi…), which middleware.ts passes on as the x-twic-lang header.
   Currency: the one they picked (cookie twic_cur), else rupees if their device is on Indian time (cookie twic_ist, see
   indianTimeScript below), else their country from their IP address, else the country in their browser language
   (en-GB → GBP), else rupees. */
import { cookies, headers } from "next/headers";
import { countryOf } from "@/lib/geo";
import { currencyForCountry, isCurrency, type Currency } from "@/lib/money";
import { isLang, translator, type Lang } from "@/lib/i18n/builder";

export const CUR_COOKIE = "twic_cur";
export const LANG_COOKIE = "twic_lang";
/** "1" when the visitor's device is set to Indian time. */
export const IST_COOKIE = "twic_ist";

/* The IP list puts some Indian internet providers in other countries: a home connection in Kerala was shown NZ$.
   The device's own clock is the better sign, but only the browser knows it. So the builder layout runs this before
   anything is drawn: it notes Indian time in a cookie, and loads the page again only if the price would change.
   (twic_again tells components/land-on-hash.tsx that this wasn't the visitor's own reload.)
   It also forgets the note when the device has moved to another time zone. With cookies blocked it does nothing. */
export const indianTimeScript = (cur: Currency) =>
  `(function(){try{var z=Intl.DateTimeFormat().resolvedOptions().timeZone,i=z==="Asia/Kolkata"||z==="Asia/Calcutta",h=function(){return/(^|; )${IST_COOKIE}=1/.test(document.cookie)};if(h()===i)return;document.cookie="${IST_COOKIE}="+(i?"1; max-age=31536000":"; max-age=0")+"; path=/; samesite=lax"+(location.protocol==="https:"?"; secure":"");if(h()===i&&(!i||${cur !== "INR"})){try{sessionStorage.twic_again="1"}catch(e){}location.reload()}}catch(e){}})()`;

export async function getLang(): Promise<Lang> {
  const v = (await headers()).get("x-twic-lang");
  return isLang(v) ? v : "en";
}

export async function getT() {
  return translator(await getLang());
}

/** The two-letter country of this request, or "". */
export async function requestCountry() {
  if ((await cookies()).get(IST_COOKIE)?.value === "1") return "IN";
  const h = await headers();
  const ip = (h.get("x-forwarded-for") || "").split(",")[0].trim() || h.get("x-real-ip") || "";
  const geo = countryOf(ip);
  if (geo) return geo;
  // Fallback while the database loads, or for local addresses: the region in the browser's first language.
  const m = (h.get("accept-language") || "").split(",")[0].trim().match(/^[a-z]{2,3}-([A-Z]{2})\b/i);
  return m ? m[1].toUpperCase() : "";
}

/** The currency this visitor chose from the menu, or null. */
export async function pickedCurrency(): Promise<Currency | null> {
  const picked = (await cookies()).get(CUR_COOKIE)?.value;
  return isCurrency(picked) ? picked : null;
}

export async function getCurrency(): Promise<Currency> {
  const picked = await pickedCurrency();
  if (picked) return picked;
  return currencyForCountry(await requestCountry()) ?? "INR";
}

/** The currency of a request in a route handler: what the page showed (sent by the client) if valid, else the cookie. */
export function currencyFrom(sent: unknown, cookieValue: string | undefined): Currency {
  if (isCurrency(sent)) return sent;
  if (isCurrency(cookieValue)) return cookieValue;
  return "INR";
}
