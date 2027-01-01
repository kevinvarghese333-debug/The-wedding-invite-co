import { listNotes, type Note } from "@/lib/notes";
import { NoteCard } from "@/components/landing/note-card";

/* "What drives us": the screenshots and voice messages added in Admin → Couples → Screenshots and voice messages.
   Only real ones, so the section isn't there until the first is added. */
export function WhatDrivesUs() {
  let notes: Note[] = [];
  try {
    notes = listNotes(true).slice(0, 18);
  } catch {
    return null;
  }
  if (!notes.length) return null;
  // Messages from the same people sit together under one name, so four from one chat don't look like four customers.
  const groups = new Map<string, Note[]>();
  for (const n of notes) groups.set(n.names, [...(groups.get(n.names) ?? []), n]);
  // Those without a name go three to a column, any odd ones first, so no column runs much longer than the others.
  const lists = [...groups].flatMap(([names, list]) => {
    if (names) return [{ names, list }];
    const odd = list.length % 3;
    return [list.slice(0, odd), ...Array.from({ length: Math.floor(list.length / 3) }, (_, i) => list.slice(odd + i * 3, odd + i * 3 + 3))]
      .filter((l) => l.length)
      .map((l) => ({ names, list: l }));
  });
  return (
    <section id="drives" aria-labelledby="drives-h" className="py-[clamp(56px,7vw,96px)]">
      <div className="mx-auto w-full max-w-[1200px] px-[clamp(16px,5vw,40px)]">
        <h2 id="drives-h" className="heading text-[clamp(34px,3.8vw,48px)] leading-[1.05]">What drives us</h2>
        <p className="text-muted-foreground mt-3 max-w-[56ch] text-[17px] leading-relaxed">What people send us when they see their invitation.</p>
      </div>
      <ul className="dr-list">
        {lists.map(({ names, list }) => (
          <li key={list[0].id}>
            {list.map((n) => (
              <NoteCard key={n.id} kind={n.kind} src={n.kind === "image" ? `/api/photos/${n.file}` : `/api/notes/${n.file}`} names={n.names} words={n.words} lang={n.lang} seed={n.id} />
            ))}
            {names ? <p className="dr-from">{names}</p> : null}
          </li>
        ))}
      </ul>
      <p className="heading mx-auto mt-6 w-full max-w-[1200px] px-[clamp(16px,5vw,40px)] text-[clamp(22px,2.2vw,28px)]">And many more like these.</p>
    </section>
  );
}
