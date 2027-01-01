/* The weekly founder scorecard: nine numbers per week (Monday to Sunday, India time), read every Monday.
   Counted from what the site already records; ad spend, team hours and referrals we can't see are typed in
   on the scorecard page. Server only. */
import { getDb } from "@/lib/db";
import { allSites, allSteps, draftStage, type Site } from "@/lib/builder/sites";
import type { Mark } from "@/lib/builder/guide";
import { INR_PER, isCurrency, type Currency } from "@/lib/money";
import { countingSince, lastWeeks, visitsFor, weekRange, type WeekVisits } from "@/lib/analytics";

export type Inputs = { week: string; ad_spend: number | null; hours: number | null; referrals: number | null; note: string | null };

let ready = false;
function db() {
  const d = getDb();
  if (!ready) {
    d.exec(`
      CREATE TABLE IF NOT EXISTS scorecard_inputs (
        week TEXT PRIMARY KEY,
        ad_spend INTEGER,
        hours REAL,
        referrals INTEGER,
        note TEXT,
        updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
      );
    `);
    ready = true;
  }
  return d;
}

export function getInputs(week: string): Inputs {
  return (db().prepare("SELECT week, ad_spend, hours, referrals, note FROM scorecard_inputs WHERE week = ?").get(week) as Inputs | undefined) ?? { week, ad_spend: null, hours: null, referrals: null, note: null };
}

export function saveInputs(i: Inputs) {
  db()
    .prepare(
      `INSERT INTO scorecard_inputs (week, ad_spend, hours, referrals, note, updated_at) VALUES (@week, @ad_spend, @hours, @referrals, @note, strftime('%Y-%m-%dT%H:%M:%fZ','now'))
       ON CONFLICT(week) DO UPDATE SET ad_spend = @ad_spend, hours = @hours, referrals = @referrals, note = @note, updated_at = excluded.updated_at`
    )
    .run(i);
}

type LeadRow = { id: number; created_at: string; updated_at: string; status: string; amount: number | null; package: string | null; source: string | null };

export type Week = {
  week: string;
  current: boolean; // still under way
  visits: WeekVisits | null; // null: before we started counting
  starts: number;
  startPeople: number; // different devices (IP) behind those drafts
  teamStarts: number;
  completed: number;
  /** guided drafts started this week, and how far they have got since */
  guided: { starts: number; checkout: number; paid: number; done: Partial<Record<Mark, { reached: number; skipped: number }>> };
  checkout: { builder: number; studio: number; total: number };
  paid: { builder: number; studio: number; total: number };
  revenue: number; // rupees, builder + studio
  aov: number | null;
  spend: number | null;
  cac: number | null;
  hours: number | null;
  hoursPerOrder: number | null;
  referrals: { tracked: number; added: number; total: number };
  note: string;
};

const inRange = (at: string | null | undefined, [a, b]: [string, string]) => !!at && at >= a && at < b;
const inr = (s: Site) => Math.round((s.amount ?? 0) * (INR_PER[(isCurrency(s.currency) ? s.currency : "INR") as Currency] ?? 1));
const isBuilderLead = (l: LeadRow) => l.package === "diy" || /^builder/.test(l.source || "");
const REFERRAL = /\b(invite|referral|referred|friend)\b|\/i\//i;

export function scorecard(weeks = 8): Week[] {
  const list = lastWeeks(weeks + 1); // one extra, so the oldest shown week has something to compare with
  const sites = allSites();
  const real = sites.filter((s) => !s.team);
  const steps = allSteps();
  const completedAt = new Map(real.map((s) => [s.id, s.completed_at ?? (draftStage(s) === "complete" ? s.updated_at : null)]));
  const paidSites = sites.filter((s) => s.paid_at && s.payment_method !== "free" && (s.amount ?? 0) > 0);
  const d = getDb();
  const leads = d.prepare("SELECT id, created_at, updated_at, status, amount, package, source FROM leads").all() as LeadRow[];
  const bookedAt = new Map(
    (d.prepare("SELECT lead_id, MIN(at) at FROM lead_events WHERE kind = 'status' AND text LIKE '%Booked%' GROUP BY lead_id").all() as { lead_id: number; at: string }[]).map((r) => [r.lead_id, r.at])
  );
  const booked = leads.filter((l) => l.status === "booked").map((l) => ({ ...l, at: bookedAt.get(l.id) ?? l.updated_at }));
  const since = countingSince();
  const thisWeek = list[0];

  return list.map((week) => {
    const r = weekRange(week);
    const tracked = !!since && since < r[1];
    const started = real.filter((s) => inRange(s.created_at, r));
    const starts = started.length;
    const startPeople = new Set(started.map((s) => s.ip || s.id)).size;
    const teamStarts = sites.filter((s) => s.team && inRange(s.created_at, r)).length;
    const completed = real.filter((s) => inRange(completedAt.get(s.id), r)).length;
    const g = started.filter((s) => s.guide);
    const gids = new Set(g.map((s) => s.id));
    const done: Week["guided"]["done"] = {};
    for (const x of steps) {
      if (!gids.has(x.site_id)) continue;
      const c = (done[x.mark] ??= { reached: 0, skipped: 0 });
      c.reached++;
      if (!x.answered) c.skipped++;
    }
    const guided = { starts: g.length, checkout: g.filter((s) => s.checkout_at).length, paid: g.filter((s) => s.paid_at).length, done };
    const checkoutB = real.filter((s) => inRange(s.checkout_at, r)).length;
    const checkoutS = leads.filter((l) => !isBuilderLead(l) && inRange(l.created_at, r)).length;
    const paidB = paidSites.filter((s) => inRange(s.paid_at, r));
    const paidS = booked.filter((l) => !isBuilderLead(l) && inRange(l.at, r));
    const paid = paidB.length + paidS.length;
    const revenue = paidB.reduce((n, s) => n + inr(s), 0) + paidS.reduce((n, l) => n + (l.amount ?? 0), 0);
    const inputs = getInputs(week);
    const trackedRefs = paidB.filter((s) => s.src === "invite").length + paidS.filter((l) => REFERRAL.test(l.source || "")).length;
    const added = inputs.referrals ?? 0;
    return {
      week,
      current: week === thisWeek,
      visits: tracked ? visitsFor(week) : null,
      starts,
      startPeople,
      teamStarts,
      completed,
      guided,
      checkout: { builder: checkoutB, studio: checkoutS, total: checkoutB + checkoutS },
      paid: { builder: paidB.length, studio: paidS.length, total: paid },
      revenue,
      aov: paid ? Math.round(revenue / paid) : null,
      spend: inputs.ad_spend,
      cac: inputs.ad_spend != null && paid ? Math.round(inputs.ad_spend / paid) : null,
      hours: inputs.hours,
      hoursPerOrder: inputs.hours != null && paid ? Math.round((inputs.hours / paid) * 10) / 10 : null,
      referrals: { tracked: trackedRefs, added, total: trackedRefs + added },
      note: inputs.note || "",
    };
  });
}
