import { useState } from 'react';
import { Link } from 'react-router';
import { Check, ChevronRight } from 'lucide-react';
import { useStore } from '@/state/store';
import { Page } from '@/components/layout';
import { Chip, SectionTitle, cx } from '@/components/ui';
import { SITUATION_LABEL, TOOLKIT, TOOL_TIME_LABEL, type ToolSituation, type ToolTime } from '@/content';

export default function Toolkit() {
  const { logExercise, notify } = useStore();
  const [situation, setSituation] = useState<ToolSituation | 'all'>('all');
  const [doneIds, setDoneIds] = useState<string[]>([]);
  const items = TOOLKIT.filter((t) => situation === 'all' || t.situations.includes(situation));
  const times: ToolTime[] = ['1', '5', '10'];

  return (
    <Page title="Reset toolkit" back>
      <p className="text-[0.95rem] text-muted">Pick one small thing. You don&rsquo;t need to do them all, and you don&rsquo;t need to do any perfectly.</p>
      <div className="no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1">
        <Chip active={situation === 'all'} onClick={() => setSituation('all')} className="shrink-0">
          All
        </Chip>
        {(Object.keys(SITUATION_LABEL) as ToolSituation[])
          .filter((s) => s !== 'anywhere')
          .map((s) => (
            <Chip key={s} active={situation === s} onClick={() => setSituation(s)} className="shrink-0">
              {SITUATION_LABEL[s]}
            </Chip>
          ))}
      </div>

      {times.map((time) => {
        const group = items.filter((t) => t.time === time);
        if (!group.length) return null;
        return (
          <section key={time} className="mt-5">
            <SectionTitle>{TOOL_TIME_LABEL[time]}</SectionTitle>
            <ul className="space-y-2">
              {group.map((t) => {
                const done = doneIds.includes(t.id);
                const body = (
                  <>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{t.title}</span>
                      <span className="block text-sm text-muted">{t.detail}</span>
                    </span>
                    {t.exerciseId ? (
                      <span className="flex shrink-0 items-center gap-0.5 text-xs font-semibold text-primary">
                        Guide <ChevronRight className="size-4" />
                      </span>
                    ) : (
                      <span
                        className={cx(
                          'grid size-9 shrink-0 place-items-center rounded-full border-2 transition-soft',
                          done ? 'border-primary bg-primary text-on-primary' : 'border-border text-transparent',
                        )}
                      >
                        <Check className="size-4" strokeWidth={3} />
                      </span>
                    )}
                  </>
                );
                return (
                  <li key={t.id}>
                    {t.exerciseId ? (
                      <Link to={`/exercise/${t.exerciseId}`} className="card press flex items-center gap-3 p-4">
                        {body}
                      </Link>
                    ) : (
                      <button
                        type="button"
                        aria-pressed={done}
                        aria-label={`${t.title}. ${done ? 'Done' : 'Mark as done'}`}
                        onClick={() => {
                          if (done) return;
                          setDoneIds([...doneIds, t.id]);
                          logExercise(t.id, Number(t.time) * 60);
                          notify('Nice. That counts.');
                        }}
                        className="card press flex w-full items-center gap-3 p-4 text-left"
                      >
                        {body}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}

      <Link to="/support" className="mt-8 block text-center text-sm font-semibold text-primary">
        Need more than this? Ways to get support
      </Link>
    </Page>
  );
}
