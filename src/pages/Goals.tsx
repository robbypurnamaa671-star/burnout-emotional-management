import { useState } from 'react';
import { MoreHorizontal, Plus, ShieldCheck, Target, X } from 'lucide-react';
import { useStore } from '@/state/store';
import { Page } from '@/components/layout';
import { Button, Card, Chip, Confirm, Empty, SectionTitle, Sheet, cx, inputClass } from '@/components/ui';
import { WeekDots } from '@/components/charts';
import { BOUNDARY_SUGGESTIONS, GOAL_PRESETS } from '@/content';
import { dayKey } from '@/lib/date';
import { goalHistory, goalWeek } from '@/lib/insights';
import type { Goal } from '@/types';

function progressText(done: number, target: number) {
  if (done === 0) return `Aiming for ${target} ${target === 1 ? 'day' : 'days'} this week`;
  if (done >= target) return `${done} ${done === 1 ? 'day' : 'days'} this week. That\u2019s what you hoped for.`;
  return `${done} of ${target} days this week`;
}

function GoalCard({ goal, onMore }: { goal: Goal; onMore: () => void }) {
  const { toggleGoalDay } = useStore();
  const today = dayKey();
  const w = goalWeek(goal, today);
  const hist = goalHistory(goal, today);
  const doneToday = goal.done.includes(today);
  return (
    <Card>
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{goal.title}</p>
          <p className={cx('text-sm', w.met ? 'text-primary' : 'text-muted')}>{progressText(w.done, w.target)}</p>
        </div>
        <button type="button" aria-label={`Options for ${goal.title}`} onClick={onMore} className="-mr-2 -mt-1 grid size-10 place-items-center rounded-full text-muted active:bg-surface-2">
          <MoreHorizontal className="size-5" />
        </button>
      </div>
      <div className="mt-3">
        <WeekDots days={w.days} done={goal.done} today={today} onToggle={(d) => toggleGoalDay(goal.id, d)} />
      </div>
      <div className="mt-3 flex items-center justify-between gap-3">
        <Button size="sm" variant={doneToday ? 'soft' : 'primary'} onClick={() => toggleGoalDay(goal.id, today)}>
          {doneToday ? 'Done today' : 'I did this today'}
        </Button>
        <div className="flex items-end gap-1" aria-label={`Last four weeks: ${hist.map((h) => h.done).join(', ')} days`}>
          {hist.map((h) => (
            <span key={h.weekStart} className="w-2.5 rounded-full bg-primary/60" style={{ height: `${6 + (Math.min(7, h.done) / 7) * 22}px`, opacity: h.done ? 1 : 0.25 }} />
          ))}
        </div>
      </div>
    </Card>
  );
}

