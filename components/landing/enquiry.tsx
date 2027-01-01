"use client";

import * as React from "react";
import { ArrowRight, CheckCircle2, Loader2, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { whatsappHref } from "@/lib/whatsapp";
import { track } from "@/lib/track";

type Pkg = "classic" | "story" | "atelier" | "unsure";
/* preview: the general contact form (couples who want a preview first are sent to the builder). setup: The Studio, for a chosen design. brief: The Signature. atelier: The Atelier (two invitations). Both ask for a few lines about the couple. */
export type EnquiryVariant = "preview" | "setup" | "brief" | "atelier";
type Opts = { variant?: EnquiryVariant; design?: string };
type Ctx = { open: (pkg?: Pkg, origin?: string, opts?: Opts) => void; whatsapp: string; builder: string };

const HEAD: Record<EnquiryVariant, (design?: string) => [string, string]> = {
  preview: () => ["Let's build your invite", "Your names and WhatsApp number are enough to start. We reply on WhatsApp and plan your invitation with you. No payment, no obligation."],
  setup: (design) => [
    "Set it up with our team",
    `Your names and WhatsApp number are enough to start. We reply with a private preview${design ? ` of ${design}` : ""} with your details. No payment, no obligation.`,
  ],
  brief: () => ["Begin your Signature", "Tell us a little about the two of you. We reply on WhatsApp with ideas and a first preview. No payment, no obligation."],
  atelier: () => ["Begin at The Atelier", "Tell us a little about the two of you and the two functions. We reply on WhatsApp, and plan both invitations with you before anything is paid."],
};
const EnquiryContext = React.createContext<Ctx>({ open: () => {}, whatsapp: "", builder: "" });
export const useEnquiry = () => React.useContext(EnquiryContext);

export function EnquiryProvider({ whatsapp, builder, children }: { whatsapp: string; builder?: string; children: React.ReactNode }) {
  const [state, setState] = React.useState<{ open: boolean; pkg: Pkg; origin: string; variant: EnquiryVariant; design?: string }>({ open: false, pkg: "unsure", origin: "", variant: "preview" });
  const open = React.useCallback((pkg: Pkg = "unsure", origin = "", opts: Opts = {}) => {
    setState({ open: true, pkg, origin, variant: opts.variant ?? "preview", design: opts.design });
    track("InitiateCheckout", { content_name: pkg, origin });
  }, []);
  const [title, description] = HEAD[state.variant](state.design);
  return (
    <EnquiryContext.Provider value={{ open, whatsapp, builder: builder || "" }}>
      {children}
      <Dialog open={state.open} onOpenChange={(o) => setState((s) => ({ ...s, open: o }))}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="heading text-3xl font-medium">{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
            {state.variant === "preview" && builder ? (
              <p className="text-muted-foreground text-sm">
                Want to see it first?{" "}
                <a href={builder} className="text-foreground font-medium underline underline-offset-4" onClick={() => track("ViewContent", { content_name: "builder", origin: `${state.origin}-form` })}>
                  Try any design with your own names
                </a>{" "}
                in our builder, free.
              </p>
            ) : null}
          </DialogHeader>
          <EnquiryForm
            key={`${state.pkg}-${state.origin}-${state.variant}-${state.design}-${state.open}`}
            defaultPackage={state.pkg}
            origin={state.origin}
            whatsapp={whatsapp}
            variant={state.variant}
            design={state.design}
            compact
          />
        </DialogContent>
      </Dialog>
    </EnquiryContext.Provider>
  );
}

/** "Create your invitation": opens the builder, where couples try any design with their own names. */
export function CreateButton({ origin, ...props }: Omit<React.ComponentProps<typeof Button>, "children" | "asChild"> & { origin: string }) {
  const { builder } = useEnquiry();
  return (
    <Button asChild {...props}>
      <a href={`${builder}/?from=${origin}`} onClick={() => track("ViewContent", { content_name: "builder", origin })}>
        Create your invitation <ArrowRight aria-hidden />
      </a>
    </Button>
  );
}

type Errors = Partial<Record<"name" | "phone" | "email" | "wedding_date" | "form", string>>;

export function EnquiryForm({
  defaultPackage = "unsure",
  origin = "page",
  whatsapp,
  compact = false,
  variant = "preview",
  design,
  submitLabel,
}: {
  defaultPackage?: Pkg;
  origin?: string;
  whatsapp: string;
  compact?: boolean;
  variant?: EnquiryVariant;
  /** the design they picked, kept with the enquiry so we know where to start */
  design?: string;
  submitLabel?: string;
}) {
  const story = variant === "brief" || variant === "atelier";
  const [status, setStatus] = React.useState<"idle" | "sending" | "done">("idle");
  const [errors, setErrors] = React.useState<Errors>({});
  const [firstName, setFirstName] = React.useState("");
  const id = React.useId();

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const data = Object.fromEntries(form.entries()) as Record<string, string>;
    const params = new URLSearchParams(window.location.search);
    const utm = ["utm_source", "utm_medium", "utm_campaign"].map((k) => params.get(k)).filter(Boolean).join(" / ");
    // Where this couple first found us (set by the visitor beacon), so the scorecard can count referral orders.
    const first = document.cookie.split("; ").find((c) => c.startsWith("twic_src="))?.slice(9) || "";
    data.source = [origin, `form-${variant}`, first ? `first ${decodeURIComponent(first)}` : "", utm, document.referrer ? `from ${document.referrer}` : ""].filter(Boolean).join(" · ");
    if (design) data.message = [`Design: ${design}`, data.message].filter(Boolean).join("\n\n");
    setStatus("sending");
    setErrors({});
    try {
      const res = await fetch("/api/enquiries", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.ok) {
        setFirstName((data.name || "").split(/[\s&,]+/)[0]);
        track("Lead", { content_name: data.package || "unsure", origin });
        setStatus("done");
        return;
      }
      setErrors(json.errors || { form: json.error || "Something went wrong. Please try again or message us on WhatsApp." });
    } catch {
      setErrors({ form: "We couldn't send that. Check your connection, or message us on WhatsApp." });
    }
    setStatus("idle");
  }

  if (status === "done") {
    return (
      <div className="flex flex-col items-center gap-4 py-6 text-center" role="status">
        <CheckCircle2 className="size-12 text-sage" aria-hidden />
        <div>
          <p className="heading text-3xl">Thank you{firstName ? `, ${firstName}` : ""}!</p>
          <p className="text-muted-foreground mt-2 max-w-sm text-sm leading-relaxed">
            We have your details and will reply on WhatsApp soon. Want to start the conversation now?
          </p>
        </div>
        <Button asChild size="lg">
          <a href={whatsappHref(whatsapp, `Hi! I just sent an enquiry on your website${firstName ? ` (${firstName})` : ""}.`)} target="_blank" rel="noopener" onClick={() => track("Contact", { method: "whatsapp", origin: "after-enquiry" })}>
            <MessageCircle /> Chat on WhatsApp
          </a>
        </Button>
      </div>
    );
  }

  const field = (name: keyof Errors) => ({ "aria-invalid": errors[name] ? true : undefined, "aria-describedby": errors[name] ? `${id}-${name}-err` : undefined });
  const err = (name: keyof Errors) =>
    errors[name] ? (
      <p id={`${id}-${name}-err`} className="text-destructive text-[13px]">
        {errors[name]}
      </p>
    ) : null;

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4">
      <div className={cn("grid gap-4", !compact && "sm:grid-cols-2")}>
        <div className="grid gap-2">
          <Label htmlFor={`${id}-name`}>Your name(s)</Label>
          <Input id={`${id}-name`} name="name" autoComplete="name" placeholder="Anna & Joel" required {...field("name")} />
          {err("name")}
        </div>
        <div className="grid gap-2">
          <Label htmlFor={`${id}-phone`}>WhatsApp number</Label>
          <Input id={`${id}-phone`} name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="+91 98765 43210" required {...field("phone")} />
          {err("phone")}
        </div>
      </div>
      {design ? (
        <p className="bg-muted rounded-lg px-3 py-2 text-sm">
          Design: <strong className="font-semibold">{design}</strong> <span className="text-muted-foreground">· you can change it later</span>
        </p>
      ) : null}
      {story ? (
        <div className="grid gap-2">
          <Label htmlFor={`${id}-story`}>
            {variant === "atelier" ? "Your two functions, and a little about you" : "A few lines about your story"} <span className="text-muted-foreground font-normal">(optional)</span>
          </Label>
          <Textarea id={`${id}-story`} name="message" rows={4} placeholder={variant === "atelier" ? "Engagement in May, wedding in August. How you met, and the feel you'd like" : "How you met, places that matter to you, the feel you'd like"} />
        </div>
      ) : null}
      <details className="group rounded-lg border border-dashed px-4 py-3 open:pb-4">
        <summary className="text-muted-foreground cursor-pointer list-none text-sm font-medium select-none [&::-webkit-details-marker]:hidden">
          <span className="group-open:hidden">+ Add your date and more (optional)</span>
          <span className="hidden group-open:inline">Your date and more (optional)</span>
        </summary>
        <div className="mt-4 grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor={`${id}-date`}>Wedding date <span className="text-muted-foreground font-normal">(optional)</span></Label>
          <Input id={`${id}-date`} name="wedding_date" type="date" {...field("wedding_date")} />
          {err("wedding_date")}
        </div>
        <div className="grid gap-2">
          <Label htmlFor={`${id}-pkg`}>Package</Label>
          <NativeSelect id={`${id}-pkg`} name="package" defaultValue={defaultPackage}>
            <option value="classic">The Studio</option>
            <option value="story">The Signature</option>
            <option value="atelier">The Atelier</option>
            <option value="unsure">Not sure yet</option>
          </NativeSelect>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor={`${id}-fn`}>Number of functions</Label>
              <NativeSelect id={`${id}-fn`} name="functions" defaultValue="">
                <option value="">Choose</option>
                <option>1</option>
                <option>2</option>
                <option>3</option>
                <option>4</option>
                <option>5 or more</option>
              </NativeSelect>
            </div>
            <div className="grid gap-2">
              <Label htmlFor={`${id}-email`}>
                Email <span className="text-muted-foreground font-normal">(optional)</span>
              </Label>
              <Input id={`${id}-email`} name="email" type="email" autoComplete="email" placeholder="you@example.com" {...field("email")} />
              {err("email")}
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor={`${id}-loc`}>
              City or venue <span className="text-muted-foreground font-normal">(optional)</span>
            </Label>
            <Input id={`${id}-loc`} name="location" placeholder="Kochi" />
          </div>
          {story ? null : <div className="grid gap-2">
            <Label htmlFor={`${id}-msg`}>
              Anything else? <span className="text-muted-foreground font-normal">(optional)</span>
            </Label>
            <Textarea id={`${id}-msg`} name="message" rows={3} placeholder="How you met, the look you like, questions for us" />
          </div>}
        </div>
      </details>
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Website <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      {errors.form ? (
        <p className="text-destructive text-sm" role="alert">
          {errors.form}
        </p>
      ) : null}
      <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center">
        <Button type="submit" size="lg" disabled={status === "sending"} className="sm:min-w-48">
          {status === "sending" ? <Loader2 className="animate-spin" /> : null}
          {status === "sending" ? "Sending" : variant === "setup" ? "Request my preview" : story ? "Send our story" : (submitLabel ?? "Send my details")}
        </Button>
        <p className="text-muted-foreground text-xs leading-relaxed">No payment, no obligation. We only use your details to reply about your invitation. <a href="/privacy" className="underline underline-offset-2">Privacy</a></p>
      </div>
    </form>
  );
}
