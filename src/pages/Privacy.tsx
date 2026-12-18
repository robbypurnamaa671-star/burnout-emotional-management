import { Page } from '@/components/layout';
import { Card } from '@/components/ui';

const POINTS: [string, string][] = [
  ['No account', 'There is no sign-up or login. The app doesn\u2019t know who you are.'],
  ['Stored only on this device', 'Check-ins, journal entries, goals, plans and settings are saved in the app\u2019s private storage on your phone.'],
  ['No internet access', 'The Android app has no internet permission. Nothing is uploaded, synced or sent anywhere.'],
  ['No analytics, ads or tracking', 'There are no third-party SDKs, trackers or advertising in the app.'],
  ['Not in cloud backups', 'Android\u2019s automatic cloud backup is turned off for this app, so your entries don\u2019t leave the phone without you.'],
  ['You are in control', 'Export your data as a JSON file at any time, or delete everything in Settings. Uninstalling the app also removes all of it.'],
  ['Backup files are readable', 'An exported file contains your entries in plain text. Store or share it with care.'],
  ['Reminders are local', 'If you turn on reminders, they are scheduled on your phone. No server is involved.'],
];

export default function Privacy() {
  return (
    <Page title="Privacy" back>
      <p className="text-[0.95rem] text-muted">Your emotional life is personal. This app is built so that it stays that way.</p>
      <div className="mt-4 space-y-2.5">
        {POINTS.map(([t, b]) => (
          <Card key={t} className="p-4">
            <p className="font-semibold">{t}</p>
            <p className="mt-0.5 text-[0.92rem] text-muted">{b}</p>
          </Card>
        ))}
      </div>
      <Card className="mt-4 bg-sky-soft">
        <p className="font-semibold">Not medical advice</p>
        <p className="mt-0.5 text-[0.92rem]">
          Burnout Emotional Management is a self-care and self-reflection tool. Its summaries only describe what you recorded. It does not diagnose burnout or any mental health condition, and it is not a
          substitute for professional care.
        </p>
      </Card>
    </Page>
  );
}
