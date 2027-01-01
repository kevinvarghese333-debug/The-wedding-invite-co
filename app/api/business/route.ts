import { after } from "next/server";
import { cookies } from "next/headers";
import { clean, cleanPhone, emailOk, json } from "@/lib/builder/api";
import { clientIp, priceRow } from "@/lib/builder/server";
import { currencyFrom, getCurrency } from "@/lib/builder/locale";
import { MAX_CODES, TIER_NAME, createOrder, giftOffer, isTier, orderTotal, setOrderLead } from "@/lib/builder/business";
import { createLead } from "@/lib/db";
import { notifyNewLead, sendMailTo, simpleEmail } from "@/lib/notify";
import { rateLimited } from "@/lib/auth";
import { siteUrl, STUDIO } from "@/lib/config";
import { money } from "@/lib/money";
import { TEAM_COOKIE } from "@/lib/analytics";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* An order for gift cards from /business. Prices are worked out here, never taken from the form.
   They pay on the order's own page; "Mark paid" in Admin → Gifts makes the codes. */
export async function POST(req: Request) {
  const ip = clientIp(req);
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  if (clean(b.website, 10)) return json({ ok: true, url: "/business" }); // a field people don't see: only scripts fill it
  const giver = clean(b.giver, 60).replace(/[<>]/g, "");
  const contact = clean(b.contact, 60).replace(/[<>]/g, "");
  const couple = clean(b.couple, 80).replace(/[<>]/g, "");
  const phone = cleanPhone(b.phone);
  const email = clean(b.email, 120).toLowerCase();
  const qty = Math.floor(Number(b.qty));
  const errors: Record<string, string> = {};
  if (giver.length < 2) errors.giver = "Please enter the name the couple should see.";
  if (contact.length < 2) errors.contact = "Please enter your name.";
  if (!phone) errors.phone = "Please enter a WhatsApp number with its country code.";
  if (!emailOk(email)) errors.email = "Please enter your email.";
  if (!(qty >= 1 && qty <= MAX_CODES)) errors.qty = `Please choose between 1 and ${MAX_CODES}. For more, message us.`;
  if (!isTier(b.tier)) errors.tier = "Please choose a kind of design.";
  if (Object.keys(errors).length || !isTier(b.tier)) return json({ ok: false, errors }, 422);
  if (rateLimited(`business:${ip}`, 8, 60 * 60 * 1000)) return json({ ok: false, error: "Please wait a little and try again, or message us on WhatsApp." }, 429);

  const cur = currencyFrom(b.currency, await getCurrency());
  const row = priceRow(cur);
  const percent = giftOffer()?.percent ?? 0;
  const amount = orderTotal(b.tier === "studio" ? row.story : row.simple, qty, percent, cur);
  // The offer ended while they were filling in the form: say so, rather than charge more than the page showed.
  if (Number(b.total) > 0 && amount > Number(b.total)) return json({ ok: false, ended: true, error: `The offer has just ended, so this order is now ${money(amount, cur)}. Press the button again to go ahead.` }, 409);
  const o = createOrder({ giver, contact, couple: couple || null, phone, email, tier: b.tier, qty, percent, amount, currency: cur, team: (await cookies()).get(TEAM_COOKIE)?.value === "1" });
  const url = `/business/order/${o.id}?t=${o.token}`;
  const what = `${qty} gift ${qty === 1 ? "card" : "cards"} · ${TIER_NAME[b.tier]} · ${money(amount, cur)}`;
  const lead = createLead({
    name: giver === contact ? contact : `${contact} (${giver})`,
    phone,
    email,
    wedding_date: null,
    location: null,
    package: "diy",
    functions: null,
    message: `Ordered ${what}${percent ? ` (${percent}% off)` : ""}${couple ? `, for ${couple}` : ""}. Not paid yet. When the money arrives, press "Mark paid" in Admin → Gifts.`,
    source: "business",
  });
  setOrderLead(o.id, lead.id);
  after(async () => {
    await notifyNewLead(lead);
    await sendMailTo(
      email,
      `Your order: ${what}`,
      [`Thank you, ${contact}! Your order: ${what}.`, "", "Pay here, and find your codes here once the payment has reached us:", siteUrl() + url, "", STUDIO].join("\n"),
      simpleEmail("Thank you for your order", [`Your order: ${what}.`, "You can pay on this page. Once the payment has reached us, your codes appear there and we email them to you."], { href: siteUrl() + url, label: "Open my order" })
    );
  });
  return json({ ok: true, url });
}
