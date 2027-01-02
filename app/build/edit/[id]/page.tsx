import Link from "next/link";
import { Button } from "@/components/ui/button";
import { BuilderHeader } from "@/components/builder/header";
import { getCurrency, getLang } from "@/lib/builder/locale";
import { money } from "@/lib/money";
import { Editor } from "@/components/builder/editor";
import { Guided } from "@/components/builder/guided";
import { isStep } from "@/lib/builder/guide";
import { StudioEditor } from "@/components/builder/studio-editor";
import { findDesign } from "@/lib/builder/designs";
import { getSite, hasUnpublishedChanges, listRsvps, siteData, studioConfig } from "@/lib/builder/sites";
import { siteDue, canEdit, designHtml, familyLink, getBase, library, liveUrl } from "@/lib/builder/server";
import { builderUrl, siteUrl } from "@/lib/config";
import { me } from "@/lib/accounts";

export const metadata = { title: "Edit your invitation", robots: { index: false } };

export default async function EditPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ all?: string }> }) {
  const { id } = await params;
  const { all } = await searchParams;
  const base = await getBase();
  const site = getSite(id);
  const account = await me();
  if (!site || !(await canEdit(site))) {
    return (
      <div className="min-h-dvh">
        <BuilderHeader base={base} />
        <main className="mx-auto grid max-w-lg gap-4 px-4 py-20 text-center">
          <h1 className="heading text-4xl">{site ? "Open this from your link" : "We couldn't find that invitation"}</h1>
          <p className="text-muted-foreground">
            {site
              ? "This invitation can be edited from the device it was made on, from the link we emailed you, or by logging in to the account it was made with."
              : "It may have been removed, or the link is incomplete."}
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {site && !account ? (
              <Button asChild>
                <Link href={`${base}/login?next=${encodeURIComponent(`${base}/edit/${id}`)}`}>Log in</Link>
              </Button>
            ) : null}
            <Button asChild variant={site && !account ? "outline" : "default"}>
              <Link href={`${base}/find`}>Email me my link</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href={`${base}/`}>Start a new design</Link>
            </Button>
          </div>
        </main>
      </div>
    );
  }
  // In their account already: no need to ask for an email to keep it.
  const own = account && site.account_id ? account : null;
  const contact = { name: site.contact_name || own?.name || "", email: site.email || own?.email || "", phone: site.phone || "" };
  const editorSite = {
    id: site.id,
    template: site.template,
    paid: !!site.paid_at,
    status: site.status,
    slug: site.slug,
    liveUrl: site.slug ? liveUrl(site.slug) : "",
    unpublished: hasUnpublishedChanges(site),
    contact,
    rsvps: site.paid_at ? listRsvps(site.id).length : 0,
  };
  const cur = await getCurrency();
  const price = money(siteDue(site, { cur }).prices.base, cur, await getLang());
  const design = findDesign(site.template);
  if (design)
    return <StudioEditor site={editorSite} design={design} initial={studioConfig(site) ?? design.sample} html={designHtml(design.id)} library={design.song ? [design.song, ...library().filter((x) => x.src !== design.song?.src)] : library()} price={price} />;
  // New simple designs start with six questions; "All settings" (?all=1) is the full editor.
  if (site.guide && !site.paid_at && !all)
    return (
      <Guided
        site={{ id: site.id, template: site.template, contact, familyUrl: familyLink(site) }}
        resume={isStep(site.guide) ? site.guide : "names"}
        initial={siteData(site)}
        library={library()}
        price={price}
        siteUrl={siteUrl()}
        builderUrl={builderUrl()}
      />
    );
  return (
    <Editor
      startTab={all}
      guided={!!site.guide && !site.paid_at}
      site={{
        id: site.id,
        template: site.template,
        paid: !!site.paid_at,
        status: site.status,
        slug: site.slug,
        liveUrl: site.slug ? liveUrl(site.slug) : "",
        unpublished: hasUnpublishedChanges(site),
        contact,
        rsvps: site.paid_at ? listRsvps(site.id).length : 0,
      }}
      initial={siteData(site)}
      library={library()}
      price={price}
      siteUrl={siteUrl()}
      builderUrl={builderUrl()}
    />
  );
}
