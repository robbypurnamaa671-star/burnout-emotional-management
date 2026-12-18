import { useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { Lightbulb, Trash2 } from 'lucide-react';
import { useStore } from '@/state/store';
import { Page } from '@/components/layout';
import { Button, Chip, Confirm, MoodFace, Sheet, cx, inputClass, moodBg } from '@/components/ui';
import { DEFAULT_FACTORS, JOURNAL_PROMPTS, MOOD_INFO } from '@/content';
import { MOODS } from '@/lib/storage';
import { dayKey } from '@/lib/date';
import type { Mood } from '@/types';

export default function JournalEditRoute() {
  const { id } = useParams();
  const [params] = useSearchParams();
  return <JournalEdit key={`${id ?? 'new'}|${params.get('prompt') ?? ''}`} id={id} params={params} />;
}

function JournalEdit({ id, params }: { id?: string; params: URLSearchParams }) {
  const navigate = useNavigate();
  const { data, saveJournal, deleteJournal, notify } = useStore();
  const existing = id ? data.journal.find((j) => j.id === id) : undefined;

  const [date, setDate] = useState(existing?.date ?? dayKey());
  const [title, setTitle] = useState(existing?.title ?? '');
  const [body, setBody] = useState(existing?.body ?? '');
  const [prompt, setPrompt] = useState<string | null>(existing?.prompt ?? params.get('prompt'));
  const [mood, setMood] = useState<Mood | null>(existing?.mood ?? null);
  const [triggers, setTriggers] = useState<string[]>(existing?.triggers ?? []);
  const [pickPrompt, setPickPrompt] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (id && !existing)
    return (
      <Page title="Journal" back>
        <p className="text-muted">This entry no longer exists.</p>
      </Page>
    );

  const tags = [...new Set([...DEFAULT_FACTORS, ...data.prefs.customFactors, ...triggers])];
  const canSave = body.trim() || title.trim();

  const save = () => {
    if (!canSave) return;
    saveJournal({ id: existing?.id, date, title: title.trim(), body: body.trim(), prompt, mood, triggers });
    notify(existing ? 'Entry updated' : 'Entry saved');
    navigate(-1);
  };

  return (
    <Page
      title={existing ? 'Edit entry' : 'New entry'}
      back
      action={
        existing && (
          <button type="button" aria-label="Delete entry" onClick={() => setConfirmDelete(true)} className="grid size-11 place-items-center rounded-full text-muted active:bg-surface-2">
            <Trash2 className="size-5" />
          </button>
        )
      }
    >
      <div className="flex items-center gap-2">
        <input type="date" aria-label="Date" className={cx(inputClass, 'w-auto py-2')} value={date} max={dayKey()} onChange={(e) => e.target.value && setDate(e.target.value)} />
        <div className="flex-1" />
        <Button size="sm" variant="soft" onClick={() => setPickPrompt(true)}>
          <Lightbulb className="size-4" /> {prompt ? 'Change question' : 'Guided question'}
        </Button>
      </div>

      {prompt && (
        <div className="mt-4 flex items-start gap-2 rounded-2xl bg-lav-soft p-3.5">
          <p className="flex-1 font-semibold text-lav">{prompt}</p>
          <button type="button" className="text-sm text-muted" onClick={() => setPrompt(null)}>
            Remove
          </button>
        </div>
      )}

      <input className={cx(inputClass, 'mt-4 text-lg font-semibold')} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title (optional)" maxLength={200} aria-label="Title" />
      <textarea
        className={cx(inputClass, 'mt-3 min-h-56 leading-relaxed')}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder={prompt ? 'Write whatever comes to mind…' : 'What\u2019s on your mind?'}
        aria-label="Entry"
      />

      <p className="mb-2 mt-6 text-sm font-semibold">Mood (optional)</p>
      <div className="grid grid-cols-5 gap-1.5">
        {MOODS.map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={mood === m}
            onClick={() => setMood(mood === m ? null : m)}
            className={cx('press flex flex-col items-center gap-1 rounded-2xl border py-2', mood === m ? cx('border-transparent', moodBg(m)) : 'border-border bg-surface')}
          >
            <MoodFace mood={m} className="size-8" />
            <span className="text-[0.7rem] font-semibold">{MOOD_INFO[m].label}</span>
          </button>
        ))}
      </div>

      <p className="mb-2 mt-6 text-sm font-semibold">Stress triggers (optional)</p>
      <div className="flex flex-wrap gap-2">
        {tags.map((t) => (
          <Chip key={t} active={triggers.includes(t)} onClick={() => setTriggers((s) => (s.includes(t) ? s.filter((x) => x !== t) : [...s, t]))}>
            {t}
          </Chip>
        ))}
      </div>

      <div className="sticky bottom-0 -mx-4 mt-6 bg-gradient-to-t from-bg via-bg to-transparent px-4 pb-4 pt-6">
        <Button size="lg" className="w-full" disabled={!canSave} onClick={save}>
          Save entry
        </Button>
        <p className="mt-2 text-center text-xs text-muted">Private. Stored only on this device.</p>
      </div>

      <Sheet open={pickPrompt} onClose={() => setPickPrompt(false)} title="Choose a question">
        <ul className="space-y-2">
          {JOURNAL_PROMPTS.map((p) => (
            <li key={p}>
              <button
                type="button"
                onClick={() => {
                  setPrompt(p);
                  setPickPrompt(false);
                }}
                className={cx('card press w-full p-3.5 text-left', prompt === p && 'border-primary')}
              >
                {p}
              </button>
            </li>
          ))}
        </ul>
      </Sheet>

      <Confirm
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Delete this entry?"
        body="It will be removed from this device. This can't be undone."
        confirmLabel="Delete"
        onConfirm={() => {
          if (existing) deleteJournal(existing.id);
          notify('Entry deleted');
          navigate(-1);
        }}
      />
    </Page>
  );
}
