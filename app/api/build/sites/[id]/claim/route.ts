import { after } from "next/server";
import { clean, editable, json } from "@/lib/builder/api";
import { claimPayment, sameRef, siteSummary } from "@/lib/builder/sites";
import { liveUrl, siteDue } from "@/lib/builder/server";
import { notifyStudio } from "@/lib/notify";
import { siteUrl } from "@/lib/config";
import { money } from "@/lib/money";
import { rateLimited } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* The payment page asks this now and then, so it can say "live" by itself once we've marked it paid. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { site, error } = await editable((await params).id);
  if (error) return error;
  return json({ ok: true, paid: !!site.paid_at, url: site.paid_at && site.slug ? liveUrl(site.slug) : "" });
}

/* "I've paid": the couple gives the UPI transaction id; we get an alert to check the bank and publish. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { site, error } = await editable(id);
  if (error) return error;
  if (site.paid_at) return json({ ok: true, paid: true });
  if (rateLimited(`claim:${site.id}`, 6, 60 * 60 * 1000)) return json({ ok: false, error: "Please wait a few minutes and try again." }, 429);
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const ref = clean(b.ref, 40).replace(/\s+/g, "");
  if (!/^[A-Za-z0-9-]{6,40}$/.test(ref)) return json({ ok: false, error: "Please enter the UPI transaction ID (UTR) from your payment app. It's usually 12 digits." }, 422);
  claimPayment(site.id, ref);
  const names = siteSummary(site).names;
  const d = siteDue(site);
  const due = money(d.net, d.cur);
  const twin = sameRef(ref, site.id);
  after(() =>
    notifyStudio(
      `Paid by UPI? ${names} · ${due}`,
      [
        `${site.contact_name || names} says they paid ${due} by UPI.`,
        `Transaction ID: ${ref}`,
        twin ? `CHECK: the same transaction ID was given for ${siteSummary(twin).names} (${siteUrl()}/admin/sites/${twin.id}).` : "",
        site.slug ? `Their link: ${liveUrl(site.slug)}` : "",
        `Check your bank, then press "Mark paid and publish": ${siteUrl()}/admin/sites/${site.id}`,
      ]
        .filter(Boolean)
        .join("\n")
    )
  );
  return json({ ok: true });
}
