# Burnout Emotional Management

A calm, private, offline-first Android app that helps people notice emotional exhaustion, ease daily stress and slowly rebuild a healthier balance between work, responsibilities and rest. Built with React, TypeScript, Vite, Tailwind CSS and Capacitor.

> **Self-care companion, not a medical tool.** The app never diagnoses burnout or any condition. Its summaries only describe what the user recorded, and it points people to professional and crisis support when check-ins look heavy.

## What's inside

| Area | Features |
|---|---|
| **Today** (home) | Greeting, one-tap mood check-in, today's mood/energy/stress/exhaustion, context-aware rest reminder (stopping time, long stretch without a break), start/stop work and breaks, today's priorities, suggested recovery exercises, weekly reflection prompt (Fri–Sun) |
| **Daily check-in** | 5 illustrated moods, energy / stress / emotional exhaustion 1–5 with plain words, 14 contributing factors + custom ones, optional note. One check-in per day (editing updates it); past days can be added from History. Very heavy check-ins gently offer breathing, the toolkit or support |
| **Today's plan** | Priority list with a personal limit of important tasks (gentle "your list is full" prompt), "if there's time" list, "This can wait" / "Move to tomorrow", unfinished items from earlier days ("Today" or "Let go"), working periods, breaks, daily stopping time |
| **Insights** | Last 7 / 30 days: averages with steady/higher/lower vs the previous period, mood strip or mood counts, energy/stress/exhaustion line chart, most common stress factors with "stress on days with X vs other days", recent check-in notes, full history, non-diagnostic wording |
| **Weekly reflection** | Week summary from local data (check-ins, moods, top factor, recovery moments, work hours, late finishes) + the 5 requested questions; browse earlier weeks |
| **Recovery** | 20 offline exercises in 8 categories (breathing, mindfulness, grounding, mental reset, journaling, gratitude, short breaks, end of day), 1–5 min each. Animated breathing guide (slow, box, 4-7-8) with duration choice, auto-advancing step guides, prompt exercises that save to the journal. Completion history |
| **Reset toolkit** | 14 quick actions organised by time (≈1 / 5 / 10+ min) and situation (at work, overwhelmed, can't switch off) |
| **Journal** | Free or guided entries (daily question + 8 prompts), optional mood and stress-trigger tags, accent-insensitive search, mood/trigger filters, edit and delete |
| **My goals** | Small recovery goals with a realistic "days per week" target, this-week dots and a 4-week mini chart. No streaks, no guilt: pause or delete any time. Personal work-life boundaries with suggestions |
| **Settings** | System/light/dark theme, larger text, reduce motion, name, stopping time, task limit, work days, reminders, JSON export + share, restore, delete all data, privacy info, support page, version |

UX rules followed throughout: no streaks, no "missed" language, no badges or scores, encouraging copy, nothing required, at most one gentle reminder of each kind and all reminders off by default.

## Requirements

| Tool | Version |
|---|---|
| Node.js | 22.12 or newer (Capacitor 8 CLI) |
| npm | 10+ |
| Android Studio | Recent stable with Android SDK 36 and JDK 21 (bundled) |

## Run in the browser

```bash
npm install
npm run dev          # http://localhost:5173
npm test             # 25 unit tests (Vitest)
npm run build        # type-check + production build into dist/
```

Browser smoke test (44 checks through the real UI at phone size: every screen, persistence after reload, corrupted-storage recovery, export/restore, delete-all, no network requests, no console errors, no horizontal overflow at 320 px):

```bash
npm run build && npx vite preview --port 4173 &
node scripts/smoke-test.mjs              # light theme, screenshots in e2e-output/light
THEME=dark node scripts/smoke-test.mjs   # dark theme
```

## Build the Android app

The `android/` project is already generated and synced.

```bash
npm install
npm run build
npx cap sync android     # copies dist/ into the Android project
npx cap open android     # opens Android Studio
```

In Android Studio:

1. Wait for Gradle sync (the first run downloads Gradle and the Android libraries).
2. Plug in a phone with USB debugging, or start an emulator, and press **Run ▶**.
3. For Google Play: **Build → Generate Signed App Bundle / APK… → Android App Bundle**, create or choose an upload keystore, build `release`. Keep the keystore safe; every update needs it.

After any web change: `npm run build && npx cap sync android`.

Android configuration already applied:

- `appId` `com.burnoutcare.app`, `versionName 1.0.0`, `versionCode 1`, minSdk 24, target/compile SDK 36.
- Launcher label **"Burnout Care"** (the full name is cut off on most home screens). Change `app_name` in `android/app/src/main/res/values/strings.xml` if you prefer another label. The in-app title and store listing use the full name.
- **No `INTERNET` permission** (`tools:node="remove"`); the bundled app is served locally by Capacitor.
- **`allowBackup="false"`** and data-extraction rules that exclude everything, so emotional data never goes to Google cloud backup or device-to-device transfer. Users move data with the JSON backup.
- `POST_NOTIFICATIONS` for optional reminders (asked only when the user turns one on). `SCHEDULE_EXACT_ALARM` is removed, so reminders are inexact and the app needs no exact-alarm declaration on Play.
- Storage permission only for Android 10 and older (saving backups to Documents).
- Android 12+ SplashScreen API; adaptive launcher icons and splash images generated from the PNGs in `assets/` (`npx @capacitor/assets generate --android`; `scripts/make-assets.mjs` draws the previous artwork and would overwrite them). The full-screen opening artwork is `public/splash.webp`, shown by `index.html` and faded out by `src/splash.ts` (Android 12+ only allows an icon in the system splash). Monochrome notification icon `ic_stat_leaf`.
- Edge-to-edge with safe-area insets; status-bar icons follow the theme. `adjustResize` keeps the keyboard off text fields.
- Back button: closes a sheet → goes back → from a tab returns to Today → on Today, press twice to exit.

## Project structure

```
src/
  types.ts          All persisted data types
  lib/storage.ts    The only module that touches localStorage: defaults, sanitize, backup copy, export/import
  lib/insights.ts   Pure summaries: averages, series, trends, factor counts/impact, work time, goal weeks, weekly summary, strain hint
  lib/journal.ts    Journal search and filters
  lib/reminders.ts  Local notifications (check-in, stopping time, weekly)
  lib/files.ts      Save/share backup files (Filesystem + Share on Android, download in browser)
  lib/date.ts       Local-calendar date helpers
  content/          Exercises, toolkit, moods, factors, prompts, goal/boundary ideas, rest notes, support lines
  state/store.tsx   React context: actions, persistence, toasts
  components/       ui.tsx (buttons, chips, sheets, mood faces…), charts.tsx (SVG charts), layout.tsx
  pages/            Onboarding, Home, CheckIn, Plan, Insights, History, Reflection, Recovery, Exercise,
                    Toolkit, Journal, JournalEdit, Goals, Settings, Support, Privacy
  __tests__/        Unit tests
scripts/            smoke-test.mjs, make-assets.mjs
assets/             Icon and splash sources       store/  Play Store icon 512 and feature graphic 1024×500
android/            Capacitor Android project
```

Dependencies are deliberately few: React, React Router, lucide-react icons, and the Capacitor core/app/splash/local-notifications/filesystem/share plugins. Charts are hand-written SVG; no chart, state or UI library.

## Data architecture

- One JSON document in `localStorage` under `bem:data`, written on every change. The previous good copy is kept under `bem:data:backup`.
- **Sections:** `prefs` (theme, text size, motion, name, stopping time, task limit, work days, custom factors, reminder settings), `checkIns`, `journal`, `exerciseLogs`, `goals` (with the days they were done), `boundaries`, `priorities`, `workDays` (work and break time spans per day), `reflections` (one per week).
- **No duplication:** mood history, stress-factor statistics, trends and summaries are computed from check-ins and never stored. One check-in per day and one reflection per week are enforced on save and on load.
- **Corruption handling:** on load every record is validated; bad fields get defaults, broken records are dropped. If the document can't be parsed, the raw text is kept under `bem:data:corrupt`, the backup copy is loaded (or defaults), and the user sees a calm explanation. Storage-full errors show a message instead of failing silently.
- **Schema version** with a `migrate()` hook; backups from a newer app version are refused rather than misread.
- **Export:** full JSON (`burnout-care-backup-YYYY-MM-DD.json`) saved to `Documents/BurnoutCare/` on Android, then optionally shared. **Restore** validates the file and asks before replacing. **Delete all** removes every key.
- localStorage (≈5 MB) holds years of daily entries for one person; IndexedDB was not needed. Storage is isolated in `storage.ts` if that ever changes.

## Privacy & emotional safety

- No account, no backend, no cloud sync, no analytics, ads or third-party SDKs, no network access.
- Exported files are plain text; the app says so when saving.
- Onboarding states clearly that the app is not a medical tool and how to reach crisis help.
- When several recent check-ins are very heavy, Today shows a gentle card linking to **Get support** (crisis lines for Indonesia, the US, UK & Ireland, an international directory, and when to see a professional). Numbers were checked in December 2026; review them before each release.

## Play Store checklist

- Category **Health & Fitness** (or Lifestyle). Content rating questionnaire: no user interaction, no sharing.
- Data safety: **No data collected, no data shared**; data is stored on the device only.
- Health apps declaration: it is a wellness / self-care app, **not** a medical device; keep the listing free of diagnosis or treatment claims.
- A privacy policy URL is required. A short one is enough, e.g. *"Burnout Emotional Management does not collect, upload or share any personal data. Everything you enter is stored only on your device. The app has no internet access, accounts, analytics or ads. You can export or delete your data at any time."*
- Graphics: `store/store-icon-512.png`, `store/store-feature-1024x500.png`, phone screenshots in `screenshots/`.
- Use the internal testing track and review the pre-launch report first.

## Manual test checklist on a phone

- [ ] Onboarding → check-in in under a minute → Today shows it; edit it; no duplicates.
- [ ] Plan: hit the important-task limit, postpone, move to tomorrow, record work and a break.
- [ ] Insights after a few days; weekly reflection saves.
- [ ] Breathing exercise with the screen on; pause/resume; completion screen.
- [ ] Journal: guided entry, search, filter, edit, delete.
- [ ] Goals: add, mark today, pause, resume; add a boundary.
- [ ] Turn on a reminder → permission prompt → reminder arrives (inexact timing is expected).
- [ ] Export (Files → Documents/BurnoutCare), share, Delete all, Restore.
- [ ] Airplane mode: everything works. Force-close and reopen: data is still there.
- [ ] Dark mode, larger text, back button behaviour.

## Licence notes

Inter typeface © The Inter Project Authors, SIL Open Font License 1.1. Icons: Lucide (ISC).
