import type { Mood } from '@/types';
import { MOOD_INFO } from '@/content';
import { MoodFace, cx } from './ui';

/** Lightweight SVG charts (no chart library). Values are on a 1–5 scale. */

export interface Series {
  label: string;
  values: (number | null)[];
  color: string; // CSS color, e.g. 'var(--primary)'
}

export function LineChart({ series, labels, height = 150, labelEvery = 1 }: { series: Series[]; labels: string[]; height?: number; labelEvery?: number }) {
  const W = 320;
  const H = height;
  const padL = 18;
  const padR = 8;
  const padT = 8;
  const padB = 22;
  const n = labels.length;
  const x = (i: number) => padL + (n <= 1 ? (W - padL - padR) / 2 : (i * (W - padL - padR)) / (n - 1));
  const y = (v: number) => padT + ((5 - v) * (H - padT - padB)) / 4;
  const desc = series
    .map((s) => {
      const vals = s.values.filter((v): v is number => v !== null);
      return vals.length ? `${s.label}: average ${(vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1)} of 5` : `${s.label}: no data`;
    })
    .join('. ');
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={desc}>
        {[1, 2, 3, 4, 5].map((v) => (
          <g key={v}>
            <line x1={padL} x2={W - padR} y1={y(v)} y2={y(v)} stroke="var(--border)" strokeWidth="1" strokeDasharray={v === 1 || v === 5 ? undefined : '2 4'} />
            <text x={2} y={y(v) + 3.5} fontSize="10" fill="var(--muted)">
              {v}
            </text>
          </g>
        ))}
        {labels.map((l, i) =>
          i % labelEvery === 0 || i === n - 1 ? (
            <text key={i} x={x(i)} y={H - 6} fontSize="10" textAnchor="middle" fill="var(--muted)">
              {l}
            </text>
          ) : null,
        )}
        {series.map((s) => {
          // Break the line where days are missing.
          const segs: string[] = [];
          let cur = '';
          s.values.forEach((v, i) => {
            if (v === null) {
              if (cur) segs.push(cur);
              cur = '';
            } else cur += `${cur ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`;
          });
          if (cur) segs.push(cur);
          return (
            <g key={s.label}>
              {segs.map((d, i) => (
                <path key={i} d={d} fill="none" stroke={s.color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              ))}
              {s.values.map((v, i) => (v === null ? null : <circle key={i} cx={x(i)} cy={y(v)} r={n > 14 ? 2.2 : 3.2} fill={s.color} />))}
            </g>
          );
        })}
      </svg>
      <figcaption className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        {series.map((s) => (
          <span key={s.label} className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2 w-4 rounded-full" style={{ background: s.color }} />
            {s.label}
          </span>
        ))}
      </figcaption>
    </figure>
  );
}

export function Bars({ items, color = 'var(--lav)' }: { items: { label: string; value: number; note?: string }[]; color?: string }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className="space-y-2.5">
      {items.map((i) => (
        <li key={i.label}>
          <div className="mb-1 flex items-baseline justify-between gap-2 text-sm">
            <span className="font-medium">{i.label}</span>
            <span className="text-muted">{i.note ?? i.value}</span>
          </div>
          <div className="h-2.5 rounded-full bg-surface-2">
            <div className="h-full rounded-full" style={{ width: `${(i.value / max) * 100}%`, background: color }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** One small face per day; an empty dot when there was no check-in. */
export function MoodStrip({ days, moods, labels }: { days: string[]; moods: (Mood | null)[]; labels: string[] }) {
  return (
    <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }}>
      {days.map((d, i) => {
        const m = moods[i];
        return (
          <div key={d} className="flex flex-col items-center gap-1">
            {m ? (
              <MoodFace mood={m} className="size-8" />
            ) : (
              <span className="grid size-8 place-items-center" aria-hidden>
                <span className="size-2 rounded-full bg-border" />
              </span>
            )}
            <span className={cx('text-[0.7rem]', m ? 'text-text' : 'text-muted')}>{labels[i]}</span>
            <span className="sr-only">{m ? MOOD_INFO[m].label : 'No check-in'}</span>
          </div>
        );
      })}
    </div>
  );
}

/** Seven small squares for goal days. */
export function WeekDots({ days, done, onToggle, today }: { days: string[]; done: string[]; onToggle?: (d: string) => void; today: string }) {
  const L = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  return (
    <div className="grid grid-cols-7 gap-1.5">
      {days.map((d, i) => {
        const on = done.includes(d);
        const future = d > today;
        return (
          <button
            key={d}
            type="button"
            disabled={!onToggle || future}
            onClick={() => onToggle?.(d)}
            aria-pressed={on}
            aria-label={`${d}${on ? ', done' : ''}`}
            className={cx(
              'press transition-soft flex h-10 flex-col items-center justify-center rounded-xl text-xs font-semibold',
              on ? 'bg-primary text-on-primary' : 'bg-surface-2 text-muted',
              d === today && !on && 'ring-1 ring-primary',
              future && 'opacity-40',
            )}
          >
            {L[i]}
          </button>
        );
      })}
    </div>
  );
}
