"use client";

import * as React from "react";
import { MessageCircle } from "lucide-react";

/* The design page's bottom bar: name, price and the button, always in reach. It comes up after the first screen and
   steps aside whenever the page's own big button is on screen. The button sends the page's form (add-ons included). */
export function PriceBar({ form, name, price, note, cta, chat, chatLabel }: { form: string; name: string; price: string; note: string; cta: string; chat: string; chatLabel: string }) {
  const [on, setOn] = React.useState(false);
  React.useEffect(() => {
    const big = document.querySelector(`#${form} [data-main-cta]`);
    let seen = false;
    const update = () => setOn(!seen && window.scrollY > 320 && window.innerHeight + window.scrollY < document.documentElement.scrollHeight - 90);
    const io = big ? new IntersectionObserver(([e]) => ((seen = e.isIntersecting), update())) : null;
    if (big) io!.observe(big);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      io?.disconnect();
      window.removeEventListener("scroll", update);
    };
  }, [form]);
  return (
    <div inert={!on} className={`fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(12px,env(safe-area-inset-bottom))] transition-[translate,opacity] duration-300 motion-reduce:transition-none ${on ? "" : "pointer-events-none translate-y-6 opacity-0"}`}>
      <div className="mx-auto flex max-w-[720px] items-center gap-3 border border-[#e2d6c8] bg-[#fffdf9] py-2 pr-2 pl-4 shadow-[0_16px_40px_rgba(58,13,18,0.18)] sm:pl-6">
        <div className="min-w-0 flex-1">
          <p className="heading truncate text-[19px] leading-tight sm:text-[22px]">{name}</p>
          <p className="text-muted-foreground truncate text-[12px] sm:text-[13px]">
            <span className="text-foreground font-semibold lining-nums">{price}</span> · {note}
          </p>
        </div>
        <a href={chat} target="_blank" rel="noopener" aria-label={chatLabel} className="text-primary grid size-11 flex-none place-items-center border border-[#e2d6c8] transition-colors hover:border-[#4A0F16]">
          <MessageCircle className="size-[18px]" aria-hidden />
        </a>
        <button type="submit" form={form} className="at-btn !min-h-11 flex-none !px-4 text-[11.5px] sm:!px-6">
          {cta}
        </button>
      </div>
    </div>
  );
}
