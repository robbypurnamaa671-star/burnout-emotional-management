import { beforeEach, describe, expect, it } from 'vitest';
import { BACKUP_KEY, CORRUPT_KEY, KEY, defaultData, loadData, parseImport, sanitize, saveData, toExport } from '@/lib/storage';
import { addDays, daysBetween, minToLabel, weekStart } from '@/lib/date';
import { averages, factorCounts, factorImpact, goalWeek, series, spanMinutes, strainLevel, trend, weekSummary, workSummary } from '@/lib/insights';
import { filterJournal } from '@/lib/journal';
import { buildSchedule } from '@/lib/reminders';
import type { CheckIn, JournalEntry } from '@/types';

const ci = (date: string, p: Partial<CheckIn> = {}): CheckIn => ({
  id: 'c-' + date,
  date,
  mood: 'okay',
  energy: 3,
  stress: 3,
  exhaustion: 3,
  factors: [],
  note: '',
  createdAt: 1,
  updatedAt: 1,
  ...p,
});

describe('date helpers', () => {
  it('finds Monday as week start', () => {
    expect(weekStart('2026-12-18')).toBe('2026-12-14'); // Friday -> Monday
    expect(weekStart('2026-12-20')).toBe('2026-12-14'); // Sunday
    expect(weekStart('2026-12-14')).toBe('2026-12-14');
  });
  it('crosses month and year boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2024-03-01', -1)).toBe('2024-02-29');
    expect(daysBetween('2026-12-30', '2027-01-02')).toHaveLength(4);
  });
  it('formats minutes', () => {
    expect(minToLabel(45)).toBe('45 min');
    expect(minToLabel(120)).toBe('2 h');
    expect(minToLabel(135)).toBe('2 h 15 min');
  });
});

describe('storage', () => {
  beforeEach(() => localStorage.clear());

  it('starts with defaults', () => {
    const r = loadData();
    expect(r.recovered).toBe(false);
    expect(r.data).toEqual(defaultData());
  });

  it('round-trips data and keeps a backup of the previous copy', () => {
    const d = defaultData();
    d.checkIns.push(ci('2026-12-01'));
    expect(saveData(d)).toBe('ok');
    const d2 = { ...d, checkIns: [...d.checkIns, ci('2026-12-02')] };
    saveData(d2);
    expect(loadData().data.checkIns).toHaveLength(2);
    expect(JSON.parse(localStorage.getItem(BACKUP_KEY)!).checkIns).toHaveLength(1);
  });

  it('recovers from corrupted data using the backup and parks the bad copy', () => {
    const d = defaultData();
    d.prefs.name = 'Sam';
    localStorage.setItem(BACKUP_KEY, JSON.stringify(d));
    localStorage.setItem(KEY, '{not json');
    const r = loadData();
    expect(r.recovered).toBe(true);
    expect(r.data.prefs.name).toBe('Sam');
    expect(localStorage.getItem(CORRUPT_KEY)).toBe('{not json');
  });

  it('falls back to defaults when everything is unreadable', () => {
    localStorage.setItem(KEY, 'null');
    expect(loadData().data).toEqual(defaultData());
  });

  it('sanitizes bad fields and drops broken records', () => {
    const d = sanitize({
      prefs: { theme: 'neon', maxImportant: 99, stopTime: '25:00', workDays: [1, 9, 'x'], reminders: { checkIn: { enabled: 'yes' } } },
      checkIns: [ci('2026-12-01'), { id: 'bad', date: '2026-12-02', energy: 9 }, 'junk', ci('2026-12-01', { id: 'newer', updatedAt: 5 })],
      journal: [{ id: 'j1', date: '2026-12-01', body: 'hi', mood: 'ecstatic' }, { id: 'j2' }],
      goals: [{ id: 'g', title: '  ', daysPerWeek: 3 }, { id: 'g2', title: 'Walk', daysPerWeek: 12, done: ['2026-12-01', 'x', '2026-12-01'] }],
    });
    expect(d.prefs.theme).toBe('system');
    expect(d.prefs.maxImportant).toBe(7);
    expect(d.prefs.stopTime).toBe('18:00');
    expect(d.prefs.workDays).toEqual([1]);
    expect(d.prefs.reminders.checkIn.enabled).toBe(false);
    expect(d.checkIns).toHaveLength(1);
    expect(d.checkIns[0].id).toBe('newer'); // one per day, newest wins
    expect(d.journal).toHaveLength(1);
    expect(d.journal[0].mood).toBeNull();
    expect(d.goals).toEqual([expect.objectContaining({ id: 'g2', daysPerWeek: 7, done: ['2026-12-01'] })]);
  });

  it('exports and imports a backup', () => {
    const d = defaultData();
    d.checkIns.push(ci('2026-12-01'));
    const r = parseImport(JSON.stringify(toExport(d)));
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.data.checkIns).toHaveLength(1);
      expect(r.data.prefs.onboarded).toBe(true);
    }
  });

  it('rejects files that are not backups', () => {
    expect(parseImport('hello').ok).toBe(false);
    expect(parseImport('{"foo":1}').ok).toBe(false);
    expect(parseImport(JSON.stringify({ app: 'burnout-emotional-management', schemaVersion: 99 })).ok).toBe(false);
  });
});

