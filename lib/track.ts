/* Sends conversion events to Meta Pixel and Google Analytics. Safe to call when neither is loaded. */
type Fn = (...args: unknown[]) => void;
type Event = "Lead" | "Contact" | "ViewContent" | "InitiateCheckout";

// Google Analytics' own names, so they land in its standard reports (generate_lead can be marked as a key event).
const GA: Record<Event, string> = { Lead: "generate_lead", Contact: "contact", ViewContent: "view_item", InitiateCheckout: "begin_checkout" };

export function track(event: Event, params: Record<string, string> = {}) {
  if (typeof window === "undefined") return;
  const w = window as unknown as { fbq?: Fn; gtag?: Fn };
  try {
    w.fbq?.("track", event, params);
    w.gtag?.("event", GA[event], params);
  } catch {}
}
