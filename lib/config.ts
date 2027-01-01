export const STUDIO = "The Wedding Invite Co.";

export function siteUrl() {
  return (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}

/** The number couples chat with on WhatsApp (shown on the website). Digits only, with country code. */
export function publicWhatsApp() {
  return (process.env.PUBLIC_WHATSAPP || "919744351013").replace(/\D/g, "");
}

export const PACKAGES = {
  classic: { label: "The Studio", price: "₹4,999" },
  story: { label: "The Signature", price: "From ₹8,490" },
  atelier: { label: "The Atelier", price: "From ₹15,999" },
  diy: { label: "Do-it-yourself (builder)", price: "" },
  unsure: { label: "Not sure yet", price: "" },
} as const;

export type PackageId = keyof typeof PACKAGES;

/** Where couples design their own invitation. On its own subdomain when BUILDER_URL is set, else SITE_URL/build. */
export function builderUrl() {
  return (process.env.BUILDER_URL || `${siteUrl()}/build`).replace(/\/$/, "");
}

export function packageLabel(id?: string | null) {
  if (!id) return "Not sure yet";
  return (PACKAGES as Record<string, { label: string }>)[id]?.label ?? id;
}
