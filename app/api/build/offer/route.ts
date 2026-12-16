import { after } from "next/server";
import { cookies } from "next/headers";
import { clean, cleanPhone, emailOk, json } from "@/lib/builder/api";
import { clientIp, priceRow, prices } from "@/lib/builder/server";
import { currencyFrom, getCurrency, requestCountry } from "@/lib/builder/locale";
import { usableCode } from "@/lib/builder/codes";
import { getSite } from "@/lib/builder/sites";
import { OFFER_COOKIE, couponForPhone, createCoupon, offerOn, setCouponDate, cleanCode, getCoupon } from "@/lib/builder/offer";
import { createLead } from "@/lib/db";
import { notifyNewLead } from "@/lib/notify";
import { rateLimited } from "@/lib/auth";
import { FIRST_OFFER_PERCENT } from "@/lib/money";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const YEAR = 365 * 24 * 60 * 60;
const keep = async (code: string) =>
  (await cookies()).set(OFFER_COOKIE, code, { path: "/", maxAge: YEAR, sameSite: "lax", secure: process.env.NODE_ENV === "production" });

/* The first-timer offer.
   POST {names, phone, email}: saves them as a lead and returns their code (the same code again for a number we know).
   POST {code, date}: adds the wedding date from the optional second screen.
   GET ?code=…&site=…&cur=…: whether any code (first-timer, gift box or business) can still be used for that invitation. */
export async function POST(req: Request) {
  const ip = clientIp(req);
  if (rateLimited(`offer:${ip}`, 10, 60 * 60 * 1000)) return json({ ok: false, error: "busy" }, 429);
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;

  if (b.code !== undefined) {
    const c = getCoupon(cleanCode(b.code));
    const date = clean(b.date, 10);
    if (!c) return json({ ok: false, error: "code" }, 404);
    const d = new Date(`${date}T12:00:00Z`);
    const ok = /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(d.getTime()) && d.getTime() > Date.now() - 86_400_000 * 30 && d.getTime() < Date.now() + 86_400_000 * 365 * 4;
    if (!ok) return json({ ok: false, error: "date" }, 422);
    setCouponDate(c.code, date);
    return json({ ok: true });
  }

  if (!offerOn()) return json({ ok: false, error: "off" }, 410);
  const names = clean(b.names, 80).replace(/[<>]/g, "");
  const phone = cleanPhone(b.phone);
  const email = clean(b.email, 120).toLowerCase();
  const errors: Record<string, string> = {};
  if (names.length < 3) errors.names = "names";
  if (!phone) errors.phone = "phone";
  if (!email || !emailOk(email)) errors.email = "email";
  if (Object.keys(errors).length) return json({ ok: false, errors }, 422);

  const known = couponForPhone(phone);
  if (known) {
    await keep(known.code);
    return json({ ok: true, code: known.code, percent: known.percent, used: !!known.used_at });
  }

  const country = await requestCountry();
  const lead = createLead({
    name: names,
    phone,
    email,
    wedding_date: null,
    location: null,
    package: "diy",
    functions: null,
    message: `Asked for the ${FIRST_OFFER_PERCENT}% first-timer code on the invitation builder${country ? ` (visiting from ${country})` : ""}.`,
    source: "builder-offer",
  });
  const c = createCoupon({ phone, email, names, wedding_date: null, lead_id: lead.id, ip });
  after(() => notifyNewLead({ ...lead, message: `${lead.message} Code: ${c.code}` }));
  await keep(c.code);
  return json({ ok: true, code: c.code, percent: c.percent });
}

export async function GET(req: Request) {
  const ip = clientIp(req);
  if (rateLimited(`offer-check:${ip}`, 60, 60 * 60 * 1000)) return json({ ok: false, error: "busy" }, 429);
  const u = new URL(req.url);
  const site = (u.searchParams.get("site") || "").slice(0, 16) || undefined;
  const cur = currencyFrom(u.searchParams.get("cur"), await getCurrency());
  const c = usableCode(u.searchParams.get("code"), site, prices(site ? getSite(site)?.template : undefined, cur).base, priceRow(cur));
  return c ? json({ ok: true, ...c }) : json({ ok: false }, 404);
}
