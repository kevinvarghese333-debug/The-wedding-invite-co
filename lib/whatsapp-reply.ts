/* The first answer on WhatsApp, written for the person who asked: "Hi Kevin! 😊 The Blue Envelope is a lovely choice…".
   Every message to our number arrives at /api/whatsapp with the sender's own WhatsApp profile name on it. We answer with that
   name and the design they mention, then leave the chat to a person. Off until the WHATSAPP_CLOUD_… lines in .env are filled in. */
import crypto from "node:crypto";
import { addEvent, createLead, getDb } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { builderUrl, STUDIO } from "@/lib/config";
import { DESIGNS } from "@/lib/builder/designs";
import { TEMPLATES } from "@/lib/builder/templates";

const HOUR = 3_600_000;
const env = (k: string) => (process.env[`WHATSAPP_CLOUD_${k}`] || "").trim();

/** Ready once there's a token and either our number's ID at Meta or a partner's address. */
export const replyReady = () => Boolean(env("TOKEN") && (env("PHONE_ID") || env("URL")) && (env("APP_SECRET") || env("KEY")));

/* ---------- is it really them? ---------- */

const same = (a: string, b: string) => {
  const [x, y] = [a, b].map((v) => crypto.createHash("sha256").update(v).digest());
  return crypto.timingSafeEqual(x, y);
};

/** Meta signs each call with the app secret. A partner that forwards them sends our own key in a header instead. */
export function genuine(raw: string, headers: Headers) {
  const secret = env("APP_SECRET");
  const signed = headers.get("x-hub-signature-256");
  if (secret && signed) return same(signed, `sha256=${crypto.createHmac("sha256", secret).update(raw).digest("hex")}`);
  const key = env("KEY");
  return Boolean(key && same(headers.get("x-webhook-key") || "", key));
}

export const verifyToken = (v: string | null) => Boolean(env("VERIFY_TOKEN") && v && same(v, env("VERIFY_TOKEN")));

/* ---------- what we say ---------- */

const NOT_A_PERSON = /\b(weddings?|events?|official|studios?|photography|planners?|decor|store|shop|pvt|ltd|llp|company|co|media|enterprises?|group|services?|business|family|home|office)\b/i;
const TITLES = new Set(["mr", "mrs", "ms", "miss", "dr", "adv", "er", "fr", "sr", "prof", "the", "its", "im"]);

