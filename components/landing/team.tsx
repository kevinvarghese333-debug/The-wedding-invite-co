/* The six of us, drawn as animals that live around Kerala, each with the job they do here. The pictures are our own
   (made for this site); swap any of them for a real portrait by replacing the file in public/media/team. */

const FACES = ["elephant", "peacock", "squirrel", "otter", "hornbill", "deer"] as const;

export function TeamFaces({ jobs, className = "" }: { jobs: string[]; className?: string }) {
  return (
    <ul className={`tm-row ${className}`} data-motion="off">
      {FACES.map((f, i) => (
        <li key={f} style={{ ["--i" as string]: i }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/media/team/${f}.webp`} alt="" width={480} height={650} loading="lazy" decoding="async" />
          <p>{jobs[i]}</p>
        </li>
      ))}
    </ul>
  );
}
