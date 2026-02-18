import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { GeminiService } from '../services/gemini';
import { Vocabulary } from '../types';
import html2canvas from 'html2canvas';

interface VocabularyAddProps {
  onSave: (vocab: Vocabulary) => void;
  totalWords: number;
}

const VocabularyAdd: React.FC<VocabularyAddProps> = ({ onSave, totalWords }) => {
  const [word, setWord] = useState('');
  const [meaning, setMeaning] = useState('');
  const [example, setExample] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [savedVocab, setSavedVocab] = useState<Vocabulary | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Pre-fetch Audio when user stops typing
  useEffect(() => {
    const timer = setTimeout(() => {
        if (word.trim().length > 2) {
            // Eagerly fetch audio in background so it's ready when button is clicked
            GeminiService.prefetchAudio(word.trim());
        }
    }, 1000); // 1s debounce to avoid spamming API

    return () => clearTimeout(timer);
  }, [word]);

  // Auto-generate both Meaning and Sentence
  const handleMagicFill = async () => {
    if (!word) return;
    setIsGenerating(true);
    setErrorMsg(null);
    
    try {
        // Run in parallel
        const [generatedMeaning, generatedSentence] = await Promise.all([
            GeminiService.generateMeaning(word),
            GeminiService.generateSentence(word)
        ]);

        if (generatedMeaning) setMeaning(generatedMeaning);
        if (generatedSentence) setExample(generatedSentence);
    } catch (e: any) {
        console.error("Magic fill failed", e);
        setErrorMsg("AI Generation failed. Check API Key or Internet.");
        setTimeout(() => setErrorMsg(null), 3000);
    } finally {
        setIsGenerating(false);
    }
  };

  const handlePronounce = async () => {
    if (!word) return;
    setIsPlaying(true);
    setErrorMsg(null);
    try {
        await GeminiService.playPronunciation(word);
    } catch (e) {
        console.error("Pronunciation failed", e);
        setErrorMsg("Could not play audio.");
        setTimeout(() => setErrorMsg(null), 3000);
    } finally {
        setIsPlaying(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!word || !meaning) return;
    
    const newVocab: Vocabulary = {
      id: Date.now().toString(),
      word,
      meaning,
      example,
      learned: false,
      createdAt: Date.now(),
    };
    onSave(newVocab);
    setSavedVocab(newVocab);
    
    // Show Success Popup
    setShowSuccess(true);
    
    // Reset Form
    setWord('');
    setMeaning('');
    setExample('');
  };

  const handleShare = async () => {
      const element = document.getElementById('share-card-container');
      if (!element) return;
      
      // 1. Make it visible for capture
      element.style.display = 'flex';
      
      // 2. IMPORTANT: Wait for browser to render the gradient/styles
      await new Promise(resolve => setTimeout(resolve, 100));
      
      try {
          const canvas = await html2canvas(element, {
              scale: 2,
              useCORS: true,
              backgroundColor: '#1e3a8a', // Fallback color if gradient fails
              allowTaint: true,
          });
          
          element.style.display = 'none';

          canvas.toBlob(async (blob) => {
              if (blob) {
                  const file = new File([blob], 'new-word.png', { type: 'image/png' });
                  if (navigator.share && navigator.canShare({ files: [file] })) {
                      try {
                        await navigator.share({
                            files: [file],
                            title: 'I learned a new word!',
                            text: `I just added "${savedVocab?.word}" to my VocaVault!`
                        });
                        // Auto close popup 2 seconds after successful share
                        setTimeout(() => setShowSuccess(false), 2000);
                      } catch (err) {
                        console.log("Share cancelled/failed", err);
                      }
                  } else {
                      const link = document.createElement('a');
                      link.download = `vocavault-new-${savedVocab?.word}.png`;
                      link.href = canvas.toDataURL();
                      link.click();
                      // Auto close popup 2 seconds after download
                      setTimeout(() => setShowSuccess(false), 2000);
                  }
              }
          });
      } catch (e) {
          console.error(e);
          element.style.display = 'none';
      }
  };

  return (
    <div className="relative min-h-[600px] flex items-center justify-center">
      {/* Background Ambience */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 left-1/4 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl"></div>
      </div>

      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-3xl relative z-10"
      >
        {/* Header Stats */}
        <div className="flex justify-between items-center mb-6 px-2">
            <h2 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-slate-800 to-slate-600 dark:from-white dark:to-slate-300">
                Add New Word
            </h2>
            <div className="bg-white/50 dark:bg-slate-800/50 backdrop-blur-md px-4 py-2 rounded-full border border-slate-200 dark:border-slate-700 shadow-sm flex items-center gap-2">
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Total Saved</span>
                <span className="text-lg font-bold text-indigo-600 dark:text-indigo-400">{totalWords}</span>
            </div>
        </div>

        {/* Error Alert */}
        <AnimatePresence>
            {errorMsg && (
                <motion.div 
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="mb-4 p-4 bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded-xl border border-red-200 dark:border-red-800 flex items-center gap-2"
                >
                    <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    <span className="text-sm font-bold">{errorMsg}</span>
                </motion.div>
            )}
        </AnimatePresence>

        {/* Main Card */}
        <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl rounded-[2rem] shadow-2xl border border-white/50 dark:border-slate-700 p-8 md:p-10">
            <form onSubmit={handleSubmit} className="space-y-8">
            
            {/* Word Input Area */}
            <div className="relative group">
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2 ml-1">English Word</label>
                <div className="relative flex items-center">
                    <input 
                        type="text" 
                        value={word}
                        onChange={(e) => setWord(e.target.value)}
                        className="w-full text-3xl font-bold bg-transparent border-b-2 border-slate-200 dark:border-slate-700 py-3 pr-16 focus:outline-none focus:border-indigo-500 dark:focus:border-indigo-400 transition-colors placeholder-slate-300 dark:placeholder-slate-700"
                        placeholder="Type word..."
                        required
                    />
                    <div className="absolute right-0 flex gap-2">
                        {/* Pronounce Button */}
                        <button 
                            type="button"
                            onClick={handlePronounce}
                            disabled={!word || isPlaying}
                            className={`p-2 rounded-full transition-all ${isPlaying ? 'bg-indigo-100 text-indigo-600 animate-pulse' : 'text-slate-400 hover:text-indigo-500 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
                            title="Pronounce"
                        >
                             <svg className="w-8 h-8" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" /></svg>
                        </button>
                    </div>
                </div>
            </div>

            {/* AI Magic Button */}
            <div className="flex justify-end">
                <button
                    type="button"
                    onClick={handleMagicFill}
                    disabled={isGenerating || !word}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white font-bold text-sm shadow-lg shadow-purple-500/30 hover:shadow-purple-500/50 hover:scale-105 transition-all disabled:opacity-50 disabled:hover:scale-100"
                >
                    {isGenerating ? (
                        <>
                             <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                             Magic Filling...
                        </>
                    ) : (
                        <>
                             <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.25a.75.75 0 01.75.75v2.25a.75.75 0 01-1.5 0V3a.75.75 0 01.75-.75zM7.5 12a4.5 4.5 0 119 0 4.5 4.5 0 01-9 0zM18.894 6.166a.75.75 0 00-1.06-1.06l-1.591 1.59a.75.75 0 101.06 1.061l1.591-1.59zM21.75 12a.75.75 0 01-.75.75h-2.25a.75.75 0 010-1.5H21a.75.75 0 01.75.75zM17.834 18.894a.75.75 0 001.061-1.06l-1.59-1.591a.75.75 0 10-1.061 1.06l1.59 1.591zM12 18a.75.75 0 01.75.75V21a.75.75 0 01-1.5 0v-2.25A.75.75 0 0112 18zM7.758 17.303a.75.75 0 00-1.061-1.06l-1.591 1.59a.75.75 0 001.06 1.061l1.591-1.59zM6 12a.75.75 0 01-.75.75H3a.75.75 0 010-1.5h2.25A.75.75 0 016 12zM6.697 7.757a.75.75 0 001.06-1.06l-1.59-1.591a.75.75 0 00-1.061 1.06l1.59 1.591z" /></svg>
                             AI Auto-Fill
                        </>
                    )}
                </button>
            </div>

            {/* Fields Grid */}
            <div className="grid grid-cols-1 gap-6">
                <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2 ml-1">Meaning (Bangla)</label>
                    <input 
                        type="text" 
                        value={meaning}
                        onChange={(e) => setMeaning(e.target.value)}
                        className="w-full px-5 py-4 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all bangla-text text-lg"
                        placeholder="e.g. অপ্রত্যাশিত সৌভাগ্য"
                        required
                    />
                </div>

                <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2 ml-1">Example Sentence</label>
                    <textarea 
                        value={example}
                        onChange={(e) => setExample(e.target.value)}
                        className="w-full px-5 py-4 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all min-h-[120px] text-lg resize-none"
                        placeholder="Sentences appear here..."
                    />
                </div>
            </div>

            {/* Submit Button */}
            <button 
                type="submit"
                className="w-full py-4 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 text-white font-bold text-lg shadow-xl shadow-indigo-500/30 hover:shadow-indigo-500/50 hover:scale-[1.01] transition-all active:scale-[0.99]"
            >
                Save Vocabulary
            </button>
            </form>
        </div>
      </motion.div>

      {/* Success Popup */}
      <AnimatePresence>
        {showSuccess && (
            <motion.div 
                initial={{ opacity: 0, y: 50, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 20, scale: 0.95 }}
                className="fixed bottom-10 right-10 z-50 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-emerald-500/20 p-6 flex flex-col items-end gap-3"
            >
                <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-emerald-100 dark:bg-emerald-900/30 rounded-full flex items-center justify-center text-emerald-500">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"></path></svg>
                    </div>
                    <div>
                        <h4 className="font-bold text-slate-800 dark:text-white text-lg">Saved Successfully!</h4>
                        <p className="text-slate-500 dark:text-slate-400 text-sm">New word added to library.</p>
                    </div>
                    <button onClick={() => setShowSuccess(false)} className="text-slate-400 hover:text-slate-600">✕</button>
                </div>
                
                {/* Share Button in Popup */}
                <button 
                    onClick={handleShare}
                    className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-bold rounded-lg shadow-md hover:bg-indigo-700 transition-colors"
                >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" /></svg>
                    Share Card
                </button>
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-emerald-400 to-teal-500 rounded-t-2xl"></div>
            </motion.div>
        )}
      </AnimatePresence>

      {/* Hidden Card Template for Sharing - Background styles inline to ensure capture */}
      <div id="share-card-container" style={{ display: 'none', position: 'fixed', left: '-9999px', top: 0, width: '600px', height: '400px' }} className="flex flex-col items-center justify-center text-center p-12 bg-gradient-to-br from-[#1e3a8a] to-[#4f46e5] text-white">
            <div className="absolute top-0 right-0 p-8 opacity-20">
                <svg className="w-32 h-32" fill="currentColor" viewBox="0 0 24 24"><path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm0 22c-5.523 0-10-4.477-10-10S6.477 2 12 2s10 4.477 10 10-4.477 10-10 10z"/><path d="M13.5 7h-3v5H6v3h4.5V19h3v-4H18v-3h-4.5z"/></svg>
            </div>
            
            <span className="text-indigo-200 uppercase tracking-[0.3em] text-sm font-bold mb-6">New Word Learned</span>
            
            <h1 className="text-6xl font-black mb-4 drop-shadow-md">{savedVocab?.word}</h1>
            
            <div className="w-24 h-1 bg-white/30 rounded-full mb-6"></div>
            
            <p className="text-3xl bangla-text font-medium text-indigo-100 mb-8">{savedVocab?.meaning}</p>
            
            {savedVocab?.example && (
                <div className="bg-white/10 backdrop-blur-sm p-4 rounded-xl border border-white/20 max-w-lg">
                    <p className="text-lg italic text-indigo-100 leading-relaxed">"{savedVocab.example}"</p>
                </div>
            )}
            
            <div className="absolute bottom-6 flex items-center gap-2 opacity-60">
                <span className="font-bold tracking-widest text-xs">VOCAVAULT</span>
            </div>
      </div>
    </div>
  );
};

export default VocabularyAdd;