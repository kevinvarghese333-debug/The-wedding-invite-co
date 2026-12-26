/* Business facts edited in Admin → Settings. Anything left empty simply doesn't show on the site. */
import { getDb } from "@/lib/db";

export const SETTING_FIELDS = [
  { key: "addon_domain", label: "Add-on price: your own web address (The Studio and The Signature)", type: "text", help: "Subject to availability. Empty means ₹1,599." },
  { key: "addon_links", label: "Add-on price: personal links for up to 15 special guests (The Studio and The Signature)", type: "text", help: "Empty means ₹999." },
  { key: "addon_language", label: "Add-on price: Malayalam or bilingual wording", type: "text" },
  { key: "addon_pages", label: "Add-on price: save-the-date and thank-you pages (The Studio)", type: "text" },
  { key: "bundle_price", label: "Third package: invitation + printed QR cards, price", type: "text", help: "For example from ₹7,499. Fill this to show a third package card." },
  { key: "bundle_note", label: "Third package: what it includes", type: "textarea", help: "One item per line. For example: The Studio / 100 printed cards with your QR code / Delivered to your home." },
  { key: "stats_pages", label: "Pages created (the line with the stars)", type: "text", help: "Shown with the stars above both headlines, for example 693. Use your real count. While it's empty the line shows Events created instead." },
  { key: "stats_invites", label: "Events created", type: "text", help: "Shown near the top of the home page and the builder, for example 250+. Empty hides it." },
  { key: "stats_guests", label: "Guests delighted", type: "text", help: "Shown next to it, for example 50K+. Empty hides it. The number of designs between them counts itself." },
  { key: "turnaround", label: "Turnaround", type: "text", help: "For example: Preview in 48 hours, live in 5 days." },
  { key: "payment_terms", label: "Payment terms", type: "text", help: "For example: 50% to start, 50% before the link goes live." },
  { key: "revisions", label: "Changes and revisions", type: "text", help: "Not shown on the site any more: the rounds sit in the small Details fold of The Studio and The Signature. Kept for your reference." },
  { key: "refund_policy", label: "Refund or no-obligation policy", type: "text", help: "For example: The preview is free. Pay only if you love it." },
  { key: "instagram_url", label: "Instagram link", type: "url", help: "For example https://instagram.com/theweddinginviteco" },
  { key: "founder_name", label: "Founder names", type: "text", help: "Shown as the sign-off, for example Kevin Varghese & Greeny Saju." },
  { key: "founder_story", label: "Founder note (2 or 3 lines)", type: "textarea" },
  { key: "builder_price", label: "Do-it-yourself builder: price for the simpler designs, in rupees", type: "text", help: "The 5 designs under \"Or keep it simple\". Numbers only, for example 1999. Empty means ₹1,999." },
  { key: "builder_price_story", label: "Do-it-yourself builder: price for our studio designs with a story line, in rupees", type: "text", help: "The designs adapted from invitations we made for couples. Empty means ₹2,999." },
  { key: "builder_price_was", label: "Do-it-yourself builder: original price, shown struck through", type: "text", help: "Only for a real earlier price. Shows it crossed out next to the price, with the discount. Empty or 0 hides it." },
  { key: "support_phone", label: "Support: phone number for calls and WhatsApp", type: "text", help: "Digits with country code. Empty uses the WhatsApp number from the server settings." },
  { key: "support_hours", label: "Support: hours", type: "text", help: "Shown under the number. Empty means: Mon to Sat, 10:00 AM to 7:00 PM IST." },
  { key: "support_email", label: "Support: email address", type: "text", help: "Shown to couples in the builder. Empty shows WhatsApp only, no email address." },
  { key: "addon_b_links", label: "Builder add-on: a personal link for every guest (up to 50), in rupees", type: "text", help: "Empty means ₹999." },
  { key: "addon_b_domain", label: "Builder add-on: their own web address, in rupees", type: "text", help: "Empty means ₹1,599. You set the domain up for them; you get an alert when someone buys it." },
  { key: "addon_b_year", label: "Builder add-on: one more year live, in rupees", type: "text", help: "Every plan stays live for a year; this makes it two. Empty means ₹499." },
  { key: "addon_b_language", label: "Builder add-on: a second language with a switch (set up by the team), in rupees", type: "text", help: "Empty means ₹799. You get an alert to set it up after they pay." },
  { key: "addon_b_colours", label: "Builder add-on: colours to match their outfits (set up by the team), in rupees", type: "text", help: "Empty means ₹699." },
  { key: "addon_b_custom", label: "Builder add-on: customised entirely by our team, on a studio design, in rupees", type: "text", help: "A starting price, shown as “+₹5,999 onwards”. Empty means ₹5,999. You agree the details with them on WhatsApp; you get an alert after they pay." },
  { key: "addon_b_custom_simple", label: "Builder add-on: customised entirely by our team, on a simpler design, in rupees", type: "text", help: "A starting price, shown as “+₹4,999 onwards”. Empty means ₹4,999." },
  { key: "addon_b_seal", label: "Builder add-on: a wax seal with their initials (set up by the team), in rupees", type: "text", help: "Empty means ₹499." },
  { key: "intl_prices", label: "Builder: prices in other currencies", type: "textarea", help: "Visitors outside India see prices in their own currency. One line per currency you want to change, for example: USD simple 29, story 39, links 15, domain 25, year 9, language 12, colours 10, seal 7, custom 79, custom_simple 69. Anything you leave out keeps our default. One price covers every function on the invitation. Card payments in other currencies need Razorpay international payments switched on." },
  { key: "first_offer", label: "Builder: 10% off for first-timers", type: "toggle", help: "Shows a bar offering 10% off. Couples get a code after giving their names, WhatsApp number and email, and you get them as a lead." },
  { key: "gift_boxes", label: "Gift boxes: one a day until 1 January 2027", type: "toggle", help: "The gift box page at build.theweddinginviteco.xyz/gifts. No page or menu links to it any more. It closes on its own after 1 January." },
  { key: "gift_days", label: "Gift boxes: what's inside each day", type: "textarea", help: "One line per day you want to change, the date and the percentage, for example: 2026-12-24 10. Never more than 10. Days you leave out keep ours, from 5 to 10 (the full list is in Gifts). Changing today's box doesn't change codes people already opened." },
  { key: "business_tiers", label: "For business: discount when they buy several invitations", type: "textarea", help: "One line per step: how many invitations, then the percentage off. Earlier orders from the same WhatsApp number count too. Empty means: 3 5, 5 8, 10 10 (5% from three invitations, 8% from five, 10% from ten)." },
  { key: "addon_round", label: "Add-on price: an extra round of changes (The Studio and The Signature)", type: "text", help: "After the rounds included: 2 with The Studio, 3 with The Signature. Empty means ₹999." },
  { key: "addon_year", label: "Add-on price: one more year live (The Studio and The Signature)", type: "text", help: "These stay live until a week after the couple's last function. Empty means ₹399." },
  { key: "call_link", label: "Link for “Book a free call”", type: "url", help: "A Calendly or Google Calendar booking link. Empty opens WhatsApp with a message asking for a call." },
  { key: "upi_id", label: "UPI ID for builder payments", type: "text", help: "For example yourname@okbank. Couples see a QR code with the amount filled in, then tell us their transaction ID. Only used while Razorpay keys aren't set." },
  { key: "upi_name", label: "Name on the UPI account", type: "text", help: "Shown to couples next to the QR code, for example Kevin Varghese." },
  { key: "google_client_id", label: "Log in with Google: client ID", type: "text", help: "From Google Cloud → Google Auth Platform → Clients. It ends in .apps.googleusercontent.com and isn't a secret. Until it's filled in, couples log in with a code we email and the Google button stays hidden." },
  { key: "ga_id", label: "Google Analytics: measurement ID", type: "text", help: "From Google Analytics → Admin → Data streams → your web stream. It starts with G-, for example G-AB12CD34EF. Covers this website and the builder. Visits from the team (with the team link) aren't sent. Empty switches it off." },
  { key: "google_site_verification", label: "Google Search Console: verification code", type: "text", help: "Only if you verify with the HTML tag method: paste the code, or the whole <meta …> tag. Verifying with your domain's DNS record instead covers this website and the builder at once." },
  { key: "autoreply", label: "Instant reply to new enquiries", type: "toggle", help: "Sends the couple a thank-you right after they enquire: by WhatsApp when WAHA is set up, otherwise by email if they gave one." },
  { key: "wa_reply", label: "Answer new WhatsApp messages by name", type: "toggle", help: "When someone writes to our WhatsApp number, they get an answer with their first name and a link to the design they asked about. Once one of us replies from the phone, the automatic answers stop in that chat for a day. Works only after the number is connected to WhatsApp's Cloud API (the WHATSAPP_CLOUD lines in the server settings)." },
  { key: "wa_reply_design", label: "WhatsApp answer when they name a design", type: "textarea", help: "Write {name} for their first name, {design} for the design and {link} for its page. Empty means our usual words: Hi {name}! 😊 {design} is a lovely choice. Here it is 💌 {link}" },
  { key: "wa_reply_hello", label: "WhatsApp answer to any other first message", type: "textarea", help: "Sent once a week at most to the same person. {name}, {studio} and {link} (all our designs) work here. Empty means our usual words." },
] as const;

