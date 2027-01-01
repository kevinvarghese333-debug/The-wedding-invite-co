# The Wedding Invite Co. (TWIC): context for Claude

One Next.js app serves **two sites** from one Docker container on Kev's Hostinger VPS:

| Site | Address | Code |
| --- | --- | --- |
| Main site, lead manager and admin | https://theweddinginviteco.xyz (`/admin`) | `app/page.tsx`, `app/[audience]`, `app/admin`, `components/landing` |
| Do-it-yourself invitation builder | https://build.theweddinginviteco.xyz (also `/build` on the main domain) | `app/build`, `components/builder`, `lib/builder`, `public/builder` |
| Published couple invitations | `https://theweddinginviteco.xyz/i/<slug>` | `app/i/[slug]`, `lib/builder/render.ts`, `lib/builder/runtime.ts` |

`middleware.ts` rewrites every request on the `build.` host to `/build/...`. The old address
`theweddinginviteco.theinsiderfinds.com` permanently redirects to the new domain (Traefik labels in
`docker-compose.yml`). `README.md` has the full setup, builder, payments and admin guide.

## The business
- Founders: Kevin Varghese and Greeny Saju. Tagline "More than an invitation." Brand: maroon and gold,
  TWIC wax seal logo (`public/media/seal.webp`), fonts Cormorant Garamond (headings), DM Sans (body),
  Mrs Saint Delafield (script), Anton (hero dot-matrix headline).
- Packages on the main site (`components/landing/packages.tsx`, copy in `app/page.tsx` `packageList`):
  - **The Collection**: couples make it themselves in the builder, ₹1,999 simpler designs, ₹2,999 studio designs.
  - **The Studio**: ₹4,999, our team sets up one of our designs.
  - **The Signature**: from ₹8,490, designed around the couple's story.
  - **The Atelier**: from ₹15,999, two invitations for any two functions of the same couple, in one look made for them;
    web address, personal links, bilingual wording, monogram seal and a year after the last function are included.
- Our work (`/work`, shared with new couples in place of the old Notion page): cards in the `works` table, edited in
  Admin → Our work, seeded once from `SEED` in `lib/works.ts`. Each card plays the live invitation and points at its
  builder design; the heart, or 20 seconds of watching, asks if they'd like to try building it for free
  (`components/work/gallery.tsx`). Pictures: `public/work/<slug>*.webp`, or one uploaded in Admin.
- Builder: 34 studio designs (`lib/builder/designs/*.json`, list in `lib/builder/designs.ts`) plus 5 simpler
  templates (Thamara, Verse, Peony, Midnight, Edition in `lib/builder/templates.ts`). Free to design, no account;
  pay to publish via Razorpay or UPI QR. Add-ons (`lib/builder/addons.ts`): guest links ₹999, own domain ₹1,599,
  extra year ₹499, second language ₹799, matched colours ₹699, initials wax seal ₹499, customised entirely by our
  team ₹5,999 onwards on studio designs / ₹4,999 onwards on simpler ones (`custom`, a starting price: the team
  agrees the details on WhatsApp and quotes bigger work). Domain, language, colours, seal and custom are done by hand by our team (`team: true`): a paid order raises a TO DO alert.
