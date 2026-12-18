import type { AppData, CheckIn, Goal, Mood, TimeSpan, WorkDay } from '@/types';
import { addDays, daysBetween, nowTime, timeToMin, weekStart } from './date';

/**
 * Pure summaries computed from saved records. Nothing here is stored, and nothing here
 * is a diagnosis: the wording stays descriptive ("your stress was higher on...").
 */

export type Metric = 'energy' | 'stress' | 'exhaustion';

export const avg = (xs: number[]): number | null => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
export const round1 = (n: number | null) => (n === null ? null : Math.round(n * 10) / 10);

export function inRange(checkIns: CheckIn[], from: string, to: string) {
  return checkIns.filter((c) => c.date >= from && c.date <= to);
}

export function averages(checkIns: CheckIn[]) {
  return {
    energy: round1(avg(checkIns.map((c) => c.energy))),
    stress: round1(avg(checkIns.map((c) => c.stress))),
    exhaustion: round1(avg(checkIns.map((c) => c.exhaustion))),
  };
}

/** One value per day (null when there was no check-in). */
export function series(checkIns: CheckIn[], days: string[], metric: Metric): (number | null)[] {
  const byDate = new Map(checkIns.map((c) => [c.date, c]));
  return days.map((d) => byDate.get(d)?.[metric] ?? null);
}

export function factorCounts(checkIns: CheckIn[]): { factor: string; count: number }[] {
  const m = new Map<string, number>();
  for (const c of checkIns) for (const f of c.factors) m.set(f, (m.get(f) ?? 0) + 1);
  return [...m.entries()].map(([factor, count]) => ({ factor, count })).sort((a, b) => b.count - a.count || a.factor.localeCompare(b.factor));
}

/** Average stress on days a factor was chosen vs days it wasn't. Needs at least 2 of each. */
export function factorImpact(checkIns: CheckIn[], factor: string): { with: number; without: number } | null {
  const w = checkIns.filter((c) => c.factors.includes(factor)).map((c) => c.stress);
  const wo = checkIns.filter((c) => !c.factors.includes(factor)).map((c) => c.stress);
  if (w.length < 2 || wo.length < 2) return null;
  return { with: round1(avg(w))!, without: round1(avg(wo))! };
}

export function moodCounts(checkIns: CheckIn[]): Record<Mood, number> {
  const out: Record<Mood, number> = { calm: 0, okay: 0, low: 0, tense: 0, drained: 0 };
  for (const c of checkIns) out[c.mood]++;
  return out;
}

/** Compare the latest window with the one before it. */
export function trend(checkIns: CheckIn[], metric: Metric, days: number, today: string): 'up' | 'down' | 'steady' | null {
  const cur = avg(inRange(checkIns, addDays(today, -(days - 1)), today).map((c) => c[metric]));
  const prev = avg(inRange(checkIns, addDays(today, -(2 * days - 1)), addDays(today, -days)).map((c) => c[metric]));
  if (cur === null || prev === null) return null;
  if (cur - prev >= 0.5) return 'up';
  if (prev - cur >= 0.5) return 'down';
  return 'steady';
}

/* ---------- work & breaks ---------- */

export function spanMinutes(spans: TimeSpan[], isToday: boolean, now = nowTime()): number {
  let total = 0;
  for (const s of spans) {
    const end = s.end ?? (isToday ? now : null);
    if (!end) continue;
    const d = timeToMin(end) - timeToMin(s.start);
    if (d > 0) total += d;
  }
  return total;
}

export function workSummary(day: WorkDay | undefined, today: string, now = nowTime()) {
  if (!day) return { workMin: 0, breakMin: 0, breaks: 0, working: false, onBreak: false, lastEnd: null as string | null };
  const isToday = day.date === today;
  const ends = day.work.map((w) => w.end).filter((x): x is string => !!x).sort();
  return {
    workMin: spanMinutes(day.work, isToday, now),
    breakMin: spanMinutes(day.breaks, isToday, now),
    breaks: day.breaks.length,
    working: isToday && day.work.some((w) => w.end === null),
    onBreak: isToday && day.breaks.some((b) => b.end === null),
    lastEnd: ends.at(-1) ?? null,
  };
}

/* ---------- goals ---------- */

