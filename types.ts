export interface Vocabulary {
  id: string;
  word: string;
  meaning: string;
  example: string;
  learned: boolean;
  createdAt: number;
}

export interface GrammarNote {
  id: string;
  topic: string;
  formula: string;
  notes: string;
  createdAt: number;
}

export interface TestResult {
  id: string;
  score: number;
  totalQuestions: number;
  date: number;
  duration?: number; // Duration in seconds
}

export interface AudioCache {
  [word: string]: string; // base64 encoded audio
}

export interface User {
  id: string;
  name: string;
  email: string;
  avatar: string;
}

export enum Section {
  DASHBOARD = 'dashboard',
  ADD = 'add',
  READ = 'read',
  TEST = 'test',
  GRAMMAR = 'grammar',
  GENERATE = 'generate',
}