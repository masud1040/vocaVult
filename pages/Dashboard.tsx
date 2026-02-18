import React, { useMemo, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend } from 'recharts';
import { Vocabulary, TestResult, GrammarNote } from '../types';

interface DashboardProps {
  vocab: Vocabulary[];
  grammar: GrammarNote[];
  tests: TestResult[];
  isLoading?: boolean;
}

const MOTIVATION_QUOTES = [
  "Language is the road map of a culture.",
  "To have another language is to possess a second soul.",
  "Change your language and you change your thoughts.",
  "Learning a language is having one more window from which to look at the world.",
  "The limits of my language mean the limits of my world.",
  "A different language is a different vision of life.",
  "With languages, you are at home anywhere.",
  "One language sets you in a corridor for life. Two languages open every door along the way.",
  "You live a new life for every new language you speak.",
  "Language is not a genetic gift, it is a social gift.",
  "Learn everything you can, anytime you can, from anyone you can.",
  "Consistency is what transforms average into excellence."
];

const FALLBACK_WORDS: Partial<Vocabulary>[] = [
    { word: "Serendipity", meaning: "অপ্রত্যাশিত সৌভাগ্য", learned: false },
    { word: "Ephemeral", meaning: "ক্ষণস্থায়ী", learned: false },
    { word: "Luminous", meaning: "উজ্জ্বল", learned: true },
    { word: "Petrichor", meaning: "মাটির সোঁদা গন্ধ", learned: false },
    { word: "Sonder", meaning: "অন্যদের জীবনের জটিলতা উপলব্ধি করা", learned: false },
    { word: "Vellichor", meaning: "পুরানো বইয়ের দোকানের অদ্ভুত বিষণ্ণতা", learned: false }
];