export function goalWeek(goal: Goal, today: string) {
  const from = weekStart(today);
  const days = daysBetween(from, addDays(from, 6));
  const done = goal.done.filter((d) => d >= from && d <= addDays(from, 6)).length;
  return { days, done, target: goal.daysPerWeek, met: done >= goal.daysPerWeek };
}

/** Last 4 weeks, oldest first: how many days each week the goal was done. */
export function goalHistory(goal: Goal, today: string, weeks = 4) {
  const ws = weekStart(today);
  const out: { weekStart: string; done: number }[] = [];
  for (let i = weeks - 1; i >= 0; i--) {
    const s = addDays(ws, -7 * i);
    const e = addDays(s, 6);
    out.push({ weekStart: s, done: goal.done.filter((d) => d >= s && d <= e).length });
  }
  return out;
}

/* ---------- weekly summary ---------- */

export interface WeekSummary {
  from: string;
  to: string;
  checkIns: CheckIn[];
  averages: ReturnType<typeof averages>;
  topFactors: { factor: string; count: number }[];
  moods: Record<Mood, number>;
  exercises: number;
  journalEntries: number;
  workDaysLogged: number;
  avgWorkMin: number | null;
  breaks: number;
  lateDays: number;
  lines: string[];
}

export function weekSummary(data: AppData, ws: string, today: string): WeekSummary {
  const to = addDays(ws, 6);
  const cis = inRange(data.checkIns, ws, to);
  const a = averages(cis);
  const top = factorCounts(cis).slice(0, 3);
  const exercises = data.exerciseLogs.filter((l) => l.date >= ws && l.date <= to).length;
  const journalEntries = data.journal.filter((j) => j.date >= ws && j.date <= to).length;
  const days = data.workDays.filter((w) => w.date >= ws && w.date <= to && w.work.length);
  const works = days.map((d) => workSummary(d, today));
  const stop = timeToMin(data.prefs.stopTime);
  const lateDays = works.filter((w) => w.lastEnd && timeToMin(w.lastEnd) > stop + 15).length;
  const breaks = works.reduce((s, w) => s + w.breaks, 0);

  const lines: string[] = [];
  if (!cis.length) lines.push('No check-ins this week yet. Even one or two give you something to look back on.');
  else {
    lines.push(`You checked in on ${cis.length} ${cis.length === 1 ? 'day' : 'days'}.`);
    const moods = moodCounts(cis);
    const common = (Object.entries(moods) as [Mood, number][]).sort((x, y) => y[1] - x[1])[0];
    if (common[1] > 1) lines.push(`The mood you picked most often was "${common[0]}".`);
    if (top[0]) lines.push(`"${top[0].factor}" came up most as a source of stress.`);
    if (a.exhaustion !== null && a.exhaustion >= 3.5)
      lines.push('Exhaustion was high for much of the week. Some extra rest, and less on your plate, may help.');
    else if (a.energy !== null && a.energy >= 3.5) lines.push('Your energy was fairly steady this week.');
  }
  if (exercises) lines.push(`You took ${exercises} recovery ${exercises === 1 ? 'moment' : 'moments'} for yourself.`);
  if (lateDays) lines.push(`Work ran past your stopping time on ${lateDays} ${lateDays === 1 ? 'day' : 'days'}.`);

  return {
    from: ws,
    to,
    checkIns: cis,
    averages: a,
    topFactors: top,
    moods: moodCounts(cis),
    exercises,
    journalEntries,
    workDaysLogged: days.length,
    avgWorkMin: works.length ? Math.round(avg(works.map((w) => w.workMin))!) : null,
    breaks,
    lateDays,
    lines,
  };
}

/**
 * A gentle, non-diagnostic heads-up when recent check-ins show heavy strain.
 * Returns 'support' when several of the last 7 check-ins were very heavy.
 */
export function strainLevel(checkIns: CheckIn[], today: string): 'none' | 'notice' | 'support' {
  const recent = inRange(checkIns, addDays(today, -6), today);
  if (recent.length < 3) return 'none';
  const heavy = recent.filter((c) => c.exhaustion >= 4 || (c.stress >= 4 && c.energy <= 2)).length;
  const veryHeavy = recent.filter((c) => c.exhaustion === 5 && (c.mood === 'drained' || c.mood === 'low')).length;
  if (veryHeavy >= 3) return 'support';
  if (heavy >= 3) return 'notice';
  return 'none';
}
