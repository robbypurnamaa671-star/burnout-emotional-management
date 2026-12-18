import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useStore } from '@/state/store';
import { Page } from '@/components/layout';
import { Button, Card, SectionTitle, cx, inputClass } from '@/components/ui';
import { MoodStrip } from '@/components/charts';
import { REFLECTION_QUESTIONS } from '@/content';
import { addDays, dayKey, daysBetween, formatDay, minToLabel, weekStart, weekdayShort } from '@/lib/date';
import { weekSummary } from '@/lib/insights';

export default function Reflection() {
  const { data, saveReflection, notify } = useStore();
  const today = dayKey();
  const thisWeek = weekStart(today);
  const [ws, setWs] = useState(thisWeek);
  const saved = data.reflections.find((r) => r.weekStart === ws);
  const [answers, setAnswers] = useState<Record<string, string>>(saved?.answers ?? {});
  useEffect(() => {
    setAnswers(saved?.answers ?? {});
  }, [ws, saved]);
  const sum = weekSummary(data, ws, today);
  const days = daysBetween(ws, addDays(ws, 6));
  const dirty = JSON.stringify(answers) !== JSON.stringify(saved?.answers ?? {});
  const anyText = Object.values(answers).some((v) => v.trim());
  const past = [...data.reflections].filter((r) => r.weekStart !== ws).sort((a, b) => b.weekStart.localeCompare(a.weekStart)).slice(0, 8);

  return (
    <Page title="Weekly reflection" back>
      <div className="flex items-center gap-2">
        <button type="button" aria-label="Previous week" onClick={() => setWs(addDays(ws, -7))} className="grid size-10 place-items-center rounded-full bg-surface-2">
          <ChevronLeft className="size-5" />
        </button>
        <p className="flex-1 text-center font-semibold">
          {ws === thisWeek ? 'This week' : ws === addDays(thisWeek, -7) ? 'Last week' : 'Week of'}
          <span className="block text-sm font-normal text-muted">
            {formatDay(ws)} – {formatDay(addDays(ws, 6))}
          </span>
        </p>
        <button
          type="button"
          aria-label="Next week"
          disabled={ws >= thisWeek}
          onClick={() => setWs(addDays(ws, 7))}
          className={cx('grid size-10 place-items-center rounded-full bg-surface-2', ws >= thisWeek && 'opacity-30')}
        >
          <ChevronRight className="size-5" />
        </button>
      </div>

      <SectionTitle>Your week at a glance</SectionTitle>
      <Card>
        <MoodStrip days={days} labels={days.map(weekdayShort)} moods={days.map((d) => sum.checkIns.find((c) => c.date === d)?.mood ?? null)} />
        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          {(
            [
              ['Energy', sum.averages.energy],
              ['Stress', sum.averages.stress],
              ['Exhaustion', sum.averages.exhaustion],
            ] as const
          ).map(([l, v]) => (
            <div key={l} className="rounded-xl bg-surface-2 p-2">
              <p className="text-xs text-muted">{l}</p>
              <p className="font-bold">{v ?? '–'}</p>
            </div>
          ))}
        </div>
        <ul className="mt-4 space-y-1.5 text-[0.92rem]">
          {sum.lines.map((l) => (
            <li key={l} className="flex gap-2">
              <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" />
              {l}
            </li>
          ))}
          {sum.avgWorkMin !== null && (
            <li className="flex gap-2">
              <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" />
              On days you logged work, you worked about {minToLabel(sum.avgWorkMin)} and took {sum.breaks} {sum.breaks === 1 ? 'break' : 'breaks'} in total.
            </li>
          )}
        </ul>
      </Card>

      <SectionTitle>Reflect</SectionTitle>
      <p className="-mt-1 mb-3 text-sm text-muted">Answer any or none. There are no right answers.</p>
      <div className="space-y-4">
        {REFLECTION_QUESTIONS.map((q) => (
          <label key={q.id} className="block">
            <span className="mb-1.5 block font-semibold">{q.text}</span>
            <textarea rows={2} className={inputClass} value={answers[q.id] ?? ''} maxLength={4000} onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })} />
          </label>
        ))}
      </div>
      <Button
        size="lg"
        className="mt-5 w-full"
        disabled={!dirty || (!anyText && !saved)}
        onClick={() => {
          saveReflection(ws, Object.fromEntries(Object.entries(answers).map(([k, v]) => [k, v.trim()])));
          notify('Reflection saved');
        }}
      >
        {saved ? 'Save changes' : 'Save reflection'}
      </Button>

      {past.length > 0 && (
        <>
          <SectionTitle>Earlier reflections</SectionTitle>
          <div className="space-y-2">
            {past.map((r) => (
              <button key={r.id} type="button" onClick={() => setWs(r.weekStart)} className="card press block w-full p-3.5 text-left">
                <p className="text-sm font-semibold">Week of {formatDay(r.weekStart, { year: true })}</p>
                <p className="line-clamp-2 text-sm text-muted">{r.answers.change || r.answers.helped || r.answers.exhausting || 'Open to read'}</p>
              </button>
            ))}
          </div>
        </>
      )}
    </Page>
  );
}
