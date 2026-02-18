import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Vocabulary, TestResult } from '../types';
import html2canvas from 'html2canvas';

interface TestProps {
  vocab: Vocabulary[];
  onSaveResult: (result: TestResult) => void;
  history: TestResult[];
}

// Fisher-Yates Shuffle for true randomness
function shuffleArray<T>(array: T[]): T[] {
    const arr = [...array];
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

// Sound Effect Helper using AudioContext
const playSound = (type: 'correct' | 'wrong' | 'tick' | 'finish') => {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) return;
    
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'correct') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(500, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1000, ctx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.3, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
        osc.start();
        osc.stop(ctx.currentTime + 0.3);
    } else if (type === 'wrong') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(200, ctx.currentTime);
        osc.frequency.linearRampToValueAtTime(100, ctx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.3, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
        osc.start();
        osc.stop(ctx.currentTime + 0.3);
    } else if (type === 'finish') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(400, ctx.currentTime);
        osc.frequency.setValueAtTime(600, ctx.currentTime + 0.1);
        osc.frequency.setValueAtTime(800, ctx.currentTime + 0.2);
        gain.gain.setValueAtTime(0.2, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.5);
        osc.start();
        osc.stop(ctx.currentTime + 0.5);
    }
};

const Test: React.FC<TestProps> = ({ vocab, onSaveResult, history }) => {
  const [step, setStep] = useState<'setup' | 'quiz' | 'result'>('setup');
  
  // Settings - Changed to Total Time
  const [config, setConfig] = useState({
    questionCount: 5,
    totalTime: 3 // Default 3 minutes total for the whole quiz
  });

  // Quiz State
  const [questions, setQuestions] = useState<any[]>([]);
  const [currentQ, setCurrentQ] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<number[]>([]);
  const [timeLeft, setTimeLeft] = useState(0);
  const [initialTotalTime, setInitialTotalTime] = useState(0); // Track start time duration for progress bar
  const [isSharing, setIsSharing] = useState(false);
  const [quizStartTime, setQuizStartTime] = useState(0);
  const [quizDuration, setQuizDuration] = useState(0);

  // Get last score
  const lastResult = history.length > 0 ? history[history.length - 1] : null;

  // Setup Quiz
  const startQuiz = () => {
    if (vocab.length < 4) {
        alert("You need at least 4 saved words to start a quiz. Go add some!");
        return;
    }

    const count = Math.min(config.questionCount, vocab.length);
    // Use proper Fisher-Yates shuffle
    const shuffledVocab = shuffleArray<Vocabulary>(vocab);
    const selected = shuffledVocab.slice(0, count);
    
    const generatedQuestions = selected.map((qVocab: Vocabulary) => {
        // Generate distractors
        const otherWords = vocab.filter(v => v.id !== qVocab.id);
        const shuffledDistractors = shuffleArray<Vocabulary>(otherWords).slice(0, 3).map(v => v.meaning);
        
        const options = shuffleArray<string>([...shuffledDistractors, qVocab.meaning]);
        
        return {
            vocab: qVocab,
            question: `${qVocab.word} এর অর্থ কী?`,
            options,
            correctIndex: options.indexOf(qVocab.meaning)
        };
    });

    setQuestions(generatedQuestions);
    setSelectedAnswers(new Array(generatedQuestions.length).fill(-1));
    
    // Set Total Time
    const totalSeconds = config.totalTime * 60;
    setTimeLeft(totalSeconds);
    setInitialTotalTime(totalSeconds);
    
    setStep('quiz');
    setCurrentQ(0);
    setQuizStartTime(Date.now());
  };

  // Timer Logic - Runs continuously for the whole quiz
  useEffect(() => {
    if (step === 'quiz' && timeLeft > 0) {
        const timer = setTimeout(() => {
            setTimeLeft(t => t - 1);
        }, 1000);
        return () => clearTimeout(timer);
    } else if (step === 'quiz' && timeLeft === 0) {
        // Time ran out for the WHOLE QUIZ
        playSound('finish');
        finishQuiz(); 
    }
  }, [timeLeft, step]);

  const handleAnswer = (optionIdx: number) => {
    // Allows changing answer until next is clicked
    const newAnswers = [...selectedAnswers];
    newAnswers[currentQ] = optionIdx;
    setSelectedAnswers(newAnswers);
  };

  const handleNext = () => {
    // Feedback Sound
    if (selectedAnswers[currentQ] !== -1) {
        const isCorrect = selectedAnswers[currentQ] === questions[currentQ].correctIndex;
        playSound(isCorrect ? 'correct' : 'wrong');
    }

    if (currentQ < questions.length - 1) {
        setCurrentQ(c => c + 1);
        // Do NOT reset time here
    } else {
        playSound('finish');
        finishQuiz();
    }
  };

  const finishQuiz = () => {
    let score = 0;
    questions.forEach((q, idx) => {
        if (selectedAnswers[idx] === q.correctIndex) score++;
    });

    const endTime = Date.now();
    // Actual time taken or max time if ran out
    const timeTaken = initialTotalTime - timeLeft; 
    const durationSeconds = timeTaken > 0 ? timeTaken : initialTotalTime;
    
    setQuizDuration(durationSeconds);

    const result: TestResult = {
        id: Date.now().toString(),
        score,
        totalQuestions: questions.length,
        date: Date.now(),
        duration: durationSeconds
    };
    onSaveResult(result);
    setStep('result');
  };

  const handleShareScore = async () => {
    const element = document.getElementById('score-card');
    if (!element) return;
    
    setIsSharing(true);
    try {
        const canvas = await html2canvas(element, {
            scale: 2,
            useCORS: true,
            allowTaint: true,
            backgroundColor: '#ffffff', // Default to white for score card, but CSS gradient should cover it
        });
        
        canvas.toBlob(async (blob) => {
            if (blob) {
                const file = new File([blob], 'vocavault-score.png', { type: 'image/png' });
                if (navigator.share && navigator.canShare({ files: [file] })) {
                    await navigator.share({
                        files: [file],
                        title: 'My Quiz Score',
                        text: 'Check out my vocabulary quiz result on VocaVault!'
                    });
                } else {
                    const link = document.createElement('a');
                    link.download = 'vocavault-score.png';
                    link.href = canvas.toDataURL();
                    link.click();
                }
            }
        });
    } catch (e) {
        console.error("Sharing failed", e);
    } finally {
        setIsSharing(false);
    }
  };

  const formatTime = (seconds: number) => {
    if (seconds < 60) return `${seconds}s`;
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}m ${s > 0 ? s + 's' : ''}`;
  };

  // ---------------- SETUP VIEW ----------------
  if (step === 'setup') {
    return (
        <div className="min-h-[600px] flex items-center justify-center">
            <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-[2rem] shadow-2xl border border-slate-100 dark:border-slate-800 p-8 md:p-12 relative overflow-hidden"
            >
                {/* Background Decoration */}
                <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
                <div className="absolute bottom-0 left-0 w-64 h-64 bg-purple-500/10 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2"></div>

                <div className="relative z-10 text-center">
                    <div className="w-24 h-24 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-8 shadow-xl shadow-indigo-500/30">
                        <svg className="w-12 h-12 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" /></svg>
                    </div>
                    
                    <h2 className="text-3xl font-bold mb-3 bg-clip-text text-transparent bg-gradient-to-r from-slate-800 to-slate-600 dark:from-white dark:to-slate-300">Quiz Setup</h2>
                    <p className="text-slate-500 dark:text-slate-400 mb-6">Configure your challenge parameters.</p>
                    
                    {/* Last Score Display */}
                    {lastResult && (
                        <div className="mb-8 inline-flex items-center gap-3 px-4 py-2 bg-emerald-50 dark:bg-emerald-900/20 rounded-full border border-emerald-100 dark:border-emerald-800/50">
                            <span className="text-xs uppercase font-bold text-emerald-500">Last Score</span>
                            <span className="text-emerald-700 dark:text-emerald-400 font-bold">{lastResult.score}/{lastResult.totalQuestions}</span>
                        </div>
                    )}

                    <div className="space-y-6 mb-10">
                        {/* Question Count Slider */}
                        <div className="bg-slate-50 dark:bg-slate-800/50 p-5 rounded-xl border border-slate-200 dark:border-slate-700">
                            <div className="flex justify-between mb-2">
                                <label className="text-sm font-bold text-slate-600 dark:text-slate-300 uppercase">Questions</label>
                                <span className="text-indigo-600 dark:text-indigo-400 font-bold">{config.questionCount}</span>
                            </div>
                            <input 
                                type="range" 
                                min="5" 
                                max="50" 
                                step="5"
                                value={config.questionCount}
                                onChange={(e) => setConfig({...config, questionCount: Number(e.target.value)})}
                                className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                            />
                            <div className="flex justify-between text-xs text-slate-400 mt-2">
                                <span>5</span>
                                <span>50</span>
                            </div>
                        </div>

                        {/* Total Time Slider */}
                        <div className="bg-slate-50 dark:bg-slate-800/50 p-5 rounded-xl border border-slate-200 dark:border-slate-700">
                            <div className="flex justify-between mb-2">
                                <label className="text-sm font-bold text-slate-600 dark:text-slate-300 uppercase">Total Quiz Time</label>
                                <span className="text-purple-600 dark:text-purple-400 font-bold">{config.totalTime} mins</span>
                            </div>
                            <input 
                                type="range" 
                                min="1" 
                                max="30" 
                                step="1"
                                value={config.totalTime}
                                onChange={(e) => setConfig({...config, totalTime: Number(e.target.value)})}
                                className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-purple-600"
                            />
                            <div className="flex justify-between text-xs text-slate-400 mt-2">
                                <span>1m</span>
                                <span>30m</span>
                            </div>
                        </div>
                    </div>

                    <button 
                        onClick={startQuiz}
                        className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 text-white py-4 rounded-xl font-bold text-lg shadow-xl shadow-indigo-500/30 hover:scale-[1.02] active:scale-[0.98] transition-all"
                    >
                        Start Challenge
                    </button>
                </div>
            </motion.div>
        </div>
    );
  }

  // ---------------- QUIZ VIEW ----------------
  if (step === 'quiz') {
    const q = questions[currentQ];
    // Progress for questions completed
    const questionProgress = ((currentQ) / questions.length) * 100;
    
    return (
        <div className="max-w-3xl mx-auto min-h-[600px] flex flex-col justify-center">
            {/* Header / Stats */}
            <div className="flex justify-between items-center mb-8 px-4">
                <div className="flex flex-col">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Question</span>
                    <span className="text-2xl font-black text-slate-800 dark:text-white">
                        <span className="text-indigo-500">{currentQ + 1}</span>
                        <span className="text-slate-300 dark:text-slate-700">/</span>
                        {questions.length}
                    </span>
                </div>
                
                {/* Circular Total Timer */}
                <div className="relative w-16 h-16 flex items-center justify-center">
                    <svg className="w-full h-full transform -rotate-90">
                        <circle cx="32" cy="32" r="28" stroke="currentColor" strokeWidth="4" fill="none" className="text-slate-200 dark:text-slate-800" />
                        <circle 
                            cx="32" cy="32" r="28" 
                            stroke="currentColor" strokeWidth="4" fill="none" 
                            strokeDasharray={175}
                            // Calculate based on Total Time
                            strokeDashoffset={initialTotalTime > 0 ? 175 - (175 * timeLeft) / initialTotalTime : 0}
                            className={`transition-all duration-1000 ease-linear ${timeLeft <= 30 ? 'text-red-500' : 'text-indigo-500'}`}
                        />
                    </svg>
                    <span className={`absolute text-xs font-bold ${timeLeft <= 30 ? 'text-red-500' : 'text-slate-700 dark:text-slate-200'}`}>
                        {formatTime(timeLeft)}
                    </span>
                </div>
            </div>

            {/* Question Progress Bar */}
            <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full mb-10 overflow-hidden mx-4 max-w-[calc(100%-2rem)]">
                <motion.div 
                    initial={{ width: 0 }} 
                    animate={{ width: `${questionProgress}%` }} 
                    className="bg-gradient-to-r from-indigo-500 to-purple-500 h-full rounded-full"
                />
            </div>

            {/* Question Card */}
            <AnimatePresence mode="wait">
                <motion.div 
                    key={currentQ}
                    initial={{ x: 50, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    exit={{ x: -50, opacity: 0 }}
                    className="bg-white dark:bg-slate-900 p-8 md:p-12 rounded-[2.5rem] shadow-2xl border border-slate-100 dark:border-slate-800 mb-8 mx-4"
                >
                    <h3 className="text-3xl md:text-4xl font-bold mb-10 text-center bangla-text leading-tight text-slate-800 dark:text-slate-100">
                        {q.question}
                    </h3>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {q.options.map((opt: string, idx: number) => (
                            <button
                                key={idx}
                                onClick={() => handleAnswer(idx)}
                                className={`relative p-5 rounded-2xl text-left border-2 transition-all bangla-text text-lg font-medium group overflow-hidden ${
                                    selectedAnswers[currentQ] === idx 
                                    ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-700 dark:text-indigo-300' 
                                    : 'border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-400 hover:border-indigo-200 dark:hover:border-slate-600'
                                }`}
                            >
                                <span className={`inline-flex w-8 h-8 rounded-full border items-center justify-center text-sm mr-3 font-bold transition-colors ${
                                    selectedAnswers[currentQ] === idx
                                    ? 'border-indigo-500 bg-indigo-500 text-white'
                                    : 'border-slate-300 text-slate-400 group-hover:border-indigo-300 group-hover:text-indigo-400'
                                }`}>
                                    {String.fromCharCode(65 + idx)}
                                </span>
                                {opt}
                            </button>
                        ))}
                    </div>
                </motion.div>
            </AnimatePresence>

            {/* Action Bar */}
            <div className="flex justify-end px-4">
                <button 
                    onClick={() => handleNext()}
                    disabled={selectedAnswers[currentQ] === -1}
                    className="flex items-center gap-2 bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-8 py-4 rounded-2xl font-bold text-lg disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-lg hover:translate-y-[-2px] transition-all"
                >
                    {currentQ === questions.length - 1 ? 'Finish Quiz' : 'Next Question'}
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 8l4 4m0 0l-4 4m4-4H3" /></svg>
                </button>
            </div>
        </div>
    );
  }

  // ---------------- RESULT VIEW ----------------
  // Calculate Score
  const score = selectedAnswers.reduce((acc, curr, idx) => curr === questions[idx].correctIndex ? acc + 1 : acc, 0);
  const percentage = Math.round((score / questions.length) * 100);
  const isPass = percentage >= 60;

  return (
    <div className="min-h-[600px] flex flex-col items-center justify-center py-10">
        
        {/* Shareable Score Card */}
        <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="relative mb-10"
        >
            <div 
                id="score-card" 
                className="w-full max-w-md bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] shadow-2xl border border-slate-100 dark:border-slate-800 text-center relative overflow-hidden"
            >
                {/* Card Background Gradient */}
                <div className={`absolute top-0 left-0 w-full h-2 bg-gradient-to-r ${isPass ? 'from-emerald-400 to-teal-500' : 'from-red-400 to-orange-500'}`}></div>
                <div className="absolute -top-20 -right-20 w-60 h-60 bg-indigo-500/5 rounded-full blur-3xl"></div>

                <div className="mb-6 relative">
                    <div className={`w-28 h-28 mx-auto rounded-full flex items-center justify-center text-6xl shadow-xl ${
                        isPass ? 'bg-emerald-100 text-emerald-500 dark:bg-emerald-900/30' : 'bg-red-100 text-red-500 dark:bg-red-900/30'
                    }`}>
                        {isPass ? '🏆' : '📚'}
                    </div>
                    <div className={`absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 px-4 py-1 rounded-full text-xs font-bold uppercase tracking-wider text-white shadow-md ${isPass ? 'bg-emerald-500' : 'bg-red-500'}`}>
                        {isPass ? 'Great Job!' : 'Keep Learning'}
                    </div>
                </div>

                <h2 className="text-3xl font-black text-slate-800 dark:text-white mb-2">Quiz Result</h2>
                <p className="text-slate-500 dark:text-slate-400 mb-8 font-medium">VocaVault Vocabulary Test</p>

                <div className="flex justify-center items-end gap-2 mb-8">
                    <span className={`text-6xl font-black ${isPass ? 'text-emerald-500' : 'text-slate-800 dark:text-white'}`}>
                        {percentage}%
                    </span>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-8">
                    <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl">
                        <p className="text-xs font-bold uppercase text-slate-400 mb-1">Score</p>
                        <p className="text-xl font-bold text-slate-700 dark:text-slate-200">{score} / {questions.length}</p>
                    </div>
                    <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl">
                        <p className="text-xs font-bold uppercase text-slate-400 mb-1">Time</p>
                        <p className="text-xl font-bold text-slate-700 dark:text-slate-200">{formatTime(quizDuration)}</p>
                    </div>
                </div>

                <div className="flex items-center justify-center gap-2 text-slate-400 text-xs font-medium">
                    <span>Generated by VocaVault</span>
                </div>
            </div>
        </motion.div>

        {/* Action Buttons */}
        <div className="flex flex-col md:flex-row gap-4 w-full max-w-md px-4">
             <button 
                onClick={handleShareScore}
                disabled={isSharing}
                className="flex-1 flex items-center justify-center gap-2 bg-indigo-600 text-white py-4 rounded-xl font-bold shadow-lg shadow-indigo-500/30 hover:bg-indigo-700 transition-all hover:scale-[1.02]"
            >
                {isSharing ? (
                    <span className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></span>
                ) : (
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                )}
                Share Card
            </button>
            <button 
                onClick={() => setStep('setup')}
                className="flex-1 bg-white dark:bg-slate-800 text-slate-700 dark:text-white border border-slate-200 dark:border-slate-700 py-4 rounded-xl font-bold hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
                Back to Menu
            </button>
        </div>

        {/* Answer Review Section */}
        <div className="w-full max-w-2xl mt-16 px-4">
            <h3 className="text-xl font-bold mb-6 text-slate-800 dark:text-white flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-lg">📝</span>
                Review Answers
            </h3>
            <div className="space-y-4">
                {questions.map((q, idx) => {
                    const isCorrect = selectedAnswers[idx] === q.correctIndex;
                    return (
                        <div key={idx} className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm flex gap-4 items-start">
                            <div className={`mt-1 flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${isCorrect ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600'}`}>
                                {isCorrect ? '✓' : '✗'}
                            </div>
                            <div className="flex-1">
                                <p className="font-bold mb-2 text-slate-800 dark:text-slate-200 bangla-text">{q.question}</p>
                                <div className="text-sm space-y-1">
                                    <p className="text-emerald-600 font-medium">Correct: <span className="bangla-text">{q.options[q.correctIndex]}</span></p>
                                    {!isCorrect && selectedAnswers[idx] !== -1 && (
                                        <p className="text-red-500">You picked: <span className="bangla-text">{q.options[selectedAnswers[idx]]}</span></p>
                                    )}
                                    {selectedAnswers[idx] === -1 && (
                                        <p className="text-orange-500 italic">No Answer</p>
                                    )}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    </div>
  );
};

export default Test;