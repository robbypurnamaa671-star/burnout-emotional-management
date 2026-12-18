import { useState } from 'react';
import { Check, Clock, Coffee, MoreHorizontal, Plus, Trash2, X } from 'lucide-react';
import { useStore } from '@/state/store';
import { Page } from '@/components/layout';
import { Button, Card, SectionTitle, Sheet, Toggle, cx, inputClass } from '@/components/ui';
import { addDays, dayKey, minToLabel, nowTime, relativeDay } from '@/lib/date';
import { workSummary } from '@/lib/insights';
import type { Priority, TimeSpan, WorkDay } from '@/types';

function TaskRow({ p, onMore }: { p: Priority; onMore: () => void }) {
  const { updatePriority } = useStore();
  const done = p.status === 'done';
  return (
    <li className="flex items-center gap-1">
      <button
        type="button"
        aria-pressed={done}
        onClick={() => updatePriority(p.id, { status: done ? 'todo' : 'done' })}
        className="press flex min-h-12 flex-1 items-center gap-3 rounded-xl px-2 text-left active:bg-surface-2"
      >
        <span className={cx('grid size-6 shrink-0 place-items-center rounded-full border-2', done ? 'border-primary bg-primary text-on-primary' : 'border-border')}>
          {done && <Check className="size-3.5" strokeWidth={3} />}
        </span>
        <span className={cx('flex-1', done && 'text-muted line-through')}>{p.text}</span>
      </button>
      <button type="button" aria-label={`Options for ${p.text}`} onClick={onMore} className="grid size-10 place-items-center rounded-full text-muted active:bg-surface-2">
        <MoreHorizontal className="size-5" />
      </button>
    </li>
  );
}

function SpanEditor({ label, spans, onChange, icon }: { label: string; spans: TimeSpan[]; onChange: (s: TimeSpan[]) => void; icon: React.ReactNode }) {
  return (
    <div>
      <p className="mb-2 flex items-center gap-2 text-sm font-semibold">
        {icon}
        {label}
      </p>
      {spans.length === 0 && <p className="mb-2 text-sm text-muted">None recorded.</p>}
      <ul className="space-y-2">
        {spans.map((s, i) => (
          <li key={i} className="flex items-center gap-2">
            <input
              type="time"
              aria-label={`${label} ${i + 1} start`}
              className={cx(inputClass, 'py-2')}
              value={s.start}
              onChange={(e) => e.target.value && onChange(spans.map((x, j) => (j === i ? { ...x, start: e.target.value } : x)))}
            />
            <span className="text-muted">–</span>
            <input
              type="time"
              aria-label={`${label} ${i + 1} end`}
              className={cx(inputClass, 'py-2')}
              value={s.end ?? ''}
              placeholder="now"
              onChange={(e) => onChange(spans.map((x, j) => (j === i ? { ...x, end: e.target.value || null } : x)))}
            />
            <button type="button" aria-label="Remove" onClick={() => onChange(spans.filter((_, j) => j !== i))} className="grid size-10 shrink-0 place-items-center rounded-full text-muted active:bg-surface-2">
              <X className="size-4" />
            </button>
          </li>
        ))}
      </ul>
      <button type="button" onClick={() => onChange([...spans, { start: nowTime(), end: null }])} className="mt-2 flex items-center gap-1 text-sm font-semibold text-primary">
        <Plus className="size-4" /> Add {label.toLowerCase().replace(/s$/, '')}
      </button>
    </div>
  );
}

