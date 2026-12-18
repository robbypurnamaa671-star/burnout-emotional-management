import { Capacitor } from '@capacitor/core';
import { LocalNotifications, type LocalNotificationSchema } from '@capacitor/local-notifications';
import type { Prefs } from '@/types';

/**
 * Gentle, local-only reminders (no server, no push). At most one check-in reminder a day,
 * one at the stopping time on work days, and one a week for the reflection. All off by default.
 * Wording never mentions streaks, missed days or anything to "catch up" on.
 */

const ID_CHECKIN = 1;
const ID_WINDDOWN_BASE = 10; // + weekday 0..6
const ID_WEEKLY = 20;
const ALL_IDS = [ID_CHECKIN, ID_WEEKLY, ...[0, 1, 2, 3, 4, 5, 6].map((d) => ID_WINDDOWN_BASE + d)];

export const remindersSupported = () => Capacitor.isNativePlatform();

export async function ensurePermission(): Promise<boolean> {
  if (!remindersSupported()) return false;
  try {
    let p = await LocalNotifications.checkPermissions();
    if (p.display === 'prompt' || p.display === 'prompt-with-rationale') p = await LocalNotifications.requestPermissions();
    return p.display === 'granted';
  } catch {
    return false;
  }
}

const hm = (t: string) => {
  const [hour, minute] = t.split(':').map(Number);
  return { hour, minute };
};

export function buildSchedule(prefs: Prefs): LocalNotificationSchema[] {
  const r = prefs.reminders;
  const out: LocalNotificationSchema[] = [];
  if (r.checkIn.enabled)
    out.push({
      id: ID_CHECKIN,
      title: 'How are you today?',
      body: 'A quick check-in, whenever you\u2019re ready. Skipping is fine too.',
      schedule: { on: hm(r.checkIn.time), allowWhileIdle: true },
    });
  if (r.windDown.enabled)
    for (const d of prefs.workDays)
      out.push({
        id: ID_WINDDOWN_BASE + d,
        title: 'It\u2019s your stopping time',
        body: 'Whatever is unfinished can wait until tomorrow. Time to rest.',
        // Capacitor weekdays: 1 = Sunday ... 7 = Saturday.
        schedule: { on: { weekday: d + 1, ...hm(prefs.stopTime) }, allowWhileIdle: true },
      });
  if (r.weekly.enabled)
    out.push({
      id: ID_WEEKLY,
      title: 'Your week, gently',
      body: 'A few minutes to look back on the week, if you\u2019d like.',
      schedule: { on: { weekday: 1, ...hm(r.weekly.time) }, allowWhileIdle: true },
    });
  return out;
}

export async function syncReminders(prefs: Prefs): Promise<void> {
  if (!remindersSupported()) return;
  try {
    await LocalNotifications.cancel({ notifications: ALL_IDS.map((id) => ({ id })) });
    const list = buildSchedule(prefs);
    if (!list.length) return;
    const p = await LocalNotifications.checkPermissions();
    if (p.display !== 'granted') return;
    await LocalNotifications.schedule({ notifications: list });
  } catch {
    /* Reminders are a nice-to-have; never break the app over them. */
  }
}
