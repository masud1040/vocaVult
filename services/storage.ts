import { Vocabulary, GrammarNote, TestResult, AudioCache } from '../types';

const KEYS = {
  VOCAB: 'lingolift_vocab',
  GRAMMAR: 'lingolift_grammar',
  TESTS: 'lingolift_tests',
  AUDIO: 'lingolift_audio_cache',
  THEME: 'lingolift_theme',
};

// In-memory cache to avoid expensive JSON.parse on every click
let audioCacheMemory: AudioCache | null = null;

export const StorageService = {
  getVocab: (): Vocabulary[] => {
    const data = localStorage.getItem(KEYS.VOCAB);
    return data ? JSON.parse(data) : [];
  },
  
  saveVocab: (vocab: Vocabulary[]) => {
    localStorage.setItem(KEYS.VOCAB, JSON.stringify(vocab));
  },

  getGrammar: (): GrammarNote[] => {
    const data = localStorage.getItem(KEYS.GRAMMAR);
    return data ? JSON.parse(data) : [];
  },

  saveGrammar: (grammar: GrammarNote[]) => {
    localStorage.setItem(KEYS.GRAMMAR, JSON.stringify(grammar));
  },

  getTests: (): TestResult[] => {
    const data = localStorage.getItem(KEYS.TESTS);
    return data ? JSON.parse(data) : [];
  },

  saveTests: (tests: TestResult[]) => {
    localStorage.setItem(KEYS.TESTS, JSON.stringify(tests));
  },

  getAudioCache: (): AudioCache => {
    if (audioCacheMemory) return audioCacheMemory;
    const data = localStorage.getItem(KEYS.AUDIO);
    audioCacheMemory = data ? JSON.parse(data) : {};
    return audioCacheMemory!;
  },

  setAudioCache: (word: string, base64: string) => {
    const cache = StorageService.getAudioCache();
    // Simple LRU-like protection: limit size to 5MB roughly (approx 50-100 words depending on length)
    // If too large, clear half.
    if (JSON.stringify(cache).length > 5 * 1024 * 1024) {
      localStorage.removeItem(KEYS.AUDIO);
      audioCacheMemory = {};
      return; 
    }
    cache[word.toLowerCase()] = base64;
    audioCacheMemory = cache;
    localStorage.setItem(KEYS.AUDIO, JSON.stringify(cache));
  },

  getTheme: (): 'light' | 'dark' => {
    return (localStorage.getItem(KEYS.THEME) as 'light' | 'dark') || 'light';
  },

  setTheme: (theme: 'light' | 'dark') => {
    localStorage.setItem(KEYS.THEME, theme);
  }
};