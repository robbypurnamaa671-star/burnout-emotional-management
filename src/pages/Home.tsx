import { Link, useNavigate } from 'react-router';
import { ArrowRight, Check, ChevronRight, Coffee, HeartHandshake, Moon, NotebookPen, Pause, Play, Sparkles, Square } from 'lucide-react';
import { useStore } from '@/state/store';
import { Card, MoodFace, SectionTitle, cx, moodBg } from '@/components/ui';
import { Page } from '@/components/layout';
import { LEVEL_WORDS, MOOD_INFO, REST_NOTES } from '@/content';
import { EXERCISE_BY_ID, type Exercise } from '@/content/exercises';
import { MOODS } from '@/lib/storage';
import { dayKey, formatDay, greeting, minToLabel, nowTime, timeToMin, weekStart, weekdayIndex } from '@/lib/date';
import { strainLevel, workSummary } from '@/lib/insights';
import type { CheckIn } from '@/types';
import { useEffect, useState } from 'react';

function useMinuteTick() {
  const [, set] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => set((n) => n + 1), 60_000);
    return () => window.clearInterval(t);
  }, []);
}

function suggestions(c: CheckIn | undefined, hour: number): Exercise[] {
  const ids =
    hour >= 20
      ? ['calming-breath', 'evening-reflection', 'body-scan']
      : c && c.stress >= 4
        ? ['slow-breathing', 'five-senses', 'shrink-the-day']
        : c && c.energy <= 2
          ? ['five-minute-break', 'kind-word', 'shake-it-out']
          : ['slow-breathing', 'five-minute-break', 'brain-dump'];
  return ids.map((id) => EXERCISE_BY_ID[id]);
}

