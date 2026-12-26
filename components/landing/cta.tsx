"use client";

import type * as React from "react";
import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { track } from "@/lib/track";

/* The site has two buttons, and each always does the same thing: "Create your invitation" (CreateButton in enquiry.tsx)
   opens the builder, "Chat on WhatsApp" opens a chat with the message started. */

/* The main call to action: open WhatsApp with a ready message. */
export function WhatsAppButton({
  href,
  origin,
  children = "Chat on WhatsApp",
  ...props
}: React.ComponentProps<typeof Button> & { href: string; origin: string }) {
  return (
    <Button asChild {...props}>
      <a href={href} target="_blank" rel="noopener" onClick={() => track("Contact", { method: "whatsapp", origin })}>
        <MessageCircle /> {children}
      </a>
    </Button>
  );
}
