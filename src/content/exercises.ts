/** Recovery exercises. All text is bundled, so every exercise works offline. */

export type ExerciseCategory = 'breathing' | 'mindfulness' | 'grounding' | 'reset' | 'journaling' | 'gratitude' | 'break' | 'evening';

export interface BreathPhase {
  label: string;
  seconds: number;
  /** Circle scale target: 1 = full, 0 = small. */
  scale: 0 | 1;
}

interface Base {
  id: string;
  title: string;
  category: ExerciseCategory;
  minutes: number;
  summary: string;
  /** When this tends to help. */
  goodFor: string;
  intro: string[];
}
export interface BreathingExercise extends Base {
  kind: 'breathing';
  phases: BreathPhase[];
}
export interface StepsExercise extends Base {
  kind: 'steps';
  steps: { text: string; seconds: number }[];
}
export interface PromptExercise extends Base {
  kind: 'prompt';
  prompts: string[];
}
export type Exercise = BreathingExercise | StepsExercise | PromptExercise;

export const CATEGORY_LABEL: Record<ExerciseCategory, string> = {
  breathing: 'Breathing',
  mindfulness: 'Mindfulness',
  grounding: 'Grounding',
  reset: 'Mental reset',
  journaling: 'Journaling',
  gratitude: 'Gratitude',
  break: 'Short breaks',
  evening: 'End of day',
};

const inhale = (s: number): BreathPhase => ({ label: 'Breathe in', seconds: s, scale: 1 });
const exhale = (s: number): BreathPhase => ({ label: 'Breathe out', seconds: s, scale: 0 });
const holdFull = (s: number): BreathPhase => ({ label: 'Hold', seconds: s, scale: 1 });
const holdEmpty = (s: number): BreathPhase => ({ label: 'Rest', seconds: s, scale: 0 });

