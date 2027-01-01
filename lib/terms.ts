/* The words on /terms: Terms and Conditions, with the Refund and Cancellation policy and the Delivery policy
   as sections of the same page (Razorpay asks for all three before it switches on international cards).
   /refund-policy and /delivery-policy open the matching section. Client-safe: no Node imports.
   Business details below are as Kev gave them on 18 Dec 2026. Change them here, not in the page. */

export const TERMS_UPDATED = "18 December 2026";
export const TERMS_EMAIL = "kevinvarghese333@gmail.com";
/** Shown as +91 97443 51013. */
export const TERMS_PHONE = "+91 97443 51013";

export type TermsSection = { id: string; title: string; paras: string[] };
export type TermsPart = { id: string; title: string; intro?: string; sections: TermsSection[] };

export const TERMS: TermsPart[] = [
  {
    id: "terms",
    title: "Terms and Conditions",
    intro:
      "These terms cover the invitation builder at build.theweddinginviteco.xyz and every invitation we make or host. By paying for an invitation you agree to them.",
    sections: [
      {
        id: "who-we-are",
        title: "Who we are",
        paras: [
          "The Wedding Invite Co. is run in partnership by Kevin Varghese and Greeny Saju, from Paravur, Kerala, India. It is not a registered company.",
          `You can reach us on WhatsApp or phone at ${TERMS_PHONE}, or by email at ${TERMS_EMAIL}.`,
        ],
      },
      {
        id: "what-you-buy",
        title: "What you buy",
        paras: [
          "A wedding invitation website. In the builder you design it yourself, for free and without an account, and pay once when you publish it. With The Studio, The Signature and The Atelier our team makes it for you.",
          "Your invitation stays live for one year from the day you pay, or two years with the extra year add-on. After that, guests see a short note in its place.",
          "Add-ons, such as personal guest links, your own web address or a second language, are listed with their prices before you pay.",
        ],
      },
      {
        id: "prices-and-payment",
        title: "Prices and payment",
        paras: [
          "Prices are shown in your local currency and charged in that currency. They are prices we set for each currency, not a conversion of the rupee price.",
          "You pay once to publish. There is no subscription and nothing renews by itself.",
          "Card and UPI payments are handled by Razorpay. We never see or store your card details.",
          "For The Studio, The Signature and The Atelier, the price and how you pay it are agreed with you on WhatsApp before we start.",
        ],
      },
      {
        id: "your-content",
        title: "Your photos, words and music",
        paras: [
          "You keep the rights to everything you add to your invitation. Please add only photos, words and music you are allowed to use.",
          "Anyone with your invitation's link can open it. Share the link with the people you want to invite.",
          "We may take down content that is unlawful or hurts someone, and we will tell you if we do.",
        ],
      },
      {
        id: "privacy",
        title: "Privacy",
        paras: ["How we keep your details and your guests' replies is on our Privacy page."],
      },
      {
        id: "changes",
        title: "Changes to these terms",
        paras: ["We may update these terms. The date at the top shows the latest version. The terms on the day you paid apply to your order."],
      },
      {
        id: "law",
        title: "Law and disputes",
        paras: ["These terms are governed by the laws of India. Any dispute goes to the courts at Ernakulam, Kerala."],
      },
    ],
  },
  {
    id: "refunds",
    title: "Refund and Cancellation",
    sections: [
      {
        id: "no-refunds",
        title: "No refunds once you have paid",
        paras: [
          "Designing in the builder is free, so you can see exactly what you get before you pay. Once a payment is made, it is not refunded, and that includes The Studio, The Signature and The Atelier.",
          "You can stop at any time before paying, at no cost.",
        ],
      },
      {
        id: "payment-errors",
        title: "Charged twice or a payment error",
        paras: [
          "If you were charged twice for the same invitation, or charged by mistake, we refund the extra amount. Write to us with the payment details.",
        ],
      },
      {
        id: "domain",
        title: "Your own web address",
        paras: [
          "If the web address you asked for is already taken, we offer you a different one. If you don't want any of the ones available, we refund the web address add-on only.",
        ],
      },
      {
        id: "how-refunds-work",
        title: "How a refund reaches you",
        paras: [
          "A refund goes back to the card or account you paid from, in the currency you paid in. How long it takes to show depends on your bank.",
          `To ask about a refund, message us on WhatsApp at ${TERMS_PHONE} or email ${TERMS_EMAIL}.`,
        ],
      },
    ],
  },
  {
    id: "delivery",
    title: "Delivery",
    sections: [
      {
        id: "digital",
        title: "Nothing is shipped",
        paras: ["Every invitation is a website. There is nothing printed or posted, and no shipping charge, wherever you are."],
      },
      {
        id: "when",
        title: "When you get it",
        paras: [
          "Builder invitations go live at their web address as soon as your payment is confirmed. We email you the link.",
          "If you pay by UPI directly to us, your invitation goes live once we have checked the payment.",
          "Your own web address is set up within 3 working days of payment.",
          "For The Studio, The Signature and The Atelier, we agree the delivery date with you on WhatsApp before we start.",
        ],
      },
    ],
  },
];
