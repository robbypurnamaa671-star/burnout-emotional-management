import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { AppData, CheckIn, Goal, JournalEntry, Prefs, Priority, WeeklyReflection, WorkDay } from '@/types';
import { clearAll, defaultData, loadData, newId, saveData } from '@/lib/storage';
import { dayKey, nowTime } from '@/lib/date';
import { syncReminders } from '@/lib/reminders';

export interface Toast {
  id: number;
  text: string;
}

type CheckInInput = Omit<CheckIn, 'id' | 'createdAt' | 'updatedAt'>;
type JournalInput = Omit<JournalEntry, 'id' | 'createdAt' | 'updatedAt'> & { id?: string };

interface Store {
  data: AppData;
  toasts: Toast[];
  notify: (text: string) => void;
  recovered: boolean;
  dismissRecovered: () => void;
  setPrefs: (p: Partial<Prefs>) => void;
  saveCheckIn: (c: CheckInInput) => void;
  deleteCheckIn: (id: string) => void;
  saveJournal: (j: JournalInput) => string;
  deleteJournal: (id: string) => void;
  logExercise: (exerciseId: string, seconds: number) => void;
  addGoal: (title: string, daysPerWeek: number) => void;
  updateGoal: (id: string, patch: Partial<Pick<Goal, 'title' | 'daysPerWeek' | 'archived'>>) => void;
  toggleGoalDay: (id: string, date: string) => void;
  deleteGoal: (id: string) => void;
  addBoundary: (text: string) => void;
  deleteBoundary: (id: string) => void;
  addPriority: (text: string, important: boolean, date?: string) => void;
  updatePriority: (id: string, patch: Partial<Pick<Priority, 'text' | 'important' | 'status' | 'date'>>) => void;
  deletePriority: (id: string) => void;
  toggleWork: () => void;
  toggleBreak: () => void;
  setWorkDay: (day: WorkDay) => void;
  saveReflection: (weekStart: string, answers: Record<string, string>) => void;
  replaceAll: (data: AppData) => void;
  resetAll: () => void;
}

const Ctx = createContext<Store | null>(null);