export type SettingKey = (typeof SETTING_FIELDS)[number]["key"] | "addon_b_build" | "addon_chapters" | "offer_ends" | "founder_photo" | "seed_keerthy" | "seed_keerthy2" | "seed_twelve" | "seed_works" | "seed_works2";
export type Settings = Partial<Record<SettingKey, string>>;

const DEFAULTS: Settings = {
  founder_name: "Kevin Varghese & Greeny Saju",
  founder_story: "We built the first one for our sister's wedding, because a PDF couldn't hold four functions and two families. Every invitation since is planned with us, directly on WhatsApp.",
  autoreply: "on",
  wa_reply: "on",
  first_offer: "on",
  gift_boxes: "on",
  stats_pages: "693",
  stats_invites: "250+",
  stats_guests: "50K+",
  addon_year: "₹399",
  addon_domain: "₹1,599",
  addon_links: "₹999",
  addon_round: "₹999",
  revisions: "The Studio includes 2 rounds of changes to the design and wording after your preview; The Signature includes 3. Time, venue and other detail updates are free until the wedding day. Extra rounds are charged.",
};

let ready = false;
function db() {
  const d = getDb();
  if (!ready) {
    d.exec("CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)");
    ready = true;
  }
  return d;
}

export function getSettings(): Settings {
  try {
    const rows = db().prepare("SELECT key, value FROM settings").all() as { key: SettingKey; value: string }[];
    const s: Settings = { ...DEFAULTS };
    for (const r of rows) s[r.key] = r.value;
    return s;
  } catch {
    return { ...DEFAULTS };
  }
}

export function setSetting(key: SettingKey, value: string | null) {
  if (value === null) db().prepare("DELETE FROM settings WHERE key = ?").run(key);
  else db().prepare("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(key, value);
}

/** The introductory price is only shown while its end date is in the future. */
export function offerActive(s: Settings) {
  if (!s.offer_ends || !/^\d{4}-\d{2}-\d{2}$/.test(s.offer_ends)) return false;
  return new Date(`${s.offer_ends}T23:59:59+05:30`).getTime() > Date.now();
}

export function fmtLongDate(iso: string) {
  return new Date(`${iso}T12:00:00+05:30`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
}
