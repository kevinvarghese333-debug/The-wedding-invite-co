import { SiteHeader } from "@/components/site-header";
import { whatsappHref } from "@/lib/whatsapp";
import { gaId } from "@/lib/google-analytics";
import { publicWhatsApp, STUDIO } from "@/lib/config";

// Rendered per request so canonical and share links use the live SITE_URL.
export const dynamic = "force-dynamic";

export const metadata = { title: { absolute: `Privacy · ${STUDIO}` }, alternates: { canonical: "/privacy" }, description: "How The Wedding Invite Co. stores, protects and deletes couples' details and their guests' names, phone numbers and RSVPs." };

export default function Privacy() {
  const sections: [string, string[]][] = [
    ["What we collect", ["From couples: your names, WhatsApp number and anything you choose to tell us about the wedding.", "From your guests, through the RSVP on your invitation: the name they type, their reply for each function, headcount and answers to any questions you add."]],
    ["When you write to us on WhatsApp", ["We keep the name on your WhatsApp profile, your number and your message, so we can answer you and pick up where we left off. The first answer may be sent automatically."]],
    ["If you log in", ["An account is optional. With Google we receive your name, email address and profile picture, and nothing else: we can't see your Gmail, contacts or files. With an emailed code we keep only your email address.", "We use these to log you in and keep your designs together, never for marketing. You can delete the account yourself at the foot of My designs."]],
    ["Gift boxes and gift codes", ["When you open a gift box we store the code, the date and the internet address it was opened from, so nobody can collect them in bulk.", "When you order gift codes we keep your name, WhatsApp number, email and order, to send the codes and help you with them. The couple sees only the name you asked us to show."]],
    ["Where it is stored", ["On our own server, in a private database. It is not kept in public spreadsheets or shared documents.", "Only the two of you and our small team can see your guest list and replies."]],
    [
      "Counting visits",
      [
        "We count visits to this website and the builder to see which pages help couples. Our own counter sets no cookies and keeps no names.",
        ...(gaId()
          ? ["We also use Google Analytics. Google sets a cookie to tell new visits from repeat ones and sees roughly where you are and what device you use, never your name, number or what you type into a form. In Europe and the UK it counts visits without cookies. We have switched off advertising features."]
          : []),
      ],
    ],
    ["What we never do", ["We never sell, rent or share your details or your guests' details.", "We don't add guests to mailing lists or message them for marketing."]],
    ["Deleting it", ["Ask us on WhatsApp after the wedding and we delete the guest list and replies for good.", "You can also download everything to Excel before you ask."]],
    ["Photos and words you share", ["Photos and words from couples appear on this website only with their permission, and come down when they ask."]],
  ];
  return (
    <>
      <SiteHeader origin="privacy-header" chat={whatsappHref(publicWhatsApp(), "Hi! I have a question about my wedding invitation.")} />
    <main className="min-h-dvh bg-[#F8F1EA] px-4 py-10 sm:py-16">
      <div className="mx-auto max-w-[680px]">
        <h1 className="heading text-[clamp(36px,6vw,52px)] leading-[1.02]">
          Your guests&apos; details, <em className="text-clay-ink font-normal">kept private.</em>
        </h1>
        {sections.map(([h, ps]) => (
          <section key={h} className="mt-8">
            <h2 className="text-lg font-semibold">{h}</h2>
            {ps.map((p) => (
              <p key={p} className="text-muted-foreground mt-2 leading-relaxed">{p}</p>
            ))}
          </section>
        ))}
      </div>
    </main>
    </>
  );
}