function closeOpen(spans: WorkDay['work'], t: string) {
  return spans.map((s) => (s.end === null ? { ...s, end: t < s.start ? s.start : t } : s));
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [initial] = useState(loadData);
  const [data, setData] = useState<AppData>(initial.data);
  const [recovered, setRecovered] = useState(initial.recovered);
  const ref = useRef(data);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toastId = useRef(0);

  const notify = useCallback((text: string) => {
    const id = ++toastId.current;
    setToasts([{ id, text }]);
    window.setTimeout(() => setToasts((ts) => ts.filter((x) => x.id !== id)), 2600);
  }, []);

  /** Apply a pure update against the latest data, persist, then render. */
  const commit = useCallback(
    (fn: (d: AppData) => AppData) => {
      const next = fn(ref.current);
      if (next === ref.current) return;
      ref.current = next;
      const r = saveData(next);
      if (r === 'quota') notify('Device storage is full. Your latest change may not be saved.');
      else if (r === 'error') notify('Could not save on this device.');
      setData(next);
    },
    [notify],
  );

  // Reschedule reminders whenever their settings change.
  const remindersKey = JSON.stringify([data.prefs.reminders, data.prefs.stopTime, data.prefs.workDays]);
  useEffect(() => {
    syncReminders(ref.current.prefs);
  }, [remindersKey]);

  const store = useMemo<Store>(() => {
    const now = () => Date.now();
    const upsertWorkDay = (d: AppData, date: string, fn: (w: WorkDay) => WorkDay): AppData => {
      const existing = d.workDays.find((w) => w.date === date) ?? { date, work: [], breaks: [] };
      const next = fn(existing);
      return { ...d, workDays: [...d.workDays.filter((w) => w.date !== date), next] };
    };
    return {
      data,
      toasts,
      notify,
      recovered,
      dismissRecovered: () => setRecovered(false),
      setPrefs: (p) => commit((d) => ({ ...d, prefs: { ...d.prefs, ...p } })),

      saveCheckIn: (c) =>
        commit((d) => {
          const prev = d.checkIns.find((x) => x.date === c.date);
          const item: CheckIn = prev ? { ...prev, ...c, updatedAt: now() } : { ...c, id: newId(), createdAt: now(), updatedAt: now() };
          const checkIns = [...d.checkIns.filter((x) => x.date !== c.date), item].sort((a, b) => a.date.localeCompare(b.date));
          return { ...d, checkIns };
        }),
      deleteCheckIn: (id) => commit((d) => ({ ...d, checkIns: d.checkIns.filter((c) => c.id !== id) })),

      saveJournal: (j) => {
        const id = j.id ?? newId();
        commit((d) => {
          const prev = d.journal.find((x) => x.id === id);
          const item: JournalEntry = prev ? { ...prev, ...j, id, updatedAt: now() } : { ...j, id, createdAt: now(), updatedAt: now() };
          return { ...d, journal: [...d.journal.filter((x) => x.id !== id), item] };
        });
        return id;
      },
      deleteJournal: (id) => commit((d) => ({ ...d, journal: d.journal.filter((j) => j.id !== id) })),

      logExercise: (exerciseId, seconds) =>
        commit((d) => ({ ...d, exerciseLogs: [...d.exerciseLogs, { id: newId(), exerciseId, date: dayKey(), at: now(), seconds: Math.round(seconds) }].slice(-3000) })),

      addGoal: (title, daysPerWeek) =>
        commit((d) => ({ ...d, goals: [...d.goals, { id: newId(), title: title.trim(), daysPerWeek, done: [], archived: false, createdAt: now() }] })),
      updateGoal: (id, patch) => commit((d) => ({ ...d, goals: d.goals.map((g) => (g.id === id ? { ...g, ...patch } : g)) })),
      toggleGoalDay: (id, date) =>
        commit((d) => ({
          ...d,
          goals: d.goals.map((g) => (g.id !== id ? g : { ...g, done: g.done.includes(date) ? g.done.filter((x) => x !== date) : [...g.done, date].sort() })),
        })),
      deleteGoal: (id) => commit((d) => ({ ...d, goals: d.goals.filter((g) => g.id !== id) })),

      addBoundary: (text) => commit((d) => ({ ...d, boundaries: [...d.boundaries, { id: newId(), text: text.trim(), createdAt: now() }] })),
      deleteBoundary: (id) => commit((d) => ({ ...d, boundaries: d.boundaries.filter((b) => b.id !== id) })),

      addPriority: (text, important, date = dayKey()) =>
        commit((d) => ({ ...d, priorities: [...d.priorities, { id: newId(), date, text: text.trim(), important, status: 'todo', createdAt: now() }] })),
      updatePriority: (id, patch) => commit((d) => ({ ...d, priorities: d.priorities.map((p) => (p.id === id ? { ...p, ...patch } : p)) })),
      deletePriority: (id) => commit((d) => ({ ...d, priorities: d.priorities.filter((p) => p.id !== id) })),

      toggleWork: () =>
        commit((d) =>
          upsertWorkDay(d, dayKey(), (w) => {
            const t = nowTime();
            if (w.work.some((s) => s.end === null)) return { ...w, work: closeOpen(w.work, t), breaks: closeOpen(w.breaks, t) };
            return { ...w, work: [...w.work, { start: t, end: null }] };
          }),
        ),
      toggleBreak: () =>
        commit((d) =>
          upsertWorkDay(d, dayKey(), (w) => {
            const t = nowTime();
            if (w.breaks.some((s) => s.end === null)) return { ...w, breaks: closeOpen(w.breaks, t) };
            return { ...w, breaks: [...w.breaks, { start: t, end: null }] };
          }),
        ),
      setWorkDay: (day) => commit((d) => upsertWorkDay(d, day.date, () => day)),

      saveReflection: (weekStart, answers) =>
        commit((d) => {
          const prev = d.reflections.find((r) => r.weekStart === weekStart);
          const item: WeeklyReflection = prev
            ? { ...prev, answers, updatedAt: now() }
            : { id: newId(), weekStart, answers, createdAt: now(), updatedAt: now() };
          return { ...d, reflections: [...d.reflections.filter((r) => r.weekStart !== weekStart), item] };
        }),

      replaceAll: (next) => commit(() => next),
      resetAll: () => {
        clearAll();
        const fresh = defaultData();
        ref.current = fresh;
        setData(fresh);
      },
    };
  }, [data, toasts, notify, recovered, commit]);

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore outside provider');
  return s;
}
