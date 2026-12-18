import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { ChevronRight, Download, HeartHandshake, LockKeyhole, Share2, Trash2, Upload } from 'lucide-react';
import { useStore } from '@/state/store';
import { Page } from '@/components/layout';
import { Button, Card, Chip, Confirm, Field, SectionTitle, Segmented, Sheet, Toggle, inputClass } from '@/components/ui';
import { WEEKDAY_LABELS, dayKey } from '@/lib/date';
import { parseImport, toExport, type ImportResult } from '@/lib/storage';
import { readFileAsText, saveTextFile, shareFile } from '@/lib/files';
import { ensurePermission, remindersSupported } from '@/lib/reminders';
import type { ReminderSettings, ThemePref } from '@/types';

export default function Settings() {
  const { data, setPrefs, replaceAll, resetAll, notify } = useStore();
  const navigate = useNavigate();
  const p = data.prefs;
  const fileRef = useRef<HTMLInputElement>(null);
  const [saved, setSaved] = useState<{ location: string; uri: string | null } | null>(null);
  const [pending, setPending] = useState<Extract<ImportResult, { ok: true }> | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const setReminder = async <K extends keyof ReminderSettings>(key: K, patch: Partial<ReminderSettings[K]>) => {
    const next = { ...p.reminders, [key]: { ...p.reminders[key], ...patch } };
    if ((patch as { enabled?: boolean }).enabled && remindersSupported()) {
      const ok = await ensurePermission();
      if (!ok) {
        notify('Notifications are turned off for this app in Android settings.');
        return;
      }
    }
    setPrefs({ reminders: next });
  };

  const exportData = async () => {
    try {
      const text = JSON.stringify(toExport(data), null, 2);
      const r = await saveTextFile(`burnout-care-backup-${dayKey()}.json`, text);
      setSaved(r);
    } catch {
      notify('Could not save the backup file.');
    }
  };

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    try {
      const r = parseImport(await readFileAsText(f));
      if (r.ok) setPending(r);
      else setImportError(r.error);
    } catch {
      setImportError('The file could not be read.');
    }
    if (fileRef.current) fileRef.current.value = '';
  };

  return (
    <Page title="Settings" back>
      <SectionTitle>Appearance</SectionTitle>
      <Card className="space-y-3">
        <Segmented<ThemePref>
          label="Theme"
          value={p.theme}
          onChange={(theme) => setPrefs({ theme })}
          options={[
            { value: 'system', label: 'System' },
            { value: 'light', label: 'Light' },
            { value: 'dark', label: 'Dark' },
          ]}
        />
        <Toggle label="Larger text" checked={p.textSize === 'large'} onChange={(v) => setPrefs({ textSize: v ? 'large' : 'normal' })} />
        <Toggle label="Reduce motion" hint="Turns off animations, including the breathing circle." checked={p.reduceMotion} onChange={(v) => setPrefs({ reduceMotion: v })} />
      </Card>

      <SectionTitle>Your day</SectionTitle>
      <Card className="space-y-4">
        <Field label="Name (optional)">
          <input className={inputClass} value={p.name} maxLength={40} onChange={(e) => setPrefs({ name: e.target.value })} placeholder="Used only for greetings" />
        </Field>
        <Field label="Daily stopping time">
          <input type="time" className={inputClass} value={p.stopTime} onChange={(e) => e.target.value && setPrefs({ stopTime: e.target.value })} />
        </Field>
        <div>
          <span className="mb-1.5 block text-sm font-semibold">Important tasks per day</span>
          <div className="grid grid-cols-5 gap-1.5">
            {[1, 2, 3, 4, 5].map((n) => (
              <Chip key={n} active={p.maxImportant === n} onClick={() => setPrefs({ maxImportant: n })} className="justify-center">
                {n}
              </Chip>
            ))}
          </div>
        </div>
        <div>
          <span className="mb-1.5 block text-sm font-semibold">Work or study days</span>
          <div className="flex flex-wrap gap-1.5">
            {[1, 2, 3, 4, 5, 6, 0].map((d) => (
              <Chip key={d} active={p.workDays.includes(d)} onClick={() => setPrefs({ workDays: p.workDays.includes(d) ? p.workDays.filter((x) => x !== d) : [...p.workDays, d].sort() })}>
                {WEEKDAY_LABELS[d]}
              </Chip>
            ))}
          </div>
        </div>
      </Card>

      <SectionTitle>Reminders</SectionTitle>
      <Card className="space-y-3">
        <p className="text-sm text-muted">
          All reminders are off unless you turn them on. They are created on this phone, never say you&rsquo;ve &ldquo;missed&rdquo; anything, and you can ignore them freely.
          {!remindersSupported() && ' (Reminders only work in the Android app.)'}
        </p>
        <Toggle label="Daily check-in" hint="One gentle nudge a day." checked={p.reminders.checkIn.enabled} onChange={(v) => setReminder('checkIn', { enabled: v })} />
        {p.reminders.checkIn.enabled && (
          <input type="time" aria-label="Check-in reminder time" className={inputClass} value={p.reminders.checkIn.time} onChange={(e) => e.target.value && setReminder('checkIn', { time: e.target.value })} />
        )}
        <Toggle label="Stopping time" hint={`On work days at ${p.stopTime}.`} checked={p.reminders.windDown.enabled} onChange={(v) => setReminder('windDown', { enabled: v })} />
        <Toggle label="Weekly reflection" hint="Sundays." checked={p.reminders.weekly.enabled} onChange={(v) => setReminder('weekly', { enabled: v })} />
        {p.reminders.weekly.enabled && (
          <input type="time" aria-label="Weekly reminder time" className={inputClass} value={p.reminders.weekly.time} onChange={(e) => e.target.value && setReminder('weekly', { time: e.target.value })} />
        )}
      </Card>

      <SectionTitle>Your data</SectionTitle>
      <Card className="space-y-2">
        <p className="mb-1 text-sm text-muted">
          {data.checkIns.length} check-ins · {data.journal.length} journal entries · {data.goals.length} goals. Stored only on this device.
        </p>
        <Button variant="outline" className="w-full justify-start" onClick={exportData}>
          <Download className="size-4" /> Export a backup (JSON)
        </Button>
        <Button variant="outline" className="w-full justify-start" onClick={() => fileRef.current?.click()}>
          <Upload className="size-4" /> Restore from a backup
        </Button>
        <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
        <Button variant="danger" className="w-full justify-start" onClick={() => setConfirmReset(true)}>
          <Trash2 className="size-4" /> Delete all my data
        </Button>
      </Card>

      <SectionTitle>Privacy &amp; support</SectionTitle>
      <div className="card divide-y divide-border">
        <Link to="/privacy" className="flex items-center gap-3 p-4 active:bg-surface-2">
          <LockKeyhole className="size-5 text-primary" />
          <span className="flex-1 font-medium">Privacy information</span>
          <ChevronRight className="size-4 text-muted" />
        </Link>
        <Link to="/support" className="flex items-center gap-3 p-4 active:bg-surface-2">
          <HeartHandshake className="size-5 text-rose" />
          <span className="flex-1 font-medium">Get support</span>
          <ChevronRight className="size-4 text-muted" />
        </Link>
      </div>

      <p className="mt-8 text-center text-xs text-muted">
        Burnout Emotional Management {__APP_VERSION__}
        <br />A self-care companion, not a medical device. It does not diagnose or treat any condition.
      </p>

      <Sheet open={!!saved} onClose={() => setSaved(null)} title="Backup saved">
        <p className="text-[0.95rem] text-muted">
          Saved to <b className="text-text">{saved?.location}</b>. The file contains your personal entries in plain text, so keep it somewhere private.
        </p>
        {saved?.uri && (
          <Button className="mt-4 w-full" onClick={() => shareFile(saved.uri!, 'Burnout Care backup')}>
            <Share2 className="size-4" /> Share or save a copy
          </Button>
        )}
        <Button variant="outline" className="mt-2 w-full" onClick={() => setSaved(null)}>
          Done
        </Button>
      </Sheet>

      <Confirm
        open={!!pending}
        onClose={() => setPending(null)}
        danger={false}
        title="Restore this backup?"
        body={
          <>
            <p>
              It contains{' '}
              {Object.entries(pending?.counts ?? {})
                .map(([k, v]) => `${v} ${k}`)
                .join(', ')}
              .
            </p>
            <p className="mt-2">Restoring replaces everything currently in the app. Consider exporting your current data first.</p>
          </>
        }
        confirmLabel="Replace my data"
        onConfirm={() => {
          if (pending) {
            replaceAll(pending.data);
            notify('Backup restored');
          }
        }}
      />

      <Sheet open={!!importError} onClose={() => setImportError(null)} title="Couldn't restore">
        <p className="text-[0.95rem] text-muted">{importError} Nothing was changed.</p>
        <Button className="mt-4 w-full" onClick={() => setImportError(null)}>
          Okay
        </Button>
      </Sheet>

      <Confirm
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title="Delete all data?"
        body="This permanently removes every check-in, journal entry, goal, plan and setting from this device. It can't be undone. Export a backup first if you might want it later."
        confirmLabel="Delete everything"
        onConfirm={() => {
          resetAll();
          navigate('/welcome', { replace: true });
        }}
      />
    </Page>
  );
}
