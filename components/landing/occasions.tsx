import * as React from "react";
import { CountUp } from "@/components/landing/count-up";

/* Shared by the main home page and the builder's: the ticks under the hero buttons, the occasions that scroll past,
   and the three numbers. The number of designs is counted from the code; the other two come from Admin → Settings. */

export function Ticks({ items, className = "" }: { items: string[]; className?: string }) {
  return (
    <ul className={`oc-ticks ${className}`}>
      {items.map((t) => (
        <li key={t}>
          <svg viewBox="0 0 14 14" aria-hidden>
            <path d="M2 7.6 5.4 11 12 3.4" />
          </svg>
          {t}
        </li>
      ))}
    </ul>
  );
}

export function OccasionsRow({ names, label }: { names: string[]; label: string }) {
  const row = (hidden: boolean) => (
    <ul aria-hidden={hidden || undefined} className="oc-row">
      {names.map((n) => (
        <li key={n}>
          {n}
          <i aria-hidden />
        </li>
      ))}
    </ul>
  );
  return (
    <div className="oc-marquee" role="group" aria-label={label}>
      <div className="oc-track">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}

export function Numbers({ items }: { items: [label: string, value: string | undefined][] }) {
  const shown = items.filter((x): x is [string, string] => Boolean(x[1]));
  if (!shown.length) return null;
  return (
    <dl className="oc-numbers" style={{ ["--n" as string]: shown.length }}>
      {shown.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd className="heading">
            <CountUp value={value} />
          </dd>
        </div>
      ))}
    </dl>
  );
}
