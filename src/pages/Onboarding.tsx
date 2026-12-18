import { useState } from 'react';
import { useNavigate } from 'react-router';
import { HeartHandshake, Leaf, LockKeyhole, Stethoscope } from 'lucide-react';
import { useStore } from '@/state/store';
import { Button, Chip, Field, inputClass } from '@/components/ui';
import { WEEKDAY_LABELS } from '@/lib/date';

export function Logo({ className = 'size-16' }: { className?: string }) {
  return (
    <svg viewBox="0 0 512 512" className={className} aria-hidden>
      <rect width="512" height="512" rx="128" fill="var(--primary)" />
      <circle cx="256" cy="256" r="150" fill="none" stroke="var(--on-primary)" strokeWidth="16" opacity=".3" />
      <path d="M256 140c-70 44-96 104-82 158 12 46 48 74 82 74s70-28 82-74c14-54-12-114-82-158z" fill="var(--on-primary)" />
      <path d="M256 196v168" stroke="var(--primary)" strokeWidth="14" strokeLinecap="round" />
      <path d="M256 262l-38-30M256 304l38-30" stroke="var(--primary)" strokeWidth="12" strokeLinecap="round" />
    </svg>
  );
}

export default function Onboarding() {
  const { data, setPrefs } = useStore();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [name, setName] = useState(data.prefs.name);
  const [stop, setStop] = useState(data.prefs.stopTime);
  const [max, setMax] = useState(data.prefs.maxImportant);
  const [days, setDays] = useState<number[]>(data.prefs.workDays);

  const finish = () => {
    setPrefs({ name: name.trim(), stopTime: stop, maxImportant: max, workDays: days, onboarded: true });
    navigate('/', { replace: true });
  };

  return (
    <div className="pt-safe pb-safe mx-auto flex min-h-dvh max-w-md flex-col px-6">
      <div className="flex gap-1.5 pt-6" aria-hidden>
        {[0, 1, 2].map((i) => (
          <span key={i} className={`h-1 flex-1 rounded-full ${i <= step ? 'bg-primary' : 'bg-border'}`} />
        ))}
      </div>

      {step === 0 && (
        <div className="animate-fade-up flex flex-1 flex-col justify-center py-10">
          <Logo className="size-20" />
          <h1 className="mt-6 text-[1.75rem] font-bold leading-tight">Burnout Emotional Management</h1>
          <p className="mt-3 text-[1.05rem] text-muted">
            A quiet place to notice how you&rsquo;re really doing, ease the pressure of the day, and slowly make more room for rest.
          </p>
          <ul className="mt-8 space-y-4">
            {[
              [Leaf, 'Small steps, not another to-do list', 'Check in in under a minute. Skip days whenever you like.'],
              [LockKeyhole, 'Private by design', 'No account. Everything stays on this phone.'],
              [HeartHandshake, 'Gentle, never pushy', 'No streaks, no guilt, no pressure to be productive.'],
            ].map(([Icon, t, b]) => {
              const I = Icon as typeof Leaf;
              return (
                <li key={t as string} className="flex gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-soft text-primary">
                    <I className="size-5" />
                  </span>
                  <span>
                    <span className="block font-semibold">{t as string}</span>
                    <span className="block text-sm text-muted">{b as string}</span>
                  </span>
                </li>
              );
            })}
          </ul>
          <div className="flex-1" />
          <Button size="lg" className="mt-10 w-full" onClick={() => setStep(1)}>
            Get started
          </Button>
        </div>
      )}

      {step === 1 && (
        <div className="animate-fade-up flex flex-1 flex-col py-10">
          <h1 className="text-2xl font-bold">Before you begin</h1>
          <div className="mt-6 space-y-3">
            <div className="card flex gap-3 p-4">
              <LockKeyhole className="mt-0.5 size-5 shrink-0 text-primary" />
              <p className="text-[0.95rem]">
                <b>Your data stays on this device.</b> There is no account, no cloud, no analytics and no internet access. You can export or delete everything at any time in Settings.
              </p>
            </div>
            <div className="card flex gap-3 p-4">
              <Stethoscope className="mt-0.5 size-5 shrink-0 text-sky" />
              <p className="text-[0.95rem]">
                <b>This is a self-care companion, not a medical tool.</b> It cannot diagnose burnout, depression or any other condition, and it does not replace a doctor, therapist or counsellor.
              </p>
            </div>
            <div className="card flex gap-3 border-rose/30 bg-rose-soft p-4">
              <HeartHandshake className="mt-0.5 size-5 shrink-0 text-rose" />
              <p className="text-[0.95rem]">
                <b>If you are in crisis or thinking about harming yourself,</b> please contact your local emergency number or a crisis line now. You&rsquo;ll find some numbers under Settings &rsaquo; Get support.
              </p>
            </div>
          </div>
          <div className="flex-1" />
          <Button size="lg" className="mt-8 w-full" onClick={() => setStep(2)}>
            I understand
          </Button>
          <Button variant="ghost" className="mt-2 w-full" onClick={() => setStep(0)}>
            Back
          </Button>
        </div>
      )}

      {step === 2 && (
        <div className="animate-fade-up flex flex-1 flex-col py-10">
          <h1 className="text-2xl font-bold">A few gentle defaults</h1>
          <p className="mt-2 text-muted">All optional, and you can change them later.</p>
          <div className="mt-6 space-y-5">
            <Field label="What should we call you?">
              <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} placeholder="Your first name (optional)" maxLength={40} autoComplete="given-name" />
            </Field>
            <Field label="When would you like to stop working each day?" hint="We'll gently remind you on the Today screen. Nothing is enforced.">
              <input type="time" className={inputClass} value={stop} onChange={(e) => e.target.value && setStop(e.target.value)} />
            </Field>
            <div>
              <span className="mb-1.5 block text-sm font-semibold">How many important tasks feel realistic in a day?</span>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Chip key={n} active={max === n} onClick={() => setMax(n)} className="flex-1 justify-center">
                    {n}
                  </Chip>
                ))}
              </div>
              <span className="mt-1 block text-xs text-muted">Three is a good place to start for most people.</span>
            </div>
            <div>
              <span className="mb-1.5 block text-sm font-semibold">Usual work or study days</span>
              <div className="flex flex-wrap gap-1.5">
                {[1, 2, 3, 4, 5, 6, 0].map((d) => (
                  <Chip key={d} active={days.includes(d)} onClick={() => setDays((s) => (s.includes(d) ? s.filter((x) => x !== d) : [...s, d].sort()))}>
                    {WEEKDAY_LABELS[d]}
                  </Chip>
                ))}
              </div>
            </div>
          </div>
          <div className="flex-1" />
          <Button size="lg" className="mt-8 w-full" onClick={finish}>
            Start
          </Button>
          <Button variant="ghost" className="mt-2 w-full" onClick={() => setStep(1)}>
            Back
          </Button>
        </div>
      )}
    </div>
  );
}