export default function Goals() {
  const { data, addGoal, updateGoal, deleteGoal, addBoundary, deleteBoundary, notify } = useStore();
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [days, setDays] = useState(3);
  const [more, setMore] = useState<Goal | null>(null);
  const [editDays, setEditDays] = useState<Goal | null>(null);
  const [confirmDel, setConfirmDel] = useState<Goal | null>(null);
  const [addingB, setAddingB] = useState(false);
  const [bText, setBText] = useState('');

  const active = data.goals.filter((g) => !g.archived);
  const paused = data.goals.filter((g) => g.archived);
  const existingTitles = new Set(data.goals.map((g) => g.title));

  const submitGoal = () => {
    if (!title.trim()) return;
    addGoal(title, days);
    setTitle('');
    setDays(3);
    setAdding(false);
    notify('Goal added');
  };

  return (
    <Page title="My goals" settings>
      <p className="text-[0.95rem] text-muted">Small, kind goals. Missing a day is completely fine; progress here is for noticing, never for judging.</p>

      <SectionTitle
        action={
          <button type="button" onClick={() => setAdding(true)} className="flex items-center gap-1 text-sm font-semibold text-primary">
            <Plus className="size-4" /> Add
          </button>
        }
      >
        Recovery goals
      </SectionTitle>
      {active.length ? (
        <div className="space-y-3">
          {active.map((g) => (
            <GoalCard key={g.id} goal={g} onMore={() => setMore(g)} />
          ))}
        </div>
      ) : (
        <Empty
          icon={<Target className="size-6" />}
          title="Start with one small goal"
          body="Something realistic, like taking a proper lunch break a few days a week."
          action={<Button onClick={() => setAdding(true)}>Choose a goal</Button>}
        />
      )}

      {paused.length > 0 && (
        <>
          <SectionTitle>Paused</SectionTitle>
          <Card className="p-2">
            <ul>
              {paused.map((g) => (
                <li key={g.id} className="flex min-h-12 items-center gap-2 px-2">
                  <span className="flex-1 text-muted">{g.title}</span>
                  <Button size="sm" variant="ghost" onClick={() => updateGoal(g.id, { archived: false })}>
                    Resume
                  </Button>
                </li>
              ))}
            </ul>
          </Card>
        </>
      )}

      <SectionTitle
        action={
          <button type="button" onClick={() => setAddingB(true)} className="flex items-center gap-1 text-sm font-semibold text-primary">
            <Plus className="size-4" /> Add
          </button>
        }
      >
        My boundaries
      </SectionTitle>
      {data.boundaries.length ? (
        <Card className="p-2">
          <ul>
            {data.boundaries.map((b) => (
              <li key={b.id} className="flex items-start gap-3 px-2 py-2.5">
                <ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" />
                <span className="flex-1">{b.text}</span>
                <button type="button" aria-label="Remove boundary" onClick={() => deleteBoundary(b.id)} className="-my-1.5 grid size-9 place-items-center rounded-full text-muted active:bg-surface-2">
                  <X className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        </Card>
      ) : (
        <Card>
          <p className="text-sm text-muted">Boundaries are simple promises to yourself that protect your time and energy. Write a few here as a reminder.</p>
          <Button size="sm" variant="soft" className="mt-3" onClick={() => setAddingB(true)}>
            Add a boundary
          </Button>
        </Card>
      )}

      {/* Add goal */}
      <Sheet open={adding} onClose={() => setAdding(false)} title="Add a goal">
        <p className="mb-2 text-sm font-semibold">Ideas</p>
        <div className="flex flex-wrap gap-2">
          {GOAL_PRESETS.filter((p) => !existingTitles.has(p.title)).map((p) => (
            <Chip
              key={p.title}
              active={title === p.title}
              onClick={() => {
                setTitle(p.title);
                setDays(p.daysPerWeek);
              }}
            >
              {p.title}
            </Chip>
          ))}
        </div>
        <label className="mt-5 block">
          <span className="mb-1.5 block text-sm font-semibold">Or write your own</span>
          <input className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} placeholder="e.g. Read for fun before bed" />
        </label>
        <p className="mb-2 mt-5 text-sm font-semibold">How many days a week feels realistic?</p>
        <div className="grid grid-cols-7 gap-1.5">
          {[1, 2, 3, 4, 5, 6, 7].map((n) => (
            <Chip key={n} active={days === n} onClick={() => setDays(n)} className="justify-center px-0">
              {n}
            </Chip>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted">Start lower than you think. You can always change it.</p>
        <Button size="lg" className="mt-5 w-full" disabled={!title.trim()} onClick={submitGoal}>
          Add goal
        </Button>
      </Sheet>

      {/* Goal options */}
      <Sheet open={!!more} onClose={() => setMore(null)} title={more?.title ?? ''}>
        {more && (
          <div className="space-y-2">
            <Button
              variant="outline"
              className="w-full"
              onClick={() => {
                setEditDays(more);
                setMore(null);
              }}
            >
              Change days per week ({more.daysPerWeek})
            </Button>
            <Button
              variant="outline"
              className="w-full"
              onClick={() => {
                updateGoal(more.id, { archived: true });
                notify('Goal paused. Resume it any time.');
                setMore(null);
              }}
            >
              Pause this goal
            </Button>
            <Button
              variant="danger"
              className="w-full"
              onClick={() => {
                setConfirmDel(more);
                setMore(null);
              }}
            >
              Delete
            </Button>
          </div>
        )}
      </Sheet>

      <Sheet open={!!editDays} onClose={() => setEditDays(null)} title="Days per week">
        {editDays && (
          <div className="grid grid-cols-7 gap-1.5">
            {[1, 2, 3, 4, 5, 6, 7].map((n) => (
              <Chip
                key={n}
                active={editDays.daysPerWeek === n}
                onClick={() => {
                  updateGoal(editDays.id, { daysPerWeek: n });
                  setEditDays(null);
                }}
                className="justify-center px-0"
              >
                {n}
              </Chip>
            ))}
          </div>
        )}
      </Sheet>

      <Confirm
        open={!!confirmDel}
        onClose={() => setConfirmDel(null)}
        title="Delete this goal?"
        body="Its history will be removed too. If you just need a break from it, pausing keeps the history."
        confirmLabel="Delete"
        onConfirm={() => confirmDel && deleteGoal(confirmDel.id)}
      />

      {/* Add boundary */}
      <Sheet open={addingB} onClose={() => setAddingB(false)} title="Add a boundary">
        <div className="space-y-2">
          {BOUNDARY_SUGGESTIONS.filter((s) => !data.boundaries.some((b) => b.text === s)).map((s) => (
            <button key={s} type="button" onClick={() => setBText(s)} className={cx('card press w-full p-3 text-left text-[0.92rem]', bText === s && 'border-primary bg-primary-soft')}>
              {s}
            </button>
          ))}
        </div>
        <label className="mt-4 block">
          <span className="mb-1.5 block text-sm font-semibold">Or in your own words</span>
          <textarea rows={2} className={inputClass} value={bText} maxLength={200} onChange={(e) => setBText(e.target.value)} placeholder="I will…" />
        </label>
        <Button
          size="lg"
          className="mt-4 w-full"
          disabled={!bText.trim()}
          onClick={() => {
            addBoundary(bText);
            setBText('');
            setAddingB(false);
          }}
        >
          Add boundary
        </Button>
      </Sheet>
    </Page>
  );
}
