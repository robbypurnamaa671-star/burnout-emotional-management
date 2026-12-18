import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Clock, Pause, Play, SkipForward } from 'lucide-react';
import { useStore } from '@/state/store';
import { Page } from '@/components/layout';
import { Button, Chip, cx, inputClass } from '@/components/ui';
import { CATEGORY_LABEL, EXERCISE_BY_ID, exerciseSeconds, type BreathingExercise, type PromptExercise, type StepsExercise } from '@/content/exercises';
import { dayKey } from '@/lib/date';

/** Elapsed seconds while `running`, based on wall-clock time so it stays accurate on slow devices. */
function useElapsed(running: boolean) {
  const [elapsed, setElapsed] = useState(0);
  const base = useRef(0);
  const startedAt = useRef<number | null>(null);
  useEffect(() => {
    if (!running) {
      if (startedAt.current !== null) base.current += (Date.now() - startedAt.current) / 1000;
      startedAt.current = null;
      return;
    }
    startedAt.current = Date.now();
    const t = window.setInterval(() => setElapsed(base.current + (Date.now() - (startedAt.current ?? Date.now())) / 1000), 200);
    return () => window.clearInterval(t);
  }, [running]);
  return elapsed;
}

const fmt = (s: number) => {
  const v = Math.max(0, Math.ceil(s));
  return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`;
};

function Done({ title, onAgain }: { title: string; onAgain: () => void }) {
  const navigate = useNavigate();
  return (
    <div className="animate-fade-up flex flex-col items-center py-10 text-center">
      <div className="grid size-20 place-items-center rounded-full bg-primary-soft">
        <svg viewBox="0 0 24 24" className="size-10 text-primary" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
          <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
        </svg>
      </div>
      <h2 className="mt-5 text-xl font-bold">Thank you for pausing</h2>
      <p className="mt-2 max-w-xs text-muted">You took a moment for yourself with &ldquo;{title}&rdquo;. However it went, that counts.</p>
      <div className="mt-8 w-full max-w-xs space-y-2">
        <Button className="w-full" onClick={() => navigate(-1)}>
          Finish
        </Button>
        <Button variant="soft" className="w-full" onClick={onAgain}>
          Do it again
        </Button>
        <Link to="/journal/new" className="block py-2 text-sm font-semibold text-primary">
          Write down how you feel
        </Link>
      </div>
    </div>
  );
}

function Breathing({ ex, onDone }: { ex: BreathingExercise; onDone: (s: number) => void }) {
  const [minutes, setMinutes] = useState(ex.minutes);
  const [started, setStarted] = useState(false);
  const [running, setRunning] = useState(false);
  const elapsed = useElapsed(running);
  const total = minutes * 60;
  const cycle = ex.phases.reduce((s, p) => s + p.seconds, 0);
  let t = elapsed % cycle;
  let idx = 0;
  while (idx < ex.phases.length - 1 && t >= ex.phases[idx].seconds) {
    t -= ex.phases[idx].seconds;
    idx++;
  }
  const phase = ex.phases[idx];
  const remainingInPhase = phase.seconds - t;

  useEffect(() => {
    if (elapsed >= total && running) {
      setRunning(false);
      onDone(total);
    }
  }, [elapsed, total, running, onDone]);

  if (!started)
    return (
      <div className="mt-6">
        <p className="mb-2 text-sm font-semibold">How long?</p>
        <div className="flex gap-2">
          {[1, 2, 3, 5].map((m) => (
            <Chip key={m} active={minutes === m} onClick={() => setMinutes(m)} className="flex-1 justify-center">
              {m} min
            </Chip>
          ))}
        </div>
        <Button
          size="lg"
          className="mt-6 w-full"
          onClick={() => {
            setStarted(true);
            setRunning(true);
          }}
        >
          <Play className="size-5" /> Begin
        </Button>
      </div>
    );

  return (
    <div className="flex flex-col items-center pt-6">
      <div className="relative grid size-64 place-items-center">
        <div className="absolute inset-0 rounded-full bg-primary-soft" />
        <div
          className="absolute rounded-full bg-primary/80"
          style={{
            inset: 0,
            transform: `scale(${running ? (phase.scale ? 1 : 0.45) : 0.7})`,
            transition: `transform ${running ? phase.seconds : 0.4}s ease-in-out`,
          }}
          aria-hidden
        />
        <div className="relative text-center text-on-primary">
          <p className="text-xl font-bold" aria-live="polite">
            {running ? phase.label : 'Paused'}
          </p>
          {running && <p className="text-3xl font-bold tabular-nums">{Math.ceil(remainingInPhase)}</p>}
        </div>
      </div>
      <p className="mt-6 text-sm text-muted tabular-nums">{fmt(total - elapsed)} left</p>
      <div className="mt-4 flex gap-2">
        <Button variant="soft" onClick={() => setRunning(!running)}>
          {running ? <Pause className="size-4" /> : <Play className="size-4" />}
          {running ? 'Pause' : 'Resume'}
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            setRunning(false);
            onDone(elapsed);
          }}
        >
          I&rsquo;m done
        </Button>
      </div>
    </div>
  );
}

function Steps({ ex, onDone }: { ex: StepsExercise; onDone: (s: number) => void }) {
  const [started, setStarted] = useState(false);
  const [i, setI] = useState(0);
  const [running, setRunning] = useState(false);
  const elapsed = useElapsed(running);
  const stepStart = useRef(0);
  const step = ex.steps[i];
  const inStep = elapsed - stepStart.current;

  const next = () => {
    if (i >= ex.steps.length - 1) {
      setRunning(false);
      onDone(elapsed);
      return;
    }
    stepStart.current = elapsed;
    setI(i + 1);
  };
  useEffect(() => {
    if (running && inStep >= step.seconds) next();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inStep, running]);

  if (!started)
    return (
      <Button
        size="lg"
        className="mt-6 w-full"
        onClick={() => {
          setStarted(true);
          setRunning(true);
        }}
      >
        <Play className="size-5" /> Begin
      </Button>
    );

  const pct = Math.min(1, inStep / step.seconds);
  return (
    <div className="pt-4">
      <div className="flex gap-1" aria-hidden>
        {ex.steps.map((_, j) => (
          <span key={j} className={cx('h-1.5 flex-1 rounded-full', j < i ? 'bg-primary' : j === i ? 'bg-primary/50' : 'bg-border')} />
        ))}
      </div>
      <p className="mt-2 text-sm text-muted">
        Step {i + 1} of {ex.steps.length}
      </p>
      <div key={i} className="animate-fade-up card mt-4 flex min-h-48 items-center p-6">
        <p className="text-xl font-semibold leading-relaxed" aria-live="polite">
          {step.text}
        </p>
      </div>
      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-surface-2" aria-hidden>
        <div className="h-full rounded-full bg-primary" style={{ width: `${pct * 100}%`, transition: 'width 200ms linear' }} />
      </div>
      <div className="mt-6 flex gap-2">
        <Button variant="soft" className="flex-1" onClick={() => setRunning(!running)}>
          {running ? <Pause className="size-4" /> : <Play className="size-4" />}
          {running ? 'Pause' : 'Resume'}
        </Button>
        <Button variant="outline" className="flex-1" onClick={next}>
          <SkipForward className="size-4" />
          {i >= ex.steps.length - 1 ? 'Finish' : 'Next'}
        </Button>
      </div>
    </div>
  );
}

function Prompts({ ex, onDone }: { ex: PromptExercise; onDone: (s: number) => void }) {
  const { saveJournal, notify } = useStore();
  const [answers, setAnswers] = useState<string[]>(ex.prompts.map(() => ''));
  const started = useRef(Date.now());
  const any = answers.some((a) => a.trim());
  const secs = () => (Date.now() - started.current) / 1000;
  return (
    <div className="mt-6 space-y-4">
      {ex.prompts.map((p, i) => (
        <label key={p} className="block">
          <span className="mb-1.5 block font-semibold">{p}</span>
          <textarea rows={3} className={inputClass} value={answers[i]} onChange={(e) => setAnswers(answers.map((a, j) => (j === i ? e.target.value : a)))} />
        </label>
      ))}
      <Button
        size="lg"
        className="w-full"
        disabled={!any}
        onClick={() => {
          const body = ex.prompts
            .map((p, i) => (answers[i].trim() ? `${p}\n${answers[i].trim()}` : ''))
            .filter(Boolean)
            .join('\n\n');
          saveJournal({ date: dayKey(), title: ex.title, body, mood: null, triggers: [], prompt: ex.title });
          notify('Saved to your journal');
          onDone(secs());
        }}
      >
        Save to journal
      </Button>
      <Button variant="ghost" className="w-full" onClick={() => onDone(secs())}>
        Finish without saving
      </Button>
      <p className="text-center text-xs text-muted">Only you can see what you write. It stays on this device.</p>
    </div>
  );
}

export default function ExercisePage() {
  const { id = '' } = useParams();
  return <ExerciseView key={id} id={id} />;
}

function ExerciseView({ id }: { id: string }) {
  const ex = EXERCISE_BY_ID[id];
  const { logExercise } = useStore();
  const [done, setDone] = useState(false);
  const [round, setRound] = useState(0);
  if (!ex)
    return (
      <Page title="Exercise" back>
        <p className="text-muted">This exercise could not be found.</p>
      </Page>
    );
  const finish = (s: number) => {
    if (s >= 15) logExercise(ex.id, s);
    setDone(true);
  };
  return (
    <Page title={ex.title} back>
      {done ? (
        <Done
          title={ex.title}
          onAgain={() => {
            setDone(false);
            setRound(round + 1);
          }}
        />
      ) : (
        <div key={round}>
          <p className="flex items-center gap-2 text-sm text-muted">
            <span className="font-semibold text-primary">{CATEGORY_LABEL[ex.category]}</span>·
            <Clock className="size-4" /> {ex.kind === 'breathing' ? `${ex.minutes} min` : `About ${Math.max(1, Math.round(exerciseSeconds(ex) / 60))} min`}
          </p>
          <p className="mt-1 text-sm text-muted">Good for: {ex.goodFor}</p>
          <div className="mt-4 space-y-2 text-[0.98rem] leading-relaxed">
            {ex.intro.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
          {ex.kind === 'breathing' && <Breathing ex={ex} onDone={finish} />}
          {ex.kind === 'steps' && <Steps ex={ex} onDone={finish} />}
          {ex.kind === 'prompt' && <Prompts ex={ex} onDone={finish} />}
        </div>
      )}
    </Page>
  );
}
