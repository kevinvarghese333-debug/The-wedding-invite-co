"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { TIER_NAME, cancelOrder, getOrder, orderCodes, payOrder, startGiftOffer, stopGiftOffer } from "@/lib/builder/business";
import { addEvent, updateLead } from "@/lib/db";
import { sendMailTo, simpleEmail } from "@/lib/notify";
import { siteUrl, STUDIO } from "@/lib/config";
import { INR_PER, money } from "@/lib/money";

const back = (q: string) => {
  revalidatePath("/admin/gifts");
  redirect(`/admin/gifts${q}`);
};

/* The money for an order of gift cards has arrived: makes the codes and emails them. */
export async function payOrderAction(fd: FormData) {
  await requireAdmin();
  const o = getOrder(String(fd.get("id") || ""));
  if (!o) back("?error=" + encodeURIComponent("That order isn't there any more."));
  if (!payOrder(o!.id, String(fd.get("ref") || "").trim().slice(0, 80))) back("?error=" + encodeURIComponent("That order is already paid or cancelled."));
  const codes = orderCodes(o!.id).map((c) => c.code);
  if (o!.lead_id) {
    updateLead(o!.lead_id, { status: "booked", amount: Math.round(o!.amount * INR_PER[o!.currency]) });
    addEvent(o!.lead_id, "paid", `Paid ${money(o!.amount, o!.currency)} for ${codes.length} gift ${codes.length === 1 ? "card" : "cards"}`);
  }
  const url = `${siteUrl()}/business/order/${o!.id}?t=${o!.token}`;
  const sent = await sendMailTo(
    o!.email,
    codes.length === 1 ? "Your gift card is ready" : `Your ${codes.length} gift cards are ready`,
    [`Thank you, ${o!.contact}! We've received your payment.`, "", `${TIER_NAME[o!.tier]}:`, ...codes, "", "Send them from your order page, each with its message:", url, "", STUDIO].join("\n"),
    simpleEmail(codes.length === 1 ? "Your gift card is ready" : "Your gift cards are ready", [`Thank you, ${o!.contact}! We've received your payment.`, `${TIER_NAME[o!.tier]}: ${codes.join(", ")}`, "Your order page has a message for each code, ready to send on WhatsApp."], { href: url, label: "Open my codes" })
  );
  back("?saved=" + encodeURIComponent(sent === "sent" ? "Marked paid. The codes are made and emailed." : "Marked paid and the codes are made. The email didn't go out, so please send them the link to their order page."));
}

export async function cancelOrderAction(fd: FormData) {
  await requireAdmin();
  const o = getOrder(String(fd.get("id") || ""));
  if (o) {
    cancelOrder(o.id);
    if (o.lead_id) addEvent(o.lead_id, "status", `Gift card order ${o.id.toUpperCase()} cancelled`);
  }
  back("?saved=" + encodeURIComponent(o?.paid_at ? "Cancelled. Codes that weren't used yet have stopped working." : "Order cancelled."));
}

/* The offer on /business: starts now and repeats (48 hours on, 24 off), or stops for good. */
export async function giftOfferAction(fd: FormData) {
  await requireAdmin();
  const start = fd.get("do") === "start";
  if (start) startGiftOffer();
  else stopGiftOffer();
  revalidatePath("/business");
  back("?saved=" + encodeURIComponent(start ? "The offer is on, and the countdown is running. It repeats by itself until you stop it." : "The offer is stopped and won't come back by itself. Gift cards are at the usual price."));
}
