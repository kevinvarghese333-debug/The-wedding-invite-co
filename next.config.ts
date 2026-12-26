import type { NextConfig } from "next";

/* Told to every browser that opens a page:
   - always use the secure address here, even if a link says http (kept for a year);
   - only our own sites may show these pages inside theirs. The main site and the builder show each other's sample
     invitations, so both are on the list; X-Frame-Options can't name two sites, which is why it isn't used;
   - take a file for what we say it is;
   - tell other sites only which site a visitor came from, not which page;
   - no page or sample may ask for the camera, microphone or location. */
const SECURITY = [
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'self' https://theweddinginviteco.xyz https://*.theweddinginviteco.xyz" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  headers: async () => [{ source: "/:path*", headers: SECURITY }],
  output: "standalone",
  serverExternalPackages: ["better-sqlite3", "sharp"],
  experimental: { serverActions: { bodySizeLimit: "14mb" } },
  eslint: { ignoreDuringBuilds: true },
  poweredByHeader: false,
  // Put title and description in <head> for every visitor (Next 15 streams them into <body> for non-bots,
  // which Lighthouse and some link-preview fetchers read as "no meta description").
  htmlLimitedBots: /.*/,
};

export default nextConfig;
