import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { CalendarPlus, ChevronRight, History as HistoryIcon } from 'lucide-react';
import { useStore } from '@/state/store';
import { Page } from '@/components/layout';
import { Button, Empty, Field, MoodFace, Sheet, inputClass } from '@/components/ui';
import { MOOD_INFO } from '@/content';
import { addDays, dayKey, parseDay, relativeDay } from '@/lib/date';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export default function History() {
  const { data } = useStore();
  const navigate = useNavigate();
  const [pick, setPick] = useState(false);
  const [date, setDate] = useState(addDays(dayKey(), -1));
  const list = [...data.checkIns].sort((a, b) => b.date.localeCompare(a.date));
  const groups = new Map<string, typeof list>();
  for (const c of list) {
    const d = parseDay(c.date);
    const k = `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
    groups.set(k, [...(groups.get(k) ?? []), c]);
  }

  return (
    <Page
      title="Check-in history"
      back
      action={
        <button type="button" aria-label="Add a check-in for another day" onClick={() => setPick(true)} className="grid size-11 place-items-center rounded-full text-muted active:bg-surface-2">
          <CalendarPlus className="size-5" />
        </button>
      }
    >
      {list.length === 0 ? (
        <Empty icon={<HistoryIcon className="size-6" />} title="No check-ins yet" body="Your check-ins will be listed here, newest first." />
      ) : (
        [...groups.entries()].map(([month, items]) => (
          <section key={month} className="mb-5">
            <h2 className="mb-2 text-sm font-semibold text-muted">{month}</h2>
            <div className="card divide-y divide-border">
              {items.map((c) => (
                <Link key={c.id} to={`/check-in?date=${c.date}`} className="lazy-row flex items-center gap-3 p-3.5 active:bg-surface-2">
                  <MoodFace mood={c.mood} className="size-9 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">
                      {relativeDay(c.date)} <span className="font-normal text-muted">· {MOOD_INFO[c.mood].label}</span>
                    </p>
                    <p className="text-xs text-muted">
                      Energy {c.energy} · Stress {c.stress} · Exhaustion {c.exhaustion}
                      {c.factors.length ? ` · ${c.factors.slice(0, 2).join(', ')}${c.factors.length > 2 ? '…' : ''}` : ''}
                    </p>
                    {c.note && <p className="mt-0.5 line-clamp-1 text-sm">{c.note}</p>}
                  </div>
                  <ChevronRight className="size-4 shrink-0 text-muted" />
                </Link>
              ))}
            </div>
          </section>
        ))
      )}

      <Sheet open={pick} onClose={() => setPick(false)} title="Check in for another day">
        <Field label="Day" hint="Missed a day? That's completely fine. Add it only if you want to.">
          <input type="date" className={inputClass} value={date} max={dayKey()} min={addDays(dayKey(), -60)} onChange={(e) => e.target.value && setDate(e.target.value)} />
        </Field>
        <Button className="mt-4 w-full" onClick={() => navigate(`/check-in?date=${date}`)}>
          Continue
        </Button>
      </Sheet>
    </Page>
  );
}
