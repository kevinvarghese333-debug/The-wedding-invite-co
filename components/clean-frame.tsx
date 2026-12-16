"use client";

import * as React from "react";

/* An invitation inside one of our phone frames, without the scroll bar down its side.
   Computers with a mouse draw a 15-17px bar inside every page that scrolls. Our own pages hide it themselves
   (NO_BAR in lib/builder/studio.ts). Invitations hosted elsewhere can't be changed from here, so their frame is made
   wider by exactly one bar and the parent, which must have overflow-hidden, cuts it off. Scrolling still works. */

let width: number | undefined;
function barWidth() {
  if (width === undefined) {
    const box = document.createElement("div");
    box.style.cssText = "position:absolute;top:-99px;width:60px;height:60px;overflow:scroll;scrollbar-width:auto";
    document.body.appendChild(box);
    width = box.offsetWidth - box.clientWidth;
    document.body.removeChild(box);
  }
  return width;
}

export function CleanFrame({ src, style, ref, ...rest }: React.ComponentProps<"iframe"> & { src: string }) {
  const [bar, setBar] = React.useState(0);
  React.useEffect(() => setBar(barWidth()), []);
  const elsewhere = /^https?:/.test(src);
  return <iframe ref={ref} src={src} style={elsewhere && bar ? { ...style, width: `calc(100% + ${bar}px)`, maxWidth: "none" } : style} {...rest} />;
}
