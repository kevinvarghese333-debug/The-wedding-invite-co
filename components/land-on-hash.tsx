"use client";

import * as React from "react";

/** Makes a link like /#pricing from another page reach its section. The browser starts a smooth scroll there while the
    page is still loading, and the hero's animations (or a picture above that comes in late) stop it or leave it short.
    So this goes there at once, keeps to it while the page loads, and stops as soon as the visitor
    scrolls, taps or types. */
export function LandOnHash() {
  React.useEffect(() => {
    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    let ours = false; // our own reload for rupees (lib/builder/locale.ts), not theirs
    try {
      ours = sessionStorage.getItem("twic_again") === "1";
      sessionStorage.removeItem("twic_again");
    } catch {}
    if (location.hash.length < 2 || (nav && nav.type !== "navigate" && !ours)) return;
    let id = "";
    try {
      id = decodeURIComponent(location.hash.slice(1));
    } catch {
      return;
    }
    const events = ["wheel", "touchstart", "pointerdown", "keydown"] as const;
    let timer = 0;
    let left = 24; // 6 seconds at most
    const stop = () => {
      window.clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, stop));
    };
    const go = () => {
      document.getElementById(id)?.scrollIntoView({ behavior: "instant", block: "start" });
      // once everything is in, a little over a second more for what moves last
      if (document.readyState === "complete") left = Math.min(left, 5);
      if (left-- > 0) timer = window.setTimeout(go, 250);
      else stop();
    };
    events.forEach((e) => window.addEventListener(e, stop, { passive: true }));
    go();
    return stop;
  }, []);
  return null;
}