/** "❤️ KEVIN varghese" → "Kevin". Empty when the profile name has no real name in it. */
export function firstName(profile?: string | null) {
  if (NOT_A_PERSON.test(profile || "")) return ""; // "Royal Events" is a business
  const words = (profile || "").normalize("NFC").split(/[^\p{L}\p{M}'’-]+/u).map((w) => w.replace(/^['’-]+|['’-]+$/g, ""));
  const word = words.find((w) => [...w].length >= 2 && [...w].length <= 18 && /\p{L}/u.test(w) && !TITLES.has(w.toLowerCase()));
  if (!word) return "";
  return word === word.toUpperCase() || word === word.toLowerCase() ? word.charAt(0).toUpperCase() + word.slice(1).toLowerCase() : word;
}

const plain = (s: string) => ` ${s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/&/g, " and ").replace(/['’]/g, "").replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim()} `;

/** The design named in a message, the longest name first. A one-word name (Midnight, Verse, Edition) is also an everyday word,
    so it only counts next to a word like "design", or when it's all they wrote. */
export function designIn(text: string) {
  const said = plain(text);
  const near = "(design|template|theme|invite|invitation|one|card)";
  return [...DESIGNS, ...TEMPLATES]
    .map((d) => ({ id: d.id, name: d.name }))
    .sort((a, b) => b.name.length - a.name.length)
    .find((d) => {
      const n = plain(d.name).replace(/^ (the|a) /, " ");
      if (!said.includes(n)) return false;
      const word = n.trim();
      return word.includes(" ") || said === n || new RegExp(` ${word} ${near}s? | ${near} (called |named |is )?${word} `, "u").test(said);
    });
}

export const REPLY_DESIGN = "Hi {name}! 😊 {design} is a lovely choice. Here it is 💌\n\n{link}\n\nYou can add your own names, photos and dates for free. If you have a question, ask it here and one of us will answer.";
export const REPLY_HELLO = "Hi {name}! 😊 Thank you for writing to {studio} 💌\n\nOne of us will answer you here soon. Until then, have a look at our designs:\n\n{link}";

export function replyText(name: string, design?: { id: string; name: string }) {
  const s = getSettings();
  const template = (design ? s.wa_reply_design : s.wa_reply_hello) || (design ? REPLY_DESIGN : REPLY_HELLO);
  const link = design ? `${builderUrl()}/d/${design.id}?ref=whatsapp` : `${builderUrl()}/?ref=whatsapp`;
  const said = name ? template : template.replace(/[ ,]*\{name\}/g, "");
  return said.replace(/\{(name|design|link|studio)\}/g, (_, k) => ({ name, design: design?.name ?? "", link, studio: STUDIO.replace(/\.$/, "") })[k as "name"]);
}

/* ---------- who we've answered ---------- */

let ready = false;
function db() {
  const d = getDb();
  if (!ready) {
    d.exec(`
      CREATE TABLE IF NOT EXISTS wa_chats (
        contact TEXT PRIMARY KEY,
        name TEXT,
        lead_id INTEGER,
        hello_at INTEGER NOT NULL DEFAULT 0,
        person_at INTEGER NOT NULL DEFAULT 0,
        designs TEXT NOT NULL DEFAULT '{}'
      );
      CREATE TABLE IF NOT EXISTS wa_seen (id TEXT PRIMARY KEY, at INTEGER NOT NULL);
    `);
    ready = true;
  }
  return d;
}
type Chat = { contact: string; name: string | null; lead_id: number | null; hello_at: number; person_at: number; designs: string };

/** WhatsApp sends the same message again when it isn't sure we got it. */
function firstTime(id: string) {
  const now = Date.now();
  db().prepare("DELETE FROM wa_seen WHERE at < ?").run(now - 7 * 24 * HOUR);
  return db().prepare("INSERT OR IGNORE INTO wa_seen (id, at) VALUES (?, ?)").run(id, now).changes > 0;
}

/* ---------- one message ---------- */

type Incoming = { id?: string; from?: string; from_user_id?: string; timestamp?: string; type?: string; text?: { body?: string }; button?: { text?: string }; image?: { caption?: string }; interactive?: { button_reply?: { title?: string }; list_reply?: { title?: string } } };
type Contact = { wa_id?: string; user_id?: string; profile?: { name?: string; username?: string } };
type Value = { metadata?: { phone_number_id?: string }; contacts?: Contact[]; messages?: Incoming[]; message_echoes?: { to?: string; to_user_id?: string }[] };

const QUIET = new Set(["reaction", "system", "unsupported", "unknown", "ephemeral"]);

async function send(m: Incoming, text: string) {
  const base = env("URL") || `https://graph.facebook.com/${env("VERSION") || "v27.0"}/${env("PHONE_ID")}`;
  const to = m.from ? { to: m.from } : { recipient: m.from_user_id }; // people with a WhatsApp username may not show a number
  const res = await fetch(`${base.replace(/\/$/, "")}/messages`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${env("TOKEN")}`, "D360-API-KEY": base.includes("360dialog") ? env("TOKEN") : "" },
    body: JSON.stringify({ messaging_product: "whatsapp", recipient_type: "individual", ...to, type: "text", text: { preview_url: true, body: text } }),
    signal: AbortSignal.timeout(12_000),
  });
  if (!res.ok) throw new Error(`WhatsApp ${res.status}: ${(await res.text()).slice(0, 200)}`);
}

/** Keeps new people as leads, once, so nobody who writes is lost. */
function remember(chat: Chat, m: Incoming, c: Contact | undefined, said: string) {
  const d = db();
  if (chat.lead_id && d.prepare("SELECT 1 FROM leads WHERE id = ?").get(chat.lead_id)) return chat.lead_id;
  const known = m.from ? (d.prepare("SELECT id FROM leads WHERE phone = ? ORDER BY id DESC LIMIT 1").get(m.from) as { id: number } | undefined) : undefined;
  const id =
    known?.id ??
    createLead({
      name: (c?.profile?.name || "").trim().slice(0, 80) || "Someone on WhatsApp",
      phone: m.from || "",
      email: null, wedding_date: null, location: null, package: "unsure", functions: null,
      message: [said.slice(0, 1500), m.from ? "" : `WhatsApp username: ${c?.profile?.username || "not shared"}`].filter(Boolean).join("\n") || null,
      source: "WhatsApp message",
    }).id;
  if (known) addEvent(id, "whatsapp", `Wrote on WhatsApp: ${said.slice(0, 300) || "(no text)"}`);
  d.prepare("UPDATE wa_chats SET lead_id = ? WHERE contact = ?").run(id, chat.contact);
  return id;
}

async function answer(m: Incoming, c: Contact | undefined) {
  const contact = m.from || m.from_user_id;
  if (!contact || !m.id || QUIET.has(m.type || "") || !firstTime(m.id)) return "nothing to do";
  const said = (m.text?.body || m.button?.text || m.interactive?.button_reply?.title || m.interactive?.list_reply?.title || m.image?.caption || "").slice(0, 2000);

  const d = db();
  d.prepare("INSERT INTO wa_chats (contact, name) VALUES (?, ?) ON CONFLICT(contact) DO UPDATE SET name = COALESCE(excluded.name, name)").run(contact, c?.profile?.name || null);
  const chat = d.prepare("SELECT * FROM wa_chats WHERE contact = ?").get(contact) as Chat;
  const lead = remember(chat, m, c, said);
  if (m.timestamp && Date.now() - Number(m.timestamp) * 1000 > 2 * HOUR) return "too old to answer"; // the site was down; a person should write

  if (getSettings().wa_reply === "off") return "switched off in Settings";
  const now = Date.now();
  if (now - chat.person_at < 24 * HOUR) return "one of us is in this chat";
  const design = designIn(said);
  const sent = JSON.parse(chat.designs || "{}") as Record<string, number>;
  const today = Object.entries(sent).filter(([, at]) => now - at < 24 * HOUR);
  if (design) {
    if (today.some(([id]) => id === design.id) || today.length >= 5) return "already sent";
  } else if (now - chat.hello_at < 7 * 24 * HOUR) return "already greeted";

  const text = replyText(firstName(c?.profile?.name), design);
  // written down first, so two messages in the same second get one answer
  d.prepare("UPDATE wa_chats SET hello_at = ?, designs = ? WHERE contact = ?").run(now, JSON.stringify(design ? { ...Object.fromEntries(today), [design.id]: now } : Object.fromEntries(today)), contact);
  try {
    await send(m, text);
  } catch (e) {
    d.prepare("UPDATE wa_chats SET hello_at = ?, designs = ? WHERE contact = ?").run(chat.hello_at, chat.designs, contact);
    addEvent(lead, "whatsapp", `The automatic reply didn't go out: ${(e as Error).message.slice(0, 200)}`);
    throw e;
  }
  addEvent(lead, "whatsapp", design ? `Automatic reply sent with ${design.name}` : "Automatic greeting sent");
  return "sent";
}

/** Everything in one call from WhatsApp. Never throws. */
export async function handleWhatsApp(body: unknown) {
  const entries = (body as { entry?: { changes?: { field?: string; value?: Value }[] }[] })?.entry;
  for (const change of (Array.isArray(entries) ? entries : []).flatMap((e) => e.changes || [])) {
    const v = change.value || {};
    if (env("PHONE_ID") && v.metadata?.phone_number_id && v.metadata.phone_number_id !== env("PHONE_ID")) continue;
    // a reply typed on our phone: from here on a person has the chat
    for (const e of v.message_echoes || []) {
      const contact = e.to || e.to_user_id;
      if (contact) db().prepare("INSERT INTO wa_chats (contact, person_at) VALUES (?, ?) ON CONFLICT(contact) DO UPDATE SET person_at = excluded.person_at").run(contact, Date.now());
    }
    for (const m of v.messages || []) {
      const c = v.contacts?.find((x) => (m.from && x.wa_id === m.from) || (m.from_user_id && x.user_id === m.from_user_id)) ?? v.contacts?.[0];
      await answer(m, c).then(
        (r) => r === "sent" || console.info(`[whatsapp] no reply: ${r}`),
        (e) => console.warn("[whatsapp]", (e as Error).message)
      );
    }
  }
}
