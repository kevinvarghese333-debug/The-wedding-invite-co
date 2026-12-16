import { notFound } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { BlogFooter, BlogHeader } from "@/components/blog/chrome";
import { CopyText, PayOrder } from "@/components/landing/business";
import { TIER_NAME, codeExpires, orderCodes, orderFor } from "@/lib/builder/business";
import { upiPayment } from "@/lib/builder/upi";
import { builderUrl, publicWhatsApp } from "@/lib/config";
import { fmtDate } from "@/lib/format";
import { money } from "@/lib/money";
import { whatsappHref } from "@/lib/whatsapp";

/* One order of gift codes, for whoever has its link: what to pay, then the codes. */
export const dynamic = "force-dynamic";
export const metadata = { title: "Your gift codes", robots: { index: false, follow: false }, referrer: "no-referrer" as const };

export default async function OrderPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ t?: string }> }) {
  const { id } = await params;
  const { t } = await searchParams;
  const o = orderFor(id, typeof t === "string" ? t : undefined);
  if (!o) notFound();
  const amount = money(o.amount, o.currency);
  const what = `${o.qty} ${o.qty === 1 ? "gift code" : "gift codes"} · ${TIER_NAME[o.tier]}`;
  const codes = o.paid_at ? orderCodes(o.id) : [];
  const upi = !o.paid_at && !o.cancelled_at && o.currency === "INR" ? await upiPayment(o.amount, o.id, `Gift codes ${o.id}`) : null;
  const message = (code: string) =>
    `Congratulations${o.couple ? `, ${o.couple}` : ""}! Your wedding invitation is a gift from ${o.giver}. Choose a design, add your details and publish it, with nothing to pay.\n\nOpen your gift: ${builderUrl()}/gift/${code}`;
  return (
    <div className="bz min-h-dvh bg-[#F8F1EA]">
      <BlogHeader origin="business-order" at="/business" />
      <main className="bz-page">
        <p className="bz-kicker">Order {o.id.toUpperCase()}</p>
        <h1 className="heading">
          {o.cancelled_at ? "This order was cancelled." : o.paid_at ? (o.qty === 1 ? "Your gift code is ready." : "Your gift codes are ready.") : `Thank you, ${o.contact}.`}
        </h1>
        <dl className="bz-sum">
          <div>
            <dt>Your order</dt>
            <dd>{what}</dd>
          </div>
          <div>
            <dt>From</dt>
            <dd>{o.giver}</dd>
          </div>
          <div>
            <dt>{o.paid_at ? "Paid" : "Total"}</dt>
            <dd>
              {amount}
              {o.percent ? <span> ({o.percent}% off)</span> : null}
            </dd>
          </div>
          {o.paid_at ? (
            <div>
              <dt>Use them by</dt>
              <dd>{fmtDate(codeExpires(o.paid_at).toISOString())}</dd>
            </div>
          ) : null}
        </dl>
        {o.cancelled_at ? (
          <p className="bz-note">
            Is that a mistake? <a href={whatsappHref(publicWhatsApp(), `Hi! My order ${o.id.toUpperCase()} for gift codes says it was cancelled.`)} target="_blank" rel="noopener">Message us on WhatsApp</a>.
          </p>
        ) : o.paid_at ? (
          <>
            <ul className="bz-codes">
              {codes.map((c) => (
                <li key={c.code} data-used={c.used_at ? "" : undefined}>
                  <b>{c.code}</b>
                  {c.used_at ? (
                    <span>Used on {fmtDate(c.used_at)}</span>
                  ) : (
                    <span className="bz-code-acts">
                      <CopyText text={c.code} />
                      <CopyText text={message(c.code)} label="Copy message" />
                      <a className="bz-copy bz-wa" href={`https://wa.me/?text=${encodeURIComponent(message(c.code))}`} target="_blank" rel="noopener">
                        <MessageCircle aria-hidden /> Send on WhatsApp
                      </a>
                    </span>
                  )}
                </li>
              ))}
            </ul>
            <p className="bz-note">Keep this page&apos;s link to yourself: anyone who has it can see your codes.{process.env.SMTP_HOST ? ` We also emailed it to ${o.email}.` : ""}</p>
          </>
        ) : (
          <PayOrder mail={!!process.env.SMTP_HOST} id={o.id} token={o.token} amount={amount} upi={upi} claimed={o.claim_ref || ""} whatsapp={whatsappHref(publicWhatsApp(), `Hi! I ordered ${what} for ${amount}. My order is ${o.id.toUpperCase()}. How can I pay?`)} />
        )}
      </main>
      <BlogFooter />
    </div>
  );
}
