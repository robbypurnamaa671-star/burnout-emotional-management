import type {
  AppData,
  Boundary,
  CheckIn,
  ExerciseLog,
  Goal,
  JournalEntry,
  Level,
  Mood,
  Prefs,
  Priority,
  ThemePref,
  TimeSpan,
  WeeklyReflection,
  WorkDay,
} from '@/types';
import { isDayKey, isTime } from './date';

/**
 * The only module that touches localStorage.
 * - One JSON document under KEY; the previous good copy is kept under BACKUP_KEY.
 * - On load: parse -> sanitize (fill defaults, drop unusable records) -> current schema.
 * - Corrupt data never crashes the app: the backup is tried, then defaults.
 *   Unreadable raw text is parked under CORRUPT_KEY so nothing is silently lost.
 */
export const KEY = 'bem:data';
export const BACKUP_KEY = 'bem:data:backup';
export const CORRUPT_KEY = 'bem:data:corrupt';
export const SCHEMA_VERSION = 1;
export const EXPORT_APP = 'burnout-emotional-management';

export const MOODS: readonly Mood[] = ['calm', 'okay', 'low', 'tense', 'drained'];
const THEMES: readonly ThemePref[] = ['system', 'light', 'dark'];

export function defaultPrefs(): Prefs {
  return {
    name: '',
    theme: 'system',
    textSize: 'normal',
    reduceMotion: false,
    onboarded: false,
    maxImportant: 3,
    stopTime: '18:00',
    workDays: [1, 2, 3, 4, 5],
    customFactors: [],
    reminders: {
      checkIn: { enabled: false, time: '20:00' },
      windDown: { enabled: false },
      weekly: { enabled: false, time: '18:00' },
    },
  };
}

export function defaultData(): AppData {
  return {
    schemaVersion: SCHEMA_VERSION,
    prefs: defaultPrefs(),
    checkIns: [],
    journal: [],
    exerciseLogs: [],
    goals: [],
    boundaries: [],
    priorities: [],
    workDays: [],
    reflections: [],
  };
}

