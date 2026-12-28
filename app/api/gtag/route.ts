import { gaId } from "@/lib/google-analytics";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* Loads Google Analytics on every page of both sites (app/layout.tsx adds this script).
   Served from here rather than written into the page, so the ID set in Admin → Settings works at once,
   even on pages that were built ahead of time.
   In the browser it skips: the team (twic_team cookie), the admin, couples' invitations and the editor screens
   (the same pages components/beacon.tsx skips, except the publish page, where a paid invitation sends a purchase).
   Consent: Europe and the UK start with analytics cookies off (Google then counts visits without cookies);
   everywhere else analytics cookies are on. Advertising cookies and ad personalisation are off everywhere. */

const EEA_UK = "AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO CH GB".split(" ");

export function GET() {
  const id = gaId();
  const js = id
    ? `(function(){
var p=location.pathname;
if(/^\\/(admin|api|i\\/)/.test(p)||/^(\\/build)?(\\/[a-z]{2})?\\/(edit|preview|links|rsvps|mine|open)\\//.test(p))return;
if(document.cookie.split("; ").indexOf("twic_team=1")>-1)return;
window.dataLayer=window.dataLayer||[];
function gtag(){dataLayer.push(arguments);}
window.gtag=gtag;
var off={ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied"};
gtag("consent","default",Object.assign({analytics_storage:"denied",region:${JSON.stringify(EEA_UK)}},off));
gtag("consent","default",Object.assign({analytics_storage:"granted"},off));
gtag("js",new Date());
gtag("config",${JSON.stringify(id)},{allow_google_signals:false});
var s=document.createElement("script");s.async=true;s.src="https://www.googletagmanager.com/gtag/js?id="+encodeURIComponent(${JSON.stringify(id)});
document.head.appendChild(s);
})();`
    : "/* Google Analytics is off: add the measurement ID in Admin → Settings. */";
  return new Response(js, {
    headers: { "content-type": "application/javascript; charset=utf-8", "cache-control": "public, max-age=300" },
  });
}
