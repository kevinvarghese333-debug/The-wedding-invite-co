/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { addNoteAction, deleteNoteAction, noteFirstAction, showNoteAction } from "@/app/admin/note-actions";
import { listNotes } from "@/lib/notes";

export const dynamic = "force-dynamic";

export default async function NotesPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const notes = listNotes();
  return (
    <div className="grid gap-8">
      <div>
        <Link href="/admin/couples" className="text-muted-foreground text-sm underline underline-offset-4">Happy couples</Link>
        <h1 className="heading mt-2 text-4xl">Screenshots and voice messages</h1>
        <p className="text-muted-foreground mt-1">These show in the &ldquo;What drives us&rdquo; section of the home page. The section stays hidden until you add the first one.</p>
      </div>
      {sp.error ? <p role="alert" className="bg-destructive/10 text-destructive rounded-lg px-4 py-3 text-sm">{sp.error}</p> : null}
      {sp.added ? <p role="status" className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">Added. It&apos;s on the home page now.</p> : null}

      <Card className="gap-4 p-5">
        <h2 className="text-lg font-semibold">Add one</h2>
        <form action={addNoteAction} className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="n-file">Screenshot or voice message</Label>
              <Input id="n-file" name="file" type="file" accept="image/*,audio/*,.opus,.ogg,.m4a,.mp3" required />
              <p className="text-muted-foreground text-xs">A picture, or a recording up to 12 MB. MP3 and M4A play on every phone; WhatsApp&apos;s own OPUS files don&apos;t play on older iPhones.</p>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="n-names">Who it&apos;s from (optional)</Label>
              <Input id="n-names" name="names" maxLength={80} placeholder="Anu, bride's sister" />
              <p className="text-muted-foreground text-xs">Messages with the same name are shown together.</p>
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="n-words">What they say, in English</Label>
            <Textarea id="n-words" name="words" rows={3} maxLength={600} required placeholder="Write out the message, so people can read it with the sound off." />
          </div>
          <div className="grid gap-2 sm:max-w-xs">
            <Label htmlFor="n-lang">Language, if it isn&apos;t English</Label>
            <Input id="n-lang" name="lang" maxLength={30} placeholder="Malayalam" />
          </div>
          <div className="grid gap-2 text-sm">
            <label className="flex items-start gap-2"><input type="checkbox" name="ok" value="yes" required className="accent-primary mt-0.5 size-4" /> They said we can put this on our website.</label>
            <label className="flex items-start gap-2"><input type="checkbox" name="private" value="yes" required className="accent-primary mt-0.5 size-4" /> No phone number, address or other private detail can be seen or heard.</label>
          </div>
          <div><Button type="submit">Add to the home page</Button></div>
        </form>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {notes.length === 0 ? <p className="text-muted-foreground">Nothing yet.</p> : null}
        {notes.map((n) => (
          <Card key={n.id} className="content-start gap-3 p-4">
            {n.kind === "image" ? <img src={`/api/photos/${n.file}`} alt="" className="bg-muted h-64 w-full rounded-lg object-contain" /> : <audio controls preload="none" src={`/api/notes/${n.file}`} className="w-full" />}
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-semibold">{n.names || "No name"}</p>
              <Badge variant={n.shown ? "success" : "outline"}>{n.shown ? "On the website" : "Hidden"}</Badge>
            </div>
            {n.words ? <p className="text-muted-foreground text-sm">{n.words}</p> : null}
            <div className="flex flex-wrap gap-2">
              <form action={showNoteAction}>
                <input type="hidden" name="id" value={n.id} />
                <input type="hidden" name="show" value={n.shown ? "no" : "yes"} />
                <Button size="sm" variant="outline" type="submit">{n.shown ? "Hide" : "Show"}</Button>
              </form>
              <form action={noteFirstAction}>
                <input type="hidden" name="id" value={n.id} />
                <Button size="sm" variant="outline" type="submit">Show first</Button>
              </form>
              <details>
                <summary className="text-destructive cursor-pointer py-1.5 text-sm font-medium">Delete</summary>
                <form action={deleteNoteAction} className="mt-2">
                  <input type="hidden" name="id" value={n.id} />
                  <Button size="sm" type="submit" variant="destructive">Yes, delete for good</Button>
                </form>
              </details>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
