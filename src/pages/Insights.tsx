import { useState } from 'react';
import { Link } from 'react-router';
import { ArrowDownRight, ArrowRight, ArrowUpRight, ChartSpline, Minus, NotebookPen } from 'lucide-react';
import { useStore } from '@/state/store';
import { Page } from '@/components/layout';
import { Card, Empty, MoodFace, SectionTitle, Segmented, cx } from '@/components/ui';
import { Bars, LineChart, MoodStrip } from '@/components/charts';
import { MOOD_INFO } from '@/content';
import { MOODS } from '@/lib/storage';
import { dayKey, lastNDays, parseDay, relativeDay, weekdayShort } from '@/lib/date';
import { averages, factorCounts, factorImpact, inRange, moodCounts, series, trend, type Metric } from '@/lib/insights';

const METRICS: { key: Metric; label: string; color: string; goodWhenUp: boolean }[] = [
  { key: 'energy', label: 'Energy', color: 'var(--primary)', goodWhenUp: true },
  { key: 'stress', label: 'Stress', color: 'var(--sand)', goodWhenUp: false },
  { key: 'exhaustion', label: 'Exhaustion', color: 'var(--lav)', goodWhenUp: false },
];

export default function Insights() {
  const { data } = useStore();
  const [range, setRange] = useState<'week' | 'month'>('week');
  const today = dayKey();
  const n = range === 'week' ? 7 : 30;
  const days = lastNDays(n, today);
  const cis = inRange(data.checkIns, days[0], today);
  const avgs = averages(cis);
  const factors = factorCounts(cis).slice(0, 6);
  const notes = [...data.checkIns].filter((c) => c.note).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
  const labels = days.map((d) => (range === 'week' ? weekdayShort(d) : String(parseDay(d).getDate())));
  const period = range === 'week' ? 'the week before' : 'the 30 days before';

  return (
    <Page title="Insights" settings>
      <Segmented
        label="Range"
        value={range}
        onChange={setRange}
        options={[
          { value: 'week', label: 'Last 7 days' },
          { value: 'month', label: 'Last 30 days' },
        ]}
      />

      {data.checkIns.length === 0 ? (
        <div className="mt-6">
          <Empty
            icon={<ChartSpline className="size-6" />}
            title="Your patterns will appear here"
            body="After a few check-ins you'll see how your energy, stress and exhaustion change over time."
            action={
              <Link to="/check-in" className="inline-flex h-11 items-center rounded-full bg-primary px-5 font-semibold text-on-primary">
                Check in now
              </Link>
            }
          />
        </div>
      ) : (
        <>
          <div className="mt-4 grid grid-cols-3 gap-2">
            {METRICS.map((m) => {
              const t = trend(data.checkIns, m.key, n, today);
              const v = avgs[m.key];
              const better = t === 'steady' || t === null ? null : (t === 'up') === m.goodWhenUp;
              const Icon = t === 'up' ? ArrowUpRight : t === 'down' ? ArrowDownRight : Minus;
              return (
                <div key={m.key} className="card p-3">
                  <p className="text-xs text-muted">{m.label}</p>
                  <p className="text-xl font-bold">
                    {v ?? '–'}
                    <span className="text-xs font-medium text-muted"> /5</span>
                  </p>
                  {t && (
                    <p className={cx('mt-0.5 flex items-center gap-0.5 text-[0.7rem] font-medium', better === null ? 'text-muted' : better ? 'text-primary' : 'text-sand')}>
                      <Icon className="size-3.5" />
                      {t === 'steady' ? 'Steady' : t === 'up' ? 'Higher' : 'Lower'}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-muted">
            Averages of {cis.length} {cis.length === 1 ? 'check-in' : 'check-ins'}; arrows compare with {period}.
          </p>

          <SectionTitle>Mood</SectionTitle>
          <Card>
            {range === 'week' ? (
              <MoodStrip days={days} labels={labels} moods={days.map((d) => cis.find((c) => c.date === d)?.mood ?? null)} />
            ) : (
              <div className="grid grid-cols-5 gap-1 text-center">
                {(() => {
                  const mc = moodCounts(cis);
                  return MOODS.map((m) => (
                    <div key={m} className="flex flex-col items-center gap-1">
                      <MoodFace mood={m} className="size-9" />
                      <span className="text-lg font-bold">{mc[m]}</span>
                      <span className="text-[0.7rem] text-muted">{MOOD_INFO[m].label}</span>
                    </div>
                  ));
                })()}
              </div>
            )}
          </Card>

          <SectionTitle>Energy, stress &amp; exhaustion</SectionTitle>
          <Card>
            <LineChart labels={labels} labelEvery={range === 'week' ? 1 : 5} series={METRICS.map((m) => ({ label: m.label, color: m.color, values: series(cis, days, m.key) }))} />
            {cis.length < 3 && <p className="mt-2 text-xs text-muted">Lines become more meaningful after a few more check-ins.</p>}
          </Card>

          <SectionTitle>Most common stress factors</SectionTitle>
          <Card>
            {factors.length ? (
              <>
                <Bars
                  items={factors.map((f) => ({
                    label: f.factor,
                    value: f.count,
                    note: `${f.count} ${f.count === 1 ? 'day' : 'days'}`,
                  }))}
                />
                {(() => {
                  const top = factors[0];
                  const imp = top && factorImpact(cis, top.factor);
                  if (!imp || imp.with - imp.without < 0.5) return null;
                  return (
                    <p className="mt-4 rounded-xl bg-surface-2 p-3 text-sm">
                      On days you chose <b>{top.factor}</b>, your stress averaged {imp.with} compared with {imp.without} on other days.
                    </p>
                  );
                })()}
              </>
            ) : (
              <p className="text-sm text-muted">No factors selected in this period.</p>
            )}
          </Card>

          <Link to="/reflection" className="card press mt-4 flex items-center gap-3 p-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-lav-soft text-lav">
              <NotebookPen className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">Weekly reflection</span>
              <span className="block text-sm text-muted">A short summary of your week and five gentle questions.</span>
            </span>
            <ArrowRight className="size-5 text-muted" />
          </Link>

          <SectionTitle action={<Link to="/history" className="text-sm font-semibold text-primary">All check-ins</Link>}>From your check-ins</SectionTitle>
          {notes.length ? (
            <div className="space-y-2">
              {notes.map((c) => (
                <Card key={c.id} className="flex gap-3 p-3.5">
                  <MoodFace mood={c.mood} className="size-8 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs text-muted">{relativeDay(c.date)}</p>
                    <p className="line-clamp-3 text-[0.92rem]">{c.note}</p>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <p className="text-sm text-muted">Notes you add to check-ins will show up here.</p>
            </Card>
          )}

          <p className="mt-6 text-center text-xs text-muted">These summaries only describe what you recorded. They are not a diagnosis or a medical assessment.</p>
        </>
      )}
    </Page>
  );
}
