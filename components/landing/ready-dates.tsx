/* "If your details reach us today": the three dates of The Studio, worked out from today in Indian time.
   The promise itself (preview within 24 hours, finished within 48) is the one on the package cards. */
const day = (plus: number) =>
  new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Kolkata" }).format(Date.now() + plus * 86_400_000).replace(",", "");

const ROWS = [
  ["Made by people, by hand", "We draw, write and check every invitation ourselves. Nothing goes out that we haven't opened on our own phones."],
  ["Changes are part of it", "2 rounds of changes after your preview with The Studio, 3 with The Signature, 5 with The Atelier. A new time or venue is free until the wedding day."],
  ["One payment, every guest", "No subscription and no price per guest. Send the link to as many people as you like."],
];

export function ReadyDates() {
  const steps = [
    ["Your details reach us", `Today, ${day(0)}`],
    ["You see the preview", `By ${day(1)}`],
    ["Ready to send", `By ${day(2)}`],
  ];
  return (
    <div className="rd" data-motion="off">
      <div>
        <p className="rd-label">Send us your details today</p>
        <ol className="rd-line">
          {steps.map(([k, v], i) => (
            <li key={k} style={{ ["--i" as string]: i }}>
              <span className="rd-k">{k}</span>
              <span className="heading rd-v">{v}</span>
            </li>
          ))}
        </ol>
        <p className="rd-note">These are the dates for The Studio. With The Signature and The Atelier, they start once we&apos;ve agreed the scope.</p>
      </div>
      <dl className="rd-facts">
        {ROWS.map(([k, v]) => (
          <div key={k}>
            <dt className="heading">{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
