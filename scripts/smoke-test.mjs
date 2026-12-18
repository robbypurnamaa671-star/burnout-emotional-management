// Browser smoke test through the real UI at phone size.
// Needs playwright-core (devDependency), a Chrome/Chromium install, and
// `npm run build && npx vite preview --port 4173` running.
// Run: node scripts/smoke-test.mjs   (CHROME_PATH=/path/to/chrome, THEME=dark to override)
import { chromium } from 'playwright-core';
import fs from 'node:fs';

const base = process.env.BASE_URL ?? 'http://localhost:4173/';
const chrome = process.env.CHROME_PATH ?? '/usr/bin/google-chrome';
const theme = process.env.THEME ?? 'light';
const out = `./e2e-output/${theme}`;
fs.mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ executablePath: chrome, args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 360, height: 760 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, colorScheme: theme, acceptDownloads: true });
const page = await ctx.newPage();
const external = [];
const errors = [];
page.on('request', (r) => {
  const u = r.url();
  if (!u.startsWith(base) && !u.startsWith('data:') && !u.startsWith('blob:')) external.push(u);
});
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
let fails = 0;
const check = (cond, msg) => {
  if (!cond) fails++;
  console.log((cond ? 'PASS ' : 'FAIL ') + msg);
};
const shot = async (n, full = false) => (await page.waitForTimeout(320), page.screenshot({ path: `${out}/${n}.png`, fullPage: full && process.env.FULL === "1" }));
const go = async (hash) => {
  await page.goto(`${base}#${hash}`);
  await page.waitForTimeout(200);
};
const data = () => page.evaluate(() => JSON.parse(localStorage.getItem('bem:data') ?? 'null'));
const noOverflow = async (label) => {
  const o = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check(o <= 0, `no horizontal overflow: ${label}`);
};
const dayKey = (offset = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// Onboarding
await page.goto(base);
await page.waitForURL(/#\/welcome/);
await shot('01-welcome');
await page.getByRole('button', { name: 'Get started' }).click();
await shot('02-before-you-begin');
await page.getByRole('button', { name: 'I understand' }).click();
await page.getByPlaceholder('Your first name (optional)').fill('Alex');
await shot('03-defaults');
await page.getByRole('button', { name: 'Start' }).click();
await page.waitForURL((u) => u.hash === '#/');
await shot('04-home-empty');
check((await data())?.prefs.onboarded === true, 'onboarding saved');
check(await page.getByRole('heading', { name: /Good|Still up/ }).isVisible(), 'greeting shown');
await noOverflow('home');

// Check-in from a mood face
await page.getByRole('button', { name: 'Tense' }).first().click();
await page.waitForURL(/check-in\?mood=tense/);
check(await page.getByRole('button', { name: 'Save check-in' }).isDisabled(), 'save disabled until levels chosen');
await page.getByRole('button', { name: /^Energy 2 of 5/ }).click();
await page.getByRole('button', { name: /^Stress 4 of 5/ }).click();
await page.getByRole('button', { name: /^Emotional exhaustion 3 of 5/ }).click();
await page.getByRole('button', { name: 'Deadlines' }).click();
await page.getByRole('button', { name: 'Workload' }).click();
await page.getByLabel('Anything you want to note?').fill('Two deadlines moved up. Skipped lunch.');
await shot('05-check-in');
await page.getByRole('button', { name: 'Save check-in' }).click();
await page.waitForURL((u) => u.hash === '#/');
const d1 = await data();
check(d1.checkIns.length === 1 && d1.checkIns[0].mood === 'tense' && d1.checkIns[0].factors.length === 2, 'check-in saved');
await shot('06-home-checked-in');

// Edit same day: no duplicate
await go('/check-in');
await page.getByRole('button', { name: /^Energy 3 of 5/ }).click();
await page.getByRole('button', { name: 'Update check-in' }).click();
await page.waitForTimeout(200);
const d2 = await data();
check(d2.checkIns.length === 1 && d2.checkIns[0].energy === 3, 'editing keeps one check-in per day');

// Plan: priorities and limit
await go('/plan');
const add = async (t) => {
  await page.getByLabel('New task').fill(t);
  await page.getByRole('button', { name: 'Add', exact: true }).click();
};
await add('Send project draft');
await add('Reply to Dana');
await add('Book dentist');
await add('Clean inbox');
check(await page.getByText('Your important list is full').isVisible(), 'gentle limit at max important tasks');
await shot('07-plan-limit');
await page.getByRole('button', { name: /Add as/ }).click();
check((await data()).priorities.length === 4, 'four tasks saved (one as if-there\u2019s-time)');
await page.getByRole('button', { name: 'Options for Book dentist' }).click();
await page.getByRole('button', { name: 'This can wait' }).click();
check((await data()).priorities.find((p) => p.text === 'Book dentist').status === 'later', 'task postponed');
await page.getByRole('button', { name: /Add work period/ }).click();
await page.getByLabel('Work periods 1 start').fill('09:00');
await page.getByLabel('Work periods 1 end').fill('12:30');
await shot('08-plan', true);
await noOverflow('plan');
check((await data()).workDays[0].work[0].end === '12:30', 'work period recorded');

// Home: start work + break
await go('/');
await page.getByRole('button', { name: 'Start work' }).click();
await page.getByRole('button', { name: 'Take a break' }).click();
check((await data()).workDays[0].breaks.length === 1, 'break started');
await page.getByRole('button', { name: 'End break' }).click();
await page.getByRole('button', { name: 'Send project draft' }).click();
check((await data()).priorities.find((p) => p.text === 'Send project draft').status === 'done', 'priority checked from home');
await shot('09-home-day', true);

// Seed 3 weeks of history for Insights screenshots
await page.evaluate((days) => {
  const d = JSON.parse(localStorage.getItem('bem:data'));
  const moods = ['okay', 'tense', 'drained', 'low', 'okay', 'calm', 'calm', 'tense', 'okay', 'drained', 'okay', 'calm', 'calm', 'okay', 'tense', 'low', 'okay', 'calm', 'okay', 'tense'];
  const facs = [['Deadlines', 'Workload'], ['Lack of sleep'], ['Workload', 'Long hours'], ['Financial pressure'], [], ['Relationships'], [], ['Deadlines'], ['Workload'], ['Deadlines', 'Lack of sleep'], [], [], ['Family duties'], ['Workload'], ['Deadlines'], ['Lack of sleep'], [], [], ['Workload'], ['Deadlines']];
  days.forEach((date, i) => {
    if (d.checkIns.some((c) => c.date === date)) return;
    const m = moods[i % moods.length];
    const heavy = m === 'drained' || m === 'tense';
    d.checkIns.push({
      id: 'seed-' + i, date, mood: m,
      energy: heavy ? 2 : m === 'calm' ? 4 : 3,
      stress: heavy ? 4 : m === 'calm' ? 2 : 3,
      exhaustion: m === 'drained' ? 4 : heavy ? 3 : 2,
      factors: facs[i % facs.length],
      note: i % 6 === 0 ? 'Long day of meetings. A short walk after lunch helped more than I expected.' : '',
      createdAt: 1, updatedAt: 1,
    });
  });
  d.checkIns.sort((a, b) => a.date.localeCompare(b.date));
  d.exerciseLogs.push({ id: 'seed-e', exerciseId: 'slow-breathing', date: days.at(-2), at: 1, seconds: 180 });
  localStorage.setItem('bem:data', JSON.stringify(d));
}, Array.from({ length: 20 }, (_, i) => dayKey(i - 20)));
await page.reload();

await go('/insights');
check(await page.getByText('Most common stress factors').isVisible(), 'insights render');
await shot('10-insights-week', true);
await page.getByRole('radio', { name: 'Last 30 days' }).click();
await shot('11-insights-month', true);
await noOverflow('insights');
await go('/history');
const hc = await page.locator('a[href*="check-in?date="]').count();
check(hc >= 20, `history lists check-ins (${hc})`);
await shot('12-history');

// Weekly reflection
await go('/reflection');
await page.getByLabel('What made you feel most exhausted this week?').fill('Back-to-back deadlines.');
await page.getByLabel('What is one thing you would like to change next week?').fill('Leave work at 6 at least three days.');
await page.getByRole('button', { name: 'Save reflection' }).click();
check((await data()).reflections.length === 1, 'reflection saved');
await shot('13-reflection', true);

// Recovery + exercises
await go('/recovery');
await shot('14-recovery');
await page.getByRole('button', { name: 'Grounding' }).click();
check((await page.locator('a[href*="/exercise/"]').count()) === 2, 'category filter');
await go('/exercise/box-breathing');
await page.getByRole('button', { name: '1 min' }).click();
await page.getByRole('button', { name: 'Begin' }).click();
await page.waitForTimeout(2500);
await shot('15-breathing');
await page.getByRole('button', { name: 'I’m done' }).click();
check(await page.getByText('Thank you for pausing').isVisible(), 'exercise completion screen');
const logs = (await data()).exerciseLogs.length;
await go('/exercise/feet-on-floor');
await page.getByRole('button', { name: 'Begin' }).click();
await shot('16-steps');
for (let i = 0; i < 3; i++) await page.getByRole('button', { name: /Next|Finish/ }).click();
check((await data()).exerciseLogs.length === logs, 'very short sessions are not logged as practice');
await go('/exercise/three-good-things');
await page.getByLabel('One good thing today:').fill('Warm tea in the morning');
await page.getByRole('button', { name: 'Save to journal' }).click();
check((await data()).journal.length === 1, 'prompt exercise saved to journal');

// Toolkit
await go('/toolkit');
await page.getByRole('button', { name: 'Overwhelmed' }).click();
await shot('17-toolkit', true);
await page.getByRole('button', { name: /Talk to someone you trust/ }).click();
check((await data()).exerciseLogs.some((l) => l.exerciseId === 't-call'), 'toolkit item marked done');

// Journal
await go('/journal');
await shot('18-journal');
await page.getByRole('link', { name: /Write about it/ }).click();
await page.getByLabel('Title').fill('Monday meetings');
await page.getByLabel('Entry', { exact: true }).fill('Felt exhausted after the third meeting. I want to block focus time on Mondays.');
await page.getByRole('button', { name: 'Drained' }).click();
await page.getByRole('button', { name: 'Workload' }).click();
await shot('19-journal-entry');
await page.getByRole('button', { name: 'Save entry' }).click();
await page.waitForURL(/#\/journal$/);
await page.getByLabel('Search journal').fill('focus');
check((await page.locator('a[href^="#/journal/"]:not([href*="new"])').count()) === 1, 'journal search');
await shot('20-journal-search');
await page.locator('a[href^="#/journal/"]:not([href*="new"])').first().click();
await page.getByLabel('Entry', { exact: true }).fill('Edited entry text about focus time.');
await page.getByRole('button', { name: 'Save entry' }).click();
check((await data()).journal.some((j) => j.body === 'Edited entry text about focus time.'), 'journal edit');
await page.locator('a[href^="#/journal/"]:not([href*="new"])').first().click();
await page.getByRole('button', { name: 'Delete entry' }).click();
await page.getByRole('button', { name: 'Delete', exact: true }).click();
await page.waitForTimeout(200);
check((await data()).journal.length === 1, 'journal delete');

// Goals & boundaries
await go('/goals');
await shot('21-goals-empty');
await page.getByRole('button', { name: 'Choose a goal' }).click();
await page.getByRole('button', { name: 'Take regular breaks during work' }).click();
await page.getByRole('button', { name: 'Add goal' }).click();
await page.getByRole('button', { name: /^Add$/ }).first().click();
await page.getByRole('button', { name: 'Practise a breathing exercise' }).click();
await page.getByRole('button', { name: 'Add goal' }).click();
await page.getByRole('button', { name: 'I did this today' }).first().click();
check((await data()).goals.length === 2 && (await data()).goals[0].done.length === 1, 'goals added and day marked');
await page.getByRole('button', { name: 'Add a boundary' }).click();
await page.getByRole('button', { name: /I don’t answer work messages/ }).click();
await page.getByRole('button', { name: 'Add boundary' }).click();
check((await data()).boundaries.length === 1, 'boundary added');
await shot('22-goals', true);
await noOverflow('goals');

// Settings, export, theme
await go('/settings');
await shot('23-settings', true);
const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Export a backup/ }).click()]);
const file = `${out}/backup.json`;
await download.saveAs(file);
const exported = JSON.parse(fs.readFileSync(file, 'utf8'));
check(exported.app === 'burnout-emotional-management' && exported.checkIns.length >= 20, 'JSON export');
await page.getByRole('button', { name: 'Done' }).click();
await page.getByRole('radio', { name: theme === 'dark' ? 'Light' : 'Dark' }).click();
check(await page.evaluate(() => document.documentElement.classList.contains('dark')) === (theme !== 'dark'), 'theme switch');
await go('/');
await shot('24-home-other-theme', true);
await go('/insights');
await shot('25-insights-other-theme', true);
await go('/settings');
await page.getByRole('radio', { name: 'System' }).click();
await go('/support');
await shot('26-support', true);

