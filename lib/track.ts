/* Sends conversion events to Meta Pixel and Google Analytics. Safe to call when neither is loaded.
   Purchase carries value, currency and transaction_id, so both can report sales by ad. */
type Fn = (...args: unknown[]) => void;
type Event = "Lead" | "Contact" | "ViewContent" | "InitiateCheckout" | "Purchase";

// Google Analytics' own names, so they land in its standard reports (generate_lead can be marked as a key event).
const GA: Record<Event, string> = { Lead: "generate_lead", Contact: "contact", ViewContent: "view_item", InitiateCheckout: "begin_checkout", Purchase: "purchase" };

/** The guided builder's own steps (BuilderStarted, StepDone, RevealOpened, RevealFinished): custom events in both. */
export function trackStep(name: string, params: Record<string, string> = {}) {
  if (typeof window === "undefined") return;
  const w = window as unknown as { fbq?: Fn; gtag?: Fn };
  try {
    w.fbq?.("trackCustom", name, params);
    w.gtag?.("event", name.replace(/[A-Z]/g, (c, i) => (i ? "_" : "") + c.toLowerCase()), params);
  } catch {}
}

export function track(event: Event, params: Record<string, string | number> = {}) {
  if (typeof window === "undefined") return;
  const w = window as unknown as { fbq?: Fn; gtag?: Fn };
  try {
    w.fbq?.("track", event, params);
    w.gtag?.("event", GA[event], params);
  } catch {}
}
