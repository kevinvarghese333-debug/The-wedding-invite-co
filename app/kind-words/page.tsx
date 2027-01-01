import { Logo } from "@/components/landing/art";
import { KindWordsForm } from "@/components/landing/kind-words-form";
import { STUDIO, siteUrl } from "@/lib/config";

// Rendered per request so canonical and share links use the live SITE_URL.
export const dynamic = "force-dynamic";

const DESCRIPTION = "Tell us how your invitation went. It takes a minute, and you can add a photo of the two of you.";
const OG = "/kind-words/og.jpg";

/* This link is sent to couples after their wedding, so its WhatsApp preview thanks them instead of selling to them. */
export function generateMetadata() {
  const title = "Congratulations, you two";
  return {
    title: "Share your words", // the site adds " · The Wedding Invite Co."
    description: DESCRIPTION,
    robots: { index: false },
    openGraph: { title, description: DESCRIPTION, siteName: STUDIO, url: `${siteUrl()}/kind-words`, images: [{ url: OG, width: 1200, height: 630, alt: "A thank-you note with five gold stars in an envelope with the TWIC wax seal" }] },
    twitter: { card: "summary_large_image" as const, title, description: DESCRIPTION, images: [OG] },
  };
}

export default function KindWordsPage() {
  return (
    <main className="min-h-dvh bg-[#F8F1EA] px-4 py-10 sm:py-16">
      <div className="mx-auto max-w-[560px]">
        <a href="/" className="inline-block">
          <Logo name={STUDIO} />
        </a>
        <h1 className="heading mt-10 text-[clamp(36px,6vw,52px)] leading-[1.02]">
          Congratulations, <em className="text-clay-ink font-normal">you two.</em>
        </h1>
        <p className="text-muted-foreground mt-4 text-[17px] leading-relaxed">
          We loved making your invitation. If you have a minute, tell us how it went: what your guests said, what you loved, anything at all. With your permission, we&apos;ll share it with couples who are planning theirs.
        </p>
        <div className="bg-card mt-8 rounded-2xl border p-5 shadow-sm sm:p-7">
          <KindWordsForm />
        </div>
      </div>
    </main>
  );
}