export default function Plan() {
  const { data, addPriority, updatePriority, deletePriority, setPrefs, setWorkDay, notify } = useStore();
  const today = dayKey();
  const [text, setText] = useState('');
  const [important, setImportant] = useState(true);
  const [more, setMore] = useState<Priority | null>(null);
  const [overLimit, setOverLimit] = useState(false);
  const max = data.prefs.maxImportant;

  const todays = data.priorities.filter((p) => p.date === today).sort((a, b) => a.createdAt - b.createdAt);
  const imp = todays.filter((p) => p.important && p.status !== 'later');
  const extra = todays.filter((p) => !p.important && p.status !== 'later');
  const later = todays.filter((p) => p.status === 'later');
  const carried = data.priorities.filter((p) => p.date < today && p.date >= addDays(today, -14) && p.status !== 'done');
  const impCount = imp.length;

  const workDay: WorkDay = data.workDays.find((w) => w.date === today) ?? { date: today, work: [], breaks: [] };
  const sum = workSummary(workDay, today);

  const add = (asImportant = important) => {
    const t = text.trim();
    if (!t) return;
    if (asImportant && impCount >= max) {
      setOverLimit(true);
      return;
    }
    addPriority(t, asImportant);
    setText('');
  };

  return (
    <Page title="Today’s plan" back>
      <p className="text-[0.95rem] text-muted">Keep it small. Choose up to {max} important {max === 1 ? 'thing' : 'things'}; everything else is a bonus.</p>

      <Card className="mt-4">
        <input
          className={inputClass}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && add()}
          placeholder="Add something for today"
          maxLength={200}
          aria-label="New task"
        />
        <div className="mt-2 flex items-center justify-between gap-2">
          <div className="flex-1">
            <Toggle checked={important} onChange={setImportant} label="Important today" />
          </div>
          <Button size="sm" disabled={!text.trim()} onClick={() => add()}>
            <Plus className="size-4" /> Add
          </Button>
        </div>
      </Card>

      <SectionTitle action={<span className="text-sm text-muted">{impCount} of {max}</span>}>Important</SectionTitle>
      <Card className="p-2">
        {imp.length ? (
          <ul>
            {imp.map((p) => (
              <TaskRow key={p.id} p={p} onMore={() => setMore(p)} />
            ))}
          </ul>
        ) : (
          <p className="p-2 text-sm text-muted">Nothing yet. What is one thing that really matters today?</p>
        )}
      </Card>

      <SectionTitle>If there&rsquo;s time</SectionTitle>
      <Card className="p-2">
        {extra.length ? (
          <ul>
            {extra.map((p) => (
              <TaskRow key={p.id} p={p} onMore={() => setMore(p)} />
            ))}
          </ul>
        ) : (
          <p className="p-2 text-sm text-muted">Nice-to-haves go here. It&rsquo;s fine if they don&rsquo;t happen.</p>
        )}
      </Card>

      {later.length > 0 && (
        <>
          <SectionTitle>Can wait</SectionTitle>
          <Card className="p-2">
            <ul>
              {later.map((p) => (
                <li key={p.id} className="flex min-h-12 items-center gap-2 px-2">
                  <span className="flex-1 text-muted">{p.text}</span>
                  <Button size="sm" variant="ghost" onClick={() => updatePriority(p.id, { date: addDays(today, 1), status: 'todo' })}>
                    Tomorrow
                  </Button>
                </li>
              ))}
            </ul>
          </Card>
        </>
      )}

      {carried.length > 0 && (
        <>
          <SectionTitle>From earlier days</SectionTitle>
          <Card className="p-2">
            <p className="px-2 pb-1 pt-1 text-sm text-muted">Bring back only what still matters. Letting go of the rest is allowed.</p>
            <ul>
              {carried.map((p) => (
                <li key={p.id} className="flex min-h-12 items-center gap-1 px-2">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{p.text}</span>
                    <span className="block text-xs text-muted">{relativeDay(p.date)}</span>
                  </span>
                  <Button size="sm" variant="soft" onClick={() => updatePriority(p.id, { date: today, status: 'todo', important: false })}>
                    Today
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => deletePriority(p.id)}>
                    Let go
                  </Button>
                </li>
              ))}
            </ul>
          </Card>
        </>
      )}

      <SectionTitle>Working hours &amp; breaks</SectionTitle>
      <Card className="space-y-5">
        <div className="grid grid-cols-2 gap-2 text-center">
          <div className="rounded-xl bg-surface-2 p-3">
            <p className="text-xs text-muted">Worked</p>
            <p className="font-bold">{minToLabel(sum.workMin)}</p>
          </div>
          <div className="rounded-xl bg-surface-2 p-3">
            <p className="text-xs text-muted">Breaks</p>
            <p className="font-bold">{sum.breaks ? `${sum.breaks} · ${minToLabel(sum.breakMin)}` : 'None yet'}</p>
          </div>
        </div>
        <SpanEditor label="Work periods" icon={<Clock className="size-4 text-primary" />} spans={workDay.work} onChange={(work) => setWorkDay({ ...workDay, work })} />
        <SpanEditor label="Breaks" icon={<Coffee className="size-4 text-primary" />} spans={workDay.breaks} onChange={(breaks) => setWorkDay({ ...workDay, breaks })} />
        <label className="flex items-center justify-between gap-3 border-t border-border pt-4">
          <span>
            <span className="block font-semibold">Daily stopping time</span>
            <span className="block text-sm text-muted">A gentle line between work and the rest of your day.</span>
          </span>
          <input type="time" className={cx(inputClass, 'w-32 py-2')} value={data.prefs.stopTime} onChange={(e) => e.target.value && setPrefs({ stopTime: e.target.value })} />
        </label>
      </Card>

      <Sheet open={!!more} onClose={() => setMore(null)} title={more?.text ?? ''}>
        {more && (
          <div className="space-y-2">
            <Button
              variant="outline"
              className="w-full"
              onClick={() => {
                if (!more.important && impCount >= max) {
                  setMore(null);
                  setOverLimit(true);
                  return;
                }
                updatePriority(more.id, { important: !more.important });
                setMore(null);
              }}
            >
              {more.important ? 'Move to "If there\u2019s time"' : 'Mark as important'}
            </Button>
            <Button
              variant="outline"
              className="w-full"
              onClick={() => {
                updatePriority(more.id, { status: 'later' });
                notify('Moved to "Can wait"');
                setMore(null);
              }}
            >
              This can wait
            </Button>
            <Button
              variant="outline"
              className="w-full"
              onClick={() => {
                updatePriority(more.id, { date: addDays(today, 1), status: 'todo' });
                notify('Moved to tomorrow');
                setMore(null);
              }}
            >
              Move to tomorrow
            </Button>
            <Button
              variant="danger"
              className="w-full"
              onClick={() => {
                deletePriority(more.id);
                setMore(null);
              }}
            >
              <Trash2 className="size-4" /> Remove
            </Button>
          </div>
        )}
      </Sheet>

      <Sheet open={overLimit} onClose={() => setOverLimit(false)} title="Your important list is full">
        <p className="text-[0.95rem] text-muted">
          You&rsquo;ve already chosen {max} important {max === 1 ? 'thing' : 'things'} for today, which was your own limit. Adding more can make the day feel heavier than it needs to.
        </p>
        <div className="mt-4 space-y-2">
          {text.trim() && (
            <Button
              className="w-full"
              onClick={() => {
                addPriority(text.trim(), false);
                setText('');
                setOverLimit(false);
              }}
            >
              Add as &ldquo;if there&rsquo;s time&rdquo;
            </Button>
          )}
          <Button variant="outline" className="w-full" onClick={() => setOverLimit(false)}>
            Keep my list as it is
          </Button>
        </div>
      </Sheet>
    </Page>
  );
}
