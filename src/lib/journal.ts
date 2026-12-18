import type { JournalEntry, Mood } from '@/types';

export interface JournalFilter {
  query: string;
  mood: Mood | null;
  trigger: string | null;
}

/** Case- and accent-insensitive search over title, body, prompt and tags; newest first. */
export function filterJournal(entries: JournalEntry[], f: JournalFilter): JournalEntry[] {
  const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const terms = norm(f.query).split(/\s+/).filter(Boolean);
  return entries
    .filter((e) => (f.mood ? e.mood === f.mood : true))
    .filter((e) => (f.trigger ? e.triggers.includes(f.trigger) : true))
    .filter((e) => {
      if (!terms.length) return true;
      const hay = norm([e.title, e.body, e.prompt ?? '', ...e.triggers].join(' '));
      return terms.every((t) => hay.includes(t));
    })
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
}

export function usedTriggers(entries: JournalEntry[]): string[] {
  const m = new Map<string, number>();
  for (const e of entries) for (const t of e.triggers) m.set(t, (m.get(t) ?? 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([t]) => t);
}