- Guided builder (`components/builder/guided.tsx`, `lib/builder/guide.ts`): new drafts of the 5 simpler designs start blank
  (the sample couple's names, dates, places and story are never copied in) and ask six questions beside the live preview:
  names, date, functions, places, photo, words. Then it opens as guests see it, and offers publish or a look-only family
  link (`/preview/<id>?look=…`). `sites.guide` holds the question they're on; null means the full editor, as do paid
  drafts and `?all=1`. Studio designs still use their own editor. Progress is in `site_steps`, shown on the scorecard.
- Builder look ("atelier"): ivory background, light serif headings, spaced-caps labels (`.at-label`), square dark
  buttons (`.at-btn`). Home = occasion tabs + style filters + tall phone cards that play on hover
  (`components/builder/collection.tsx`); design page = phone left, order panel right (`design-order.tsx`).
- Builder languages (`lib/i18n/builder.ts`, `LANGS`): en, de, es, fr, pt, it, hi, ml, at `/de/...`, `/ml/...`;
  `middleware.ts` strips the prefix and sets `x-twic-lang`, cookie `twic_lang` remembers it. Editor, publish and
  links pages are still mostly English. Hindi and Malayalam need a native speaker's check.
- Builder currencies (`lib/money.ts`): INR, USD, EUR, GBP, Gulf (AED, SAR, QAR, KWD, OMR, BHD), CAD, AUD, NZD, SGD,
  MYR, HKD, CHF, SEK, NOK, DKK, JPY, ZAR. Picked by cookie `twic_cur`, else INR when the device is on Indian time
  (cookie `twic_ist`, set by `indianTimeScript` in the builder layout), else visitor country (`lib/geo.ts`, DB-IP
  Lite CSV downloaded monthly into `DATA_DIR/geo`, credited in the builder footer), else browser language, else INR.
  INR prices come from Admin → Settings; others from `DEFAULT_PRICES`, overridden by the `intl_prices` setting.
  One price covers every function (engagement to reception) on one invitation: no per-function prices
  (Kev's call, 2026-11-30). Signature from 99 in EUR and GBP. Card payment in foreign currencies needs Razorpay international payments; until then the
  team arranges payment on WhatsApp.
- First-timer offer (`lib/builder/offer.ts`, setting `first_offer`): bar above the builder header; names, WhatsApp
  and email (then an optional wedding date) give a 10% code like `TWIC-7KQ2MX` and a lead with source
  `builder-offer`. One code per phone, saved in cookie `twic_offer`, used up when an invitation is paid with it.
- Gift boxes (`lib/builder/gifts.ts`, `/gifts` on the builder, `components/builder/gift-calendar.tsx`, `gift-box.tsx`): one velvet
  box a day from 16 Dec 2026 to 1 Jan 2027, opens only on its own day (Indian time), 5 to 10% off, never more than 10. They are
  not a game of chance (prize draws are regulated). Since 26 Dec 2026 no page, menu or sitemap leads there; the page itself closes
  after 1 January.
- For business (`/business`, `lib/builder/business.ts`, Admin → Gifts): photographers, planners and friends buy gift cards, one
  price per card. 25% off is started in Admin → Gifts (`gift_offer_from`) and repeats until it's stopped: 48 hours on,
  24 hours at the usual price (`offerCycle`). One real end for everyone and the price does go back up, so never write "last
  chance" or "one time only". Each card's code opens at `/gift/<CODE>` on the builder. Paid by UPI, or on
  WhatsApp while no UPI ID is set.
- Logging in is optional (`lib/accounts.ts`, `lib/google.ts`, `components/builder/login-card.tsx`): an emailed code, plus Google and
  its one-tap card once `google_client_id` is filled in Admin → Settings. An account only keeps a couple's designs together.
- Home row (`components/landing/occasions.tsx`, `count-up.tsx`): scrolling occasions, then events, designs (counted from the
  code) and guests. "Team of six" with mascots: `components/landing/team.tsx`.
- Line above both headlines (`components/landing/review-line.tsx`): stars, "N pages created" (setting `stats_pages`, else
  `stats_invites` events) and a link to the couples' words. The stars show the couples' own average once three have given stars
  on `/kind-words`; until then they're decoration.
- Phone previews hide the scroll bar: `NO_BAR` in what we render, `CleanFrame` for invitations on other addresses.
- WhatsApp answers by name (`lib/whatsapp-reply.ts`, `app/api/whatsapp`): the first reply uses the sender's WhatsApp profile name and
  links the design they mention, saves them as a lead, and stays quiet for a day once one of us answers from the phone. Off until
  the `WHATSAPP_CLOUD_…` lines in `.env` are filled in; wording in Admin → Settings. To keep the WhatsApp Business app on the same
  number, Meta only allows connecting through one of its partners. Replies sent this way cost money since 1 Oct 2026.
- Two buttons, each always doing the same thing: "Create your invitation" (`CreateButton`, opens the builder) and "Chat on
  WhatsApp" (`WhatsAppButton`, opens a chat with "Hi! We said yes. Now we need an invitation that says it beautifully. Our
  names are "). Meta Pixel events in `lib/track.ts`.
- One top bar for every page of both sites, `components/site-header.tsx`: Designs, Build your own, Packages, For business, and
  Log in or My designs last. Change the menu only there.
- No "free preview" from the team any more: the site sends couples who want a preview to the builder, where every
  unpaid draft (editor, preview link, thumbnails) carries a watermark (`lib/builder/watermark.ts`) until it's paid.
- WhatsApp numbers live in the VPS `.env`: `PUBLIC_WHATSAPP` (919744351013) is the number couples chat with;
  `NOTIFY_WHATSAPP` (919747351013) gets new-lead alerts. Admin → Settings support phone overrides the builder's.

## Data
- SQLite at `DATA_DIR/leads.db` (Docker volume `leads-data`): leads, couple words (shown as
  "What our happily married couples say"), settings, builder sites, RSVPs, and `kind_notes` (screenshots and voice
  messages for "What drives us" on the home page, Admin → Couples; hidden until there is one). Photos in `DATA_DIR/photos`,
  voice messages in `DATA_DIR/voices`.
- Business facts (prices, add-ons, terms, stats, founders, support, UPI) are edited in **Admin → Settings**
  (`lib/settings.ts`) and appear on the site only when filled in.
- Live sample invitations are listed in `lib/samples.ts` and linked through `/i/<slug>`.
- Blog (`/blog`, `app/blog`, `lib/blog.ts`, `lib/markdown.ts`): posts are `content/blog/<slug>/post.md` plus pictures,
  listed in `content/blog/posts.json`. Posts are built into the image (nothing reads GitHub at run time, so the repo
  can be private), so publishing a post is one commit to main and a rebuild of the `web` service. Kev approves each
  post before it is committed. See `content/blog/README.md`.

## Rules Kev has set
- Copy: no em dashes, no stock AI phrasing. Never say "testimonial" on the site.
- Never show Keerthy and Rosheel's faces (Kev's sister's wedding); the site is not centred on it.
- Anjana & Josbin is not shown as a sample. Reviews and numbers must be real.
- Ask whether a monogram intro animation is wanted before building any new invite.

## Working on it
- `npm run dev` locally (needs `.env.local` with `ADMIN_PASSWORD`, `SESSION_SECRET`, `SITE_URL`).
- Deploy: push to `main`, then on the VPS: `cd /opt/wedding-invite-co && git pull && docker compose up -d --build`.
- Claude can reach the VPS: `ssh -o BatchMode=yes -i ~/.ssh/kv_vps_deploy root@200.234.34.123`. Back up `.env`
  before editing it.
- Check pages at desktop (1440) and phone (390) widths before pushing.
