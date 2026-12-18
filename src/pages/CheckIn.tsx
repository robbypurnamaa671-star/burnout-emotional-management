import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { Plus, Trash2 } from 'lucide-react';
import { useStore } from '@/state/store';
import { Page } from '@/components/layout';
import { Button, Chip, Confirm, LevelPicker, MoodFace, Sheet, cx, inputClass, moodBg } from '@/components/ui';
import { DEFAULT_FACTORS, LEVEL_WORDS, MOOD_INFO } from '@/content';
import { MOODS } from '@/lib/storage';
import { dayKey, isDayKey, relativeDay } from '@/lib/date';
import type { Level, Mood } from '@/types';

export default function CheckInRoute() {
  const [params] = useSearchParams();
  return <CheckInPage key={params.toString()} />;
}

function CheckInPage() {
  const { data, saveCheckIn, deleteCheckIn, setPrefs, notify } = useStore();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const qDate = params.get('date');
  const date = isDayKey(qDate) && qDate <= dayKey() ? qDate : dayKey();
  const existing = data.checkIns.find((c) => c.date === date);
  const qMood = params.get('mood') as Mood | null;

  const [mood, setMood] = useState<Mood | null>(existing?.mood ?? (qMood && MOODS.includes(qMood) ? qMood : null));
  const [energy, setEnergy] = useState<Level | null>(existing?.energy ?? null);
  const [stress, setStress] = useState<Level | null>(existing?.stress ?? null);
  const [exhaustion, setExhaustion] = useState<Level | null>(existing?.exhaustion ?? null);
  const [factors, setFactors] = useState<string[]>(existing?.factors ?? []);
  const [note, setNote] = useState(existing?.note ?? '');
  const [adding, setAdding] = useState(false);
  const [custom, setCustom] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [heavy, setHeavy] = useState(false);

  const allFactors = [...DEFAULT_FACTORS, ...data.prefs.customFactors, ...factors.filter((f) => !DEFAULT_FACTORS.includes(f) && !data.prefs.customFactors.includes(f))];
  const ready = mood && energy && stress && exhaustion;

  const save = () => {
    if (!ready) return;
    saveCheckIn({ date, mood, energy, stress, exhaustion, factors, note: note.trim() });
    if (exhaustion >= 5 || (mood === 'drained' && stress >= 4) || (stress === 5 && energy === 1)) {
      setHeavy(true);
      return;
    }
    notify(existing ? 'Check-in updated' : 'Saved. Thanks for checking in with yourself.');
    navigate(-1);
  };

  const addCustom = () => {
    const f = custom.trim().slice(0, 40);
    if (!f) return;
    if (!allFactors.includes(f)) setPrefs({ customFactors: [...data.prefs.customFactors, f].slice(-12) });
    if (!factors.includes(f)) setFactors([...factors, f]);
    setCustom('');
    setAdding(false);
  };

  return (
    <Page
      title={date === dayKey() ? 'Daily check-in' : `Check-in · ${relativeDay(date)}`}
      back
      action={
        existing && (
          <button type="button" aria-label="Delete check-in" onClick={() => setConfirmDelete(true)} className="grid size-11 place-items-center rounded-full text-muted active:bg-surface-2">
            <Trash2 className="size-5" />
          </button>
        )
      }
    >
      <section>
        <h2 className="mb-3 text-[0.95rem] font-semibold">How do you feel overall?</h2>
        <div className="grid grid-cols-5 gap-1.5">
          {MOODS.map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={mood === m}
              onClick={() => setMood(m)}
              className={cx('press transition-soft flex flex-col items-center gap-1 rounded-2xl border py-2.5', mood === m ? cx('border-transparent', moodBg(m)) : 'border-border bg-surface')}
            >
              <MoodFace mood={m} className="size-10" />
              <span className="text-xs font-semibold">{MOOD_INFO[m].label}</span>
            </button>
          ))}
        </div>
        <p className="mt-2 h-5 text-center text-sm text-muted">{mood ? MOOD_INFO[mood].hint : ''}</p>
      </section>

      <div className="mt-4 space-y-5">
        <LevelPicker label="Energy" value={energy} onChange={setEnergy} words={LEVEL_WORDS.energy} />
        <LevelPicker label="Stress" value={stress} onChange={setStress} words={LEVEL_WORDS.stress} tone="sand" />
        <LevelPicker label="Emotional exhaustion" value={exhaustion} onChange={setExhaustion} words={LEVEL_WORDS.exhaustion} tone="lav" />
      </div>

      <section className="mt-7">
        <h2 className="text-[0.95rem] font-semibold">What contributed today?</h2>
        <p className="mb-3 text-sm text-muted">Optional. Pick any that apply.</p>
        <div className="flex flex-wrap gap-2">
          {allFactors.map((f) => (
            <Chip key={f} active={factors.includes(f)} onClick={() => setFactors((s) => (s.includes(f) ? s.filter((x) => x !== f) : [...s, f]))}>
              {f}
            </Chip>
          ))}
          <Chip onClick={() => setAdding(true)}>
            <Plus className="size-4" /> Other
          </Chip>
        </div>
      </section>

      <section className="mt-7">
        <label htmlFor="note" className="text-[0.95rem] font-semibold">
          Anything you want to note?
        </label>
        <p className="mb-2 text-sm text-muted">Optional. A few words is plenty.</p>
        <textarea id="note" rows={3} className={inputClass} value={note} onChange={(e) => setNote(e.target.value)} placeholder="What happened today…" maxLength={4000} />
      </section>

      <div className="sticky bottom-0 -mx-4 mt-6 bg-gradient-to-t from-bg via-bg to-transparent px-4 pb-4 pt-6">
        <Button size="lg" className="w-full" disabled={!ready} onClick={save}>
          {existing ? 'Update check-in' : 'Save check-in'}
        </Button>
        {!ready && <p className="mt-2 text-center text-xs text-muted">Choose a mood and the three levels to save.</p>}
      </div>

      <Sheet open={adding} onClose={() => setAdding(false)} title="Add a factor">
        <input className={inputClass} autoFocus value={custom} maxLength={40} onChange={(e) => setCustom(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addCustom()} placeholder="e.g. Noisy home" />
        <Button className="mt-4 w-full" disabled={!custom.trim()} onClick={addCustom}>
          Add
        </Button>
      </Sheet>

      <Confirm
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Delete this check-in?"
        body="This removes the check-in for this day. It can't be undone."
        confirmLabel="Delete"
        onConfirm={() => {
          if (existing) deleteCheckIn(existing.id);
          notify('Check-in deleted');
          navigate(-1);
        }}
      />

      <Sheet
        open={heavy}
        onClose={() => {
          setHeavy(false);
          navigate(-1);
        }}
        title="That sounds like a hard day"
      >
        <p className="text-[0.95rem] text-muted">Thank you for being honest with yourself. Your check-in is saved. Would one of these help right now?</p>
        <div className="mt-4 space-y-2">
          <Button className="w-full" onClick={() => navigate('/exercise/slow-breathing', { replace: true })}>
            Two minutes of slow breathing
          </Button>
          <Button variant="soft" className="w-full" onClick={() => navigate('/toolkit', { replace: true })}>
            Open the reset toolkit
          </Button>
          <Button variant="outline" className="w-full" onClick={() => navigate('/support', { replace: true })}>
            Ways to get support
          </Button>
        </div>
      </Sheet>
    </Page>
  );
}
