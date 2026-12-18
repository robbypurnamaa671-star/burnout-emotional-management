import { useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight, Clock, LifeBuoy } from 'lucide-react';
import { useStore } from '@/state/store';
import { Page } from '@/components/layout';
import { Chip } from '@/components/ui';
import { CATEGORY_LABEL, EXERCISES, type ExerciseCategory } from '@/content/exercises';
import { dayKey, weekStart } from '@/lib/date';

const CATS = Object.keys(CATEGORY_LABEL) as ExerciseCategory[];

export default function Recovery() {
  const { data } = useStore();
  const [cat, setCat] = useState<ExerciseCategory | 'all'>('all');
  const ws = weekStart(dayKey());
  const thisWeek = data.exerciseLogs.filter((l) => l.date >= ws).length;
  const counts = new Map<string, number>();
  for (const l of data.exerciseLogs) counts.set(l.exerciseId, (counts.get(l.exerciseId) ?? 0) + 1);
  const list = EXERCISES.filter((e) => cat === 'all' || e.category === cat);

  return (
    <Page title="Recovery" settings>
      <Link to="/toolkit" className="press flex items-center gap-3 rounded-[1.25rem] bg-primary p-4 text-on-primary">
        <LifeBuoy className="size-6 shrink-0" />
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">Feeling overwhelmed right now?</span>
          <span className="block text-sm opacity-90">Open the reset toolkit for quick ideas by time and situation.</span>
        </span>
        <ArrowRight className="size-5" />
      </Link>

      <p className="mt-4 text-sm text-muted">
        {thisWeek ? `You've taken ${thisWeek} recovery ${thisWeek === 1 ? 'moment' : 'moments'} this week.` : 'Short exercises for when things feel like too much. All work offline.'}
      </p>

      <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1">
        <Chip active={cat === 'all'} onClick={() => setCat('all')} className="shrink-0">
          All
        </Chip>
        {CATS.map((c) => (
          <Chip key={c} active={cat === c} onClick={() => setCat(c)} className="shrink-0">
            {CATEGORY_LABEL[c]}
          </Chip>
        ))}
      </div>

      <ul className="mt-3 space-y-2.5">
        {list.map((e) => (
          <li key={e.id}>
            <Link to={`/exercise/${e.id}`} className="card press flex gap-3 p-4">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-wide text-primary">{CATEGORY_LABEL[e.category]}</p>
                <p className="mt-0.5 font-semibold">{e.title}</p>
                <p className="mt-0.5 text-sm text-muted">{e.summary}</p>
                {counts.get(e.id) ? <p className="mt-1.5 text-xs text-muted">Done {counts.get(e.id)} {counts.get(e.id) === 1 ? 'time' : 'times'}</p> : null}
              </div>
              <span className="flex h-7 shrink-0 items-center gap-1 rounded-full bg-surface-2 px-2.5 text-xs font-semibold text-muted">
                <Clock className="size-3.5" />
                {e.minutes} min
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Page>
  );
}
