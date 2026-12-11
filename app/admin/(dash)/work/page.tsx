/* eslint-disable @next/next/no-img-element */
import { ArrowDown, ArrowUp, ArrowUpToLine, ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { listWorks, workCard, workPoster, type Work } from "@/lib/works";
import { DESIGNS } from "@/lib/builder/designs";
import { TEMPLATES } from "@/lib/builder/templates";
import { siteUrl } from "@/lib/config";
import { addWork, editWork, orderWork, removeWork, setWorkStatus } from "@/app/admin/work-actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Our work" };

const designs = [...DESIGNS, ...TEMPLATES].map((d) => ({ id: d.id, name: d.name })).sort((a, b) => a.name.localeCompare(b.name));

function Fields({ w }: { w?: Work }) {
  const k = w ? `e${w.id}` : "new";
  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="grid min-w-0 grid-cols-1 content-start gap-2">
          <Label htmlFor={`${k}-names`}>Couple&apos;s names</Label>
          <Input id={`${k}-names`} name="names" defaultValue={w?.names} placeholder="Anu & Joel" required />
        </div>
        <div className="grid min-w-0 grid-cols-1 content-start gap-2">
          <Label htmlFor={`${k}-link`}>Link to the invitation</Label>
          <Input id={`${k}-link`} name="link" inputMode="url" defaultValue={w?.link ?? ""} placeholder="theweddinginviteco.xyz/anu-joel" />
          <p className="text-muted-foreground text-xs">Leave empty to show the builder design&apos;s sample instead, for couples who keep theirs private.</p>
        </div>
        <div className="grid min-w-0 grid-cols-1 content-start gap-2">
          <Label htmlFor={`${k}-design`}>Same design in the builder</Label>
          <NativeSelect id={`${k}-design`} name="design" defaultValue={w?.design ?? ""}>
            <option value="">Not in the builder</option>
            {designs.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </NativeSelect>
          <p className="text-muted-foreground text-xs">&ldquo;Try building it for free&rdquo; opens this design.</p>
        </div>
        <div className="grid min-w-0 grid-cols-1 content-start gap-2">
          <Label htmlFor={`${k}-note`}>One line about it (optional)</Label>
          <Input id={`${k}-note`} name="note" defaultValue={w?.note ?? ""} placeholder="Lanterns by the sea." />
        </div>
      </div>
      <div className="grid min-w-0 grid-cols-1 content-start gap-2">
        <Label htmlFor={`${k}-photo`}>{w?.photo ? "Replace picture" : "Picture"}</Label>
        <Input id={`${k}-photo`} name="photo" type="file" accept="image/*" />
        <p className="text-muted-foreground text-xs">A screenshot of the invitation from your phone works best. Without one, the design&apos;s own picture is used.</p>
        {w?.photo ? (
          <label className="text-muted-foreground flex items-center gap-2 text-sm">
            <input type="checkbox" name="remove_photo" value="yes" className="accent-primary" /> Remove the current picture
          </label>
        ) : null}
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="wide" value="yes" defaultChecked={!!w?.wide} className="accent-primary size-4" /> Show it across the full width
      </label>
    </>
  );
}

function Act({ id, name, value, label, children, action, disabled }: { id: number; name: string; value: string; label: string; children: React.ReactNode; action: (fd: FormData) => Promise<void>; disabled?: boolean }) {
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name={name} value={value} />
      <Button size="sm" type="submit" variant="outline" aria-label={label} title={label} disabled={disabled}>
        {children}
      </Button>
    </form>
  );
}

