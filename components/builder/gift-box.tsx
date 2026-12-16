/* A gift box seen from above, put together from our own pictures: wrapping paper, an envelope tucked under the bow and
   a velvet ribbon. Plain markup, so it works on any page; the look and the movement are the .gb rules in globals.css. */
export type Box = { shape: "wide" | "tall" | "round"; paper: "dots" | "jasmine" | "maroon" | "plain"; ribbon: "wine" | "gold" | "rose"; letter?: boolean };

export function GiftBox({ box, className = "", children, eager = false }: { box: Box; className?: string; children?: React.ReactNode; eager?: boolean }) {
  return (
    <span className={`gb gb-${box.shape} ${className}`}>
      {children ? <span className="gb-in">{children}</span> : null}
      <span className={`gb-lid gb-${box.paper}`}>
        {box.letter ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="gb-letter" src="/media/gifts/envelope.webp" alt="" width={520} height={339} loading={eager ? "eager" : "lazy"} decoding="async" />
        ) : null}
      </span>
      <span className="gb-tie">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/media/gifts/ribbon-${box.ribbon}.webp`} alt="" width={960} height={box.ribbon === "rose" ? 960 : 720} loading={eager ? "eager" : "lazy"} decoding="async" />
      </span>
    </span>
  );
}

const W = (paper: Box["paper"], ribbon: Box["ribbon"], letter = false): Box => ({ shape: "wide", paper, ribbon, letter });
const T = (paper: Box["paper"], ribbon: Box["ribbon"], letter = false): Box => ({ shape: "tall", paper, ribbon, letter });
const R: Box = { shape: "round", paper: "plain", ribbon: "rose" };

/** The wrapping of each day, 16 December to 1 January. */
export const WRAPPING: Box[] = [
  W("dots", "wine", true), T("jasmine", "wine"), W("maroon", "gold"), R,
  T("dots", "gold", true), W("jasmine", "wine"), R, T("maroon", "gold"),
  W("maroon", "gold", true), W("jasmine", "wine", true), T("dots", "wine"), R,
  W("dots", "gold"), T("jasmine", "wine", true), R, W("maroon", "gold"),
  W("maroon", "gold", true),
];