// Persistence after reload
await page.reload();
await page.waitForTimeout(200);
check((await data()).goals.length === 2, 'data persists after reload');

// Corrupted storage is handled
await page.evaluate(() => localStorage.setItem('bem:data', '{broken'));
await page.reload();
await page.waitForTimeout(300);
check(await page.getByText("Some saved data couldn't be read").isVisible(), 'corruption notice shown');
await page.getByRole('button', { name: 'Okay' }).click();

// Restore from export
await go('/settings');
await page.locator('input[type=file]').setInputFiles(file);
await page.getByRole('button', { name: 'Replace my data' }).click();
check((await data()).checkIns.length === exported.checkIns.length, 'restore from backup');

// Heavy check-in shows support options
await go(`/check-in?date=${dayKey(-1)}`);
await page.getByRole('button', { name: 'Drained' }).click();
await page.getByRole('button', { name: /^Energy 1 of 5/ }).click();
await page.getByRole('button', { name: /^Stress 5 of 5/ }).click();
await page.getByRole('button', { name: /^Emotional exhaustion 5 of 5/ }).click();
await page.getByRole('button', { name: 'Update check-in' }).click();
check(await page.getByText('That sounds like a hard day').isVisible(), 'heavy day offers support');
await shot('27-hard-day');

// Narrow screen
await page.setViewportSize({ width: 320, height: 640 });
for (const h of ['/', '/plan', '/insights', '/journal', '/goals', '/recovery', '/settings']) {
  await go(h);
  await noOverflow(`${h} at 320px`);
}
await page.setViewportSize({ width: 360, height: 760 });

// Delete all
await go('/settings');
await page.getByRole('button', { name: 'Delete all my data' }).click();
await page.getByRole('button', { name: 'Delete everything' }).click();
await page.waitForURL(/#\/welcome/);
check((await data()) === null || (await data()).checkIns.length === 0, 'all data deleted');

check(external.length === 0, `no network requests outside the app (${external.length})`);
check(errors.length === 0, `no console errors${errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''}`);
await browser.close();
console.log(fails ? `\n${fails} check(s) failed` : '\nAll checks passed');
process.exit(fails ? 1 : 0);
