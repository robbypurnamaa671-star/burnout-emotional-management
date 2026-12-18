import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { BookHeart, PenLine, Search, X } from 'lucide-react';
import { useStore } from '@/state/store';
import { Page } from '@/components/layout';
import { Chip, Empty, MoodFace, SectionTitle, cx, inputClass } from '@/components/ui';
import { JOURNAL_PROMPTS, MOOD_INFO } from '@/content';
import { MOODS } from '@/lib/storage';
import { filterJournal, usedTriggers } from '@/lib/journal';
import { relativeDay } from '@/lib/date';
import type { Mood } from '@/types';

export default function Journal() {
  const { data } = useStore();
  const [query, setQuery] = useState('');
  const [mood, setMood] = useState<Mood | null>(null);
  const [trigger, setTrigger] = useState<string | null>(null);
  const list = useMemo(() => filterJournal(data.journal, { query, mood, trigger }), [data.journal, query, mood, trigger]);
  const triggers = useMemo(() => usedTriggers(data.journal), [data.journal]);
  const prompt = JOURNAL_PROMPTS[Math.floor(Date.now() / 86_400_000) % JOURNAL_PROMPTS.length];
  const filtering = !!(query || mood || trigger);

  return (
    <Page
      title="Journal"
      settings
      action={
        <Link to="/journal/new" aria-label="New entry" className="grid size-11 place-items-center rounded-full text-primary active:bg-surface-2">
          <PenLine className="size-5" />
        </Link>
      }
    >
      <Link to={`/journal/new?prompt=${encodeURIComponent(prompt)}`} className="press block rounded-[1.25rem] bg-lav-soft p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-lav">Today&rsquo;s question</p>
        <p className="mt-1 text-[1.05rem] font-semibold">{prompt}</p>
        <p className="mt-2 text-sm font-semibold text-lav">Write about it &rarr;</p>
      </Link>

      <Link to="/journal/new" className="card press mt-3 flex items-center gap-3 p-4">
        <PenLine className="size-5 text-primary" />
        <span className="flex-1 font-semibold">Write freely</span>
      </Link>

      {data.journal.length > 0 && (
        <>
          <div className="relative mt-5">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input type="search" className={cx(inputClass, 'pl-10')} placeholder="Search your entries" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search journal" />
          </div>
          <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1">
            {MOODS.map((m) => (
              <Chip key={m} active={mood === m} onClick={() => setMood(mood === m ? null : m)} className="shrink-0">
                <MoodFace mood={m} className="size-5" />
                {MOOD_INFO[m].label}
              </Chip>
            ))}
            {triggers.map((t) => (
              <Chip key={t} active={trigger === t} onClick={() => setTrigger(trigger === t ? null : t)} className="shrink-0">
                {t}
              </Chip>
            ))}
          </div>
        </>
      )}

      <SectionTitle
        action={
          filtering && (
            <button
              type="button"
              className="flex items-center gap-1 text-sm font-semibold text-primary"
              onClick={() => {
                setQuery('');
                setMood(null);
                setTrigger(null);
              }}
            >
              <X className="size-4" /> Clear
            </button>
          )
        }
      >
        {filtering ? `${list.length} ${list.length === 1 ? 'entry' : 'entries'} found` : 'Entries'}
      </SectionTitle>

      {data.journal.length === 0 ? (
        <Empty icon={<BookHeart className="size-6" />} title="Your private journal" body="Nothing here yet. Whatever you write stays on this device and is only for you." />
      ) : list.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted">No entries match. Try a different word or filter.</p>
      ) : (
        <ul className="space-y-2.5">
          {list.map((e) => (
            <li key={e.id}>
              <Link to={`/journal/${e.id}`} className="card press lazy-row flex gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-muted">{relativeDay(e.date)}</p>
                  <p className="mt-0.5 truncate font-semibold">{e.title || e.prompt || 'Untitled entry'}</p>
                  <p className="mt-0.5 line-clamp-2 text-sm text-muted">{e.body}</p>
                  {e.triggers.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {e.triggers.slice(0, 3).map((t) => (
                        <span key={t} className="rounded-full bg-surface-2 px-2 py-0.5 text-xs text-muted">
                          {t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                {e.mood && <MoodFace mood={e.mood} className="size-8 shrink-0" />}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Page>
  );
}
