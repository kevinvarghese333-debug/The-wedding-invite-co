"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { TIER_NAME, cancelOrder, getOrder, orderCodes, payOrder } from "@/lib/builder/business";
import { addEvent, updateLead } from "@/lib/db";
import { sendMailTo, simpleEmail } from "@/lib/notify";
import { siteUrl, STUDIO } from "@/lib/config";
import { INR_PER, money } from "@/lib/money";

const back = (q: string) => {
  revalidatePath("/admin/gifts");
  redirect(`/admin/gifts${q}`);
};

/* The money for an order of gift codes has arrived: makes the codes and emails them. */
export async function payOrderAction(fd: FormData) {
  await requireAdmin();
  const o = getOrder(String(fd.get("id") || ""));
  if (!o) back("?error=" + encodeURIComponent("That order isn't there any more."));
  if (!payOrder(o!.id, String(fd.get("ref") || "").trim().slice(0, 80))) back("?error=" + encodeURIComponent("That order is already paid or cancelled."));
  const codes = orderCodes(o!.id).map((c) => c.code);
  if (o!.lead_id) {
    updateLead(o!.lead_id, { status: "booked", amount: Math.round(o!.amount * INR_PER[o!.currency]) });
    addEvent(o!.lead_id, "paid", `Paid ${money(o!.amount, o!.currency)} for ${codes.length} gift ${codes.length === 1 ? "code" : "codes"}`);
  }
  const url = `${siteUrl()}/business/order/${o!.id}?t=${o!.token}`;
  const sent = await sendMailTo(
    o!.email,
    codes.length === 1 ? "Your gift code is ready" : `Your ${codes.length} gift codes are ready`,
    [`Thank you, ${o!.contact}! We've received your payment.`, "", `${TIER_NAME[o!.tier]}:`, ...codes, "", "Send them from your order page, each with its message:", url, "", STUDIO].join("\n"),
    simpleEmail(codes.length === 1 ? "Your gift code is ready" : "Your gift codes are ready", [`Thank you, ${o!.contact}! We've received your payment.`, `${TIER_NAME[o!.tier]}: ${codes.join(", ")}`, "Your order page has a message for each code, ready to send on WhatsApp."], { href: url, label: "Open my codes" })
  );
  back("?saved=" + encodeURIComponent(sent === "sent" ? "Marked paid. The codes are made and emailed." : "Marked paid and the codes are made. The email didn't go out, so please send them the link to their order page."));
}

export async function cancelOrderAction(fd: FormData) {
  await requireAdmin();
  const o = getOrder(String(fd.get("id") || ""));
  if (o) {
    cancelOrder(o.id);
    if (o.lead_id) addEvent(o.lead_id, "status", `Gift code order ${o.id.toUpperCase()} cancelled`);
  }
  back("?saved=" + encodeURIComponent(o?.paid_at ? "Cancelled. Codes that weren't used yet have stopped working." : "Order cancelled."));
}
