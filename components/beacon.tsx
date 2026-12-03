"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/* Counts a page view for the weekly scorecard (app/api/hit). No cookies of its own, nothing personal sent.
   Skips the admin, couples' invitations and the editor screens. */
export function Beacon() {
  const path = usePathname();
  useEffect(() => {
    const p = location.pathname;
    if (/^\/(admin|api|i\/)/.test(p) || /^(\/build)?(\/[a-z]{2})?\/(edit|preview|publish|links|rsvps|mine|open)\//.test(p)) return;
    if (document.cookie.split("; ").includes("twic_team=1")) return;
    const body = JSON.stringify({ p, r: document.referrer, q: location.search });
    try {
      fetch("/api/hit", { method: "POST", body, keepalive: true, headers: { "content-type": "application/json" } }).catch(() => {});
    } catch {}
  }, [path]);
  return null;
}
