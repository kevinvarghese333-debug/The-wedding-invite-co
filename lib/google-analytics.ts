import { getSettings } from "@/lib/settings";

/* Google Analytics 4 and Search Console, both set in Admin → Settings (or .env). */

/** The GA4 measurement ID, or "" when it's off or not in the G-XXXX form. */
export function gaId() {
  const v = (getSettings().ga_id || process.env.GA_MEASUREMENT_ID || "").trim().toUpperCase();
  return /^G-[A-Z0-9]{4,16}$/.test(v) ? v : "";
}

/** The Search Console HTML-tag code. Accepts the bare code or the whole <meta> tag pasted from Google. */
export function searchConsoleCode() {
  const raw = (getSettings().google_site_verification || process.env.GOOGLE_SITE_VERIFICATION || "").trim();
  const v = (raw.match(/content=["']([^"']+)["']/)?.[1] ?? raw).trim();
  return /^[A-Za-z0-9_-]{10,100}$/.test(v) ? v : "";
}
