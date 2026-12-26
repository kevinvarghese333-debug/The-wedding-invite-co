"use client";

import * as React from "react";
import { Menu, X } from "lucide-react";

/** The Menu button on phones and tablets, with the same links as the bar on a computer under it.
    Closes on a link, a tap outside or Escape. */
export function PhoneMenu({ label, className = "", children }: { label: string; className?: string; children: React.ReactNode }) {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);
  const button = React.useRef<HTMLButtonElement>(null);
  const id = React.useId();
  React.useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  const Icon = open ? X : Menu;
  return (
    <div ref={ref} className={className}>
      <button ref={button} type="button" aria-label={label} aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)} className="text-foreground grid size-11 place-items-center">
        <Icon className="size-[22px]" strokeWidth={1.8} aria-hidden />
      </button>
      <div
        id={id}
        hidden={!open}
        onClick={(e) => (e.target as HTMLElement).closest("a") && setOpen(false)}
        className="absolute inset-x-0 top-full max-h-[calc(100dvh-64px)] overflow-y-auto border-b bg-[#F8F1EA] px-[clamp(16px,3vw,40px)] pt-1 pb-4 shadow-[0_18px_30px_rgba(74,15,22,0.12)]"
      >
        {children}
      </div>
    </div>
  );
}
