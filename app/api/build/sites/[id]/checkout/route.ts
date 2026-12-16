import { after } from "next/server";
import { clean, cleanPhone, editable, emailOk, json } from "@/lib/builder/api";
import { cookies } from "next/headers";
import { addOrder, cleanSlug, getSite, requestPublish, setAddons, setCheckout, setContact, setSlug, siteSummary, slugProblem } from "@/lib/builder/sites";
import { ADDONS, cleanAddons } from "@/lib/builder/addons";
import { upiPayment } from "@/lib/builder/upi";
import { liveUrl, siteDue } from "@/lib/builder/server";
import { CUR_COOKIE, currencyFrom } from "@/lib/builder/locale";
import { createRazorpayOrder, razorpayKeyId, razorpayReady } from "@/lib/builder/razorpay";
import { completePayment, onContactSaved } from "@/lib/builder/publish";
import { describeCode, holdCode, useUpCode } from "@/lib/builder/codes";
import { notifyStudio } from "@/lib/notify";
import { publicWhatsApp, siteUrl, STUDIO } from "@/lib/config";
import { money } from "@/lib/money";
import { rateLimited } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* Step before paying: claim the web address, save contact details, and open a Razorpay order
   (or, when Razorpay isn't set up, ask the studio to take payment by UPI and publish from Admin). */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { site, error } = await editable(id);
  if (error) return error;
  if (site.paid_at) return json({ ok: true, paid: true, url: site.slug ? liveUrl(site.slug) : "" });
  if (rateLimited(`checkout:${site.id}`, 12, 60 * 60 * 1000)) return json({ ok: false, error: "Please wait a few minutes and try again." }, 429);

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const slug = cleanSlug(clean(body.slug, 60));
  const name = clean(body.name, 80);
  const email = clean(body.email, 120).toLowerCase();
  const phone = cleanPhone(body.phone);
  const errors: Record<string, string> = {};
  const problem = slugProblem(slug, site.id);
  if (problem) errors.slug = problem;
  if (name.length < 2) errors.name = "Please tell us your name.";
  if (!phone) errors.phone = "Please enter a WhatsApp number with country code.";
  if (!email || !emailOk(email)) errors.email = "Please enter your email for the receipt and your link.";
  if (Object.keys(errors).length) return json({ ok: false, errors }, 422);

  const addons = cleanAddons(body.addons);
  // The currency the page showed them, and their code if they have one.
  const cur = currencyFrom(body.currency, (await cookies()).get(CUR_COOKIE)?.value ?? site.currency ?? undefined);
  const due = siteDue(site, { cur, addons, coupon: typeof body.coupon === "string" ? body.coupon : null });
  setSlug(site.id, slug);
  setAddons(site.id, addons);
  setCheckout(site.id, { currency: cur, coupon: due.coupon?.code ?? null });
  const emailChanged = email !== (site.email || "");
  setContact(site.id, { name, email, phone });
  const fresh = getSite(site.id)!;
  if (!site.lead_id || emailChanged) after(() => onContactSaved(fresh));

  const names = siteSummary(fresh).names;
  const amount = due.net;
  const price = money(amount, cur);
  const extras = addons.map((a) => ADDONS.find((x) => x.id === a)!.title);
  const what = [extras.length ? `Add-ons: ${extras.join(", ")}.` : "", due.coupon ? `${describeCode(due.coupon.code)}, off ${money(due.total, cur)}.` : ""].filter(Boolean).join("\n");

  if (due.coupon) holdCode(due.coupon.code, site.id);
  // A business has paid for all of it: nothing to collect, so it goes live now. The code is taken first, so two
  // people can't both use it.
  if (amount <= 0 && due.coupon) {
    if (!useUpCode(due.coupon.code, site.id)) return json({ ok: false, error: "That code has just been used for another invitation." }, 409);
    await completePayment(site.id, { amount: 0, ref: due.coupon.code, method: "free", currency: cur });
    return json({ ok: true, paid: true, url: liveUrl(slug) });
  }

  if (!razorpayReady()) {
    const first = !site.publish_requested_at;
    requestPublish(site.id);
    // UPI is rupees only. Other currencies: we send payment details on WhatsApp.
    const upi = cur === "INR" ? await upiPayment(amount, site.id) : null;
    const how = upi ? `They're paying ${price} by UPI (note "Invitation ${site.id}").` : `They're paying ${price}${cur === "INR" ? "" : ` (${cur})`}: send them payment details on WhatsApp.`;
    if (first)
      after(() =>
        notifyStudio(
          `Ready to publish: ${names} · ${price}`,
          `${name} (+${phone}, ${email}) finished "${names}" and wants it live at ${liveUrl(slug)}.\n${what ? `${what}\n` : ""}${how} Once it's in your account, press "Mark paid and publish": ${siteUrl()}/admin/sites/${site.id}`
        )
      );
    return json({ ok: true, mode: "manual", amount, currency: cur, upi, whatsapp: publicWhatsApp(), url: liveUrl(slug) });
  }

  try {
    const order = await createRazorpayOrder(amount, cur, `site_${site.id}`, { site: site.id, slug, couple: names, ...(due.coupon ? { code: due.coupon.code } : {}) });
    addOrder({ id: order.id, site_id: site.id, amount, currency: cur });
    return json({
      ok: true,
      mode: "razorpay",
      key: razorpayKeyId(),
      orderId: order.id,
      amount: order.amount,
      currency: cur,
      name: STUDIO,
      description: `Wedding invitation · ${names}${extras.length ? ` + ${extras.length} add-on${extras.length > 1 ? "s" : ""}` : ""}`,
      prefill: { name, email, contact: `+${phone}` },
      url: liveUrl(slug),
    });
  } catch (e) {
    console.error("[razorpay] order failed", e);
    return json({ ok: false, error: "We couldn't start the payment just now. Please try again in a minute, or message us on WhatsApp." }, 502);
  }
}
