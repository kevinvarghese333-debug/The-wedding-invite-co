"use client";

import * as React from "react";
import Link from "next/link";
import { FolderHeart, LogOut } from "lucide-react";
import { useBase, useT } from "@/components/builder/base";
import { post } from "@/components/builder/google";
import type { Me } from "@/lib/accounts";

export function AccountFace({ me, size }: { me: Me; size: string }) {
  const [broken, setBroken] = React.useState(false);
  const letter = (me.name || me.email).trim().charAt(0).toUpperCase();
  return me.picture && !broken ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={me.picture} alt="" referrerPolicy="no-referrer" onError={() => setBroken(true)} className={`${size} rounded-full object-cover`} />
  ) : (
    <span aria-hidden className={`${size} grid place-items-center rounded-full bg-[#4A0F16] text-[13px] font-semibold text-[#FBF8F3]`}>
      {letter}
    </span>
  );
}

/** Their picture in the header, with their designs and "Log out" under it. */
export function AccountMenu({ me }: { me: Me }) {
  const t = useT();
  const base = useBase();
  const [open, setOpen] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  const item = "hover:bg-accent flex min-h-11 w-full items-center gap-2.5 px-4 text-left text-sm";
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-label={t("nav_account")} aria-expanded={open} onClick={() => setOpen((o) => !o)} className="grid size-10 place-items-center">
        <AccountFace me={me} size="size-8" />
      </button>
      {open ? (
        <div className="bg-background absolute right-0 z-50 mt-1 w-64 border shadow-lg">
          <div className="flex items-center gap-3 border-b p-4">
            <AccountFace me={me} size="size-9 flex-none" />
            <p className="min-w-0 text-sm">
              {me.name ? <span className="block truncate font-semibold">{me.name}</span> : null}
              <span className="text-muted-foreground block truncate text-[13px]">{me.email}</span>
            </p>
          </div>
          <Link href={`${base}/mine`} onClick={() => setOpen(false)} className={item}>
            <FolderHeart className="size-4" aria-hidden /> {t("nav_mine")}
          </Link>
          <button
            type="button"
            disabled={busy}
            className={item}
            onClick={async () => {
              setBusy(true);
              if ((await post("logout", {})).ok) location.assign(`${base}/login?out=1`);
              else setBusy(false);
            }}
          >
            <LogOut className="size-4" aria-hidden /> {t("nav_logout")}
          </button>
        </div>
      ) : null}
    </div>
  );
}

/** At the foot of "My designs". */
export function DeleteAccount({ email }: { email: string }) {
  const [busy, setBusy] = React.useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      className="underline underline-offset-4"
      onClick={async () => {
        if (!confirm(`Delete the account for ${email}? We forget your name, email and picture. Your invitations stay, and this device can still edit them.`)) return;
        setBusy(true);
        if ((await post("delete", {})).ok) location.reload();
        else setBusy(false);
      }}
    >
      Delete my account
    </button>
  );
}
