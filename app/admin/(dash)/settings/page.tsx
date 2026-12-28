/* eslint-disable @next/next/no-img-element */
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SETTING_FIELDS, getSettings } from "@/lib/settings";
import { upiPayment } from "@/lib/builder/upi";
import { razorpayReady } from "@/lib/builder/razorpay";
import { replyReady } from "@/lib/whatsapp-reply";
import { saveSettings } from "@/app/admin/settings-actions";

export const dynamic = "force-dynamic";

const GROUPS: [string, string[]][] = [
  ["Support (shown in the builder)", ["support_phone", "support_hours", "support_email", "call_link"]],
  ["Builder payments", ["builder_price", "builder_price_story", "builder_price_was", "addon_b_links", "addon_b_domain", "addon_b_year", "addon_b_language", "addon_b_colours", "addon_b_seal", "addon_b_custom", "addon_b_custom_simple", "intl_prices", "first_offer", "upi_id", "upi_name"]],
  ["Gift boxes and gift codes", ["gift_boxes", "gift_days", "business_tiers"]],
  ["Logging in", ["google_client_id"]],
  ["Google Analytics and Search Console", ["ga_id", "google_site_verification"]],
  ["Prices", ["addon_year", "addon_round", "addon_links", "addon_domain", "addon_language", "addon_pages", "bundle_price", "bundle_note"]],
  ["Good to know (shown under the packages)", ["turnaround", "payment_terms", "refund_policy"]],
  ["Numbers", ["stats_pages", "stats_invites", "stats_guests"]],
  ["Founder and social", ["founder_name", "founder_story", "instagram_url"]],
  ["Enquiries and WhatsApp", ["autoreply", "wa_reply", "wa_reply_design", "wa_reply_hello"]],
];

export default async function SettingsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const s = getSettings();
  const upiTest = await upiPayment(1, "test", "Test payment");
  const byKey = Object.fromEntries(SETTING_FIELDS.map((f) => [f.key, f]));
  return (
    <div className="grid gap-6">
      <div>
        <h1 className="heading text-4xl">Settings</h1>
        <p className="text-muted-foreground mt-1">Facts about your business that appear on the website. Anything left empty is simply not shown.</p>
      </div>
      {sp.saved ? <p className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">Saved. The website is updated.</p> : null}
      {sp.error ? <p className="bg-destructive/10 text-destructive rounded-lg px-4 py-3 text-sm">{sp.error}</p> : null}
      <form action={saveSettings} className="grid gap-6">
        {GROUPS.map(([title, keys]) => (
          <Card key={title} className="gap-5 p-5">
            <h2 className="text-lg font-semibold">{title}</h2>
            {title.startsWith("Enquiries") ? (
              <p className={`rounded-lg px-4 py-3 text-sm ${replyReady() ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-900"}`}>
                {replyReady() ? "WhatsApp is connected. New messages are answered by name." : "WhatsApp isn't connected yet, so nobody gets an automatic answer by name."}
              </p>
            ) : null}
            {keys.map((k) => {
              const f = byKey[k];
              const id = `s-${k}`;
              const help = "help" in f ? f.help : "";
              if (f.type === "toggle")
                return (
                  <label key={k} className="flex items-start gap-3 text-sm">
                    <input type="hidden" name="_field" value={k} />
                    <input type="checkbox" name={k} defaultChecked={s[f.key] !== "off"} className="accent-primary mt-0.5 size-4" />
                    <span>
                      <span className="font-medium">{f.label}</span>
                      {help ? <span className="text-muted-foreground block">{help}</span> : null}
                    </span>
                  </label>
                );
              return (
                <div key={k} className="grid gap-2">
                  <input type="hidden" name="_field" value={k} />
                  <Label htmlFor={id}>{f.label}</Label>
                  {f.type === "textarea" ? (
                    <Textarea id={id} name={k} rows={3} defaultValue={s[f.key] ?? ""} />
                  ) : (
                    <Input id={id} name={k} type={f.type} defaultValue={s[f.key] ?? ""} />
                  )}
                  {help ? <p className="text-muted-foreground text-xs">{help}</p> : null}
                </div>
              );
            })}
            {title === "Builder payments" ? (
              upiTest ? (
                <div className="flex flex-wrap items-center gap-4 rounded-lg border p-4">
                  <div className="w-32 flex-none rounded-lg border bg-white p-1.5 [&_svg]:block [&_svg]:h-auto [&_svg]:w-full" role="img" aria-label={`Test QR code for ${upiTest.id}`} dangerouslySetInnerHTML={{ __html: upiTest.qr }} />
                  <div className="min-w-0 flex-1 basis-56 text-sm">
                    <p className="font-medium">Couples pay {upiTest.id}</p>
                    <p className="text-muted-foreground mt-1">
                      Scan this ₹1 test with someone else&apos;s phone and check that your name comes up before they pay.
                      {razorpayReady() ? " Razorpay is on, so couples pay there and don't see UPI." : ""}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">
                  {razorpayReady() ? "Couples pay through Razorpay." : "No UPI ID yet, so couples have to message you on WhatsApp to pay."}
                </p>
              )
            ) : null}
            {title.startsWith("Founder") ? (
              <div className="grid gap-2">
                <Label htmlFor="s-photo">Founder photo</Label>
                <div className="flex items-center gap-4">
                  {s.founder_photo ? <img src={`/api/photos/${s.founder_photo}`} alt="" className="size-16 rounded-full object-cover" /> : null}
                  <Input id="s-photo" name="founder_photo" type="file" accept="image/*" />
                </div>
                {s.founder_photo ? (
                  <label className="text-muted-foreground flex items-center gap-2 text-sm">
                    <input type="checkbox" name="remove_founder_photo" value="yes" className="accent-primary" /> Remove the photo
                  </label>
                ) : null}
              </div>
            ) : null}
          </Card>
        ))}
        <div>
          <Button type="submit" size="lg">Save settings</Button>
        </div>
      </form>
    </div>
  );
}