export const EXERCISES: Exercise[] = [
  {
    id: 'slow-breathing',
    kind: 'breathing',
    title: 'Slow breathing',
    category: 'breathing',
    minutes: 3,
    summary: 'In for 4, out for 6. A longer out-breath helps the body settle.',
    goodFor: 'Feeling tense, rushed or wound up',
    intro: ['Sit or stand comfortably. Let your shoulders drop.', 'Breathe in gently through your nose and out slowly through your mouth or nose. There is no need to fill your lungs completely.'],
    phases: [inhale(4), exhale(6)],
  },
  {
    id: 'box-breathing',
    kind: 'breathing',
    title: 'Box breathing',
    category: 'breathing',
    minutes: 4,
    summary: 'Four equal sides: in, hold, out, rest. Steady and easy to remember.',
    goodFor: 'Before a meeting, call or difficult conversation',
    intro: ['Follow the circle. Each step lasts four seconds.', 'If holding feels uncomfortable, shorten the hold. Comfort matters more than the count.'],
    phases: [inhale(4), holdFull(4), exhale(4), holdEmpty(4)],
  },
  {
    id: 'calming-breath',
    kind: 'breathing',
    title: '4-7-8 calming breath',
    category: 'breathing',
    minutes: 2,
    summary: 'A short, deeper pattern many people use to wind down.',
    goodFor: 'Racing thoughts, or settling before sleep',
    intro: ['Breathe in quietly through your nose for 4, hold for 7, and breathe out slowly for 8.', 'Do just a few rounds. If you feel light-headed, return to normal breathing.'],
    phases: [inhale(4), holdFull(7), exhale(8)],
  },
  {
    id: 'body-scan',
    kind: 'steps',
    title: 'Two-minute body scan',
    category: 'mindfulness',
    minutes: 2,
    summary: 'Move your attention slowly from head to feet and soften what you find.',
    goodFor: 'Feeling tight, restless or disconnected from your body',
    intro: ['You can do this sitting, standing or lying down. Eyes open or closed, whichever feels better.'],
    steps: [
      { text: 'Notice your forehead and jaw. If they are clenched, let them loosen a little.', seconds: 20 },
      { text: 'Bring attention to your neck and shoulders. Let them drop away from your ears.', seconds: 20 },
      { text: 'Notice your chest and belly moving as you breathe. No need to change anything.', seconds: 20 },
      { text: 'Notice your hands and arms. Let your fingers rest.', seconds: 20 },
      { text: 'Notice your back against the chair or floor. Let it be supported.', seconds: 20 },
      { text: 'Notice your legs and feet. Feel the ground underneath them.', seconds: 20 },
    ],
  },
  {
    id: 'mindful-minute',
    kind: 'steps',
    title: 'One mindful minute',
    category: 'mindfulness',
    minutes: 1,
    summary: 'Pause and simply notice your breath for one minute.',
    goodFor: 'Between tasks, when you have almost no time',
    intro: ['Thoughts will come. That is normal. Each time you notice one, gently return to the breath.'],
    steps: [
      { text: 'Notice the air coming in and going out. Just watch it.', seconds: 30 },
      { text: 'If your mind wandered, that is fine. Come back to the next breath.', seconds: 30 },
    ],
  },
  {
    id: 'thought-clouds',
    kind: 'steps',
    title: 'Letting thoughts pass',
    category: 'mindfulness',
    minutes: 4,
    summary: 'Notice thoughts as passing events rather than instructions.',
    goodFor: 'Worrying, overthinking or replaying the day',
    intro: ['Imagine you are sitting by a road, watching cars go past. Each car is a thought.'],
    steps: [
      { text: 'Settle into a few slow breaths.', seconds: 30 },
      { text: 'When a thought appears, name it softly: "planning", "worrying", "remembering".', seconds: 60 },
      { text: 'Let it pass by without following it. Another one will come. That is fine.', seconds: 60 },
      { text: 'Notice that you are the one watching, not the thoughts themselves.', seconds: 45 },
      { text: 'Take one deeper breath and return to the room.', seconds: 25 },
    ],
  },
  {
    id: 'five-senses',
    kind: 'steps',
    title: '5-4-3-2-1 grounding',
    category: 'grounding',
    minutes: 3,
    summary: 'Use your senses to come back to the present moment.',
    goodFor: 'Feeling overwhelmed, anxious or "too much at once"',
    intro: ['Look around wherever you are. Take your time with each step. You can say the answers quietly or just think them.'],
    steps: [
      { text: 'Name 5 things you can see.', seconds: 40 },
      { text: 'Name 4 things you can feel, like your clothes, the chair or the air.', seconds: 40 },
      { text: 'Name 3 things you can hear.', seconds: 35 },
      { text: 'Name 2 things you can smell, or two smells you like.', seconds: 30 },
      { text: 'Name 1 thing you can taste, or take a sip of water.', seconds: 25 },
    ],
  },
  {
    id: 'feet-on-floor',
    kind: 'steps',
    title: 'Feet on the floor',
    category: 'grounding',
    minutes: 1,
    summary: 'A quick physical anchor you can do anywhere, even at your desk.',
    goodFor: 'A sudden wave of stress',
    intro: ['Sit or stand with both feet flat on the floor.'],
    steps: [
      { text: 'Press your feet gently into the floor. Notice the pressure.', seconds: 20 },
      { text: 'Notice the temperature and texture under your feet.', seconds: 20 },
      { text: 'Breathe out slowly and say to yourself: "Right now, I am here."', seconds: 20 },
    ],
  },
  {
    id: 'control-circle',
    kind: 'prompt',
    title: 'What I can control',
    category: 'reset',
    minutes: 4,
    summary: 'Separate what is in your hands from what is not.',
    goodFor: 'Feeling helpless or stuck with too many worries',
    intro: ['Write a few words for each question. Short answers are enough.'],
    prompts: ['What is weighing on me right now?', 'Which part of this is outside my control?', 'What is one small thing I can control today?'],
  },
  {
    id: 'shrink-the-day',
    kind: 'prompt',
    title: 'Shrink today down',
    category: 'reset',
    minutes: 5,
    summary: 'Lower today\u2019s expectations to something you can actually carry.',
    goodFor: 'A to-do list that feels impossible',
    intro: ['Today does not have to be perfect. This helps you decide what "good enough" looks like.'],
    prompts: ['What would make today good enough?', 'What can wait until tomorrow or later this week?', 'Who could I ask for help, or what could I say no to?'],
  },
  {
    id: 'shake-it-out',
    kind: 'steps',
    title: 'Shake it out',
    category: 'reset',
    minutes: 2,
    summary: 'Gentle movement to release built-up tension.',
    goodFor: 'After a long stretch of sitting or a stressful call',
    intro: ['Stand up if you can. Move gently and stay within what is comfortable for your body.'],
    steps: [
      { text: 'Roll your shoulders backwards slowly, five times.', seconds: 20 },
      { text: 'Shake out your hands loosely, like shaking off water.', seconds: 20 },
      { text: 'Reach your arms up, then let them fall softly.', seconds: 20 },
      { text: 'Turn your head slowly left and right.', seconds: 20 },
      { text: 'Stand still and take two slow breaths.', seconds: 20 },
    ],
  },
  {
    id: 'brain-dump',
    kind: 'prompt',
    title: 'Brain dump',
    category: 'journaling',
    minutes: 5,
    summary: 'Put everything that is bothering you on the page so your head can rest.',
    goodFor: 'A busy, cluttered mind',
    intro: ['Write without editing. Spelling and order do not matter. Nobody else will read this.'],
    prompts: ['Everything on my mind right now:', 'Which one of these feels the heaviest?'],
  },
  {
    id: 'name-the-feeling',
    kind: 'prompt',
    title: 'Name the feeling',
    category: 'journaling',
    minutes: 3,
    summary: 'Putting a feeling into words often makes it a little smaller.',
    goodFor: 'Feeling "off" without knowing why',
    intro: ['There are no wrong answers.'],
    prompts: ['Right now I feel\u2026', 'I think this feeling is connected to\u2026', 'What I need right now is\u2026'],
  },
  {
    id: 'three-good-things',
    kind: 'prompt',
    title: 'Three good things',
    category: 'gratitude',
    minutes: 3,
    summary: 'Notice three small things that went okay today.',
    goodFor: 'Days that feel completely bad',
    intro: ['They can be very small: a warm drink, a kind message, finishing one task.'],
    prompts: ['One good thing today:', 'Another good thing:', 'A third good thing:'],
  },
  {
    id: 'kind-word',
    kind: 'prompt',
    title: 'A kind word to myself',
    category: 'gratitude',
    minutes: 2,
    summary: 'Speak to yourself the way you would speak to a tired friend.',
    goodFor: 'Being hard on yourself',
    intro: ['Imagine a good friend had the day you had.'],
    prompts: ['What would I say to them?', 'Something I handled better than I give myself credit for:'],
  },
  {
    id: 'five-minute-break',
    kind: 'steps',
    title: 'Five-minute break',
    category: 'break',
    minutes: 5,
    summary: 'A real break: away from the screen, with nothing to achieve.',
    goodFor: 'When you have been working without stopping',
    intro: ['Put your phone face down or leave it behind for these few minutes, if you can.'],
    steps: [
      { text: 'Stand up and move away from your screen.', seconds: 30 },
      { text: 'Get a glass of water or a warm drink.', seconds: 90 },
      { text: 'Look out of a window or at something far away. Let your eyes relax.', seconds: 60 },
      { text: 'Stretch whatever feels stiff.', seconds: 60 },
      { text: 'Take three slow breaths before you go back.', seconds: 60 },
    ],
  },
  {
    id: 'eye-rest',
    kind: 'steps',
    title: 'Screen rest for your eyes',
    category: 'break',
    minutes: 1,
    summary: 'Give your eyes and mind a short pause from the screen.',
    goodFor: 'Long screen sessions, tired eyes',
    intro: ['Look away from all screens for this minute.'],
    steps: [
      { text: 'Look at something at least a few metres away.', seconds: 20 },
      { text: 'Close your eyes and rest them.', seconds: 20 },
      { text: 'Blink slowly a few times and look around the room.', seconds: 20 },
    ],
  },
  {
    id: 'progressive-relax',
    kind: 'steps',
    title: 'Tense and release',
    category: 'break',
    minutes: 4,
    summary: 'Tense a muscle group gently, then let it go, to feel the difference.',
    goodFor: 'Tension you carry in your body',
    intro: ['Tense gently, never to the point of pain. Skip any area that hurts.'],
    steps: [
      { text: 'Make fists with both hands. Hold for a few seconds\u2026 then release.', seconds: 30 },
      { text: 'Lift your shoulders towards your ears. Hold\u2026 then let them drop.', seconds: 30 },
      { text: 'Scrunch your face. Hold\u2026 then soften your forehead and jaw.', seconds: 30 },
      { text: 'Tighten your stomach. Hold\u2026 then let it go.', seconds: 30 },
      { text: 'Press your feet down and tense your legs. Hold\u2026 then release.', seconds: 30 },
      { text: 'Notice how your body feels now. Breathe slowly.', seconds: 60 },
    ],
  },
  {
    id: 'close-the-day',
    kind: 'prompt',
    title: 'Close the workday',
    category: 'evening',
    minutes: 4,
    summary: 'A short ritual to mentally leave work behind.',
    goodFor: 'Struggling to switch off after work',
    intro: ['Writing down what is unfinished helps your mind let go of it for tonight.'],
    prompts: ['What did I get done today, even small things?', 'What is unfinished, and when will I look at it next?', 'Something I am looking forward to this evening:'],
  },
  {
    id: 'evening-reflection',
    kind: 'prompt',
    title: 'Gentle evening reflection',
    category: 'evening',
    minutes: 5,
    summary: 'Look back on the day without judging it.',
    goodFor: 'Before bed',
    intro: ['Answer as much or as little as you like.'],
    prompts: ['What took the most energy today?', 'What gave me a little energy back?', 'What can I let go of before I sleep?'],
  },
];

export const EXERCISE_BY_ID: Record<string, Exercise> = Object.fromEntries(EXERCISES.map((e) => [e.id, e]));

export function exerciseSeconds(e: Exercise): number {
  if (e.kind === 'steps') return e.steps.reduce((s, x) => s + x.seconds, 0);
  return e.minutes * 60;
}