const Dashboard: React.FC<DashboardProps> = ({ vocab, grammar, tests, isLoading = false }) => {
  const [quoteIndex, setQuoteIndex] = useState(0);
  const [currentDisplayWord, setCurrentDisplayWord] = useState<Partial<Vocabulary>>(FALLBACK_WORDS[0]);

  // Stats
  const learnedCount = vocab.filter(v => v.learned).length;
  const totalCount = vocab.length;
  const unlearnedCount = totalCount - learnedCount;
  
  // Last Test Score
  const lastTest = tests.length > 0 ? tests[tests.length - 1] : null;
  const lastTestPercentage = lastTest ? Math.round((lastTest.score / lastTest.totalQuestions) * 100) : 0;

  // Combine user vocab with fallback words for display rotation
  const displayPool = useMemo(() => {
    // If user has words, mix them. If not, just use fallbacks.
    return [...vocab, ...FALLBACK_WORDS];
  }, [vocab]);

  // Auto-swap quotes
  useEffect(() => {
    const timer = setInterval(() => {
        setQuoteIndex(prev => (prev + 1) % MOTIVATION_QUOTES.length);
    }, 6000);
    return () => clearInterval(timer);
  }, []);

  // Auto-swap words randomly from the pool
  useEffect(() => {
    // Set initial word
    if (displayPool.length > 0) {
        setCurrentDisplayWord(displayPool[Math.floor(Math.random() * displayPool.length)]);
    }

    const timer = setInterval(() => {
        const randomIndex = Math.floor(Math.random() * displayPool.length);
        setCurrentDisplayWord(displayPool[randomIndex]);
    }, 5000);
    return () => clearInterval(timer);
  }, [displayPool]);

  const pieData = [
    { name: 'Learned', value: learnedCount },
    { name: 'To Learn', value: unlearnedCount },
  ];
  const COLORS = ['#10b981', '#6366f1'];

  const testScores = tests.slice(-5).map((t, i) => ({
    name: `Test ${i + 1}`,
    score: t.score,
    total: t.totalQuestions
  }));

  if (isLoading) {
    return (
        <div className="space-y-10 pb-4 animate-pulse">
            {/* Hero Skeleton */}
            <div className="w-full h-[500px] bg-slate-200 dark:bg-slate-800 rounded-[2.5rem]"></div>
            
            {/* Stats Skeleton */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-8 px-2">
                {[1, 2, 3, 4].map(i => (
                    <div key={i} className="h-32 bg-slate-200 dark:bg-slate-800 rounded-2xl"></div>
                ))}
            </div>

            {/* Charts Skeleton */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 px-2">
                <div className="h-[450px] bg-slate-200 dark:bg-slate-800 rounded-[2rem]"></div>
                <div className="h-[450px] bg-slate-200 dark:bg-slate-800 rounded-[2rem]"></div>
            </div>
        </div>
    );
  }

  return (
    <div className="space-y-10 pb-4">
      
      {/* Premium Hero Section */}
      <div className="relative w-full rounded-[2.5rem] overflow-hidden bg-[#0F172A] shadow-2xl min-h-[500px] flex flex-col lg:flex-row items-center relative group border border-slate-800">
        
        {/* Animated Background Mesh */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
             <div className="absolute -top-[20%] -left-[10%] w-[600px] h-[600px] bg-indigo-600/30 rounded-full blur-[100px] animate-pulse"></div>
             <div className="absolute top-[40%] right-[0%] w-[500px] h-[500px] bg-purple-600/20 rounded-full blur-[100px] animate-pulse delay-700"></div>
             <div className="absolute bottom-[-10%] left-[20%] w-[400px] h-[400px] bg-blue-500/20 rounded-full blur-[100px] animate-pulse delay-1000"></div>
             
             {/* Floating Abstract Icons */}
             <motion.div animate={{ y: [0, -30, 0], rotate: [0, 10, 0] }} transition={{ duration: 8, repeat: Infinity }} className="absolute top-20 right-20 text-7xl opacity-10 text-white">Aa</motion.div>
             <motion.div animate={{ y: [0, 30, 0], rotate: [0, -10, 0] }} transition={{ duration: 10, repeat: Infinity, delay: 1 }} className="absolute bottom-32 left-10 text-8xl opacity-10 text-white bangla-text">ক</motion.div>
             <motion.div animate={{ y: [0, -20, 0], x: [0, 20, 0] }} transition={{ duration: 12, repeat: Infinity, delay: 2 }} className="absolute top-1/2 left-1/2 text-9xl opacity-5 text-white font-serif">Z</motion.div>
        </div>

        {/* Hero Content Left */}
        <div className="relative z-10 w-full lg:w-1/2 p-10 lg:p-16 flex flex-col justify-center h-full text-center lg:text-left">
            <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-6"
            >
                <span className="inline-block py-1 px-3 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-bold tracking-wider uppercase mb-4">
                    AI-Powered Learning
                </span>
                <h1 className="text-5xl lg:text-7xl font-bold mb-4 tracking-tight leading-tight text-white">
                    Expand Your <br/>
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-purple-400 to-indigo-400 animate-gradient-x">Vocabulary</span>
                </h1>
                <p className="text-lg text-slate-400 font-light max-w-lg mx-auto lg:mx-0">
                    Master new words effortlessly with our smart flashcards and quizzes.
                </p>
            </motion.div>

            {/* Motivation Slider */}
            <div className="mt-8 min-h-[60px]">
                <AnimatePresence mode="wait">
                    <motion.div
                        key={quoteIndex}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 10 }}
                        transition={{ duration: 0.5 }}
                        className="flex items-center gap-4 justify-center lg:justify-start"
                    >
                        <div className="w-1 h-12 bg-gradient-to-b from-yellow-400 to-orange-500 rounded-full"></div>
                        <p className="font-hand text-2xl md:text-3xl text-slate-300 leading-none">
                            "{MOTIVATION_QUOTES[quoteIndex]}"
                        </p>
                    </motion.div>
                </AnimatePresence>
            </div>
        </div>

        {/* Hero Content Right - 3D Card Swapper */}
        <div className="relative z-10 w-full lg:w-1/2 p-10 lg:p-16 flex items-center justify-center">
            <div className="relative w-full max-w-sm aspect-[4/5] md:aspect-square">
                {/* Decorative Elements behind card */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[110%] h-[110%] border border-white/5 rounded-full animate-[spin_20s_linear_infinite]"></div>
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[130%] h-[130%] border border-white/5 rounded-full animate-[spin_15s_linear_infinite_reverse]"></div>

                {/* Main Word Card */}
                <AnimatePresence mode="wait">
                    <motion.div 
                        key={currentDisplayWord.word}
                        initial={{ opacity: 0, scale: 0.8, rotateX: -20 }}
                        animate={{ opacity: 1, scale: 1, rotateX: 0 }}
                        exit={{ opacity: 0, scale: 0.9, rotateX: 20 }}
                        transition={{ duration: 0.6, ease: "backOut" }}
                        className="absolute inset-0 m-auto w-full max-w-[320px] h-[400px] bg-white/10 backdrop-blur-md border border-white/20 rounded-3xl shadow-2xl flex flex-col items-center justify-center p-8 text-center hover:shadow-[0_0_50px_-12px_rgba(99,102,241,0.5)] transition-shadow duration-500 group-hover:scale-105"
                        style={{ transformStyle: 'preserve-3d' }}
                    >
                         {/* Card Header */}
                         <div className="absolute top-6 left-6 right-6 flex justify-between items-center">
                            <span className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-white">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon></svg>
                            </span>
                            {currentDisplayWord.learned ? (
                                <span className="bg-emerald-500/20 text-emerald-300 text-[10px] font-bold px-2 py-1 rounded-full uppercase tracking-widest border border-emerald-500/30">Learned</span>
                            ) : (
                                <span className="bg-white/10 text-white/50 text-[10px] font-bold px-2 py-1 rounded-full uppercase tracking-widest border border-white/10">New</span>
                            )}
                         </div>

                         {/* Content */}
                         <div className="space-y-6 select-text">
                            <div>
                                <h2 className="text-4xl md:text-5xl font-bold text-white mb-2 drop-shadow-lg break-words">{currentDisplayWord.word}</h2>
                                <p className="text-indigo-200 font-mono text-sm opacity-70">/English/</p>
                            </div>
                            
                            <div className="w-16 h-1 bg-gradient-to-r from-transparent via-white/50 to-transparent mx-auto rounded-full"></div>

                            <div>
                                <p className="text-3xl bangla-text text-white font-medium drop-shadow-md break-words">{currentDisplayWord.meaning}</p>
                                <p className="text-indigo-200 font-mono text-sm opacity-70 mt-1">/Bengali/</p>
                            </div>
                         </div>
                         
                         {/* Bottom Decoration */}
                         <div className="absolute bottom-0 left-0 w-full h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-indigo-500 opacity-50"></div>
                    </motion.div>
                </AnimatePresence>
            </div>
        </div>
      </div>

      {/* Premium Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-8 px-2">
        {[
          { label: 'Vocabulary', val: totalCount, icon: '📚', color: 'bg-blue-500', text: 'text-blue-500' },
          { label: 'Learned', val: learnedCount, icon: '🧠', color: 'bg-emerald-500', text: 'text-emerald-500' },
          { label: 'Grammar', val: grammar.length, icon: '✍️', color: 'bg-purple-500', text: 'text-purple-500' },
          { label: 'Last Quiz', val: lastTest ? `${lastTestPercentage}%` : '-', icon: '⚡', color: 'bg-orange-500', text: 'text-orange-500' },
        ].map((stat, i) => (
          <motion.div 
            key={i}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            whileHover={{ y: -5 }}
            className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-lg border border-slate-100 dark:border-slate-700 flex flex-col justify-between h-32 relative overflow-hidden group"
          >
            <div className={`absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity ${stat.text}`}>
                <span className="text-6xl">{stat.icon}</span>
            </div>
            <div>
                <p className="text-slate-500 dark:text-slate-400 text-sm font-bold uppercase tracking-wider">{stat.label}</p>
                <h3 className="text-3xl font-extrabold text-slate-800 dark:text-white mt-1">{stat.val}</h3>
            </div>
            <div className={`w-8 h-1 rounded-full ${stat.color} mt-auto`}></div>
          </motion.div>
        ))}
      </div>

      {/* Responsive Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 px-2">
        {/* Learning Progress Box */}
        <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-white dark:bg-slate-800 p-6 md:p-8 rounded-[2rem] shadow-xl border border-slate-100 dark:border-slate-700 h-[400px] md:h-[450px] flex flex-col"
        >
          <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-slate-800 dark:text-white flex items-center gap-3">
                  <span className="p-2 bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 rounded-lg">📊</span>
                  Learning Progress
              </h3>
          </div>
          <div className="flex-1 min-h-0 w-full">
            <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius="60%"
                    outerRadius="80%"
                    paddingAngle={5}
                    dataKey="value"
                    stroke="none"
                >
                    {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                </Pie>
                <Tooltip 
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', backgroundColor: 'rgba(255, 255, 255, 0.95)', color: '#1e293b' }} 
                    itemStyle={{ color: '#1e293b', fontWeight: 'bold' }}
                />
                <Legend 
                    verticalAlign="bottom" 
                    height={36} 
                    iconType="circle"
                />
                </PieChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Test Performance Box */}
        <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-white dark:bg-slate-800 p-6 md:p-8 rounded-[2rem] shadow-xl border border-slate-100 dark:border-slate-700 h-[400px] md:h-[450px] flex flex-col"
        >
          <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-slate-800 dark:text-white flex items-center gap-3">
                  <span className="p-2 bg-purple-100 dark:bg-purple-900/50 text-purple-600 rounded-lg">📈</span>
                  Test History
              </h3>
          </div>
          <div className="flex-1 min-h-0 w-full">
            {testScores.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                <BarChart data={testScores} barSize={32}>
                    <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} dy={10} />
                    <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                    <Tooltip 
                        cursor={{fill: 'rgba(99, 102, 241, 0.05)', radius: 8}} 
                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', backgroundColor: 'rgba(255, 255, 255, 0.95)' }}
                    />
                    <Bar dataKey="score" fill="url(#colorScore)" radius={[8, 8, 8, 8]}>
                        <defs>
                            <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#818cf8" stopOpacity={1}/>
                                <stop offset="100%" stopColor="#6366f1" stopOpacity={1}/>
                            </linearGradient>
                        </defs>
                    </Bar>
                </BarChart>
                </ResponsiveContainer>
            ) : (
                <div className="h-full flex flex-col items-center justify-center text-slate-400 gap-3 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-2xl">
                    <span className="text-4xl grayscale opacity-50">📉</span>
                    <p>No quiz data available.</p>
                </div>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Dashboard;