/* ---------- tiny validators ---------- */
type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown, d = '', max = 20000): string => (typeof v === 'string' ? v.slice(0, max) : d);
const num = (v: unknown, d: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const bool = (v: unknown, d: boolean): boolean => (typeof v === 'boolean' ? v : d);
const strArr = (v: unknown, max = 40): string[] =>
  Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string' && x.trim() !== '').map((x) => x.slice(0, 60)))].slice(0, max) : [];
const oneOf = <T,>(v: unknown, allowed: readonly T[], d: T): T => (allowed.includes(v as T) ? (v as T) : d);
const level = (v: unknown): Level | null => (v === 1 || v === 2 || v === 3 || v === 4 || v === 5 ? v : null);
const time = (v: unknown, d: string) => (isTime(v) ? v : d);

/** Keep only well-formed records with unique ids. */
function list<T extends { id: string }>(v: unknown, parse: (o: Obj) => T | null): T[] {
  if (!Array.isArray(v)) return [];
  const seen = new Set<string>();
  const out: T[] = [];
  for (const raw of v) {
    if (!isObj(raw)) continue;
    const item = parse(raw);
    if (!item || seen.has(item.id)) continue;
    seen.add(item.id);
    out.push(item);
  }
  return out;
}

const id = (o: Obj) => (typeof o.id === 'string' && o.id ? o.id.slice(0, 64) : null);

function parseCheckIn(o: Obj): CheckIn | null {
  const i = id(o);
  const energy = level(o.energy);
  const stress = level(o.stress);
  const exhaustion = level(o.exhaustion);
  if (!i || !isDayKey(o.date) || !energy || !stress || !exhaustion) return null;
  const now = Date.now();
  return {
    id: i,
    date: o.date,
    mood: oneOf(o.mood, MOODS, 'okay'),
    energy,
    stress,
    exhaustion,
    factors: strArr(o.factors, 20),
    note: str(o.note, '', 4000),
    createdAt: num(o.createdAt, now),
    updatedAt: num(o.updatedAt, num(o.createdAt, now)),
  };
}

function parseJournal(o: Obj): JournalEntry | null {
  const i = id(o);
  if (!i || !isDayKey(o.date)) return null;
  const now = Date.now();
  return {
    id: i,
    date: o.date,
    title: str(o.title, '', 200),
    body: str(o.body),
    mood: MOODS.includes(o.mood as Mood) ? (o.mood as Mood) : null,
    triggers: strArr(o.triggers, 20),
    prompt: typeof o.prompt === 'string' ? o.prompt.slice(0, 300) : null,
    createdAt: num(o.createdAt, now),
    updatedAt: num(o.updatedAt, num(o.createdAt, now)),
  };
}

function parseLog(o: Obj): ExerciseLog | null {
  const i = id(o);
  if (!i || typeof o.exerciseId !== 'string' || !isDayKey(o.date)) return null;
  return { id: i, exerciseId: o.exerciseId, date: o.date, at: num(o.at, Date.now()), seconds: Math.max(0, num(o.seconds, 0)) };
}

function parseGoal(o: Obj): Goal | null {
  const i = id(o);
  const title = str(o.title, '', 120).trim();
  if (!i || !title) return null;
  return {
    id: i,
    title,
    daysPerWeek: Math.min(7, Math.max(1, Math.round(num(o.daysPerWeek, 3)))),
    done: [...new Set(Array.isArray(o.done) ? o.done.filter(isDayKey) : [])].sort(),
    archived: bool(o.archived, false),
    createdAt: num(o.createdAt, Date.now()),
  };
}

function parseBoundary(o: Obj): Boundary | null {
  const i = id(o);
  const text = str(o.text, '', 200).trim();
  return i && text ? { id: i, text, createdAt: num(o.createdAt, Date.now()) } : null;
}

function parsePriority(o: Obj): Priority | null {
  const i = id(o);
  const text = str(o.text, '', 200).trim();
  if (!i || !text || !isDayKey(o.date)) return null;
  return {
    id: i,
    date: o.date,
    text,
    important: bool(o.important, false),
    status: oneOf(o.status, ['todo', 'done', 'later'] as const, 'todo'),
    createdAt: num(o.createdAt, Date.now()),
  };
}

function spans(v: unknown): TimeSpan[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter(isObj)
    .filter((s) => isTime(s.start))
    .map((s) => ({ start: s.start as string, end: isTime(s.end) ? (s.end as string) : null }))
    .slice(0, 50);
}

function parseWorkDays(v: unknown): WorkDay[] {
  if (!Array.isArray(v)) return [];
  const byDate = new Map<string, WorkDay>();
  for (const o of v) {
    if (!isObj(o) || !isDayKey(o.date) || byDate.has(o.date)) continue;
    byDate.set(o.date, { date: o.date, work: spans(o.work), breaks: spans(o.breaks) });
  }
  return [...byDate.values()];
}

function parseReflection(o: Obj): WeeklyReflection | null {
  const i = id(o);
  if (!i || !isDayKey(o.weekStart)) return null;
  const answers: Record<string, string> = {};
  if (isObj(o.answers)) for (const [k, val] of Object.entries(o.answers)) if (typeof val === 'string') answers[k] = val.slice(0, 4000);
  const now = Date.now();
  return { id: i, weekStart: o.weekStart, answers, createdAt: num(o.createdAt, now), updatedAt: num(o.updatedAt, now) };
}

function parsePrefs(v: unknown): Prefs {
  const d = defaultPrefs();
  if (!isObj(v)) return d;
  const r = isObj(v.reminders) ? v.reminders : {};
  const ci = isObj(r.checkIn) ? r.checkIn : {};
  const wd = isObj(r.windDown) ? r.windDown : {};
  const wk = isObj(r.weekly) ? r.weekly : {};
  const workDays = Array.isArray(v.workDays)
    ? [...new Set(v.workDays.filter((x): x is number => Number.isInteger(x) && x >= 0 && x <= 6))].sort()
    : d.workDays;
  return {
    name: str(v.name, '', 40),
    theme: oneOf(v.theme, THEMES, d.theme),
    textSize: oneOf(v.textSize, ['normal', 'large'] as const, 'normal'),
    reduceMotion: bool(v.reduceMotion, false),
    onboarded: bool(v.onboarded, false),
    maxImportant: Math.min(7, Math.max(1, Math.round(num(v.maxImportant, d.maxImportant)))),
    stopTime: time(v.stopTime, d.stopTime),
    workDays,
    customFactors: strArr(v.customFactors, 12),
    reminders: {
      checkIn: { enabled: bool(ci.enabled, false), time: time(ci.time, d.reminders.checkIn.time) },
      windDown: { enabled: bool(wd.enabled, false) },
      weekly: { enabled: bool(wk.enabled, false), time: time(wk.time, d.reminders.weekly.time) },
    },
  };
}

/** Turn any parsed JSON into valid AppData, keeping whatever is usable. */
export function sanitize(raw: unknown): AppData {
  if (!isObj(raw)) return defaultData();
  // One check-in per day: if duplicates slipped in, keep the most recently updated.
  const checkIns = new Map<string, CheckIn>();
  for (const c of list(raw.checkIns, parseCheckIn)) {
    const prev = checkIns.get(c.date);
    if (!prev || prev.updatedAt < c.updatedAt) checkIns.set(c.date, c);
  }
  const reflections = new Map<string, WeeklyReflection>();
  for (const r of list(raw.reflections, parseReflection)) {
    const prev = reflections.get(r.weekStart);
    if (!prev || prev.updatedAt < r.updatedAt) reflections.set(r.weekStart, r);
  }
  return {
    schemaVersion: SCHEMA_VERSION,
    prefs: parsePrefs(raw.prefs),
    checkIns: [...checkIns.values()].sort((a, b) => a.date.localeCompare(b.date)),
    journal: list(raw.journal, parseJournal),
    exerciseLogs: list(raw.exerciseLogs, parseLog).slice(-3000),
    goals: list(raw.goals, parseGoal),
    boundaries: list(raw.boundaries, parseBoundary),
    priorities: list(raw.priorities, parsePriority),
    workDays: parseWorkDays(raw.workDays),
    reflections: [...reflections.values()],
  };
}

/** Upgrade older documents. Version 1 is the first; add steps here as the schema evolves. */
export function migrate(raw: Obj): Obj {
  return raw;
}

function tryParse(text: string | null): AppData | null {
  if (!text) return null;
  try {
    const raw: unknown = JSON.parse(text);
    if (!isObj(raw)) return null;
    if (num(raw.schemaVersion, 0) > SCHEMA_VERSION) return null;
    return sanitize(migrate(raw));
  } catch {
    return null;
  }
}

export interface LoadResult {
  data: AppData;
  recovered: boolean;
}

export function loadData(storage: Storage = localStorage): LoadResult {
  let main: string | null = null;
  try {
    main = storage.getItem(KEY);
  } catch {
    return { data: defaultData(), recovered: false };
  }
  if (main === null) return { data: defaultData(), recovered: false };
  const parsed = tryParse(main);
  if (parsed) return { data: parsed, recovered: false };
  // Main copy unreadable: keep the raw text aside, then fall back to the backup.
  try {
    storage.setItem(CORRUPT_KEY, main);
  } catch {
    /* ignore */
  }
  const backup = tryParse(storage.getItem(BACKUP_KEY));
  return { data: backup ?? defaultData(), recovered: true };
}

export type SaveResult = 'ok' | 'quota' | 'error';

export function saveData(data: AppData, storage: Storage = localStorage): SaveResult {
  try {
    const text = JSON.stringify(data);
    const prev = storage.getItem(KEY);
    if (prev && prev !== text && tryParse(prev)) storage.setItem(BACKUP_KEY, prev);
    storage.setItem(KEY, text);
    return 'ok';
  } catch (e) {
    const name = (e as { name?: string })?.name ?? '';
    return /quota/i.test(name) ? 'quota' : 'error';
  }
}

export function clearAll(storage: Storage = localStorage) {
  for (const k of [KEY, BACKUP_KEY, CORRUPT_KEY]) {
    try {
      storage.removeItem(k);
    } catch {
      /* ignore */
    }
  }
}

/* ---------- export / import ---------- */

export function toExport(data: AppData) {
  return { app: EXPORT_APP, exportedAt: new Date().toISOString(), ...data };
}

export type ImportResult = { ok: true; data: AppData; counts: Record<string, number> } | { ok: false; error: string };

export function parseImport(text: string): ImportResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: 'This file is not valid JSON.' };
  }
  if (!isObj(raw) || raw.app !== EXPORT_APP) return { ok: false, error: 'This file is not a Burnout Emotional Management backup.' };
  if (num(raw.schemaVersion, 0) > SCHEMA_VERSION) return { ok: false, error: 'This backup comes from a newer version of the app. Please update the app first.' };
  const data = sanitize(migrate(raw));
  data.prefs.onboarded = true;
  return {
    ok: true,
    data,
    counts: {
      'check-ins': data.checkIns.length,
      'journal entries': data.journal.length,
      goals: data.goals.length,
      'weekly reflections': data.reflections.length,
    },
  };
}

export function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
}
