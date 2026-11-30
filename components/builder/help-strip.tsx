import { CalendarClock, Clock, Mail, MessageCircle } from "lucide-react";
import { getT } from "@/lib/builder/locale";
import type { Support } from "@/lib/builder/server";

const pretty = (d: string) => (d.length === 12 && d.startsWith("91") ? `+91 ${d.slice(2, 7)} ${d.slice(7)}` : `+${d}`);

/* "Questions? Talk to us." in the page's language: WhatsApp, a free call and email. The header's Support link lands here. */
export async function HelpStrip({ phone, hours, email, call, id = "support" }: Support & { id?: string }) {
  const t = await getT();
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-20 border border-[#e2d6c8] bg-white/70">
      <div className="grid gap-8 p-7 sm:p-10 lg:grid-cols-[1.2fr_1fr] lg:items-center">
        <div>
          <p className="at-label">{t("nav_support")}</p>
          <h2 id={`${id}-h`} className="heading mt-3 text-[clamp(32px,4vw,48px)] leading-[1.04]">
            {t("help_h")}
          </h2>
          <p className="text-muted-foreground mt-2 text-[17px]">{t("help_text")}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a className="at-btn" href={`https://wa.me/${phone}?text=${encodeURIComponent("Hi! I have a question about my wedding invitation.")}`} target="_blank" rel="noopener">
              <MessageCircle aria-hidden /> {t("chat_wa")}
            </a>
            <a className="at-btn-line" href={call} target="_blank" rel="noopener">
              <CalendarClock aria-hidden /> {t("book_call")}
            </a>
          </div>
        </div>
        <dl className="grid gap-4 border-t border-[#e9dfd3] pt-6 text-[15px] lg:border-t-0 lg:border-l lg:pt-0 lg:pl-10">
          <div>
            <dt className="at-label">WhatsApp</dt>
            <dd className="heading mt-1 text-[30px] leading-tight lining-nums">
              <a href={`https://wa.me/${phone}`} target="_blank" rel="noopener" className="hover:underline hover:decoration-1 hover:underline-offset-4">
                {pretty(phone)}
              </a>
            </dd>
            <dd className="text-muted-foreground mt-1 flex items-center gap-2 text-sm">
              <Clock className="size-4" aria-hidden /> {hours}
            </dd>
          </div>
          {email ? (
            <div>
              <dt className="at-label">{t("f_email")}</dt>
              <dd className="mt-1 flex items-center gap-2">
                <Mail className="text-muted-foreground size-4" aria-hidden />
                <a href={`mailto:${email}`} className="break-all underline-offset-4 hover:underline">
                  {email}
                </a>
              </dd>
            </div>
          ) : null}
        </dl>
      </div>
    </section>
  );
}
