export type UILang = 'es' | 'en';

export type Difficulty = 'beginner' | 'intermediate' | 'advanced';

export type SkillType = 'speaking' | 'reading' | 'listening' | 'writing';

export type AppSection = 'home' | 'skills' | 'tasks' | 'lessons' | 'progress';

export interface BilingualText {
  es: string;
  en: string;
}

export interface SpeakingExercise {
  id: string;
  skill: 'speaking';
  order: number;
  difficulty: Difficulty;
  title: BilingualText;
  prompt: BilingualText;
  targetSentence: string;
  phoneticGuide: string;
  translationEs: string;
  tip: BilingualText;
  keywords: string[];
  xp: number;
}

export interface ReadingQuestion {
  id: string;
  question: BilingualText;
  options: string[];
  correctIndex: number;
  explanation: BilingualText;
}

export interface ReadingExercise {
  id: string;
  skill: 'reading';
  order: number;
  difficulty: Difficulty;
  title: BilingualText;
  passageTitle: string;
  passage: string;
  glossary: { word: string; meaningEs: string }[];
  questions: ReadingQuestion[];
  xp: number;
}

export interface ListeningExercise {
  id: string;
  skill: 'listening';
  order: number;
  difficulty: Difficulty;
  title: BilingualText;
  instruction: BilingualText;
  audioScript: string;
  question: BilingualText;
  options: string[];
  correctIndex: number;
  dictationTarget?: string;
  explanation: BilingualText;
  xp: number;
}

export interface WritingExercise {
  id: string;
  skill: 'writing';
  order: number;
  difficulty: Difficulty;
  title: BilingualText;
  prompt: BilingualText;
  requiredKeywords: string[];
  minWords: number;
  starterHint: BilingualText;
  modelAnswer: string;
  xp: number;
}

export type AnySkillExercise =
  | SpeakingExercise
  | ReadingExercise
  | ListeningExercise
  | WritingExercise;

export interface FillBlankTask {
  id: string;
  difficulty: Difficulty;
  topic: BilingualText;
  sentenceBefore: string;
  sentenceAfter: string;
  answer: string;
  acceptableAnswers?: string[];
  wordBank: string[];
  translationEs: string;
  hint: BilingualText;
  grammarNote: BilingualText;
  xp: number;
}

export interface SentenceBuildTask {
  id: string;
  difficulty: Difficulty;
  promptEs: string;
  promptEn: string;
  targetSentence: string;
  words: string[];
  hint: BilingualText;
  xp: number;
}

export interface MatchPairSet {
  id: string;
  title: BilingualText;
  difficulty: Difficulty;
  pairs: { id: string; en: string; es: string; emoji: string }[];
  xp: number;
}

export type LessonCategoryKey =
  | 'alphabet'
  | 'colors'
  | 'numbers'
  | 'animals'
  | 'food'
  | 'greetings';

export interface LessonItem {
  en: string;
  es: string;
  emoji: string;
  exampleEn: string;
  exampleEs: string;
  level: Difficulty;
}

export interface LessonCategory {
  key: LessonCategoryKey;
  title: BilingualText;
  description: BilingualText;
  emoji: string;
  items: LessonItem[];
}

export interface ActivityLogEntry {
  id: string;
  timestamp: string;
  category: string;
  label: BilingualText;
  xpEarned: number;
  correct: boolean;
}

export interface UserProfile {
  id: string;
  name: string;
  avatarEmoji: string;
  createdAt: string;
  score: number;
  correctCount: number;
  attemptCount: number;
  streak: number;
  bestStreak: number;
  completedSkillIds: string[];
  completedBlankIds: string[];
  completedSentenceIds: string[];
  completedMatchIds: string[];
  viewedLessonItems: string[];
  arcadeWins: number;
  quizCorrect: number;
  activityLog: ActivityLogEntry[];
}
