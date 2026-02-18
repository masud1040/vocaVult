import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { GrammarNote } from '../types';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

interface GrammarProps {
  notes: GrammarNote[];
  onSave: (note: GrammarNote) => void;
  onUpdate: (note: GrammarNote) => void;
  onDelete: (id: string) => void;
  isLoading?: boolean;
}

const Grammar: React.FC<GrammarProps> = ({ notes, onSave, onUpdate, onDelete, isLoading = false }) => {
  const [search, setSearch] = useState('');
  
  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentNote, setCurrentNote] = useState<Partial<GrammarNote>>({}); // Partial for new notes

  const filteredNotes = useMemo(() => {
    const s = search.toLowerCase();
    return notes.filter(n =>
      n.topic.toLowerCase().includes(s) ||
      n.formula.toLowerCase().includes(s) ||
      n.notes.toLowerCase().includes(s)
    ).sort((a, b) => b.createdAt - a.createdAt); // Newest first
  }, [notes, search]);

  const handleOpenCreate = () => {
    setCurrentNote({ topic: '', formula: '', notes: '' });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (note: GrammarNote) => {
    setCurrentNote({ ...note });
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!currentNote.topic && !currentNote.notes) {
        setIsModalOpen(false);
        return;
    }

    if (currentNote.id) {
        // Update existing
        onUpdate(currentNote as GrammarNote);
    } else {
        // Create new
        onSave({
            id: Date.now().toString(),
            topic: currentNote.topic || 'Untitled',
            formula: currentNote.formula || '',
            notes: currentNote.notes || '',
            createdAt: Date.now()
        });
    }
    setIsModalOpen(false);
  };

  const handleExportPDF = async () => {
    const input = document.getElementById('grammar-print-container');
    if (!input) return;
    
    // Temporarily make it visible but transparent/absolute to capture
    input.style.display = 'block';
    input.style.position = 'fixed';
    input.style.top = '-10000px'; 
    input.style.left = '0';
    input.style.zIndex = '-1000';

    try {
        const canvas = await html2canvas(input, { 
            scale: 2,
            width: 1000, 
            windowWidth: 1000,
            useCORS: true 
        });
        const imgData = canvas.toDataURL('image/png');
        
        // A4 Dimensions in mm
        const pdf = new jsPDF('p', 'mm', 'a4');
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
        
        pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
        pdf.save('VocaVault_Grammar_Notes.pdf');
    } catch(err) {
        console.error("PDF Export failed", err);
        alert("Could not export PDF.");
    } finally {
        input.style.display = 'none';
    }
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString('en-US', {
        month: 'short', day: 'numeric', year: 'numeric'
    });
  };

  return (
    <div className="space-y-8 pb-24 relative min-h-[80vh]">
        
        {/* Header & Search */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 sticky top-20 md:top-0 z-30 pt-4 md:pt-0 bg-gray-50/95 dark:bg-slate-950/95 backdrop-blur-sm pb-4">
            <div className="flex items-center gap-4 w-full md:w-auto">
                <div className="relative w-full md:w-80 group">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                        <svg className="h-5 w-5 text-slate-400 group-focus-within:text-indigo-500 transition-colors" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
                        </svg>
                    </div>
                    <input
                        type="text"
                        placeholder="Search grammar notes..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="block w-full pl-11 pr-4 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl leading-5 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-transparent transition-all shadow-sm select-text"
                    />
                </div>
                {/* Count Badge */}
                <div className="hidden lg:flex flex-col items-center bg-indigo-50 dark:bg-indigo-900/20 px-3 py-1 rounded-lg border border-indigo-100 dark:border-indigo-800/50">
                    <span className="text-[10px] uppercase font-bold text-indigo-400">Total</span>
                    <span className="text-lg font-black text-indigo-600 dark:text-indigo-400 leading-none">{notes.length}</span>
                </div>
            </div>
            
            <button 
                onClick={handleExportPDF}
                className="px-5 py-3 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-sm font-bold hover:shadow-lg hover:scale-105 transition-all flex items-center gap-2 whitespace-nowrap"
            >
                <svg className="w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                PDF
            </button>
        </div>

        {/* Grid Layout (Google Docs style) */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-6">
             {isLoading ? (
                 [1, 2, 3, 4, 5, 6].map((i) => (
                    <div key={i} className="h-[200px] md:h-[280px] bg-slate-200 dark:bg-slate-800 rounded-xl animate-pulse border border-slate-300 dark:border-slate-700"></div>
                 ))
             ) : (
                <>
                <AnimatePresence mode="popLayout">
                    {filteredNotes.map((note) => (
                        <motion.div
                            key={note.id}
                            layout
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            whileHover={{ y: -4, boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)" }}
                            className="group relative bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 md:p-5 shadow-sm transition-all duration-300 cursor-pointer flex flex-col h-[200px] md:h-[280px]"
                            onClick={() => handleOpenEdit(note)}
                        >
                             {/* Card Header */}
                             <div className="mb-2 md:mb-3">
                                <h3 className="font-bold text-sm md:text-lg text-slate-800 dark:text-white line-clamp-1 select-text" title={note.topic}>
                                    {note.topic}
                                </h3>
                                <p className="text-[10px] md:text-xs text-slate-400 mt-0.5 md:mt-1">Edited {formatDate(note.createdAt)}</p>
                             </div>

                             {/* Preview Content */}
                             <div className="flex-1 overflow-hidden relative select-text">
                                {note.formula && (
                                    <div className="text-[10px] md:text-xs font-mono bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 p-1.5 md:p-2 rounded mb-1.5 md:mb-2 truncate border border-slate-200 dark:border-slate-700">
                                        {note.formula}
                                    </div>
                                )}
                                <p className="text-slate-600 dark:text-slate-300 text-xs md:text-sm leading-relaxed bangla-text line-clamp-[5] md:line-clamp-[6] opacity-80">
                                    {note.notes}
                                </p>
                                
                                {/* Fade overlay at bottom */}
                                <div className="absolute bottom-0 left-0 w-full h-8 md:h-12 bg-gradient-to-t from-white dark:from-slate-900 to-transparent pointer-events-none"></div>
                             </div>

                             {/* Hover Actions (Hidden on mobile usually, visible on tap/hover) */}
                             <div className="absolute top-2 right-2 md:top-3 md:right-3 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button 
                                    onClick={(e) => { e.stopPropagation(); onDelete(note.id); }}
                                    className="p-1.5 md:p-2 bg-white dark:bg-slate-800 text-slate-400 hover:text-red-500 rounded-full shadow-md border border-slate-100 dark:border-slate-700 transition-colors"
                                    title="Delete"
                                >
                                    <svg className="w-3 h-3 md:w-4 md:h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                </button>
                             </div>
                        </motion.div>
                    ))}
                </AnimatePresence>
                
                {filteredNotes.length === 0 && (
                    <div className="col-span-full flex flex-col items-center justify-center py-20 text-slate-400">
                        <div className="w-20 h-20 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mb-4 shadow-inner">
                            <svg className="w-10 h-10 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                        </div>
                        <p className="text-lg font-medium">No notes yet</p>
                        <p className="text-sm opacity-70">Tap the + button to create one</p>
                    </div>
                )}
                </>
             )}
        </div>

        {/* Floating Action Button (FAB) */}
        <motion.button
            whileHover={{ scale: 1.1, rotate: 90 }}
            whileTap={{ scale: 0.9 }}
            onClick={handleOpenCreate}
            className="fixed bottom-8 right-8 z-40 w-14 h-14 md:w-16 md:h-16 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-2xl shadow-2xl shadow-indigo-500/40 flex items-center justify-center focus:outline-none"
        >
            <svg className="w-6 h-6 md:w-8 md:h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4" />
            </svg>
        </motion.button>

        {/* Unified Modal (View/Edit/Create) */}
        <AnimatePresence>
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/60 backdrop-blur-sm">
                    <motion.div 
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        className="absolute inset-0" 
                        onClick={() => setIsModalOpen(false)}
                    />
                    <motion.div 
                        initial={{ scale: 0.9, opacity: 0, y: 20 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        exit={{ scale: 0.9, opacity: 0, y: 20 }}
                        className="relative bg-white dark:bg-slate-900 rounded-[2rem] shadow-2xl w-full max-w-3xl border border-slate-200 dark:border-slate-700 overflow-hidden flex flex-col max-h-[90vh]"
                    >
                        {/* Modal Header */}
                        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-900/50">
                            <span className="text-sm font-bold text-slate-400 uppercase tracking-wider">
                                {currentNote.id ? 'Edit Note' : 'New Note'}
                            </span>
                            <button onClick={() => setIsModalOpen(false)} className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                            </button>
                        </div>

                        {/* Modal Body (Scrollable) */}
                        <div className="p-6 md:p-8 overflow-y-auto custom-scrollbar flex-1">
                            <form id="note-form" onSubmit={handleSave} className="space-y-6">
                                {/* Topic Input */}
                                <div>
                                    <input 
                                        type="text" 
                                        placeholder="Topic Title"
                                        value={currentNote.topic}
                                        onChange={(e) => setCurrentNote({...currentNote, topic: e.target.value})}
                                        className="w-full text-2xl md:text-3xl font-bold bg-transparent border-none placeholder-slate-300 dark:placeholder-slate-700 text-slate-800 dark:text-white focus:ring-0 p-0 select-text"
                                        autoFocus={!currentNote.id}
                                    />
                                </div>

                                {/* Formula Input */}
                                <div className="bg-indigo-50 dark:bg-indigo-900/20 p-4 rounded-xl border border-indigo-100 dark:border-indigo-800/50">
                                    <label className="block text-xs font-bold text-indigo-400 uppercase mb-1">Formula / Key Structure</label>
                                    <input 
                                        type="text" 
                                        placeholder="e.g. Subject + V2 + Object"
                                        value={currentNote.formula}
                                        onChange={(e) => setCurrentNote({...currentNote, formula: e.target.value})}
                                        className="w-full bg-transparent border-none text-indigo-700 dark:text-indigo-300 font-mono text-sm focus:ring-0 p-0 placeholder-indigo-300 select-text"
                                    />
                                </div>

                                {/* Notes Textarea */}
                                <div>
                                    <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Detailed Notes</label>
                                    <textarea 
                                        placeholder="Start typing your grammar rules, examples, or explanations..."
                                        value={currentNote.notes}
                                        onChange={(e) => setCurrentNote({...currentNote, notes: e.target.value})}
                                        className="w-full h-[30vh] md:h-[40vh] bg-transparent border-none text-slate-600 dark:text-slate-300 text-base md:text-lg leading-relaxed focus:ring-0 p-0 resize-none bangla-text select-text"
                                    />
                                </div>
                            </form>
                        </div>

                        {/* Modal Footer */}
                        <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex justify-end gap-3">
                            <button 
                                type="button" 
                                onClick={() => setIsModalOpen(false)} 
                                className="px-6 py-3 rounded-xl font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                            >
                                Cancel
                            </button>
                            <button 
                                type="submit" 
                                form="note-form"
                                className="px-8 py-3 rounded-xl bg-indigo-600 text-white font-bold hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-500/30 hover:scale-[1.02] active:scale-[0.98]"
                            >
                                Save Note
                            </button>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>

        {/* Premium Grammar Print Container */}
        <div id="grammar-print-container" style={{ display: 'none', background: 'white', fontFamily: 'Inter, sans-serif' }}>
            <div className="p-12 bg-white text-slate-900 min-h-[297mm]">
               {/* Header */}
               <div className="mb-10 text-center">
                  <h1 className="text-4xl font-extrabold text-[#1e3a8a] mb-2 uppercase tracking-widest border-b-4 border-[#1e3a8a] inline-block pb-2">Grammar Notes</h1>
                  <p className="text-slate-500 text-xs font-medium tracking-wide mt-2">GENERATED BY VOCAVAULT</p>
               </div>
     
               {/* Directions Box */}
               <div className="border border-slate-800 p-5 mb-10 rounded-lg bg-slate-50">
                  <span className="font-bold text-[#1e3a8a] uppercase text-xs tracking-wider block mb-2">Study Guide:</span>
                  <p className="text-sm text-slate-700 leading-relaxed">Use these notes to master English grammar structures. Review the formulas and read the detailed explanations carefully.</p>
               </div>
     
               {/* Table */}
               <table className="w-full border-collapse border border-slate-300 shadow-sm">
                  <thead>
                     <tr className="bg-[#1e3a8a] text-white">
                        <th className="py-3 px-4 text-left text-[10px] font-bold uppercase tracking-wider border-r border-indigo-400 w-1/4">Topic</th>
                        <th className="py-3 px-4 text-left text-[10px] font-bold uppercase tracking-wider border-r border-indigo-400 w-1/4">Structure / Formula</th>
                        <th className="py-3 px-4 text-left text-[10px] font-bold uppercase tracking-wider w-1/2">Detailed Notes</th>
                     </tr>
                  </thead>
                  <tbody>
                     {filteredNotes.map((n, i) => (
                        <tr key={n.id} className={`${i % 2 === 0 ? 'bg-white' : 'bg-slate-50'} border-b border-slate-200`}>
                           <td className="py-3 px-4 text-xs font-bold text-slate-900 border-r border-slate-200 align-top">
                              {n.topic}
                           </td>
                           <td className="py-3 px-4 text-xs font-mono text-indigo-700 bg-indigo-50/50 border-r border-slate-200 align-top">
                              {n.formula || "N/A"}
                           </td>
                           <td className="py-3 px-4 text-xs text-slate-800 align-top leading-relaxed bangla-text whitespace-pre-wrap">
                              {n.notes}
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
    </div>
  );
};

export default Grammar;