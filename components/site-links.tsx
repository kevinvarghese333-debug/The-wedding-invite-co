"use client";

import * as React from "react";
import Link from "next/link";
import type { At } from "@/components/site-header";

export type SiteLink = { id: At; href: string; label: string; /** a page of this same site: no full reload */ soft?: boolean };

/** The links of the bar. "Build your own" and "Designs" are two places on one page, the builder's home, so there the one
    they tapped is marked, not always the first. */
export function SiteLinks({ links, at, className }: { links: SiteLink[]; at?: string; className: string }) {
  const [lit, setLit] = React.useState(at);
  React.useEffect(() => {
    const read = () => setLit(at === "build" && location.hash === "#designs" ? "designs" : at);
    read();
    window.addEventListener("hashchange", read);
    window.addEventListener("popstate", read);
    return () => {
      window.removeEventListener("hashchange", read);
      window.removeEventListener("popstate", read);
    };
  }, [at]);
  return links.map(({ id, href, label, soft }) => {
    const p = {
      href,
      className,
      "aria-current": id === lit ? ("page" as const) : undefined,
      onClick: (e: React.MouseEvent) => {
        if (at === "build" && (id === "build" || id === "designs") && !(e.metaKey || e.ctrlKey || e.shiftKey)) setLit(id);
      },
      children: label,
    };
    return soft ? <Link key={id} {...p} /> : <a key={id} {...p} />;
  });
}
