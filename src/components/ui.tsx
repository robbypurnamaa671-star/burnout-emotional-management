import { useEffect, useId, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { X } from 'lucide-react';
import type { Mood } from '@/types';
import { MOOD_INFO } from '@/content';

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

type Variant = 'primary' | 'soft' | 'ghost' | 'outline' | 'danger';
const VARIANT: Record<Variant, string> = {
  primary: 'bg-primary text-on-primary',
  soft: 'bg-primary-soft text-primary',
  ghost: 'text-text active:bg-surface-2',
  outline: 'border border-border bg-surface text-text active:bg-surface-2',
  danger: 'bg-rose-soft text-rose',
};

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'sm' | 'md' | 'lg' }) {
  return (
    <button
      type="button"
      {...rest}
      className={cx(
        'press transition-soft inline-flex items-center justify-center gap-2 rounded-full font-semibold disabled:opacity-45',
        size === 'sm' && 'h-9 px-3.5 text-sm',
        size === 'md' && 'h-11 px-5 text-[0.95rem]',
        size === 'lg' && 'h-13 px-6 text-base',
        VARIANT[variant],
        className,
      )}
    />
  );
}

export function Card({ className, children, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div {...rest} className={cx('card p-4', className)}>
      {children}
    </div>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-2 mt-6 flex items-center justify-between gap-2 first:mt-0">
      <h2 className="text-[0.8rem] font-semibold uppercase tracking-wide text-muted">{children}</h2>
      {action}
    </div>
  );
}

export function Chip({ active, onClick, children, className }: { active?: boolean; onClick?: () => void; children: ReactNode; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cx(
        'press transition-soft inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium',
        active ? 'border-primary bg-primary-soft text-primary' : 'border-border bg-surface text-text',
        className,
      )}
    >
      {children}
    </button>
  );
}

export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex rounded-full bg-surface-2 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cx('transition-soft h-9 flex-1 rounded-full text-sm font-semibold', value === o.value ? 'bg-surface text-text shadow-sm' : 'text-muted')}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  const id = useId();
  return (
    <label htmlFor={id} className="flex min-h-12 cursor-pointer items-center gap-3">
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{label}</span>
        {hint && <span className="block text-sm text-muted">{hint}</span>}
      </span>
      <input id={id} type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span
        aria-hidden
        className={cx('transition-soft relative h-7 w-12 shrink-0 rounded-full peer-focus-visible:outline-2 peer-focus-visible:outline-primary', checked ? 'bg-primary' : 'bg-border')}
      >
        <span className={cx('transition-soft absolute top-1 size-5 rounded-full bg-white shadow', checked ? 'left-6' : 'left-1')} />
      </span>
    </label>
  );
}

export const inputClass =
  'w-full rounded-2xl border border-border bg-surface px-4 py-3 text-[0.95rem] text-text placeholder:text-muted/80 focus:border-primary focus:outline-none';

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

