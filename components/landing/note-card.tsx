"use client";

/* eslint-disable @next/next/no-img-element */
import * as React from "react";
import { Pause, Play } from "lucide-react";

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const BARS = 30;

type Props = { src: string; names: string; words: string; lang: string };
const from = (names: string) => (names ? ` from ${names}` : "");

/* One message under "What drives us": a screenshot, or a voice message with its words. */
export function NoteCard({ kind, seed, ...p }: Props & { kind: "image" | "voice"; seed: number }) {
  return kind === "image" ? <Shot {...p} /> : <Voice {...p} seed={seed} />;
}

function Words({ words, lang }: { words: string; lang: string }) {
  return (
    <>
      <blockquote>{words}</blockquote>
      {lang ? <p className="dr-lang">Translated from {lang}</p> : null}
    </>
  );
}

function Shot({ src, names, words, lang }: Props) {
  return (
    <div className="dr-shot">
      {/* Phone screenshots have three pixels to a point, so "3x" shows every message at the size it was read.
          No src: it would count as "1x" and stretch the pictures on ordinary screens. */}
      <img srcSet={`${src} 3x`} alt={`Message${from(names)}: ${words}`} loading="lazy" decoding="async" />
      {lang ? <Words words={words} lang={lang} /> : null}
    </div>
  );
}

function Voice({ src, names, words, lang, seed }: Props & { seed: number }) {
  const audio = React.useRef<HTMLAudioElement>(null);
  const [on, setOn] = React.useState(false);
  const [at, setAt] = React.useState(0);
  const [length, setLength] = React.useState(0);
  const [failed, setFailed] = React.useState(false);
  // Decoration only: the bars show how far it has played, not the sound itself.
  const bars = React.useMemo(() => Array.from({ length: BARS }, (_, i) => 28 + ((Math.imul(seed * 31 + i + 7, 2654435761) >>> 24) / 255) * 72), [seed]);
  const toggle = () => {
    const a = audio.current;
    if (!a) return;
    if (!a.paused) return a.pause();
    document.querySelectorAll<HTMLAudioElement>(".dr-voice audio").forEach((o) => o !== a && o.pause());
    a.play().catch(() => setFailed(true));
  };
  const size = () => Number.isFinite(audio.current?.duration) && setLength(audio.current!.duration);
  React.useEffect(() => void size(), []); // the length may have loaded before this did
  return (
    <div className="dr-voice">
      <div className="dr-play">
        <button type="button" onClick={toggle} disabled={failed} aria-label={`${on ? "Pause" : "Play"} the voice message${from(names)}`}>
          {on ? <Pause aria-hidden /> : <Play aria-hidden />}
        </button>
        <span className="dr-bars" aria-hidden>
          {bars.map((h, i) => (
            <i key={i} style={{ height: `${h}%` }} data-on={(length > 0 && at / length > i / BARS) || undefined} />
          ))}
        </span>
        <span className="dr-time">{length ? clock(on || at ? at : length) : ""}</span>
      </div>
      <audio ref={audio} src={src} preload="metadata" onLoadedMetadata={size} onDurationChange={size} onTimeUpdate={(e) => setAt(e.currentTarget.currentTime)} onPlay={() => setOn(true)} onPause={() => setOn(false)} onEnded={() => setAt(0)} onError={() => setFailed(true)} />
      {failed ? <p className="dr-failed">This phone can&apos;t play the recording{words ? ", so here is what they say." : "."}</p> : null}
      {words ? <Words words={words} lang={lang} /> : null}
    </div>
  );
}
