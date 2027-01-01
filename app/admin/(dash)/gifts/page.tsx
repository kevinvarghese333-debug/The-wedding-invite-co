import Link from "next/link";
import { ExternalLink, Gift, IndianRupee, Ticket, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cancelOrderAction, giftOfferAction, payOrderAction } from "@/app/admin/gift-actions";
import { CopyText } from "@/components/landing/business";
import { OFFER, TIER_NAME, listOrders, offerCycle, orderCodes, type GiftOrder } from "@/lib/builder/business";
import { giftSeason, giftStats } from "@/lib/builder/gifts";
import { siteUrl } from "@/lib/config";
import { fmtDate, fmtPhone, rupees } from "@/lib/format";
import { INR_PER, money } from "@/lib/money";
import { whatsappHref } from "@/lib/whatsapp";

/* Gifts: orders for gift cards from /business, and how often each gift box was opened. */
export default async function GiftsAdmin({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const sp = await searchParams;
  const orders = listOrders();
  const real = orders.filter((o) => !o.team && !o.cancelled_at);
  const paid = real.filter((o) => o.paid_at);
  const codes = paid.flatMap((o) => orderCodes(o.id));
  const boxes = giftStats();
  const season = giftSeason();
  const opened = boxes.reduce((n, b) => n + b.opened, 0);
  const used = boxes.reduce((n, b) => n + b.used, 0);
  const offer = offerCycle();
  const at = (t: number) => new Date(t).toLocaleString("en-GB", { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" });
  const waiting = real.filter((o) => !o.paid_at);
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="heading text-4xl">Gifts</h1>
          <p className="text-muted-foreground mt-1 text-sm">Gift cards bought by businesses and families, and the daily gift boxes.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" asChild>
            <a href="/business" target="_blank" rel="noopener">
              <ExternalLink /> Gift card page
            </a>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/admin/settings">Gift box settings</Link>
          </Button>
        </div>
      </div>
      {sp.saved ? <Card className="px-5 py-4 text-sm" role="status">{sp.saved}</Card> : null}
      {sp.error ? <Card className="text-destructive px-5 py-4 text-sm" role="alert">{sp.error}</Card> : null}
      <Card className="flex-row flex-wrap items-center justify-between gap-4 p-5">
        <div className="max-w-xl">
          <h2 className="text-base font-semibold">{OFFER.percent}% off: {OFFER.hours} hours on, {OFFER.pause} hours off</h2>
          <p className="text-muted-foreground mt-1 text-sm">
            {!offer
              ? `Off. Starting it shows the lower price and a countdown on the gift card page for ${OFFER.hours} hours, then the usual price for ${OFFER.pause} hours, and so on until you stop it.`
              : offer.on
                ? `On now, until ${at(offer.ends)}. Then the usual price for ${OFFER.pause} hours, and it starts again on ${at(offer.next)}.`
                : `On a break, with the usual price showing. It starts again on ${at(offer.next)}.`}
          </p>
        </div>
        <form action={giftOfferAction}>
          <input type="hidden" name="do" value={offer ? "stop" : "start"} />
          <Button type="submit" variant={offer ? "outline" : "default"}>{offer ? "Stop the offer" : "Start the offer"}</Button>
        </form>
      </Card>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          [<Wallet key="a" />, "Waiting for payment", waiting.length, waiting.some((o) => o.claim_ref) ? `${waiting.filter((o) => o.claim_ref).length} say they've paid` : ""],
          [<IndianRupee key="b" />, "Gift card sales", rupees(Math.round(paid.reduce((n, o) => n + o.amount * INR_PER[o.currency], 0))), "Other currencies converted"],
          [<Ticket key="c" />, "Cards sold", codes.length, `${codes.filter((c) => c.used_at).length} used so far`],
          [<Gift key="d" />, "Gift boxes opened", opened, `${used} used to publish`],
        ].map(([icon, label, value, hint]) => (
          <Card key={String(label)} className="gap-0 p-4 sm:p-5">
            <div className="text-muted-foreground flex items-center justify-between gap-2 text-[13px]">
              <span>{label}</span>
              <span aria-hidden className="[&_svg]:size-4">{icon}</span>
            </div>
            <p className="heading mt-2 text-4xl leading-none font-semibold lining-nums">{value}</p>
            {hint ? <p className="text-muted-foreground mt-1.5 text-xs">{hint}</p> : null}
          </Card>
        ))}
      </div>

      <Card className="gap-0 py-0">
        <h2 className="border-b px-5 py-4 text-base font-semibold">Orders for gift cards</h2>
        {orders.length === 0 ? (
          <p className="text-muted-foreground px-6 py-14 text-center text-sm">No orders yet. They come in from the gift card page, and you get an alert for each one.</p>
        ) : (
          <ul className="divide-y">
            {orders.map((o) => (
              <Order key={o.id} o={o} />
            ))}
          </ul>
        )}
      </Card>

      <Card className="gap-0 py-0">
        <div className="border-b px-5 py-4">
          <h2 className="text-base font-semibold">Gift boxes</h2>
          <p className="text-muted-foreground mt-1 text-sm">
            {season ? "Open now, until 1 January." : "Closed at the moment."} Our own visits aren&apos;t counted.
          </p>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-5">Day</TableHead>
              <TableHead className="text-right">Discount</TableHead>
              <TableHead className="text-right">Opened</TableHead>
              <TableHead className="pr-5 text-right">Used to publish</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {boxes.map((b) => (
              <TableRow key={b.day} className={season?.today === b.day ? "bg-muted/60 font-medium" : undefined}>
                <TableCell className="pl-5">
                  {fmtDate(b.day)}
                  {season?.today === b.day ? <span className="text-clay-ink ml-2 text-xs">today</span> : null}
                </TableCell>
                <TableCell className="text-right tabular-nums">{b.percent}%</TableCell>
                <TableCell className="text-right tabular-nums">{b.opened}</TableCell>
                <TableCell className="pr-5 text-right tabular-nums">{b.used}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}

function Order({ o }: { o: GiftOrder }) {
  const codes = o.paid_at ? orderCodes(o.id) : [];
  const used = codes.filter((c) => c.used_at).length;
  const link = `${siteUrl()}/business/order/${o.id}?t=${o.token}`;
  const state = o.cancelled_at ? "Cancelled" : o.paid_at ? `Paid ${fmtDate(o.paid_at)}` : o.claim_ref ? "Says they've paid" : "Waiting for payment";
  return (
    <li className="grid gap-3 px-5 py-4">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
        <div className="min-w-0">
          <p className="font-medium">
            {o.giver}
            {o.team ? <span className="text-muted-foreground ml-2 text-xs font-normal">Our test</span> : null}
          </p>
          <p className="text-muted-foreground mt-0.5 text-[13px]">
            {o.contact} · {fmtPhone(o.phone)} · {o.email}
            {o.couple ? ` · for ${o.couple}` : ""}
          </p>
        </div>
        <div className="text-right">
          <p className="font-medium tabular-nums">{money(o.amount, o.currency)}</p>
          <p className="text-muted-foreground mt-0.5 text-[13px]">
            {o.qty} × {TIER_NAME[o.tier].toLowerCase()}
            {o.percent ? `, ${o.percent}% off` : ""} · {fmtDate(o.created_at)}
          </p>
        </div>
      </div>
      <p className={`text-sm ${!o.paid_at && !o.cancelled_at && o.claim_ref ? "text-clay-ink font-medium" : "text-muted-foreground"}`}>
        {state}
        {o.claim_ref ? ` · transaction ID ${o.claim_ref}` : ""}
        {o.paid_ref && o.paid_ref !== o.claim_ref ? ` · ${o.paid_ref}` : ""}
        {codes.length ? ` · ${used} of ${codes.length} used` : ""}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        {!o.paid_at && !o.cancelled_at ? (
          <form action={payOrderAction} className="flex flex-wrap items-center gap-2">
            <input type="hidden" name="id" value={o.id} />
            <Input name="ref" defaultValue={o.claim_ref ?? ""} placeholder="Payment reference" aria-label="Payment reference" className="h-9 w-48" />
            <Button size="sm" type="submit">Mark paid and make the codes</Button>
          </form>
        ) : null}
        <CopyText text={link} label="Copy order link" />
        <Button variant="outline" size="sm" asChild>
          <a href={whatsappHref(o.phone, `Hi ${o.contact}! Here is your order for ${o.qty} gift ${o.qty === 1 ? "card" : "cards"}: ${link}`)} target="_blank" rel="noopener">WhatsApp</a>
        </Button>
        {!o.cancelled_at ? (
          <details className="text-sm">
            <summary className="text-muted-foreground hover:text-foreground cursor-pointer px-2">Cancel</summary>
            <form action={cancelOrderAction} className="mt-2 flex flex-wrap items-center gap-2">
              <input type="hidden" name="id" value={o.id} />
              <span className="text-muted-foreground">{o.paid_at ? "Unused codes will stop working." : "They won't be able to pay it any more."}</span>
              <Button variant="destructive" size="sm" type="submit">Cancel this order</Button>
            </form>
          </details>
        ) : null}
      </div>
      {codes.length ? (
        <details className="text-sm">
          <summary className="cursor-pointer font-medium">{codes.length === 1 ? "The code" : `All ${codes.length} codes`}</summary>
          <ul className="mt-2 grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
            {codes.map((c) => (
              <li key={c.code} className="flex items-baseline justify-between gap-3 border-b pb-1.5">
                <code className={c.used_at ? "text-muted-foreground line-through" : ""}>{c.code}</code>
                {c.used_at ? (
                  c.site_id ? (
                    <Link href={`/admin/sites/${c.site_id}`} className="text-[13px] underline underline-offset-2">Used {fmtDate(c.used_at)}</Link>
                  ) : (
                    <span className="text-muted-foreground text-[13px]">Used {fmtDate(c.used_at)}</span>
                  )
                ) : (
                  <span className="text-muted-foreground text-[13px]">Not used yet</span>
                )}
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </li>
  );
}
