import { after } from "next/server";
import { clean, json } from "@/lib/builder/api";
import { claimOrder, orderFor } from "@/lib/builder/business";
import { notifyStudio } from "@/lib/notify";
import { rateLimited } from "@/lib/auth";
import { siteUrl } from "@/lib/config";
import { money } from "@/lib/money";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* "I've paid" for an order of gift codes: the UPI transaction ID, for us to check against the bank. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const o = orderFor(id, clean(b.t, 60));
  if (!o || o.cancelled_at) return json({ ok: false, error: "We couldn't find that order." }, 404);
  if (o.paid_at) return json({ ok: true, paid: true });
  if (rateLimited(`claim:${o.id}`, 6, 60 * 60 * 1000)) return json({ ok: false, error: "Please wait a few minutes and try again." }, 429);
  const ref = clean(b.ref, 40).replace(/\s+/g, "");
  if (!/^[A-Za-z0-9-]{6,40}$/.test(ref)) return json({ ok: false, error: "Please enter the UPI transaction ID (UTR) from your payment app. It's usually 12 digits." }, 422);
  claimOrder(o.id, ref);
  const due = money(o.amount, o.currency);
  after(() =>
    notifyStudio(`Paid by UPI? ${o.giver} · ${o.qty} gift codes · ${due}`, [`${o.contact} says they paid ${due} by UPI.`, `Transaction ID: ${ref}`, `Check your bank, then press "Mark paid": ${siteUrl()}/admin/gifts`].join("\n"))
  );
  return json({ ok: true });
}
