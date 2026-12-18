import type { Mood } from '@/types';

export const MOOD_INFO: Record<Mood, { label: string; hint: string; tone: 'primary' | 'sky' | 'lav' | 'sand' | 'rose' }> = {
  calm: { label: 'Calm', hint: 'Settled, at ease', tone: 'primary' },
  okay: { label: 'Okay', hint: 'Getting by', tone: 'sky' },
  low: { label: 'Low', hint: 'Flat, sad or down', tone: 'lav' },
  tense: { label: 'Tense', hint: 'Anxious, on edge', tone: 'sand' },
  drained: { label: 'Drained', hint: 'Empty, worn out', tone: 'rose' },
};

export const LEVEL_WORDS = {
  energy: ['Very low', 'Low', 'Some', 'Good', 'High'],
  stress: ['Very low', 'Low', 'Moderate', 'High', 'Very high'],
  exhaustion: ['None', 'A little', 'Noticeable', 'Heavy', 'Overwhelming'],
} as const;

export const DEFAULT_FACTORS = [
  'Workload',
  'Deadlines',
  'Long hours',
  'Lack of sleep',
  'Financial pressure',
  'Relationships',
  'Family duties',
  'Personal responsibilities',
  'Studies',
  'Health',
  'Commute',
  'Conflict',
  'Uncertainty',
  'Too much screen time',
];

/** Quick toolkit: short actions for overwhelming moments, grouped by time and situation. */
export type ToolTime = '1' | '5' | '10';
export type ToolSituation = 'work' | 'overwhelmed' | 'switch-off' | 'anywhere';

export interface ToolkitItem {
  id: string;
  title: string;
  detail: string;
  time: ToolTime;
  situations: ToolSituation[];
  /** Opens a guided exercise instead of a simple card. */
  exerciseId?: string;
}

export const TOOL_TIME_LABEL: Record<ToolTime, string> = { '1': 'About 1 minute', '5': 'About 5 minutes', '10': '10 minutes or more' };
export const SITUATION_LABEL: Record<ToolSituation, string> = {
  anywhere: 'Anywhere',
  work: 'At work',
  overwhelmed: 'Overwhelmed',
  'switch-off': 'Can\u2019t switch off',
};

export const TOOLKIT: ToolkitItem[] = [
  { id: 't-breathe', title: 'Practise slow breathing', detail: 'In for 4, out for 6, for a few rounds.', time: '1', situations: ['anywhere', 'overwhelmed', 'work'], exerciseId: 'slow-breathing' },
  { id: 't-feet', title: 'Feet on the floor', detail: 'Press your feet down and notice the ground.', time: '1', situations: ['work', 'overwhelmed'], exerciseId: 'feet-on-floor' },
  { id: 't-screen', title: 'Step away from the screen', detail: 'Look at something far away and let your eyes rest.', time: '1', situations: ['work', 'anywhere'], exerciseId: 'eye-rest' },
  { id: 't-water', title: 'Drink a glass of water', detail: 'Small physical care counts. Sip it slowly.', time: '1', situations: ['anywhere', 'work'] },
  { id: 't-write', title: 'Write down what is bothering you', detail: 'Getting it out of your head makes room to breathe.', time: '5', situations: ['overwhelmed', 'switch-off'], exerciseId: 'brain-dump' },
  { id: 't-control', title: 'Find one thing you can control', detail: 'Separate what is yours to handle from what is not.', time: '5', situations: ['overwhelmed'], exerciseId: 'control-circle' },
  { id: 't-reduce', title: 'Reduce today\u2019s expectations', detail: 'Decide what "good enough" looks like for today.', time: '5', situations: ['work', 'overwhelmed'], exerciseId: 'shrink-the-day' },
  { id: 't-break', title: 'Take a five-minute break', detail: 'Water, a stretch, a window. Nothing to achieve.', time: '5', situations: ['work', 'anywhere'], exerciseId: 'five-minute-break' },
  { id: 't-ground', title: '5-4-3-2-1 grounding', detail: 'Use your senses to come back to the present.', time: '5', situations: ['overwhelmed', 'anywhere'], exerciseId: 'five-senses' },
  { id: 't-walk', title: 'Take a short walk', detail: 'Even around the room or building. Notice what you see.', time: '10', situations: ['work', 'switch-off', 'anywhere'] },
  { id: 't-disconnect', title: 'Disconnect from work for a while', detail: 'Turn off work notifications or close the laptop for a set time.', time: '10', situations: ['switch-off', 'work'] },
  { id: 't-close', title: 'Close the workday', detail: 'Note what is unfinished, then let it rest until tomorrow.', time: '5', situations: ['switch-off'], exerciseId: 'close-the-day' },
  { id: 't-call', title: 'Talk to someone you trust', detail: 'A short call or message to someone who makes you feel lighter.', time: '10', situations: ['overwhelmed', 'anywhere'] },
  { id: 't-relax', title: 'Tense and release', detail: 'Let your body drop the tension it has been holding.', time: '5', situations: ['switch-off', 'anywhere'], exerciseId: 'progressive-relax' },
];

