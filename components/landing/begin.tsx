"use client";

import * as React from "react";
import { ArrowRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EnquiryForm, useEnquiry } from "@/components/landing/enquiry";
import { WhatsAppButton } from "@/components/landing/cta";
import { track } from "@/lib/track";

type Way = "team" | "self";
const WAYS: [Way, string, string][] = [
  ["team", "We design it for you", "Studio, Signature or Atelier"],
  ["self", "Design it yourself", "The Collection"],
];
const STEPS: Record<Way, [string, string][]> = {
  team: [
    ["Message us", "Your names, functions, venues and a few photos."],
    ["We design it", "You open a private preview on your phone and tell us what to change."],
    ["Send it", "Share the link on WhatsApp and watch the replies come in."],
  ],
  self: [
    ["Choose a design", "Try any of them with your own names, free and without an account."],
    ["Fill it in", "Your functions, venues, photos and song, with the invitation changing as you type."],
    ["Pay and send it", "You pay once, when you publish. Then share the link on WhatsApp."],
  ],
};

/* The end of the home page. What happens next depends on who designs it, so the steps and the card beside them
   change together: our team's packages start with a message, The Collection starts in the builder. */
export function Begin({ whatsapp, chat, base, designs, designCount }: { whatsapp: string; chat: string; base: string; designs: { id: string; name: string }[]; designCount: number }) {
  const [way, setWay] = React.useState<Way>("team");
  const { builder } = useEnquiry();
  return (
    <div className="mx-auto grid max-w-[1040px] items-start gap-x-[clamp(32px,6vw,80px)] gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div>
        <h2 id="cta-h" className="heading text-[clamp(42px,5.2vw,68px)] leading-[0.98] tracking-[-0.02em] text-balance">
          Let’s make the invitation <em className="text-clay-ink font-normal">they’ll talk about.</em>
        </h2>
        <fieldset className="bg-card mt-8 grid grid-cols-2 gap-1 rounded-2xl border p-1">
          <legend className="sr-only">Who designs it?</legend>
          {WAYS.map(([id, label, packs]) => (
            <label key={id} className="has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-ring/60 cursor-pointer rounded-xl px-3.5 py-3 transition-colors has-focus-visible:ring-[3px] motion-reduce:transition-none sm:px-4">
              <input
                type="radio"
                name="who"
                className="sr-only"
                checked={way === id}
                onChange={() => {
                  setWay(id);
                  track("ViewContent", { content_name: `begin-${id}`, origin: "enquire-section" });
                }}
              />
              <span className="block text-[15px] leading-snug font-semibold">{label}</span>
              <span className="mt-0.5 block text-[13px] leading-snug opacity-80">{packs}</span>
            </label>
          ))}
        </fieldset>
        <ol key={way} className="animate-in fade-in mt-7 grid gap-5 duration-300 motion-reduce:animate-none">
          {STEPS[way].map(([t, d], n) => (
            <li key={t} className="flex gap-4">
              <span aria-hidden className="heading text-clay-ink w-5 flex-none text-[28px] leading-none lining-nums">{n + 1}</span>
              <p className="leading-relaxed">
                <strong className="block font-semibold">{t}</strong>
                <span className="text-muted-foreground text-[15px]">{d}</span>
              </p>
            </li>
          ))}
        </ol>
      </div>
      {/* Both stay in the page, so what someone typed is still there if they look at the other way. */}
      <div hidden={way !== "team"}>
        <Card className="gap-0 p-[clamp(20px,4vw,36px)]">
          <EnquiryForm origin="enquire-section" whatsapp={whatsapp} submitLabel="Start ours" compact />
        </Card>
        <div className="mt-5 flex justify-center">
          <WhatsAppButton href={chat} origin="enquire-section" variant="link" className="text-foreground min-h-11 p-0" />
        </div>
      </div>
      <div hidden={way !== "self"}>
        <Card className="gap-0 p-[clamp(20px,4vw,36px)]">
          <p className="heading text-[28px] leading-tight">Start with one you love</p>
          <ul className="mt-4 divide-y border-y">
            {designs.map((d) => (
              <li key={d.id}>
                <a href={`${builder}/d/${d.id}`} onClick={() => track("ViewContent", { content_name: d.id, origin: "begin-self" })} className="hover:text-primary flex min-h-13 items-center justify-between gap-4 text-[17px] font-medium underline-offset-4 hover:underline">
                  {d.name} <ArrowRight className="size-4 flex-none" aria-hidden />
                </a>
              </li>
            ))}
          </ul>
          <Button asChild size="lg" className="mt-6">
            <a href={`${builder}/?from=enquire-section#designs`} onClick={() => track("ViewContent", { content_name: "builder", origin: "enquire-section" })}>
              See all {designCount} designs <ArrowRight aria-hidden />
            </a>
          </Button>
          <p className="text-muted-foreground mt-3 text-sm">Free to design. From {base}, paid once, when you publish.</p>
        </Card>
      </div>
    </div>
  );
}
