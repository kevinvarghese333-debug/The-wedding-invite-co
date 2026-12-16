/* What happens around saving contact details and taking payment: the lead in the dashboard,
   the studio alert, and the emails to the couple. Server only. */
import { addEvent, createLead, getLead, updateLead } from "@/lib/db";
import { notifyNewLead, notifyStudio, sendMailTo, simpleEmail } from "@/lib/notify";
import { builderUrl, siteUrl } from "@/lib/config";
import { dayMonth } from "@/lib/builder/render";
import { getSite, markPaid, setLead, siteSummary, type Site } from "@/lib/builder/sites";
import { editLink, liveUrl } from "@/lib/builder/server";
import { templateOrDefault } from "@/lib/builder/templates";
import { findDesign } from "@/lib/builder/designs";
import { INR_PER, isCurrency, money, type Currency } from "@/lib/money";
import { describeCode, useUpCode } from "@/lib/builder/codes";
import { ADDONS, parseAddons } from "@/lib/builder/addons";

const adminLink = (s: Site) => `${siteUrl()}/admin/sites/${s.id}`;

/** First time a couple leaves their details: a lead in the dashboard (with the usual alerts), and their edit link by email. */
export async function onContactSaved(s: Site) {
  const d = siteSummary(s);
  const t = findDesign(s.template) ?? templateOrDefault(s.template);
  if (!s.lead_id && s.phone) {
    const lead = createLead({
      name: s.contact_name || d.names,
      phone: s.phone,
      email: s.email,
      wedding_date: d.date || null,
      location: d.place || null,
      package: "diy",
      functions: d.events.length ? String(d.events.length) : null,
      message: `Designing "${t.name}" in the builder: ${d.names}. Open it: ${adminLink(s)}`,
      source: s.src ? `builder · first ${s.src}` : "builder",
    });
    setLead(s.id, lead.id);
    await notifyNewLead(lead);
  }
  if (s.email) {
    const link = editLink(s);
    await sendMailTo(
      s.email,
      `Your invitation for ${d.names} is saved`,
      `Your invitation is saved. Open it on any phone or computer to keep editing:\n${link}\n\nKeep this link to yourself: anyone with it can edit your invitation.\n\n${builderUrl()}`,
      simpleEmail(
        "Your invitation is saved",
        [`Open it on any phone or computer to keep editing ${d.names}'s invitation.`, "Keep this link to yourself: anyone with it can edit your invitation."],
        { href: link, label: "Open my invitation" }
      )
    );
  }
}

/** Marks paid, publishes, updates the lead, and tells everyone. Returns the site, or undefined. */
export async function completePayment(siteId: string, p: { amount: number; ref: string; method: "razorpay" | "manual" | "free"; currency?: string | null }) {
  const before = getSite(siteId);
  if (!before) return undefined;
  const cur: Currency = isCurrency(p.currency) ? p.currency : isCurrency(before.currency) ? before.currency : "INR";
  const s = markPaid(siteId, { amount: p.amount, ref: p.ref, method: p.method, currency: cur });
  if (!s || before.paid_at) return s;
  const codeOk = !s.coupon || useUpCode(s.coupon, s.id);
  const paid = p.amount ? money(p.amount, cur) : "with a gift code";
  const d = siteSummary(s);
  const url = s.slug ? liveUrl(s.slug) : "";
  const bought = parseAddons(s.addons);
  const extras = bought.map((a) => ADDONS.find((x) => x.id === a)!.title);
  // Add-ons done by hand by the team after payment.
  const todo = [
    bought.includes("domain") ? "TO DO: buy and connect their own web address. Ask which one they'd like." : "",
    bought.includes("language") ? "TO DO: add a second language with a switch. Ask which language, and get the wording from them or translate it." : "",
    bought.includes("colours") ? "TO DO: recolour the design to match their outfits. Ask for their colours or a photo." : "",
    bought.includes("seal") ? "TO DO: make a wax seal with their initials for the opening." : "",
    bought.includes("custom") ? "TO DO: customise the whole design for them (paid the starting price). Message them to agree the changes, and quote any extra for bigger work." : "",
    bought.includes("build") ? "TO DO: build it from their WhatsApp messages. Message them for their details and photos." : "",
  ].filter(Boolean);
  const followUp = [
    bought.includes("domain") ? "We'll message you on WhatsApp to choose your own web address and set it up." : "",
    bought.includes("language") ? "We'll message you on WhatsApp about your second language." : "",
    bought.includes("colours") ? "We'll message you on WhatsApp for your colours." : "",
    bought.includes("seal") ? "We'll make your wax seal and let you know on WhatsApp when it's on your invitation." : "",
    bought.includes("custom") ? "We'll message you on WhatsApp to plan how we customise your invitation." : "",
    bought.includes("build") ? "We'll message you on WhatsApp to collect your details and photos, and build it for you." : "",
  ].filter(Boolean);
  const extraLines = [s.coupon ? describeCode(s.coupon) : "", codeOk ? "" : "CHECK: this code had already been used for another invitation.", cur !== "INR" ? `About ₹${Math.round(p.amount * INR_PER[cur]).toLocaleString("en-IN")}` : ""].filter(Boolean);
  if (s.lead_id && getLead(s.lead_id)) {
    updateLead(s.lead_id, { status: "booked", amount: Math.round(p.amount * INR_PER[cur]) });
    addEvent(s.lead_id, "builder", `Paid ${paid} (${p.method}${p.ref ? ` ${p.ref}` : ""}) and published ${url}`);
  }
  await Promise.all([
    notifyStudio(
      `Builder sale: ${d.names} · ${paid}`,
      [`${d.names}${d.date ? ` · ${dayMonth(d.date)}` : ""}`, `Paid ${paid} by ${p.method}${p.ref ? ` (${p.ref})` : ""}`, ...extraLines, extras.length ? `Add-ons: ${extras.join(", ")}` : "", ...todo, `Live: ${url}`, `Admin: ${adminLink(s)}`, s.phone ? `WhatsApp: https://wa.me/${s.phone}` : ""]
        .filter(Boolean)
        .join("\n")
    ),
    s.email
      ? sendMailTo(
          s.email,
          `Your invitation is live: ${url}`,
          `Thank you! ${d.names}'s invitation is live.\n\nShare this link with your guests:\n${url}\n\nKeep editing (changes go live when you press "Update live invitation"):\n${editLink(s)}${followUp.length ? `\n\n${followUp.join("\n")}` : ""}\n\nPaid ${paid}${p.ref ? ` · Ref ${p.ref}` : ""}`,
          simpleEmail(
            "Your invitation is live",
            [`Thank you! ${d.names}'s invitation is ready to share with your guests:`, url, `You can keep editing any time. Changes go live when you press "Update live invitation".`, ...followUp, `Paid ${paid}${p.ref ? ` · Ref ${p.ref}` : ""}`],
            { href: url, label: "Open the invitation" }
          )
        )
      : Promise.resolve("skipped"),
  ]);
  return s;
}
