/** All persisted data. Dates are local calendar days as 'YYYY-MM-DD'; times are 'HH:MM'. */

export type Mood = 'calm' | 'okay' | 'low' | 'tense' | 'drained';
export type Level = 1 | 2 | 3 | 4 | 5;
export type ThemePref = 'system' | 'light' | 'dark';

export interface CheckIn {
  id: string;
  date: string;
  mood: Mood;
  energy: Level;
  stress: Level;
  exhaustion: Level;
  factors: string[];
  note: string;
  createdAt: number;
  updatedAt: number;
}

export interface JournalEntry {
  id: string;
  date: string;
  title: string;
  body: string;
  mood: Mood | null;
  triggers: string[];
  /** Guided question this entry answers, if any. */
  prompt: string | null;
  createdAt: number;
  updatedAt: number;
}

export interface ExerciseLog {
  id: string;
  exerciseId: string;
  date: string;
  at: number;
  seconds: number;
}

export interface Goal {
  id: string;
  title: string;
  /** How many days a week feels realistic. Progress is shown against this, never as a streak. */
  daysPerWeek: number;
  /** Days the goal was done. */
  done: string[];
  archived: boolean;
  createdAt: number;
}

export interface Boundary {
  id: string;
  text: string;
  createdAt: number;
}

export type PriorityStatus = 'todo' | 'done' | 'later';
export interface Priority {
  id: string;
  date: string;
  text: string;
  important: boolean;
  status: PriorityStatus;
  createdAt: number;
}

export interface TimeSpan {
  start: string;
  end: string | null;
}

/** One record per day for working hours and breaks. */
export interface WorkDay {
  date: string;
  work: TimeSpan[];
  breaks: TimeSpan[];
}

export interface WeeklyReflection {
  id: string;
  /** Monday of the week. */
  weekStart: string;
  answers: Record<string, string>;
  createdAt: number;
  updatedAt: number;
}

export interface ReminderSettings {
  checkIn: { enabled: boolean; time: string };
  windDown: { enabled: boolean };
  weekly: { enabled: boolean; time: string };
}

export interface Prefs {
  name: string;
  theme: ThemePref;
  textSize: 'normal' | 'large';
  reduceMotion: boolean;
  onboarded: boolean;
  maxImportant: number;
  stopTime: string;
  workDays: number[]; // 0 = Sunday
  customFactors: string[];
  reminders: ReminderSettings;
}

export interface AppData {
  schemaVersion: number;
  prefs: Prefs;
  checkIns: CheckIn[];
  journal: JournalEntry[];
  exerciseLogs: ExerciseLog[];
  goals: Goal[];
  boundaries: Boundary[];
  priorities: Priority[];
  workDays: WorkDay[];
  reflections: WeeklyReflection[];
}
