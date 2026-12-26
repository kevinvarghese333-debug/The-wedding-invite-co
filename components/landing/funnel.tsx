"use client";

import * as React from "react";
import { MessageCircle } from "lucide-react";
import { CreateButton } from "@/components/landing/enquiry";
import { WhatsAppButton } from "@/components/landing/cta";
import { track } from "@/lib/track";

/* A soft call to action between sections. */
export function InlineCta({ text, origin, chat }: { text: string; origin: string; chat: string }) {
  return (
    <div className="mx-auto flex w-full max-w-[1200px] flex-col items-center gap-4 px-4 py-12 text-center sm:flex-row sm:justify-center sm:gap-6">
      <p className="heading max-w-[24ch] text-[clamp(26px,2.8vw,36px)] leading-tight text-balance">{text}</p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <CreateButton size="lg" origin={origin} className="rounded-full" />
        <WhatsAppButton href={chat} origin={origin} size="lg" variant="outline" className="rounded-full" />
      </div>
    </div>
  );
}

/* Phones: a bar pinned to the bottom once the hero has scrolled away.
   Desktop: a floating WhatsApp button. Both stay out of the way of the form at the end. */
export function StickyCta({ whatsapp }: { whatsapp: string }) {
  const [show, setShow] = React.useState(false);
  React.useEffect(() => {
    const onScroll = () => {
      const past = window.scrollY > window.innerHeight * 1.2;
      const form = document.getElementById("enquire");
      const atForm = form ? form.getBoundingClientRect().top < window.innerHeight * 0.85 : false;
      setShow(past && !atForm);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <div
        className={`fixed inset-x-0 bottom-0 z-50 border-t border-[#EAD9CD] bg-[#FFFAF5]/95 px-3 pt-2.5 pb-[calc(10px+env(safe-area-inset-bottom))] backdrop-blur-md transition-transform duration-300 md:hidden ${show ? "translate-y-0" : "translate-y-full"}`}
        aria-hidden={!show}
      >
        <div className="flex gap-2.5">
          <a
            href={whatsapp}
            target="_blank"
            rel="noopener"
            tabIndex={show ? 0 : -1}
            onClick={() => track("Contact", { method: "whatsapp", origin: "sticky-bar" })}
            className="flex h-12 flex-1 items-center justify-center gap-1 rounded-full bg-[#6B1420] text-[12px] font-semibold whitespace-nowrap min-[360px]:gap-1.5 min-[360px]:text-[14px] text-[#FBEFE6]"
          >
            <MessageCircle className="size-4 min-[360px]:size-[18px]" aria-hidden /> Chat on WhatsApp
          </a>
          <CreateButton origin="sticky-bar" variant="outline" tabIndex={show ? 0 : -1} className="h-12 min-w-0 flex-1 rounded-full border-[#6B1420]/30 px-0 text-[12px] has-[>svg]:px-0 min-[360px]:text-[14px] [&_svg]:hidden" />
        </div>
      </div>

      <a
        href={whatsapp}
        target="_blank"
        rel="noopener"
        onClick={() => track("Contact", { method: "whatsapp", origin: "floating" })}
        className={`group fixed right-6 bottom-6 z-50 hidden items-center gap-2 rounded-full bg-[#6B1420] py-3 pr-5 pl-4 text-[15px] font-medium text-[#FBEFE6] shadow-[0_14px_30px_rgba(74,15,22,0.35)] transition-all duration-300 hover:bg-[#55101A] md:flex ${show ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"}`}
      >
        <MessageCircle className="size-5" aria-hidden />
        <span>Chat on WhatsApp</span>
      </a>
    </>
  );
}