export default async function WorkAdmin({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const works = listWorks();
  const shown = works.filter((w) => w.status === "published").length;
  const url = `${siteUrl()}/work`;
  return (
    <div className="grid grid-cols-1 gap-8">
      <div>
        <h1 className="heading text-4xl">Our work</h1>
        <p className="text-muted-foreground mt-1">The page you share with new couples. Anyone who likes an invitation is asked if they want to try building it for free, and goes straight to that design in the builder.</p>
        <p className="mt-3 flex flex-wrap gap-2 text-sm">
          <Badge variant="success">{shown} on the page</Badge>
          <Badge variant="outline">{works.length - shown} hidden</Badge>
        </p>
      </div>

      {sp.error ? <p className="bg-destructive/10 text-destructive rounded-lg px-4 py-3 text-sm">{sp.error}</p> : null}
      {sp.added ? <p className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">Added to the page.</p> : null}
      {sp.saved ? <p className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">Saved.</p> : null}

      <Card className="gap-3 p-5">
        <h2 className="text-lg font-semibold">Share this page</h2>
        <div className="flex flex-wrap items-center gap-2">
          <code className="bg-muted rounded-md px-3 py-2 text-sm break-all">{url}</code>
          <Button asChild size="sm" variant="outline">
            <a href={`https://wa.me/?text=${encodeURIComponent(`Here are some invitations we've made: ${url}`)}`} target="_blank" rel="noopener">Send on WhatsApp</a>
          </Button>
          <Button asChild size="sm" variant="outline">
            <a href="/work" target="_blank" rel="noopener"><ExternalLink /> Open</a>
          </Button>
        </div>
        <p className="text-muted-foreground text-sm">To share one invitation, open it on the page and copy the address. It opens on that one.</p>
      </Card>

      <Card className="gap-4 p-5">
        <h2 className="text-lg font-semibold">Add an invitation</h2>
        <form action={addWork} className="grid grid-cols-1 gap-4">
          <Fields />
          <div className="flex flex-wrap items-center gap-4">
            <Button type="submit">Add to the page</Button>
            <NativeSelect name="where" aria-label="Where to put it" defaultValue="first" className="w-auto">
              <option value="first">At the top</option>
              <option value="last">At the end</option>
            </NativeSelect>
          </div>
        </form>
      </Card>

      <div className="grid grid-cols-1 gap-4">
        {works.length === 0 ? <p className="text-muted-foreground">Nothing here yet. Add the first one above.</p> : null}
        {works.map((w, i) => {
          const card = workCard(w);
          const design = designs.find((d) => d.id === w.design);
          return (
            <Card key={w.id} id={`w${w.id}`} className="scroll-mt-20 gap-4 p-5">
              <div className="flex items-start gap-4">
                <img src={workPoster(w).poster} alt="" loading="lazy" className="h-32 w-[72px] flex-none rounded-md border object-cover object-top" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold">{w.names}</p>
                    <Badge variant={w.status === "published" ? "success" : "outline"}>{w.status === "published" ? "On the page" : "Hidden"}</Badge>
                    {w.wide ? <Badge variant="outline">Full width</Badge> : null}
                    {w.link ? null : <Badge variant="outline">Builder sample</Badge>}
                  </div>
                  {w.note ? <p className="text-muted-foreground mt-1 text-sm">{w.note}</p> : null}
                  <p className="mt-1 text-sm">{design ? <>Builder design: {design.name}</> : <span className="text-destructive">No builder design. Visitors are asked to write to you instead.</span>}</p>
                  {card ? (
                    <a href={card.src} target="_blank" rel="noopener" className="text-primary mt-1 inline-flex max-w-full items-center gap-1 text-sm underline underline-offset-4">
                      <span className="truncate">{w.link ? w.link.replace(/^https?:\/\//, "") : "Open the sample"}</span> <ExternalLink className="size-3.5 flex-none" aria-hidden />
                    </a>
                  ) : null}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Act id={w.id} name="status" value={w.status === "published" ? "hidden" : "published"} label={w.status === "published" ? "Hide from the page" : "Show on the page"} action={setWorkStatus}>
                  {w.status === "published" ? "Hide" : "Show"}
                </Act>
                <Act id={w.id} name="to" value="up" label="Move up" action={orderWork} disabled={i === 0}><ArrowUp /></Act>
                <Act id={w.id} name="to" value="down" label="Move down" action={orderWork} disabled={i === works.length - 1}><ArrowDown /></Act>
                <Act id={w.id} name="to" value="top" label="Move to the top" action={orderWork} disabled={i === 0}><ArrowUpToLine /></Act>
                <details className="w-full">
                  <summary className="text-primary cursor-pointer text-sm font-medium">Edit</summary>
                  <form action={editWork} className="mt-4 grid grid-cols-1 gap-4">
                    <input type="hidden" name="id" value={w.id} />
                    <Fields w={w} />
                    <div>
                      <Button size="sm" type="submit">Save changes</Button>
                    </div>
                  </form>
                </details>
                <details>
                  <summary className="text-destructive cursor-pointer text-sm font-medium">Delete</summary>
                  <form action={removeWork} className="mt-2 flex items-center gap-2">
                    <input type="hidden" name="id" value={w.id} />
                    <span className="text-sm">Remove it from this list for good?</span>
                    <Button size="sm" type="submit" variant="destructive">Yes, delete</Button>
                  </form>
                </details>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