export const GOAL_PRESETS: { title: string; daysPerWeek: number }[] = [
  { title: 'Take regular breaks during work', daysPerWeek: 5 },
  { title: 'Stop working at a reasonable time', daysPerWeek: 5 },
  { title: 'No work messages in the hour before bed', daysPerWeek: 5 },
  { title: 'Spend time on a hobby', daysPerWeek: 2 },
  { title: 'Practise a breathing exercise', daysPerWeek: 3 },
  { title: 'Keep a consistent bedtime', daysPerWeek: 5 },
  { title: 'Get some fresh air or daylight', daysPerWeek: 4 },
  { title: 'Eat lunch away from my desk', daysPerWeek: 3 },
];

export const BOUNDARY_SUGGESTIONS = [
  'I don\u2019t answer work messages after my stopping time.',
  'I take a real lunch break, away from my screen.',
  'Weekends are mostly for rest and people I care about.',
  'I can say "Let me get back to you" instead of yes straight away.',
  'I don\u2019t check email in bed.',
  'I keep one evening a week completely free.',
];

export const JOURNAL_PROMPTS = [
  'What felt heaviest today, and why?',
  'What drained my energy, and what gave some back?',
  'What am I expecting of myself that might be unrealistic?',
  'If I could change one thing about this week, what would it be?',
  'What would I tell a friend who felt the way I do right now?',
  'What do I need more of, and what do I need less of?',
  'When did I feel most like myself recently?',
  'What boundary would make my days easier?',
];

export const REFLECTION_QUESTIONS: { id: string; text: string }[] = [
  { id: 'exhausting', text: 'What made you feel most exhausted this week?' },
  { id: 'helped', text: 'What helped you feel better?' },
  { id: 'rest', text: 'Did you give yourself enough time to rest?' },
  { id: 'overwhelming', text: 'Which responsibilities felt overwhelming?' },
  { id: 'change', text: 'What is one thing you would like to change next week?' },
];

/** Gentle rotating reminders. Never about productivity or streaks. */
export const REST_NOTES = [
  'Rest is part of the work, not a reward for finishing it.',
  'You don\u2019t have to earn a break.',
  'A slower day is still a day you showed up for.',
  'It\u2019s okay to do less when you have less to give.',
  'Small pauses add up. One slow breath counts.',
  'Your worth isn\u2019t measured by how much you got done.',
  'Unfinished tasks will still be there tomorrow. You need rest tonight.',
  'Drink some water, unclench your jaw, drop your shoulders.',
];

export interface SupportLine {
  region: string;
  name: string;
  contact: string;
}

/** Shown on the Support page. Numbers were checked in December 2026; users are told to verify locally. */
export const SUPPORT_LINES: SupportLine[] = [
  { region: 'Indonesia', name: 'Healing119 (Ministry of Health)', contact: 'Call 119, or visit healing119.id' },
  { region: 'Indonesia & EU', name: 'Emergency services', contact: '112' },
  { region: 'United States', name: '988 Suicide & Crisis Lifeline', contact: 'Call or text 988' },
  { region: 'UK & Ireland', name: 'Samaritans', contact: '116 123' },
  { region: 'Anywhere', name: 'Find A Helpline (international directory)', contact: 'findahelpline.com' },
];