export default function Home() {
  useMinuteTick();
  const { data, updatePriority, toggleWork, toggleBreak } = useStore();
  const navigate = useNavigate();
  const today = dayKey();
  const now = new Date();
  const checkIn = data.checkIns.find((c) => c.date === today);
  const strain = strainLevel(data.checkIns, today);
  const work = workSummary(
    data.workDays.find((w) => w.date === today),
    today,
  );
  const stopMin = timeToMin(data.prefs.stopTime);
  const nowMin = timeToMin(nowTime(now));
  const pastStop = nowMin >= stopMin;
  const isWorkDay = data.prefs.workDays.includes(weekdayIndex(today));
  const pris = data.priorities.filter((p) => p.date === today && p.status !== 'later');
  const important = pris.filter((p) => p.important);
  const shown = (important.length ? important : pris).slice(0, 4);
  const reflected = data.reflections.some((r) => r.weekStart === weekStart(today));
  const dow = now.getDay();
  const reflectionTime = !reflected && (dow === 5 || dow === 6 || dow === 0);
  const note = REST_NOTES[Math.floor(Date.now() / 86_400_000) % REST_NOTES.length];

  let restTitle = 'A gentle reminder';
  let restBody = note;
  if (work.working && pastStop) {
    restTitle = 'It\u2019s past your stopping time';
    restBody = 'Whatever is unfinished can wait. You\u2019ve done enough for today.';
  } else if (work.working && work.workMin >= 90 && !work.onBreak && work.breaks === 0) {
    restTitle = 'Time for a short pause?';
    restBody = `You\u2019ve been working for ${minToLabel(work.workMin)}. A few minutes away from the screen can help.`;
  } else if (isWorkDay && !pastStop && stopMin - nowMin <= 60 && stopMin - nowMin > 0) {
    restTitle = 'Winding down soon';
    restBody = `Your stopping time is ${data.prefs.stopTime}. Maybe start wrapping up gently.`;
  }

  return (
    <Page title="" settings>
      <div className="-mt-1 mb-5">
        <p className="text-sm font-medium text-muted">{formatDay(today, { weekday: true })}</p>
        <h1 className="text-[1.6rem] font-bold leading-tight">
          {greeting(now)}
          {data.prefs.name ? `, ${data.prefs.name}` : ''}
        </h1>
      </div>

      {strain !== 'none' && (
        <Link to="/support" className={cx('card press mb-4 flex gap-3 p-4', strain === 'support' ? 'border-rose/30 bg-rose-soft' : 'bg-lav-soft')}>
          <HeartHandshake className={cx('mt-0.5 size-5 shrink-0', strain === 'support' ? 'text-rose' : 'text-lav')} />
          <span className="text-[0.92rem]">
            {strain === 'support' ? (
              <>
                <b>You&rsquo;ve been carrying a lot lately.</b> Talking to someone you trust, or a professional, can really help. Tap for support options.
              </>
            ) : (
              <>
                <b>Your recent check-ins look heavy.</b> It might be a good week to lower expectations where you can and protect your rest.
              </>
            )}
          </span>
        </Link>
      )}

      {/* Check-in */}
      {checkIn ? (
        <Link to="/check-in" className="card press block p-4">
          <div className="flex items-center gap-3">
            <span className={cx('grid size-14 place-items-center rounded-2xl', moodBg(checkIn.mood))}>
              <MoodFace mood={checkIn.mood} className="size-11" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm text-muted">Today you feel</p>
              <p className="text-lg font-bold">{MOOD_INFO[checkIn.mood].label}</p>
            </div>
            <span className="text-sm font-semibold text-primary">Edit</span>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2">
            {(
              [
                ['Energy', checkIn.energy, LEVEL_WORDS.energy, 'var(--primary)'],
                ['Stress', checkIn.stress, LEVEL_WORDS.stress, 'var(--sand)'],
                ['Exhaustion', checkIn.exhaustion, LEVEL_WORDS.exhaustion, 'var(--lav)'],
              ] as const
            ).map(([label, v, words, color]) => (
              <div key={label} className="rounded-xl bg-surface-2 p-2.5">
                <p className="text-xs text-muted">{label}</p>
                <p className="text-sm font-semibold">{words[v - 1]}</p>
                <div className="mt-1.5 flex gap-0.5" aria-hidden>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <span key={n} className="h-1.5 flex-1 rounded-full" style={{ background: n <= v ? color : 'var(--border)' }} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Link>
      ) : (
        <Card>
          <p className="text-lg font-bold">How are you feeling today?</p>
          <p className="text-sm text-muted">Tap a face to start a quick check-in.</p>
          <div className="mt-4 grid grid-cols-5 gap-1">
            {MOODS.map((m) => (
              <button key={m} type="button" onClick={() => navigate(`/check-in?mood=${m}`)} className="press flex flex-col items-center gap-1 rounded-2xl py-2 active:bg-surface-2">
                <MoodFace mood={m} className="size-11" />
                <span className="text-xs font-medium">{MOOD_INFO[m].label}</span>
              </button>
            ))}
          </div>
        </Card>
      )}

      {/* Rest reminder */}
      <div className="mt-4 flex gap-3 rounded-[1.25rem] bg-primary-soft p-4">
        {work.working && pastStop ? <Moon className="mt-0.5 size-5 shrink-0 text-primary" /> : <Sparkles className="mt-0.5 size-5 shrink-0 text-primary" />}
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-primary">{restTitle}</p>
          <p className="text-[0.92rem]">{restBody}</p>
          {work.working && pastStop && (
            <button type="button" onClick={toggleWork} className="mt-2 text-sm font-semibold text-primary underline underline-offset-2">
              Stop work for today
            </button>
          )}
        </div>
      </div>

      {/* Workday */}
      <SectionTitle action={<Link to="/plan" className="text-sm font-semibold text-primary">Plan</Link>}>Your day</SectionTitle>
      <Card>
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="font-semibold">{work.working ? (work.onBreak ? 'On a break' : 'Working') : work.workMin ? 'Off work' : 'Not started'}</p>
            <p className="text-sm text-muted">
              {work.workMin ? `${minToLabel(work.workMin)} worked` : 'Track your hours if it helps'} · stop at {data.prefs.stopTime}
            </p>
          </div>
        </div>
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            onClick={toggleWork}
            className={cx('press flex h-11 flex-1 items-center justify-center gap-2 rounded-full text-sm font-semibold', work.working ? 'bg-surface-2 text-text' : 'bg-primary text-on-primary')}
          >
            {work.working ? <Square className="size-4" /> : <Play className="size-4" />}
            {work.working ? 'Stop work' : 'Start work'}
          </button>
          {work.working && (
            <button
              type="button"
              onClick={toggleBreak}
              className={cx('press flex h-11 flex-1 items-center justify-center gap-2 rounded-full text-sm font-semibold', work.onBreak ? 'bg-primary text-on-primary' : 'bg-primary-soft text-primary')}
            >
              {work.onBreak ? <Play className="size-4" /> : <Coffee className="size-4" />}
              {work.onBreak ? 'End break' : 'Take a break'}
            </button>
          )}
        </div>
      </Card>

      {/* Priorities */}
      <SectionTitle action={<Link to="/plan" className="text-sm font-semibold text-primary">{pris.length ? 'Edit' : 'Add'}</Link>}>Today&rsquo;s priorities</SectionTitle>
      {shown.length ? (
        <Card className="p-2">
          <ul>
            {shown.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => updatePriority(p.id, { status: p.status === 'done' ? 'todo' : 'done' })}
                  className="press flex min-h-12 w-full items-center gap-3 rounded-xl px-2 text-left active:bg-surface-2"
                  aria-pressed={p.status === 'done'}
                >
                  <span className={cx('grid size-6 shrink-0 place-items-center rounded-full border-2', p.status === 'done' ? 'border-primary bg-primary text-on-primary' : 'border-border')}>
                    {p.status === 'done' && <Check className="size-3.5" strokeWidth={3} />}
                  </span>
                  <span className={cx('flex-1', p.status === 'done' && 'text-muted line-through')}>{p.text}</span>
                </button>
              </li>
            ))}
          </ul>
          {pris.length > shown.length && (
            <Link to="/plan" className="block px-2 pb-1 pt-1 text-sm text-muted">
              +{pris.length - shown.length} more in your plan
            </Link>
          )}
        </Card>
      ) : (
        <Link to="/plan" className="card press flex items-center gap-3 p-4">
          <span className="min-w-0 flex-1 text-[0.92rem] text-muted">Choose up to {data.prefs.maxImportant} things that matter today. Everything else can wait.</span>
          <ChevronRight className="size-5 text-muted" />
        </Link>
      )}

      {/* Quick recovery */}
      <SectionTitle action={<Link to="/toolkit" className="text-sm font-semibold text-primary">Reset toolkit</Link>}>Quick recovery</SectionTitle>
      <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1">
        {suggestions(checkIn, now.getHours()).map((e) => (
          <Link key={e.id} to={`/exercise/${e.id}`} className="card press flex w-40 shrink-0 flex-col p-3.5">
            <span className="text-xs font-semibold text-primary">{e.minutes} min</span>
            <span className="mt-1 font-semibold leading-snug">{e.title}</span>
            <span className="mt-1 line-clamp-2 text-xs text-muted">{e.goodFor}</span>
          </Link>
        ))}
      </div>

      {reflectionTime && (
        <Link to="/reflection" className="card press mt-4 flex items-center gap-3 p-4">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-lav-soft text-lav">
            <NotebookPen className="size-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">Look back on your week</span>
            <span className="block text-sm text-muted">Five short questions, whenever you have a moment.</span>
          </span>
          <ArrowRight className="size-5 text-muted" />
        </Link>
      )}

      {work.onBreak && (
        <p className="mt-4 flex items-center justify-center gap-1.5 text-sm text-muted">
          <Pause className="size-4" /> Enjoy your break. Nothing needs you right now.
        </p>
      )}
    </Page>
  );
}