describe('insights', () => {
  const list = [
    ci('2026-12-10', { energy: 2, stress: 5, exhaustion: 4, factors: ['Deadlines', 'Workload'] }),
    ci('2026-12-11', { energy: 3, stress: 4, exhaustion: 4, factors: ['Deadlines'] }),
    ci('2026-12-12', { energy: 4, stress: 2, exhaustion: 2, factors: [] }),
    ci('2026-12-13', { energy: 4, stress: 1, exhaustion: 2, factors: ['Workload'] }),
  ];
  it('averages and series', () => {
    expect(averages(list)).toEqual({ energy: 3.3, stress: 3, exhaustion: 3 });
    expect(averages([])).toEqual({ energy: null, stress: null, exhaustion: null });
    expect(series(list, ['2026-12-09', '2026-12-10'], 'stress')).toEqual([null, 5]);
  });
  it('counts factors and compares stress', () => {
    expect(factorCounts(list)).toEqual([
      { factor: 'Deadlines', count: 2 },
      { factor: 'Workload', count: 2 },
    ]);
    expect(factorImpact(list, 'Deadlines')).toEqual({ with: 4.5, without: 1.5 });
  });
  it('detects trends between periods', () => {
    expect(trend(list, 'stress', 2, '2026-12-13')).toBe('down');
    expect(trend(list, 'energy', 2, '2026-12-13')).toBe('up');
    expect(trend(list, 'energy', 2, '2026-12-30')).toBeNull();
  });
  it('raises a gentle strain flag only after several heavy days', () => {
    expect(strainLevel(list.slice(0, 2), '2026-12-13')).toBe('none');
    const heavy = ['2026-12-11', '2026-12-12', '2026-12-13'].map((d) => ci(d, { exhaustion: 5, mood: 'drained' }));
    expect(strainLevel(heavy, '2026-12-13')).toBe('support');
    const notice = ['2026-12-11', '2026-12-12', '2026-12-13'].map((d) => ci(d, { exhaustion: 4 }));
    expect(strainLevel(notice, '2026-12-13')).toBe('notice');
  });
  it('sums work and break time', () => {
    expect(spanMinutes([{ start: '09:00', end: '12:30' }, { start: '13:00', end: '17:00' }], false)).toBe(450);
    expect(spanMinutes([{ start: '09:00', end: null }], true, '10:15')).toBe(75);
    expect(spanMinutes([{ start: '09:00', end: null }], false)).toBe(0);
    const w = workSummary({ date: '2026-12-13', work: [{ start: '09:00', end: null }], breaks: [{ start: '10:00', end: '10:10' }] }, '2026-12-13', '11:00');
    expect(w).toMatchObject({ workMin: 120, breakMin: 10, breaks: 1, working: true, onBreak: false });
  });
  it('tracks goal days within the week without streaks', () => {
    const g = { id: 'g', title: 'Walk', daysPerWeek: 3, done: ['2026-12-07', '2026-12-14', '2026-12-16'], archived: false, createdAt: 0 };
    expect(goalWeek(g, '2026-12-18')).toMatchObject({ done: 2, target: 3, met: false });
  });
  it('builds a weekly summary', () => {
    const d = defaultData();
    d.checkIns = list;
    d.prefs.stopTime = '17:00';
    d.workDays = [{ date: '2026-12-10', work: [{ start: '09:00', end: '19:00' }], breaks: [] }];
    d.exerciseLogs = [{ id: 'e', exerciseId: 'slow-breathing', date: '2026-12-11', at: 0, seconds: 120 }];
    const s = weekSummary(d, '2026-12-07', '2026-12-18');
    expect(s.checkIns).toHaveLength(4);
    expect(s.exercises).toBe(1);
    expect(s.lateDays).toBe(1);
    expect(s.avgWorkMin).toBe(600);
    expect(s.lines.join(' ')).toContain('Deadlines');
  });
});

describe('journal search', () => {
  const j = (id: string, p: Partial<JournalEntry>): JournalEntry => ({ id, date: '2026-12-01', title: '', body: '', mood: null, triggers: [], prompt: null, createdAt: 0, updatedAt: 0, ...p });
  const entries = [j('a', { body: 'Long meeting, felt drained', triggers: ['Workload'], mood: 'drained' }), j('b', { title: 'Café walk', date: '2026-12-02', mood: 'calm' })];
  it('searches text, ignoring case and accents', () => {
    expect(filterJournal(entries, { query: 'cafe', mood: null, trigger: null }).map((e) => e.id)).toEqual(['b']);
    expect(filterJournal(entries, { query: 'MEETING drained', mood: null, trigger: null }).map((e) => e.id)).toEqual(['a']);
  });
  it('filters by mood and trigger, newest first', () => {
    expect(filterJournal(entries, { query: '', mood: null, trigger: null }).map((e) => e.id)).toEqual(['b', 'a']);
    expect(filterJournal(entries, { query: '', mood: 'calm', trigger: null }).map((e) => e.id)).toEqual(['b']);
    expect(filterJournal(entries, { query: '', mood: null, trigger: 'Workload' }).map((e) => e.id)).toEqual(['a']);
  });
});

describe('reminders', () => {
  it('schedules nothing by default', () => {
    expect(buildSchedule(defaultData().prefs)).toEqual([]);
  });
  it('schedules the stopping-time reminder only on work days', () => {
    const p = defaultData().prefs;
    p.reminders.windDown.enabled = true;
    p.reminders.checkIn.enabled = true;
    const s = buildSchedule(p);
    expect(s).toHaveLength(6);
    expect(s.map((n) => n.title).join(' ')).not.toMatch(/streak|missed/i);
  });
});
