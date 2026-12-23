/* eslint-disable @next/next/no-img-element */
import { CheckCheck } from "lucide-react";

type Msg =
  | { from: "in" | "out"; text: string; time: string; react?: string }
  | { from: "out"; link: "malavika"; time: string };

const LINKS = {
  malavika: { title: "Malavika & Hari", sub: "21 · 02 · 2027 · Guruvayur", url: "theweddinginviteco.xyz", art: "pc-lotus-art", img: "/media/opt/lotus-200.webp" },
};

const CHATS: { name: string; status: string; msgs: Msg[] }[] = [
  {
    name: "Anu",
    status: "online",
    msgs: [
      { from: "in", text: "Hey, is the wedding date fixed?", time: "7:02 pm" },
      { from: "out", text: "Yes! Wait, sending you the invite", time: "7:03 pm" },
      { from: "out", link: "malavika", time: "7:03 pm" },
      { from: "in", text: "Wow, this is beautiful 😍 Who made this?", time: "7:05 pm" },
      { from: "out", text: "The Wedding Invite Co. made it for us", time: "7:05 pm", react: "❤️" },
    ],
  },
];

function LinkCard({ k }: { k: keyof typeof LINKS }) {
  const l = LINKS[k];
  return (
    <div className="overflow-hidden rounded-md bg-[#cfeec7]">
      <div className={`art relative aspect-[16/9] overflow-hidden ${l.art}`}>
        {l.img ? <img src={l.img} alt="" loading="lazy" decoding="async" className="absolute bottom-[4%] left-[36%] w-[28%]" /> : null}
        <div className="lbl !top-[14%]">
          <b className="heading !text-[19px] whitespace-nowrap">{l.title}</b>
        </div>
      </div>
      <div className="px-2.5 py-2">
        <p className="text-[13px] font-semibold text-[#111b21]">{l.title}</p>
        <p className="text-[11.5px] text-[#3f4d54]">{l.sub}</p>
        <p className="text-[11px] text-[#4a5960]">{l.url}</p>
      </div>
    </div>
  );
}

function Chat({ chat }: { chat: (typeof CHATS)[number] }) {
  return (
    <figure className="w-full max-w-[380px] overflow-hidden rounded-[28px] border-[6px] border-[#2a0a0e] bg-[#efe7de] shadow-[0_30px_60px_rgba(74,15,22,0.22)]">
      <figcaption className="flex items-center gap-3 bg-[#075e54] px-4 py-3 text-white">
        <span aria-hidden className="grid size-9 place-items-center rounded-full bg-white/20 text-sm font-semibold">
          {chat.name.slice(0, 1)}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-[15px] font-medium">{chat.name}</span>
          <span className="block truncate text-[11.5px] text-white/75">{chat.status}</span>
        </span>
      </figcaption>
      <div className="flex flex-col gap-1.5 px-3 py-4 [background-image:radial-gradient(rgba(0,0,0,.035)_1px,transparent_1px)] [background-size:14px_14px]">
        {chat.msgs.map((m, i) => {
          const out = m.from === "out";
          return (
            <div key={i} className={`relative max-w-[82%] rounded-lg px-2 pt-1.5 pb-1 text-[14px] leading-snug text-[#111b21] shadow-[0_1px_0.5px_rgba(0,0,0,0.13)] ${out ? "self-end bg-[#d9fdd3]" : "self-start bg-white"} ${"react" in m && m.react ? "mb-3" : ""}`}>
              {"link" in m ? <LinkCard k={m.link} /> : <p className="px-1">{m.text}</p>}
              <p className="mt-0.5 flex items-center justify-end gap-1 text-[10.5px] text-[#4f5f66]">
                {m.time}
                {out ? <CheckCheck className="size-3.5 text-[#53bdeb]" aria-hidden /> : null}
              </p>
              {"react" in m && m.react ? (
                <span className={`absolute -bottom-3.5 rounded-full bg-white px-1.5 text-[13px] shadow ${out ? "right-2" : "left-2"}`}>{m.react}</span>
              ) : null}
            </div>
          );
        })}
      </div>
    </figure>
  );
}

/** One chat, as it looks on a phone: the link lands, and the friend asks who made it. */
export function WhatsAppChat() {
  return <Chat chat={CHATS[0]} />;
}
