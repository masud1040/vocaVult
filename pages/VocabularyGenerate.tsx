import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { GeminiService } from '../services/gemini';
import { Vocabulary } from '../types';

interface GeneratedWord {
    word: string;
    meaning: string;
    example: string;
}

interface HistoryItem {
    id: string;
    timestamp: number;
    theme: string;
    difficulty: string;
    words: GeneratedWord[];
}

interface VocabularyGenerateProps {
    onSave: (vocab: Vocabulary) => void;
    savedWordIds: string[]; // To check duplicates (based on word text)
}

const THEMES = [
    "Random",
    "Business & Career",
    "Academic (IELTS/TOEFL)",
    "Travel & Culture",
    "Science & Tech",
    "Emotions & Personality",
    "Daily Life"
];

const DIFFICULTIES = [
    "Beginner (A1-A2)",
    "Intermediate (B1-B2)",
    "Advanced (C1-C2)"
];

const COUNTS = [5, 10, 15];

const VocabularyGenerate: React.FC<VocabularyGenerateProps> = ({ onSave, savedWordIds }) => {
    const [generatedList, setGeneratedList] = useState<GeneratedWord[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [playingWord, setPlayingWord] = useState<string | null>(null);
    const [addedIndices, setAddedIndices] = useState<number[]>([]);
    
    // History State
    const [history, setHistory] = useState<HistoryItem[]>([]);
    const [showHistory, setShowHistory] = useState(false);
    
    // Settings State
    const [difficulty, setDifficulty] = useState(DIFFICULTIES[2]);
    const [theme, setTheme] = useState(THEMES[0]);
    const [count, setCount] = useState(10);
    const [showSettings, setShowSettings] = useState(false);
    
    // Track words generated in this session to exclude them in subsequent clicks
    const [sessionGeneratedWords, setSessionGeneratedWords] = useState<string[]>([]);

    // Load History on Mount
    useEffect(() => {
        try {
            const saved = localStorage.getItem('vocavault_gen_history');
            if (saved) {
                setHistory(JSON.parse(saved));
            }
        } catch (e) {
            console.error("Failed to load history", e);
        }
    }, []);

    const saveToHistory = (newWords: GeneratedWord[], currentTheme: string, currentDiff: string) => {
        const newItem: HistoryItem = {
            id: Date.now().toString(),
            timestamp: Date.now(),
            theme: currentTheme,
            difficulty: currentDiff,
            words: newWords
        };
        
        const updatedHistory = [newItem, ...history].slice(0, 10); // Keep last 10 batches
        setHistory(updatedHistory);
        localStorage.setItem('vocavault_gen_history', JSON.stringify(updatedHistory));
    };

    const handleRestoreHistory = (item: HistoryItem) => {
        setGeneratedList(item.words);
        setAddedIndices([]); // Reset session added state, rely on global savedWordIds
        setShowHistory(false);
        
        // Scroll to results
        setTimeout(() => {
            const el = document.getElementById('results-grid');
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
    };

    const handleGenerate = async () => {
        setIsLoading(true);
        // Clear previous visual list but keep history in sessionGeneratedWords
        setGeneratedList([]); 
        setAddedIndices([]);
        setShowSettings(false); // Auto close settings on generate
        
        try {
            // Combine already saved words and words we just saw in this session
            const allExcluded = [...savedWordIds, ...sessionGeneratedWords];
            
            const words = await GeminiService.generateVocabularyBatch(allExcluded, {
                difficulty,
                theme,
                count
            });
            
            setGeneratedList(words);
            saveToHistory(words, theme, difficulty);
            
            // Add new words to session history so we don't see them again if we click generate immediately
            const newWordStrings = words.map(w => w.word.toLowerCase());
            setSessionGeneratedWords(prev => [...prev, ...newWordStrings]);

            // Auto scroll to results
            setTimeout(() => {
                const el = document.getElementById('results-grid');
                if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 500);

        } catch (e) {
            console.error(e);
            alert("Failed to generate words. Please check your connection.");
        } finally {
            setIsLoading(false);
        }
    };

    const handlePronounce = async (word: string) => {
        setPlayingWord(word);
        try {
            await GeminiService.playPronunciation(word);
        } catch (e) {
            console.error(e);
        } finally {
            setPlayingWord(null);
        }
    };

    const handleAdd = (item: GeneratedWord, index: number) => {
        const newVocab: Vocabulary = {
            id: Date.now().toString() + Math.random().toString().slice(2, 5),
            word: item.word,
            meaning: item.meaning,
            example: item.example,
            learned: false,
            createdAt: Date.now(),
        };
        onSave(newVocab);
        setAddedIndices(prev => [...prev, index]);
    };

    const formatTimeAgo = (timestamp: number) => {
        const seconds = Math.floor((Date.now() - timestamp) / 1000);
        if (seconds < 60) return 'Just now';
        const minutes = Math.floor(seconds / 60);
        if (minutes < 60) return `${minutes}m ago`;
        const hours = Math.floor(minutes / 60);
        if (hours < 24) return `${hours}h ago`;
        return 'Yesterday';
    };

    const container = {
        hidden: { opacity: 0 },
        show: {
            opacity: 1,
            transition: {
                staggerChildren: 0.1
            }
        }
    };

    const itemAnim = {
        hidden: { opacity: 0, y: 20 },
        show: { opacity: 1, y: 0 }
    };

    return (
        <div className="space-y-6 md:space-y-8 pb-24 md:pb-20 relative">
            {/* Header Section */}
            <div className="relative rounded-[2rem] md:rounded-[2.5rem] bg-gradient-to-br from-[#0F172A] to-[#1E293B] p-6 md:p-12 overflow-hidden shadow-2xl border border-slate-800">
                {/* Abstract Background */}
                <div className="absolute top-0 right-0 w-[300px] md:w-[500px] h-[300px] md:h-[500px] bg-indigo-600/10 rounded-full blur-[80px] md:blur-[100px] -translate-y-1/2 translate-x-1/2"></div>
                <div className="absolute bottom-0 left-0 w-[250px] md:w-[400px] h-[250px] md:h-[400px] bg-purple-600/10 rounded-full blur-[60px] md:blur-[80px] translate-y-1/2 -translate-x-1/2"></div>

                <div className="relative z-10 text-center max-w-2xl mx-auto">
                    <span className="inline-block py-1 px-3 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-[10px] md:text-xs font-bold tracking-wider uppercase mb-3 md:mb-4">
                        AI Generator
                    </span>
                    <h1 className="text-3xl md:text-5xl font-black text-white mb-4 md:mb-6 leading-tight">
                        Discover New <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-400">Vocabulary</span>
                    </h1>
                    <p className="text-slate-400 text-sm md:text-lg mb-6 md:mb-8 leading-relaxed">
                        Generate advanced words using Cambridge & Oxford standards.
                    </p>

                    <div className="flex flex-col items-center gap-4 w-full">
                        
                        {/* Control Bar */}
                        <div className="flex flex-wrap justify-center gap-4 mb-2 w-full">
                            <button
                                onClick={() => setShowSettings(!showSettings)}
                                className="text-xs md:text-sm font-bold text-indigo-300 hover:text-white flex items-center gap-2 transition-colors px-4 py-2 rounded-full hover:bg-white/5"
                            >
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                                {showSettings ? 'Hide Settings' : 'Settings'}
                            </button>
                            
                            <button
                                onClick={() => setShowHistory(true)}
                                className="text-xs md:text-sm font-bold text-slate-400 hover:text-white flex items-center gap-2 transition-colors px-4 py-2 rounded-full hover:bg-white/5"
                            >
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                                Recent Batches
                            </button>
                        </div>

                        {/* Settings Panel */}
                        <AnimatePresence>
                            {showSettings && (
                                <motion.div 
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: 'auto', opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                    className="overflow-hidden w-full max-w-lg"
                                >
                                    <div className="bg-white/5 backdrop-blur-md border border-white/10 p-5 rounded-2xl grid grid-cols-1 md:grid-cols-2 gap-4 text-left mb-6">
                                        <div className="col-span-1 md:col-span-2">
                                            <label className="text-[10px] uppercase font-bold text-slate-400 mb-1 block">Theme / Topic</label>
                                            <select 
                                                value={theme}
                                                onChange={(e) => setTheme(e.target.value)}
                                                className="w-full bg-slate-800/80 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500"
                                            >
                                                {THEMES.map(t => <option key={t} value={t}>{t}</option>)}
                                            </select>
                                        </div>
                                        <div>
                                            <label className="text-[10px] uppercase font-bold text-slate-400 mb-1 block">Difficulty</label>
                                            <select 
                                                value={difficulty}
                                                onChange={(e) => setDifficulty(e.target.value)}
                                                className="w-full bg-slate-800/80 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500"
                                            >
                                                {DIFFICULTIES.map(d => <option key={d} value={d}>{d}</option>)}
                                            </select>
                                        </div>
                                        <div>
                                            <label className="text-[10px] uppercase font-bold text-slate-400 mb-1 block">Count</label>
                                            <div className="flex bg-slate-800/80 border border-slate-700 rounded-lg p-1">
                                                {COUNTS.map(c => (
                                                    <button
                                                        key={c}
                                                        onClick={() => setCount(c)}
                                                        className={`flex-1 py-1 text-sm rounded-md transition-colors ${count === c ? 'bg-indigo-600 text-white font-bold' : 'text-slate-400 hover:text-white'}`}
                                                    >
                                                        {c}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        <button
                            onClick={handleGenerate}
                            disabled={isLoading}
                            className="touch-manipulation group relative inline-flex items-center justify-center px-6 py-3.5 md:px-8 md:py-4 font-bold text-white transition-all duration-200 bg-indigo-600 text-base md:text-lg rounded-2xl hover:bg-indigo-700 hover:shadow-lg hover:shadow-indigo-500/30 hover:-translate-y-1 focus:outline-none disabled:opacity-70 disabled:hover:translate-y-0 disabled:hover:shadow-none active:scale-95 w-full md:w-auto shadow-xl shadow-black/20"
                        >
                            {isLoading ? (
                                <span className="flex items-center gap-2">
                                    <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                                    AI is Thinking...
                                </span>
                            ) : (
                                <span className="flex items-center gap-2">
                                    <svg className="w-5 h-5 md:w-6 md:h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" /></svg>
                                    Generate {count} Words
                                </span>
                            )}
                        </button>
                    </div>
                </div>
            </div>

            {/* History Slide-out Panel */}
            <AnimatePresence>
                {showHistory && (
                    <div className="fixed inset-0 z-50 flex justify-end">
                        <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
                            onClick={() => setShowHistory(false)}
                        />
                        <motion.div 
                            initial={{ x: '100%' }}
                            animate={{ x: 0 }}
                            exit={{ x: '100%' }}
                            transition={{ type: "spring", stiffness: 300, damping: 30 }}
                            className="relative w-full max-w-md bg-white dark:bg-slate-900 h-full shadow-2xl p-6 overflow-y-auto border-l border-slate-200 dark:border-slate-800"
                        >
                            <div className="flex justify-between items-center mb-6">
                                <h3 className="text-xl font-bold text-slate-800 dark:text-white">Recent Batches</h3>
                                <button onClick={() => setShowHistory(false)} className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800">
                                    <svg className="w-6 h-6 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                                </button>
                            </div>

                            {history.length === 0 ? (
                                <div className="text-center py-10 text-slate-400">
                                    <p>No generation history yet.</p>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {history.map((item) => (
                                        <div 
                                            key={item.id} 
                                            onClick={() => handleRestoreHistory(item)}
                                            className="group cursor-pointer bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-indigo-500/50 dark:hover:border-indigo-500/50 hover:bg-indigo-50 dark:hover:bg-indigo-900/10 transition-all"
                                        >
                                            <div className="flex justify-between items-start mb-2">
                                                <span className="text-xs font-bold text-indigo-500 uppercase tracking-wider">{formatTimeAgo(item.timestamp)}</span>
                                                <span className="text-xs font-medium text-slate-400">{item.words.length} words</span>
                                            </div>
                                            <h4 className="font-bold text-slate-700 dark:text-slate-200 mb-1">{item.theme}</h4>
                                            <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">{item.difficulty}</p>
                                            <div className="flex flex-wrap gap-1">
                                                {item.words.slice(0, 3).map((w, i) => (
                                                    <span key={i} className="text-[10px] px-2 py-1 rounded bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 text-slate-600 dark:text-slate-300">
                                                        {w.word}
                                                    </span>
                                                ))}
                                                {item.words.length > 3 && (
                                                    <span className="text-[10px] px-2 py-1 text-slate-400">+{item.words.length - 3} more</span>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Results Grid */}
            <div id="results-grid">
                <AnimatePresence mode='wait'>
                    {generatedList.length > 0 && (
                        <motion.div 
                            variants={container}
                            initial="hidden"
                            animate="show"
                            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6"
                        >
                            {generatedList.map((item, idx) => {
                                const isAddedSession = addedIndices.includes(idx);
                                const isAlreadyInLibrary = savedWordIds.includes(item.word.toLowerCase());
                                const isAdded = isAddedSession || isAlreadyInLibrary;
                                
                                return (
                                    <motion.div 
                                        key={idx}
                                        variants={itemAnim}
                                        className={`relative bg-white dark:bg-slate-900 rounded-2xl p-5 md:p-6 border transition-all duration-300 flex flex-col ${isAdded ? 'border-emerald-500/30 bg-emerald-50/10' : 'border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-xl hover:border-indigo-500/20 hover:-translate-y-1'}`}
                                    >
                                        <div className="flex justify-between items-start mb-4">
                                            <h3 className="text-xl md:text-2xl font-bold text-slate-800 dark:text-white break-words">{item.word}</h3>
                                            <button 
                                                onClick={() => handlePronounce(item.word)}
                                                disabled={playingWord === item.word}
                                                className="touch-manipulation flex-shrink-0 w-8 h-8 md:w-10 md:h-10 rounded-full bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 flex items-center justify-center hover:bg-indigo-100 transition-colors active:scale-90"
                                            >
                                                {playingWord === item.word ? (
                                                    <span className="flex h-2 w-2 relative">
                                                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                                                        <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500"></span>
                                                    </span>
                                                ) : (
                                                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" /></svg>
                                                )}
                                            </button>
                                        </div>

                                        <div className="flex-1 space-y-3">
                                            <p className="text-base md:text-lg font-medium text-slate-700 dark:text-slate-300 bangla-text leading-tight">{item.meaning}</p>
                                            <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-800">
                                                <p className="text-xs md:text-sm text-slate-500 dark:text-slate-400 italic leading-relaxed">"{item.example}"</p>
                                            </div>
                                        </div>

                                        <button 
                                            onClick={() => handleAdd(item, idx)}
                                            disabled={isAdded}
                                            className={`touch-manipulation mt-5 w-full py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.98] ${
                                                isAdded 
                                                ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 cursor-default' 
                                                : 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:shadow-lg'
                                            }`}
                                        >
                                            {isAdded ? (
                                                <>
                                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" /></svg>
                                                    {isAlreadyInLibrary ? 'Already Saved' : 'Added to Library'}
                                                </>
                                            ) : (
                                                <>
                                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
                                                    Add to Library
                                                </>
                                            )}
                                        </button>
                                    </motion.div>
                                );
                            })}
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
            
            {!isLoading && generatedList.length === 0 && (
                <div className="text-center py-10 md:py-20 opacity-50">
                    <div className="w-20 h-20 md:w-24 md:h-24 mx-auto bg-slate-200 dark:bg-slate-800 rounded-full flex items-center justify-center mb-4">
                        <svg className="w-8 h-8 md:w-10 md:h-10 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                    </div>
                    <p className="text-base md:text-lg">Ready to supercharge your vocabulary?</p>
                    <p className="text-xs md:text-sm">Customize your settings or check History.</p>
                </div>
            )}
        </div>
    );
};

export default VocabularyGenerate;