/** 1..5 picker with words underneath. */
export function LevelPicker({
  label,
  value,
  onChange,
  words,
  tone = 'primary',
}: {
  label: string;
  value: number | null;
  onChange: (v: 1 | 2 | 3 | 4 | 5) => void;
  words: readonly string[];
  tone?: 'primary' | 'sand' | 'lav';
}) {
  const active = { primary: 'bg-primary text-on-primary border-primary', sand: 'bg-sand text-surface border-sand', lav: 'bg-lav text-surface border-lav' }[tone];
  return (
    <fieldset>
      <legend className="mb-2 flex w-full items-baseline justify-between text-[0.95rem] font-semibold">
        <span>{label}</span>
        <span className="text-sm font-medium text-muted">{value ? words[value - 1] : 'Tap to choose'}</span>
      </legend>
      <div className="grid grid-cols-5 gap-2">
        {([1, 2, 3, 4, 5] as const).map((n) => (
          <button
            key={n}
            type="button"
            aria-label={`${label} ${n} of 5, ${words[n - 1]}`}
            aria-pressed={value === n}
            onClick={() => onChange(n)}
            className={cx('press transition-soft h-12 rounded-2xl border text-base font-bold', value === n ? active : 'border-border bg-surface text-muted')}
          >
            {n}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/* ---------- Mood faces ---------- */

const TONE_TEXT = { primary: 'text-primary', sky: 'text-sky', lav: 'text-lav', sand: 'text-sand', rose: 'text-rose' } as const;
const TONE_BG = { primary: 'bg-primary-soft', sky: 'bg-sky-soft', lav: 'bg-lav-soft', sand: 'bg-sand-soft', rose: 'bg-rose-soft' } as const;
export const moodText = (m: Mood) => TONE_TEXT[MOOD_INFO[m].tone];
export const moodBg = (m: Mood) => TONE_BG[MOOD_INFO[m].tone];

export function MoodFace({ mood, className }: { mood: Mood; className?: string }) {
  const sw = 2.4;
  const common = { fill: 'none', stroke: 'currentColor', strokeWidth: sw, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <svg viewBox="0 0 48 48" className={cx(moodText(mood), className)} aria-hidden>
      <circle cx="24" cy="24" r="20" fill="currentColor" opacity="0.14" />
      <circle cx="24" cy="24" r="20" {...common} opacity="0.55" />
      {mood === 'calm' && (
        <>
          <path d="M14.5 21c1.5-2 4.5-2 6 0M27.5 21c1.5-2 4.5-2 6 0" {...common} />
          <path d="M16.5 29c4 4.2 11 4.2 15 0" {...common} />
        </>
      )}
      {mood === 'okay' && (
        <>
          <circle cx="17.5" cy="20.5" r="1.9" fill="currentColor" />
          <circle cx="30.5" cy="20.5" r="1.9" fill="currentColor" />
          <path d="M17.5 30c3.5 1.6 9.5 1.6 13 0" {...common} />
        </>
      )}
      {mood === 'low' && (
        <>
          <circle cx="17.5" cy="21" r="1.9" fill="currentColor" />
          <circle cx="30.5" cy="21" r="1.9" fill="currentColor" />
          <path d="M17.5 33c3.5-3.4 9.5-3.4 13 0" {...common} />
        </>
      )}
      {mood === 'tense' && (
        <>
          <path d="M14.5 17.5l5-1.8M33.5 17.5l-5-1.8" {...common} />
          <circle cx="17.5" cy="22" r="1.9" fill="currentColor" />
          <circle cx="30.5" cy="22" r="1.9" fill="currentColor" />
          <path d="M16 31.5c2-2 4-2 5.3 0s4-2 5.4 0 4 2 5.3 0" {...common} />
        </>
      )}
      {mood === 'drained' && (
        <>
          <path d="M14.5 21.5h6M27.5 21.5h6" {...common} />
          <path d="M18 31.5h12" {...common} />
        </>
      )}
    </svg>
  );
}

/* ---------- Sheet (bottom dialog) ---------- */

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      prev?.focus?.();
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal="true" aria-labelledby={titleId} data-open="true">
      <div className="animate-fade-in absolute inset-0 bg-black/40" onClick={onClose} />
      <div
        ref={ref}
        tabIndex={-1}
        className="animate-sheet pb-safe relative max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-bg outline-none"
      >
        <div className="sticky top-0 z-10 flex items-center gap-2 bg-bg px-5 pb-2 pt-4">
          <h2 id={titleId} className="flex-1 text-lg font-bold">
            {title}
          </h2>
          <button type="button" onClick={onClose} aria-label="Close" className="grid size-10 place-items-center rounded-full active:bg-surface-2">
            <X className="size-5" />
          </button>
        </div>
        <div className="px-5 pb-6">{children}</div>
      </div>
    </div>
  );
}

export function Confirm({
  open,
  title,
  body,
  confirmLabel,
  onConfirm,
  onClose,
  danger = true,
}: {
  open: boolean;
  title: string;
  body: ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  onClose: () => void;
  danger?: boolean;
}) {
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <div className="text-[0.95rem] text-muted">{body}</div>
      <div className="mt-5 flex gap-2">
        <Button variant="outline" className="flex-1" onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant={danger ? 'danger' : 'primary'}
          className="flex-1"
          onClick={() => {
            onConfirm();
            onClose();
          }}
        >
          {confirmLabel}
        </Button>
      </div>
    </Sheet>
  );
}

export function Empty({ icon, title, body, action }: { icon: ReactNode; title: string; body: string; action?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center px-6 py-8 text-center">
      <div className="mb-3 grid size-14 place-items-center rounded-full bg-primary-soft text-primary">{icon}</div>
      <p className="font-semibold">{title}</p>
      <p className="mt-1 text-sm text-muted">{body}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
