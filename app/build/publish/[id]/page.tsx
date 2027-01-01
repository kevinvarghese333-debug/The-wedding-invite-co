import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { BuilderHeader } from "@/components/builder/header";
import { PublishFlow } from "@/components/builder/publish-flow";
import { getSite, markCheckout, siteSummary, suggestSlug } from "@/lib/builder/sites";
import { canEdit, getBase, liveUrl, ownsSite, siteDue } from "@/lib/builder/server";
import { isAdmin } from "@/lib/auth";
import { TEAM_COOKIE } from "@/lib/analytics";
import { isOffered, parseAddons } from "@/lib/builder/addons";
import { getCurrency, getT } from "@/lib/builder/locale";
import { OFFER_COOKIE } from "@/lib/builder/offer";
import { publicWhatsApp, siteUrl } from "@/lib/config";
import { razorpayReady } from "@/lib/builder/razorpay";
import { upiPayment } from "@/lib/builder/upi";
import { me } from "@/lib/accounts";

export const metadata = { title: "Publish your invitation", robots: { index: false } };

export default async function PublishPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const base = await getBase();
  const site = getSite(id);
  if (!site || !(await canEdit(site))) redirect(`${base}/edit/${id}`);
  // An invitation with no names on it can't be published: back to the first question.
  const who = siteSummary(site);
  if (site.guide && !site.paid_at && !(who.one.trim() && who.two.trim())) redirect(`${base}/edit/${id}?step=names`);
  // The couple (not us) opening this page counts as a checkout start on the scorecard.
  if (!site.paid_at && !site.checkout_at && !site.team && (await ownsSite(site)) && !(await isAdmin()) && (await cookies()).get(TEAM_COOKIE)?.value !== "1") markCheckout(site.id);
  const d = who;
  const slug = site.slug || suggestSlug(d, site.id);
  const addons = parseAddons(site.addons).filter(isOffered);
  // Prices in the currency the header shows, with a code saved on this device or used at an earlier checkout.
  const saved = (await cookies()).get(OFFER_COOKIE)?.value;
  const due = siteDue(site, { cur: await getCurrency(), addons, coupon: site.coupon || saved || null });
  const t = await getT();
  const account = await me();
  const rzp = razorpayReady();
  const upi = rzp || due.cur !== "INR" ? null : await upiPayment(due.net, site.id);
  return (
    <div className="bg-muted min-h-dvh">
      <BuilderHeader base={base} />
      <PublishFlow
        siteId={site.id}
        names={d.names}
        prices={due.prices}
        coupon={due.coupon}
        addons={addons}
        host={`${siteUrl().replace(/^https?:\/\//, "")}/i/`}
        initialSlug={slug}
        contact={{ name: site.contact_name || account?.name || "", email: site.email || account?.email || "", phone: site.phone || "" }}
        paid={!!site.paid_at}
        liveUrl={liveUrl(slug)}
        requested={!site.paid_at && !!site.publish_requested_at}
        whatsapp={publicWhatsApp()}
        previewSrc={`${base}/preview/${site.id}?thumb=1`}
        razorpay={rzp}
        upi={upi}
        claimRef={site.claim_ref || ""}
      />
    </div>
  );
}
