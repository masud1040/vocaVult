import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Vocabulary } from '../types';
import { GeminiService } from '../services/gemini';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

interface VocabularyReadProps {
  vocab: Vocabulary[];
  onUpdate: (updated: Vocabulary) => void;
  onDelete: (id: string) => void;
  isLoading?: boolean;
}

const VocabularyRead: React.FC<VocabularyReadProps> = ({ vocab, onUpdate, onDelete, isLoading = false }) => {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'learned' | 'unlearned'>('all');
  const [sort, setSort] = useState<'asc' | 'desc'>('asc');
  const [playingWord, setPlayingWord] = useState<string | null>(null);
  const [editingVocab, setEditingVocab] = useState<Vocabulary | null>(null);
  const [showCopyToast, setShowCopyToast] = useState(false);
  
  // New state for sharing
  const [shareVocab, setShareVocab] = useState<Vocabulary | null>(null);

  const handlePronounce = async (word: string) => {
    setPlayingWord(word);
    await GeminiService.playPronunciation(word);
    setPlayingWord(null);
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setShowCopyToast(true);
    setTimeout(() => setShowCopyToast(false), 2000);
  };

  const handleShareCard = async (v: Vocabulary) => {
    // 1. Set the data so the hidden template renders with the correct word
    setShareVocab(v);
    
    // 2. Wait for React to render (setTimeout), then capture
    setTimeout(async () => {
        const element = document.getElementById('vocab-share-overlay');
        if (!element) return;

        // Force layout
        element.style.display = 'flex';
        // Add a small paint delay
        await new Promise(r => setTimeout(r, 100));

        try {
            const canvas = await html2canvas(element, {
                scale: 2,
                backgroundColor: '#1e3a8a', // Fallback color
                useCORS: true,
                allowTaint: true,
            });
            
            canvas.toBlob(async (blob) => {
                if (blob) {
                    const file = new File([blob], 'vocab-card.png', { type: 'image/png' });
                    if (navigator.share && navigator.canShare({ files: [file] })) {
                        try {
                            await navigator.share({
                                files: [file],
                                title: 'VocaVault Card',
                            });
                        } catch (error) {
                            console.log('Share failed', error);
                        }
                    } else {
                        const link = document.createElement('a');
                        link.download = `vocavault-${v.word}.png`;
                        link.href = canvas.toDataURL();
                        link.click();
                    }
                }
            });
        } catch (err) {
            console.error("Capture failed", err);
        } finally {
            element.style.display = 'none';
            setShareVocab(null);
        }
    }, 100);
  };

  const handleExportPDF = async () => {
    const input = document.getElementById('vocab-print-container');
    if (!input) return;
    
    // Save original styles
    const originalStyle = {
        display: input.style.display,
        position: input.style.position,
        left: input.style.left,
        top: input.style.top,
        width: input.style.width,
        zIndex: input.style.zIndex
    };
    
    // Make it visible and fixed width for consistent A4 rendering
    input.style.display = 'block';
    input.style.position = 'absolute';
    input.style.top = '0';
    input.style.left = '0';
    input.style.zIndex = '-1000';
    input.style.width = '794px'; // Approx A4 width in px at 96 DPI

    try {
        // Wait for styles to apply
        await new Promise(resolve => setTimeout(resolve, 100));

        const canvas = await html2canvas(input, { 
            scale: 2,
            useCORS: true,
            scrollY: 0,
            windowWidth: 800
        });
        
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF('p', 'mm', 'a4');
        
        const imgWidth = 210; // A4 width in mm
        const pageHeight = 297; // A4 height in mm
        const imgHeight = (canvas.height * imgWidth) / canvas.width;
        
        let heightLeft = imgHeight;
        let position = 0;

        // First Page
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;

        // Subsequent Pages
        while (heightLeft > 0) {
            position = position - pageHeight;
            pdf.addPage();
            pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
            heightLeft -= pageHeight;
        }
        
        pdf.save('VocaVault_Worksheet.pdf');
    } catch(err) {
        console.error("PDF Export failed", err);
        alert("Could not export PDF.");
    } finally {
        // Restore original styles
        input.style.display = originalStyle.display;
        input.style.position = originalStyle.position;
        input.style.left = originalStyle.left;
        input.style.top = originalStyle.top;
        input.style.width = originalStyle.width;
        input.style.zIndex = originalStyle.zIndex;
    }
  };

  const handleEditSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingVocab) {
        onUpdate(editingVocab);
        setEditingVocab(null);
    }
  };

  const filteredVocab = useMemo(() => {
    let res = [...vocab];
    
    if (search) {
      res = res.filter(v => 
        v.word.toLowerCase().includes(search.toLowerCase()) || 
        v.meaning.includes(search)
      );
    }

    if (filter === 'learned') res = res.filter(v => v.learned);
    if (filter === 'unlearned') res = res.filter(v => !v.learned);

    res.sort((a, b) => {
      if (sort === 'asc') return a.word.localeCompare(b.word);
      return b.word.localeCompare(a.word);
    });

    return res;
  }, [vocab, search, filter, sort]);

  const grouped = useMemo(() => {
    const groups: Record<string, Vocabulary[]> = {};
    filteredVocab.forEach(v => {
      const char = v.word.charAt(0).toUpperCase();
      if (!groups[char]) groups[char] = [];
      groups[char].push(v);
    });
    
    const sortedKeys = Object.keys(groups).sort();
    if (sort === 'desc') sortedKeys.reverse();

    sortedKeys.forEach(k => {
        groups[k].sort((a,b) => {
            if (a.learned === b.learned) return a.word.localeCompare(b.word);
            return a.learned ? 1 : -1;
        });
    });

    return sortedKeys.map(k => ({ letter: k, items: groups[k] }));
  }, [filteredVocab, sort]);

  return (
    <div className="space-y-8 relative">
      {/* Controls */}
      <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-lg p-5 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row gap-4 justify-between items-center sticky top-20 md:top-4 z-30">
        <div className="flex items-center gap-4 w-full md:w-auto justify-between md:justify-start">
            <div className="relative w-full md:w-80 group">
                <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-500 transition-colors w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                <input 
                    type="text" 
                    placeholder="Search your library..." 
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all select-text"
                />
            </div>
            {/* Count Badge - Visible on all devices now */}
            <div className="flex flex-col items-center bg-indigo-50 dark:bg-indigo-900/20 px-3 py-1 rounded-lg border border-indigo-100 dark:border-indigo-800/50 shrink-0">
                <span className="text-[10px] uppercase font-bold text-indigo-400">Total</span>
                <span className="text-lg font-black text-indigo-600 dark:text-indigo-400 leading-none">{vocab.length}</span>
            </div>
        </div>

        <div className="flex gap-3 w-full md:w-auto overflow-x-auto pb-1 md:pb-0 scrollbar-hide">
            <select 
                value={filter} 
                onChange={(e) => setFilter(e.target.value as any)}
                className="px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-medium focus:ring-2 focus:ring-indigo-500/50 outline-none"
            >
                <option value="all">All Words</option>
                <option value="learned">Learned</option>
                <option value="unlearned">Unlearned</option>
            </select>
            <button 
                onClick={() => setSort(s => s === 'asc' ? 'desc' : 'asc')}
                className="px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors flex items-center gap-2 whitespace-nowrap"
            >
                {sort === 'asc' ? (
                    <><span className="text-slate-400">A</span><span className="text-indigo-500">→</span><span className="text-slate-400">Z</span></>
                ) : (
                    <><span className="text-slate-400">Z</span><span className="text-indigo-500">→</span><span className="text-slate-400">A</span></>
                )}
            </button>
            <button 
                onClick={handleExportPDF}
                className="px-5 py-3 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-sm font-bold hover:shadow-lg hover:scale-105 transition-all flex items-center gap-2 whitespace-nowrap"
            >
                <svg className="w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                PDF
            </button>
        </div>
      </div>

      {/* Copy Toast Notification */}
      <AnimatePresence>
        {showCopyToast && (
            <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                className="fixed bottom-10 left-1/2 -translate-x-1/2 z-[100] px-4 py-2 bg-slate-800 text-white text-sm font-bold rounded-full shadow-lg flex items-center gap-2"
            >
                <svg className="w-4 h-4 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" /></svg>
                Copied to clipboard
            </motion.div>
        )}
      </AnimatePresence>

      {/* List */}
      <div className="space-y-10">
        {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mt-8">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                    <div key={i} className="h-64 bg-slate-200 dark:bg-slate-800 rounded-xl animate-pulse border border-slate-300 dark:border-slate-700"></div>
                ))}
            </div>
        ) : grouped.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-32 text-slate-400">
                <div className="w-24 h-24 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mb-6">
                    <svg className="w-10 h-10 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>
                </div>
                <p className="text-xl font-medium">No words found</p>
                <p className="text-sm">Try adding some new vocabulary!</p>
            </div>
        ) : (
            grouped.map(({ letter, items }) => (
                <div key={letter} className="scroll-mt-32" id={`section-${letter}`}>
                    <div className="flex items-center gap-4 mb-4">
                        <span className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-br from-indigo-500 to-purple-600">{letter}</span>
                        <div className="h-px flex-1 bg-gradient-to-r from-slate-200 dark:from-slate-800 to-transparent"></div>
                    </div>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                        <AnimatePresence mode="popLayout">
                        {items.map((v, index) => (
                            <motion.div 
                                key={v.id}
                                id={`card-${v.id}`}
                                layout
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.9 }}
                                transition={{ delay: index * 0.05 }}
                                className={`group relative bg-white dark:bg-slate-900 rounded-xl overflow-hidden transition-all duration-300 ${
                                    v.learned 
                                    ? 'border border-emerald-500/30 shadow-sm' 
                                    : 'border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md hover:border-indigo-500/30'
                                }`}
                            >
                                 <div className={`absolute top-0 left-0 w-full h-1 ${v.learned ? 'bg-gradient-to-r from-emerald-400 to-teal-500' : 'bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500'}`}></div>
                                 
                                 <div className="p-5 select-text">
                                    <div className="flex justify-between items-start mb-3">
                                        <div className="flex-1 min-w-0 pr-2">
                                            <div className="flex items-center gap-2">
                                                <h4 className={`text-xl font-bold truncate ${v.learned ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-800 dark:text-white'}`}>
                                                    {v.word}
                                                </h4>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-1 shrink-0">
                                             <button 
                                                onClick={() => handlePronounce(v.word)}
                                                disabled={playingWord === v.word}
                                                className="w-7 h-7 rounded-full flex items-center justify-center text-slate-400 hover:text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-all"
                                            >
                                                {playingWord === v.word ? (
                                                     <span className="relative flex h-2 w-2">
                                                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                                                          <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500"></span>
                                                    </span>
                                                ) : (
                                                    <svg className="w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" /></svg>
                                                )}
                                            </button>
                                            <button 
                                                onClick={() => handleCopy(`${v.word} - ${v.meaning}`)}
                                                className="p-1.5 text-slate-300 hover:text-indigo-500 transition-colors" 
                                                title="Copy"
                                            >
                                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
                                            </button>
                                            <button 
                                                onClick={() => setEditingVocab(v)}
                                                className="p-1.5 text-slate-300 hover:text-amber-500 transition-colors" 
                                                title="Edit"
                                            >
                                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                                            </button>
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <div className="bg-slate-50 dark:bg-slate-800/50 p-2.5 rounded-lg border border-slate-100 dark:border-slate-800/50">
                                            <p className="text-lg font-medium text-slate-700 dark:text-slate-200 bangla-text leading-tight">{v.meaning}</p>
                                        </div>
                                        {v.example && (
                                            <p className="text-xs text-slate-500 dark:text-slate-400 italic line-clamp-2 pl-1">"{v.example}"</p>
                                        )}
                                    </div>
                                 </div>

                                 <div className="px-5 py-3 bg-slate-50 dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center gap-2">
                                    <button 
                                        onClick={() => onUpdate({...v, learned: !v.learned})}
                                        className={`flex-1 py-1.5 rounded-md text-xs font-bold transition-all ${
                                            v.learned 
                                            ? 'bg-white border border-slate-200 text-slate-500 hover:bg-slate-100 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-400' 
                                            : 'bg-indigo-600 text-white hover:bg-indigo-700'
                                        }`}
                                    >
                                        {v.learned ? 'Review' : 'Learned'}
                                    </button>
                                    <button 
                                        onClick={() => handleShareCard(v)}
                                        className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
                                        title="Share"
                                    >
                                         <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                                    </button>
                                    <button 
                                        onClick={() => onDelete(v.id)}
                                        className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                                    >
                                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                    </button>
                                 </div>
                            </motion.div>
                        ))}
                        </AnimatePresence>
                    </div>
                </div>
            ))
        )}
      </div>

      {/* Edit Modal */}
      <AnimatePresence>
        {editingVocab && (
            <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
                <motion.div 
                    initial={{ opacity: 0 }} 
                    animate={{ opacity: 1 }} 
                    exit={{ opacity: 0 }}
                    onClick={() => setEditingVocab(null)}
                    className="absolute inset-0 bg-black/50 backdrop-blur-sm"
                />
                <motion.div 
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.9, opacity: 0 }}
                    className="relative bg-white dark:bg-slate-900 rounded-2xl shadow-2xl p-6 w-full max-w-lg border border-slate-200 dark:border-slate-700"
                >
                    <h3 className="text-2xl font-bold mb-4">Edit Vocabulary</h3>
                    <form onSubmit={handleEditSave} className="space-y-4">
                        <div>
                            <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Word</label>
                            <input 
                                type="text" 
                                value={editingVocab.word}
                                onChange={(e) => setEditingVocab({...editingVocab, word: e.target.value})}
                                className="w-full px-4 py-2 rounded-lg border dark:bg-slate-800 dark:border-slate-700 font-bold select-text"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Meaning</label>
                            <input 
                                type="text" 
                                value={editingVocab.meaning}
                                onChange={(e) => setEditingVocab({...editingVocab, meaning: e.target.value})}
                                className="w-full px-4 py-2 rounded-lg border dark:bg-slate-800 dark:border-slate-700 bangla-text select-text"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Example</label>
                            <textarea 
                                value={editingVocab.example}
                                onChange={(e) => setEditingVocab({...editingVocab, example: e.target.value})}
                                className="w-full px-4 py-2 rounded-lg border dark:bg-slate-800 dark:border-slate-700 h-24 resize-none select-text"
                            />
                        </div>
                        <div className="flex gap-3 pt-2">
                            <button type="button" onClick={() => setEditingVocab(null)} className="flex-1 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 font-bold">Cancel</button>
                            <button type="submit" className="flex-1 py-2 rounded-lg bg-primary text-white font-bold">Save Changes</button>
                        </div>
                    </form>
                </motion.div>
            </div>
        )}
      </AnimatePresence>

      {/* Premium Print Container */}
      <div id="vocab-print-container" style={{ display: 'none', background: 'white', fontFamily: 'Inter, sans-serif' }}>
        <div className="p-12 bg-white text-slate-900 min-h-[297mm]">
           {/* Header */}
           <div className="mb-10 text-center">
              <h1 className="text-4xl font-extrabold text-[#1e3a8a] mb-2 uppercase tracking-widest border-b-4 border-[#1e3a8a] inline-block pb-2">Vocabulary Worksheet</h1>
              <p className="text-slate-500 text-xs font-medium tracking-wide mt-2">GENERATED BY VOCAVAULT</p>
           </div>
 
           {/* Directions Box */}
           <div className="border border-slate-800 p-5 mb-10 rounded-lg bg-slate-50">
              <span className="font-bold text-[#1e3a8a] uppercase text-xs tracking-wider block mb-2">Directions:</span>
              <p className="text-sm text-slate-700 leading-relaxed">Review the vocabulary list below carefully. Memorize the meanings and practice the pronunciation of each term. Use the context sentences to understand how to apply these words in daily conversation.</p>
           </div>
 
           {/* Table */}
           <table className="w-full border-collapse border border-slate-300 shadow-sm">
              <thead>
                 <tr className="bg-[#1e3a8a] text-white">
                    <th className="py-3 px-4 text-left text-[10px] font-bold uppercase tracking-wider border-r border-indigo-400 w-1/4">Vocabulary Term</th>
                    <th className="py-3 px-4 text-left text-[10px] font-bold uppercase tracking-wider border-r border-indigo-400 w-1/4">Meaning (Definition)</th>
                    <th className="py-3 px-4 text-left text-[10px] font-bold uppercase tracking-wider w-1/2">Contextual Illustration</th>
                 </tr>
              </thead>
              <tbody>
                 {filteredVocab.map((v, i) => (
                    <tr key={v.id} className={`${i % 2 === 0 ? 'bg-white' : 'bg-slate-50'} border-b border-slate-200`}>
                       <td className="py-3 px-4 text-xs font-bold text-slate-900 border-r border-slate-200 align-top">
                          {v.word}
                       </td>
                       <td className="py-3 px-4 text-xs font-medium text-slate-800 bangla-text border-r border-slate-200 align-top">
                          {v.meaning}
                       </td>
                       <td className="py-3 px-4 text-[10px] text-slate-600 italic align-top leading-relaxed">
                          {v.example || "No example provided."}
                       </td>
                    </tr>
                 ))}
              </tbody>
           </table>
 
           {/* Footer */}
           <div className="mt-12 flex justify-between items-center border-t border-slate-300 pt-6">
              <div className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">
                 VocaVault
              </div>
              <div className="text-[10px] text-slate-400 font-medium">
                 Date: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
              </div>
           </div>
        </div>
      </div>

      {/* Hidden Share Template - Always uses beautiful gradient, never white */}
      <div id="vocab-share-overlay" style={{ display: 'none', position: 'fixed', left: '-9999px', top: 0, width: '600px', height: '400px' }} className="flex flex-col items-center justify-center text-center p-12 bg-gradient-to-br from-[#1e3a8a] to-[#4f46e5] text-white">
            <div className="absolute top-0 right-0 p-8 opacity-20">
                <svg className="w-32 h-32" fill="currentColor" viewBox="0 0 24 24"><path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm0 22c-5.523 0-10-4.477-10-10S6.477 2 12 2s10 4.477 10 10-4.477 10-10 10z"/><path d="M13.5 7h-3v5H6v3h4.5V19h3v-4H18v-3h-4.5z"/></svg>
            </div>
            
            <span className="text-indigo-200 uppercase tracking-[0.3em] text-sm font-bold mb-6">Word Card</span>
            
            <h1 className="text-6xl font-black mb-4 drop-shadow-md">{shareVocab?.word}</h1>
            
            <div className="w-24 h-1 bg-white/30 rounded-full mb-6"></div>
            
            <p className="text-3xl bangla-text font-medium text-indigo-100 mb-8">{shareVocab?.meaning}</p>
            
            {shareVocab?.example && (
                <div className="bg-white/10 backdrop-blur-sm p-4 rounded-xl border border-white/20 max-w-lg">
                    <p className="text-lg italic text-indigo-100 leading-relaxed">"{shareVocab.example}"</p>
                </div>
            )}
            
            <div className="absolute bottom-6 flex items-center gap-2 opacity-60">
                <span className="font-bold tracking-widest text-xs">VOCAVAULT</span>
            </div>
      </div>
    </div>
  );
};

export default VocabularyRead;