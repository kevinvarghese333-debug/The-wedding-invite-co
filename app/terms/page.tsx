import { SiteHeader } from "@/components/site-header";
import { whatsappHref } from "@/lib/whatsapp";
import { publicWhatsApp, STUDIO } from "@/lib/config";
import { TERMS, TERMS_UPDATED } from "@/lib/terms";

// Rendered per request so canonical and share links use the live SITE_URL, like /privacy.
export const dynamic = "force-dynamic";

export const metadata = {
  title: { absolute: `Terms and Conditions · ${STUDIO}` },
  alternates: { canonical: "/terms" },
  description: "Terms and Conditions of The Wedding Invite Co., with our Refund and Cancellation policy and our Delivery policy.",
};

export default function Terms() {
  return (
    <>
      <SiteHeader origin="terms-header" chat={whatsappHref(publicWhatsApp(), "Hi! I have a question about my wedding invitation.")} />
    <main className="min-h-dvh bg-[#F8F1EA] px-4 py-10 sm:py-16">
      <div className="mx-auto max-w-[680px]">
        <h1 className="heading text-[clamp(36px,6vw,52px)] leading-[1.02]">Terms and Conditions</h1>
        <p className="text-muted-foreground mt-3 text-sm">Last updated {TERMS_UPDATED}</p>
        <nav aria-label="On this page" className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm">
          {TERMS.map((part) => (
            <a key={part.id} href={`#${part.id}`} className="underline underline-offset-4">
              {part.title}
            </a>
          ))}
        </nav>
        {TERMS.map((part, i) => (
          <section key={part.id} id={part.id} className={i ? "mt-14 scroll-mt-6" : "mt-10 scroll-mt-6"}>
            {i > 0 && <h2 className="heading text-[clamp(26px,4vw,34px)] leading-tight">{part.title}</h2>}
            {part.intro && <p className="text-muted-foreground mt-2 leading-relaxed">{part.intro}</p>}
            {part.sections.map((s) => (
              <section key={s.id} id={s.id} className="mt-8 scroll-mt-6">
                <h3 className="text-lg font-semibold">{s.title}</h3>
                {s.paras.map((p) => (
                  <p key={p} className="text-muted-foreground mt-2 leading-relaxed">
                    {s.id === "privacy" ? (
                      <>
                        How we keep your details and your guests&apos; replies is on our{" "}
                        <a href="/privacy" className="underline underline-offset-4">Privacy page</a>.
                      </>
                    ) : (
                      p
                    )}
                  </p>
                ))}
              </section>
            ))}
          </section>
        ))}
      </div>
    </main>
    </>
  );
}
