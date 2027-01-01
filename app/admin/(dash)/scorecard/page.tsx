import Link from "next/link";
import { cookies } from "next/headers";
import { ArrowDownRight, ArrowUpRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { scorecard, type Week } from "@/lib/scorecard";
import { STEP_LABEL } from "@/lib/builder/guide";
import { countingSince, TEAM_COOKIE } from "@/lib/analytics";
import { saveWeekAction, teamDeviceAction } from "@/app/admin/scorecard-actions";
import { fmtDate, rupees } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata = { title: "Scorecard" };

type SP = Promise<{ w?: string; saved?: string; device?: string }>;

const DAY = 86_400_000;
const short = (iso: string, plus = 0) => new Date(Date.parse(`${iso}T00:00:00Z`) + plus * DAY).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
const span = (w: string) => `${short(w)} – ${short(w, 6)}`;
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

type Metric = {
  key: string;
  label: string;
  question: string;
  value: (w: Week) => number | null;
  show: (w: Week) => string;
  hint: (w: Week) => string;
  money?: boolean;
  lowerIsBetter?: boolean;
};

/* The nine numbers, in the order of the funnel and then the economics. */
const METRICS: Metric[] = [
  {
    key: "visitors",
    label: "Website visitors",
    question: "How many people discover us",
    value: (w) => w.visits?.visitors ?? null,
    show: (w) => (w.visits ? w.visits.visitors.toLocaleString("en-IN") : "Not counted yet"),
    hint: (w) => (w.visits ? `${w.visits.site.toLocaleString("en-IN")} main site · ${w.visits.builder.toLocaleString("en-IN")} builder` : "Counting started with this update"),
  },
  {
    key: "starts",
    label: "Builder starts",
    question: "How many start creating",
    value: (w) => w.starts,
    show: (w) => String(w.starts),
    hint: (w) => [w.starts ? `by ${plural(w.startPeople, "device")}` : "", w.teamStarts ? `${plural(w.teamStarts, "team test")} not counted` : ""].filter(Boolean).join(" · ") || "Drafts opened in the builder",
  },
  {
    key: "completed",
    label: "Completed drafts",
    question: "How many finish creating",
    value: (w) => w.completed,
    show: (w) => String(w.completed),
    hint: () => "Their own names and date are in",
  },
  {
    key: "checkout",
    label: "Checkout starts",
    question: "How many intend to purchase",
    value: (w) => w.checkout.total,
    show: (w) => String(w.checkout.total),
    hint: (w) => `${w.checkout.builder} opened publish · ${plural(w.checkout.studio, "Studio enquiry", "Studio enquiries")}`,
  },
  {
    key: "paid",
    label: "Paid orders",
    question: "How many actually purchase",
    value: (w) => w.paid.total,
    show: (w) => String(w.paid.total),
    hint: (w) => `${w.paid.builder} builder · ${w.paid.studio} Studio or Signature booked`,
  },
  {
    key: "aov",
    label: "Average order value",
    question: "How much each wedding generates",
    value: (w) => w.aov,
    show: (w) => (w.aov != null ? rupees(w.aov) : "No orders"),
    hint: (w) => (w.revenue ? `${rupees(w.revenue)} taken in total` : "Revenue ÷ paid orders"),
    money: true,
  },
  {
    key: "cac",
    label: "Customer acquisition cost",
    question: "How much we spend to acquire a buyer",
    value: (w) => w.cac,
    show: (w) => (w.cac != null ? rupees(w.cac) : w.spend == null ? "Add ad spend" : w.paid.total ? "" : "No buyers yet"),
    hint: (w) => (w.spend != null ? `${rupees(w.spend)} spent on ads` : "Ad spend ÷ paid orders"),
    money: true,
    lowerIsBetter: true,
  },
  {
    key: "hours",
    label: "Fulfilment hours",
    question: "How much team time each order requires",
    value: (w) => w.hoursPerOrder,
    show: (w) => (w.hoursPerOrder != null ? `${w.hoursPerOrder} h` : w.hours == null ? "Add hours" : "No orders"),
    hint: (w) => (w.hours != null ? `${w.hours} h on orders in total` : "Team hours ÷ paid orders"),
    lowerIsBetter: true,
  },
  {
    key: "referrals",
    label: "Referral orders",
    question: "How many buyers come through recommendations",
    value: (w) => w.referrals.total,
    show: (w) => String(w.referrals.total),
    hint: (w) => `${w.referrals.tracked} traced to an invitation · ${w.referrals.added} added by you`,
  },
];

function Delta({ m, w, prev }: { m: Metric; w: Week; prev?: Week }) {
  const a = m.value(w);
  const b = prev ? m.value(prev) : null;
  if (a == null || b == null) return <p className="text-muted-foreground mt-2 text-xs">No week before to compare</p>;
  const diff = a - b;
  const vs = `vs ${span(prev!.week)}`;
  if (diff === 0) return <p className="text-muted-foreground mt-2 text-xs">Same as {span(prev!.week)}</p>;
  const good = m.lowerIsBetter ? diff < 0 : diff > 0;
  const amount = m.money ? rupees(Math.abs(diff)) : Number.isInteger(diff) ? Math.abs(diff).toLocaleString("en-IN") : Math.abs(Math.round(diff * 10) / 10);
  return (
    <p className={cn("mt-2 flex items-center gap-1 text-xs font-medium", good ? "text-[#2F4A2E]" : "text-destructive")}>
      {diff > 0 ? <ArrowUpRight className="size-3.5" aria-hidden /> : <ArrowDownRight className="size-3.5" aria-hidden />}
      <span>
        {diff > 0 ? "Up" : "Down"} {amount} <span className="text-muted-foreground font-normal">{vs}</span>
      </span>
    </p>
  );
}

/* Eight weeks as small bars, oldest first; the week being read is the dark one. */
function Spark({ m, weeks, selected }: { m: Metric; weeks: Week[]; selected: string }) {
  const vals = weeks.map((w) => m.value(w));
  const max = Math.max(1, ...vals.map((v) => v ?? 0));
  const bw = 10;
  const gap = 4;
  const h = 32;
  return (
    <svg viewBox={`0 0 ${weeks.length * (bw + gap) - gap} ${h}`} width={weeks.length * (bw + gap) - gap} height={h} role="img" aria-label={`${m.label}, last ${weeks.length} weeks`} className="flex-none overflow-visible">
      {weeks.map((w, i) => {
        const v = vals[i];
        const bh = v == null ? 0 : Math.max(2, Math.round((v / max) * h));
        return (
          <g key={w.week}>
            <title>{`${span(w.week)}${w.current ? " (so far)" : ""}: ${v == null ? "not counted" : m.show(w)}`}</title>
            <rect x={i * (bw + gap)} y={0} width={bw} height={h} fill="transparent" />
            {v == null ? (
              <rect x={i * (bw + gap)} y={h - 1} width={bw} height={1} fill="var(--border)" />
            ) : (
              <rect x={i * (bw + gap)} y={h - bh} width={bw} height={bh} rx={2} fill={w.week === selected ? "var(--primary)" : "#D9C2B4"} />
            )}
          </g>
        );
      })}
    </svg>
  );
}

/* A funnel as a meter list: one bar per step, each against the first step, with the share that made it from the step before. */
function Funnel({ title, steps, note, className }: { title: string; steps: [string, number | null][]; note?: string; className?: string }) {
  const counted = steps.filter(([, v]) => v != null) as [string, number][];
  const top = Math.max(1, ...counted.map(([, v]) => v));
  return (
    <Card className={cn("gap-0 p-5", className)}>
      <h2 className="text-lg font-semibold">{title}</h2>
      {note ? <p className="text-muted-foreground mt-0.5 text-xs">{note}</p> : null}
      <ol className="mt-4 grid gap-3">
        {steps.map(([name, v], i) => {
          const before = i > 0 ? steps[i - 1][1] : null;
          // Over 100% happens when a step is counted from earlier weeks (or before visitor counting began): no rate then.
          const rate = v != null && before && v <= before ? Math.round((v / before) * 1000) / 10 : null;
          return (
            <li key={name} className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 gap-y-1 sm:grid-cols-[150px_minmax(0,1fr)_auto]">
              <span className="text-sm">{name}</span>
              <span className="text-right text-sm font-semibold tabular-nums sm:order-last">
                {v == null ? <span className="text-muted-foreground font-normal">Not counted</span> : v.toLocaleString("en-IN")}
                {i > 0 ? <span className="text-muted-foreground ml-2 inline-block w-14 text-xs font-normal">{rate != null ? `${rate}%` : "–"}</span> : <span className="ml-2 inline-block w-14" />}
              </span>
              <span className="bg-muted col-span-2 h-2 overflow-hidden rounded-full sm:col-span-1" aria-hidden>
                <span className="bg-primary block h-full rounded-full" style={{ width: v ? `${Math.max(2, (v / top) * 100)}%` : 0 }} />
              </span>
            </li>
          );
        })}
      </ol>
      <p className="text-muted-foreground mt-3 text-xs">The % is the share that reached a step from the step before it.</p>
    </Card>
  );
}

export default async function ScorecardPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const all = scorecard(8); // newest first, with one extra week for comparing
  const shown = all.slice(0, 8);
  const at = all.findIndex((w) => w.week === sp.w);
  const idx = at >= 0 && at < 8 ? at : 1; // Monday's read: the week that just ended
  const w = all[idx];
  const prev = all[idx + 1];
  const oldestFirst = [...shown].reverse();
  const teamDevice = (await cookies()).get(TEAM_COOKIE)?.value === "1";
  const since = countingSince();
  const name = (x: Week) => (x.current ? "This week" : x.week === all[1].week ? "Last week" : span(x.week));

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="heading text-4xl">Weekly scorecard</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Monday to Sunday, India time. Read it every Monday for the week that just ended. Our own visits and test drafts are left out.
          </p>
        </div>
        <Button variant="outline" asChild>
          <Link href="/admin/sites">See every draft</Link>
        </Button>
      </div>

      {sp.saved ? <Card className="px-5 py-4 text-sm">Saved the numbers for {span(w.week)}.</Card> : null}

      <nav aria-label="Week" className="bg-card flex max-w-full gap-0.5 overflow-x-auto rounded-lg border p-[3px]">
        {shown.map((x) => (
          <Link
            key={x.week}
            href={`/admin/scorecard?w=${x.week}`}
            aria-current={x.week === w.week ? "page" : undefined}
            className={cn("inline-flex h-9 flex-none items-center rounded-md px-3 text-sm font-medium whitespace-nowrap", x.week === w.week ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}
          >
            {name(x)}
          </Link>
        ))}
      </nav>

      <div>
        <h2 className="text-lg font-semibold">
          {name(w)}
          <span className="text-muted-foreground ml-2 text-sm font-normal">
            {span(w.week)}
            {w.current ? " · so far" : ""}
          </span>
        </h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {METRICS.map((m, i) => (
            <Card key={m.key} className="gap-0 p-4 sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[13px] font-medium">
                    <span className="text-muted-foreground mr-1.5 tabular-nums">{i + 1}</span>
                    {m.label}
                  </p>
                  <p className="text-muted-foreground text-xs">{m.question}</p>
                </div>
                <Spark m={m} weeks={oldestFirst} selected={w.week} />
              </div>
              <p className={cn("heading mt-3 leading-none font-semibold lining-nums", m.value(w) == null ? "text-muted-foreground text-2xl" : "text-4xl")}>{m.show(w) || "–"}</p>
              <p className="text-muted-foreground mt-1.5 text-xs">{m.hint(w)}</p>
              <Delta m={m} w={w} prev={prev} />
            </Card>
          ))}
        </div>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <Funnel
          title="Builder (The Collection)"
          note="From a visit to the builder to a paid, published invitation."
          steps={[
            ["Builder visitors", w.visits ? w.visits.builder : null],
            ["Started a design", w.starts],
            ["Names and date in", w.completed],
            ["Opened publish", w.checkout.builder],
            ["Paid", w.paid.builder],
          ]}
        />
        <Funnel
          title="Studio and Signature"
          note="From a visit to the main site to a booked wedding."
          steps={[
            ["Main site visitors", w.visits ? w.visits.site : null],
            ["Sent an enquiry", w.checkout.studio],
            ["Booked", w.paid.studio],
          ]}
        />
        {w.guided.starts ? (
          <Funnel
            className="lg:col-span-2"
            title="Six questions (the simple designs)"
            note="Drafts started this week, and how far each has got since. “Skipped” means they moved on without answering."
            steps={[
              ["Started", w.guided.starts],
              ...(["names", "date", "functions", "places", "photo", "words"] as const).map((k): [string, number] => {
                const s = w.guided.done[k];
                return [`${STEP_LABEL[k]}${s?.skipped ? ` (${s.skipped} skipped)` : ""}`, s?.reached ?? 0];
              }),
              ["Opened their invitation", w.guided.done.opened?.reached ?? 0],
              ["Saw it to the end", w.guided.done.watched?.reached ?? 0],
              ["Opened publish", w.guided.checkout],
              ["Paid", w.guided.paid],
            ]}
          />
        ) : null}
      </div>

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Card className="gap-0 p-5">
          <h2 className="text-lg font-semibold">Numbers only you know</h2>
          <p className="text-muted-foreground mt-0.5 text-xs">For {span(w.week)}. These feed acquisition cost, fulfilment hours and referral orders.</p>
          <form action={saveWeekAction} className="mt-4 grid gap-4 sm:grid-cols-3">
            <input type="hidden" name="week" value={w.week} />
            <div className="grid gap-1.5">
              <Label htmlFor="ad_spend">Spent on ads (₹)</Label>
              <Input id="ad_spend" name="ad_spend" inputMode="numeric" defaultValue={w.spend ?? ""} placeholder="0" />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="hours">Team hours on orders</Label>
              <Input id="hours" name="hours" inputMode="decimal" defaultValue={w.hours ?? ""} placeholder="0" />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="referrals">Referral orders not traced</Label>
              <Input id="referrals" name="referrals" inputMode="numeric" defaultValue={w.referrals.added || ""} placeholder="0" />
            </div>
            <div className="grid gap-1.5 sm:col-span-3">
              <Label htmlFor="note">Note for this week</Label>
              <Textarea id="note" name="note" rows={2} defaultValue={w.note} placeholder="What changed: a new reel, a price change, a busy wedding week…" />
            </div>
            <div className="sm:col-span-3">
              <Button type="submit">Save {name(w).toLowerCase() === "this week" ? "this week" : span(w.week)}</Button>
            </div>
          </form>
        </Card>
        <div className="grid content-start gap-3">
          <Card className="gap-0 p-5">
            <h2 className="text-lg font-semibold">Where visitors came from</h2>
            {w.visits && w.visits.sources.length ? (
              <ul className="mt-3 grid gap-2 text-sm">
                {w.visits.sources.map(([src, n]) => (
                  <li key={src} className="flex justify-between gap-3">
                    <span className="capitalize">{src}</span>
                    <span className="tabular-nums">{n.toLocaleString("en-IN")}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground mt-2 text-sm">{w.visits ? "No visits yet this week." : "Not counted for this week."}</p>
            )}
            <p className="text-muted-foreground mt-3 text-xs">{since ? `Visitors counted since ${fmtDate(since)}.` : "Visitor counting starts with this update."} No cookies or personal data: each visitor counts once a week.</p>
          </Card>
          <Card className="gap-2 p-5">
            <h2 className="text-lg font-semibold">This device</h2>
            {teamDevice || sp.device ? (
              <p className="flex items-center gap-2 text-sm">
                <Check className="size-4 text-[#2F4A2E]" aria-hidden /> Not counted. Your visits and test drafts stay out of the numbers.
              </p>
            ) : (
              <form action={teamDeviceAction} className="grid gap-2">
                <p className="text-muted-foreground text-sm">Open the scorecard once on each phone and laptop you use, and tap this so your own visits and drafts don&apos;t count.</p>
                <Button type="submit" variant="outline">
                  Don&apos;t count this device
                </Button>
              </form>
            )}
          </Card>
        </div>
      </div>

      <Card className="gap-0 py-0">
        <div className="border-b px-5 py-4">
          <h2 className="text-lg font-semibold">Last 8 weeks</h2>
          <p className="text-muted-foreground mt-0.5 text-xs">Oldest on the left. Tap a week above to read it in full.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="border-b">
                <th scope="col" className="bg-card sticky left-0 px-5 py-2.5 text-left font-medium">
                  Metric
                </th>
                {oldestFirst.map((x) => (
                  <th key={x.week} scope="col" className={cn("px-3 py-2.5 text-right font-medium whitespace-nowrap", x.week === w.week && "bg-muted")}>
                    <Link href={`/admin/scorecard?w=${x.week}`} className="hover:underline">
                      {x.current ? "This week" : short(x.week)}
                    </Link>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {METRICS.map((m) => (
                <tr key={m.key} className="border-b last:border-0">
                  <th scope="row" className="bg-card sticky left-0 px-5 py-2.5 text-left font-normal whitespace-nowrap">
                    {m.label}
                  </th>
                  {oldestFirst.map((x) => {
                    const v = m.value(x);
                    return (
                      <td key={x.week} className={cn("px-3 py-2.5 text-right tabular-nums whitespace-nowrap", x.week === w.week && "bg-muted", v == null && "text-muted-foreground")}>
                        {v == null ? "–" : m.money ? rupees(v) : m.key === "hours" ? `${v} h` : v.toLocaleString("en-IN")}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
