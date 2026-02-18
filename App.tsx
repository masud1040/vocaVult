import React, { useState, useEffect } from 'react';
import { StorageService } from './services/storage';
import { DbService } from './services/db';
import { supabase } from './services/supabase';
import { Vocabulary, GrammarNote, TestResult, Section, User } from './types';
import Dashboard from './pages/Dashboard';
import VocabularyAdd from './pages/VocabularyAdd';
import VocabularyRead from './pages/VocabularyRead';
import VocabularyGenerate from './pages/VocabularyGenerate';
import Test from './pages/Test';
import Grammar from './pages/Grammar';
import Login from './pages/Login';

// Simple Icons
const Icons = {
  Dashboard: <svg className="w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" /></svg>,
  Add: <svg className="w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>,
  Read: <svg className="w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>,
  Test: <svg className="w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" /></svg>,
  Grammar: <svg className="w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>,
  Generate: <svg className="w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>,
};

// Footer Component
const Footer = () => (
  <footer className="mt-20 py-8 border-t border-slate-200 dark:border-slate-800">
    <div className="flex flex-col md:flex-row justify-between items-center gap-6 text-sm text-slate-500 dark:text-slate-400">
      <div className="flex items-center gap-2">
         <span className="font-bold text-slate-700 dark:text-slate-200 text-lg">VocaVault</span>
         <span>&copy; {new Date().getFullYear()}</span>
      </div>
      <div className="flex items-center gap-6 font-medium">
        <a href="#" className="hover:text-primary transition-colors">Privacy Policy</a>
        <a href="#" className="hover:text-primary transition-colors">Terms of Service</a>
        <a href="#" className="hover:text-primary transition-colors">Help Center</a>
      </div>
      <div className="flex gap-4">
        {/* Social Placeholders */}
        <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center hover:bg-indigo-100 dark:hover:bg-indigo-900/50 hover:text-primary transition-all cursor-pointer">
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M24 4.557c-.883.392-1.832.656-2.828.775 1.017-.609 1.798-1.574 2.165-2.724-.951.564-2.005.974-3.127 1.195-.897-.957-2.178-1.555-3.594-1.555-3.179 0-5.515 2.966-4.797 6.045-4.091-.205-7.719-2.165-10.148-5.144-1.29 2.213-.669 5.108 1.523 6.574-.806-.026-1.566-.247-2.229-.616-.054 2.281 1.581 4.415 3.949 4.89-.693.188-1.452.232-2.224.084.626 1.956 2.444 3.379 4.6 3.419-2.07 1.623-4.678 2.348-7.29 2.04 2.179 1.397 4.768 2.212 7.548 2.212 9.142 0 14.307-7.721 13.995-14.646.962-.695 1.797-1.562 2.457-2.549z"/></svg>
        </div>
        <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center hover:bg-indigo-100 dark:hover:bg-indigo-900/50 hover:text-primary transition-all cursor-pointer">
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2.163c3.204 0 3.584.012 4.85.072 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/></svg>
        </div>
      </div>
    </div>
  </footer>
);

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [currentSection, setCurrentSection] = useState<Section>(Section.DASHBOARD);
  const [vocab, setVocab] = useState<Vocabulary[]>([]);
  const [grammar, setGrammar] = useState<GrammarNote[]>([]);
  const [tests, setTests] = useState<TestResult[]>([]);
  const [darkMode, setDarkMode] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(true);

  // Load Initial Data & User
  useEffect(() => {
    // 1. Auth Listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
        if (session) {
            const newUser: User = {
                id: session.user.id,
                name: session.user.user_metadata.full_name || session.user.email?.split('@')[0] || 'User',
                email: session.user.email || '',
                avatar: session.user.user_metadata.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent('User')}&background=6366f1&color=fff`
            };
            setUser(newUser);
            setAuthLoading(false);
            
            // Trigger Data Loading (with safety try/finally)
            setDataLoading(true);
            
            // STEP 1: Migration Check (Fail-safe)
            try {
                const localVocab = StorageService.getVocab();
                const localGrammar = StorageService.getGrammar();
                const localTests = StorageService.getTests();

                if (localVocab.length > 0 || localGrammar.length > 0 || localTests.length > 0) {
                    console.log('Migrating local data to cloud...');
                    await DbService.syncLocalData(localVocab, localGrammar, localTests);
                    
                    // Clear local storage after successful sync
                    localStorage.removeItem('lingolift_vocab');
                    localStorage.removeItem('lingolift_grammar');
                    localStorage.removeItem('lingolift_tests');
                }
            } catch (migrationError) {
                // Ignore migration errors (e.g. JSON parse error) so we can still fetch cloud data
                console.warn("Migration skipped or failed:", migrationError);
            }

            // STEP 2: Fetch Cloud Data
            try {
                const [vData, gData, tData] = await Promise.all([
                    DbService.getVocab(),
                    DbService.getGrammar(),
                    DbService.getTests()
                ]);
                setVocab(vData);
                setGrammar(gData);
                setTests(tData);
            } catch (fetchError) {
                console.error("Failed to load data from database:", fetchError);
                // On error, we just have empty arrays, which is fine
            } finally {
                // CRITICAL: Always turn off loading state, even if errors occurred
                setDataLoading(false);
            }

        } else {
            setUser(null);
            setAuthLoading(false);
            setDataLoading(false);
            setVocab([]);
            setGrammar([]);
            setTests([]);
        }
    });

    const theme = StorageService.getTheme();
    setDarkMode(theme === 'dark');
    if (theme === 'dark') document.documentElement.classList.add('dark');

    return () => subscription.unsubscribe();
  }, []);

  const handleLogin = () => {
     // Triggered via pages/Login.tsx, auth listener handles state
  };

  const handleLogout = async () => {
      await supabase.auth.signOut();
  };

  // Sync with Supabase
  const onAddVocab = async (v: Vocabulary) => {
      setVocab(prev => [v, ...prev]);
      await DbService.addVocab(v);
  };
  const onUpdateVocab = async (v: Vocabulary) => {
      setVocab(prev => prev.map(item => item.id === v.id ? v : item));
      await DbService.updateVocab(v);
  };
  const onDeleteVocab = async (id: string) => {
      setVocab(prev => prev.filter(item => item.id !== id));
      await DbService.deleteVocab(id);
  };

  const onAddGrammar = async (g: GrammarNote) => {
      setGrammar(prev => [g, ...prev]);
      await DbService.addGrammar(g);
  };
  const onUpdateGrammar = async (g: GrammarNote) => {
      setGrammar(prev => prev.map(item => item.id === g.id ? g : item));
      await DbService.updateGrammar(g);
  };
  const onDeleteGrammar = async (id: string) => {
      setGrammar(prev => prev.filter(item => item.id !== id));
      await DbService.deleteGrammar(id);
  };

  const onAddTest = async (t: TestResult) => {
      setTests(prev => [...prev, t]);
      await DbService.addTest(t);
  };


  const toggleTheme = () => {
    const newMode = !darkMode;
    setDarkMode(newMode);
    if (newMode) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
    StorageService.setTheme(newMode ? 'dark' : 'light');
  };

  const NavItem = ({ section, icon, label }: { section: Section, icon: React.ReactNode, label: string }) => (
    <button 
      onClick={() => { setCurrentSection(section); setIsMobileMenuOpen(false); }}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium duration-200 ${
        currentSection === section 
        ? 'bg-primary text-white shadow-md shadow-primary/30' 
        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
      }`}
    >
      {icon}
      <span>{label}</span>
      {currentSection === section && (
        <span className="ml-auto w-1.5 h-1.5 rounded-full bg-white animate-pulse"></span>
      )}
    </button>
  );

  // Loading State for Auth Check
  if (authLoading) {
      return (
          <div className="min-h-screen bg-[#0F172A] flex items-center justify-center">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
          </div>
      );
  }

  // Not Logged In? Show Login Page
  if (!user) {
      return <Login onLogin={handleLogin} />;
  }

  // Logged In? Show Main App
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-950 flex transition-colors duration-300 font-sans">
      
      {/* Sidebar - Desktop */}
      <aside className="hidden lg:flex flex-col w-72 h-screen fixed left-0 top-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 z-50 shadow-sm">
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-lg">V</div>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">VocaVault</h1>
        </div>
        
        {/* User Profile Snippet in Sidebar */}
        <div className="px-6 py-4 flex items-center gap-3 border-b border-slate-100 dark:border-slate-800">
            <img src={user.avatar} alt="User" className="w-10 h-10 rounded-full border-2 border-indigo-100 dark:border-indigo-900" />
            <div className="overflow-hidden">
                <p className="text-sm font-bold text-slate-700 dark:text-white truncate">{user.name}</p>
                <p className="text-xs text-slate-400 truncate">Free Plan</p>
            </div>
        </div>

        <nav className="flex-1 p-4 space-y-2">
            <NavItem section={Section.DASHBOARD} icon={Icons.Dashboard} label="Dashboard" />
            <NavItem section={Section.GENERATE} icon={Icons.Generate} label="AI Generator" />
            <NavItem section={Section.ADD} icon={Icons.Add} label="Add Vocabulary" />
            <NavItem section={Section.READ} icon={Icons.Read} label="Library" />
            <NavItem section={Section.TEST} icon={Icons.Test} label="Quiz Mode" />
            <NavItem section={Section.GRAMMAR} icon={Icons.Grammar} label="Grammar Notes" />
            
            <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800">
                <a 
                    href="https://study-dashboard-pseneg0o3-saiful-alam-masuds-projects.vercel.app/" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-slate-500 hover:text-primary hover:bg-indigo-50 dark:hover:bg-indigo-900/10 transition-colors text-sm font-medium group"
                >
                    <svg className="w-5 h-5 group-hover:scale-110 transition-transform" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
                    Study Dashboard
                </a>
            </div>
        </nav>
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <button 
                onClick={toggleTheme}
                className="flex items-center justify-between w-full p-3 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors group"
            >
                <div className="flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-400 group-hover:text-primary transition-colors">
                    {darkMode ? '🌙 Dark Mode' : '☀️ Light Mode'}
                </div>
                <div className={`w-10 h-5 bg-slate-200 dark:bg-slate-700 rounded-full relative transition-colors`}>
                    <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition-all shadow-sm ${darkMode ? 'left-5' : 'left-0.5'}`}></div>
                </div>
            </button>
            <button 
                onClick={handleLogout}
                className="flex items-center gap-2 w-full p-3 rounded-xl hover:bg-red-50 dark:hover:bg-red-900/10 text-slate-500 hover:text-red-500 transition-colors text-sm font-medium"
            >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
                Sign Out
            </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 lg:ml-72 w-full p-0 lg:p-8 overflow-y-auto h-screen relative">
        
        {/* Mobile Header - Fixed */}
        <div className="lg:hidden fixed top-0 left-0 right-0 z-50 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 py-3 flex justify-between items-center shadow-sm">
            <div className="flex items-center gap-2">
                 <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-sm">V</div>
                 <h1 className="text-xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">VocaVault</h1>
            </div>
            <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="p-2 text-slate-600 dark:text-slate-300 active:scale-95 transition-transform">
                <svg className="w-7 h-7" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16m-7 6h7" /></svg>
            </button>
        </div>

        {/* Mobile Menu Overlay */}
        {isMobileMenuOpen && (
            <div className="fixed inset-0 z-[60] bg-white dark:bg-slate-950 p-6 flex flex-col gap-2 animate-fade-in lg:hidden h-screen overflow-y-auto">
                <div className="flex justify-between items-center mb-6">
                        <div className="flex items-center gap-2">
                             <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-lg">V</div>
                             <h2 className="text-2xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">Menu</h2>
                        </div>
                        <button onClick={() => setIsMobileMenuOpen(false)} className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 active:rotate-90 transition-transform">
                            <svg className="w-6 h-6 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                        </button>
                </div>
                
                {/* Mobile User Profile */}
                <div className="flex items-center gap-3 p-4 bg-slate-50 dark:bg-slate-900 rounded-xl mb-4">
                    <img src={user.avatar} alt="User" className="w-10 h-10 rounded-full" />
                    <div>
                        <p className="font-bold text-slate-800 dark:text-white">{user.name}</p>
                        <p className="text-xs text-slate-500">{user.email}</p>
                    </div>
                </div>

                <div className="space-y-1">
                    <NavItem section={Section.DASHBOARD} icon={Icons.Dashboard} label="Dashboard" />
                    <NavItem section={Section.GENERATE} icon={Icons.Generate} label="AI Generator" />
                    <NavItem section={Section.ADD} icon={Icons.Add} label="Add Vocabulary" />
                    <NavItem section={Section.READ} icon={Icons.Read} label="Library" />
                    <NavItem section={Section.TEST} icon={Icons.Test} label="Quiz Mode" />
                    <NavItem section={Section.GRAMMAR} icon={Icons.Grammar} label="Grammar Notes" />
                    
                    <a 
                        href="https://study-dashboard-pseneg0o3-saiful-alam-masuds-projects.vercel.app/" 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/10 hover:text-primary transition-colors font-medium mt-4 border-t border-slate-100 dark:border-slate-800 pt-4"
                    >
                        <svg className="w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
                        <span>Study Dashboard</span>
                    </a>
                </div>

                <div className="mt-auto pt-6 border-t border-slate-100 dark:border-slate-800 space-y-3">
                     <button 
                        onClick={toggleTheme} 
                        className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold active:scale-[0.98] transition-transform"
                    >
                        <span>{darkMode ? 'Dark Mode' : 'Light Mode'}</span>
                        <span>{darkMode ? '🌙' : '☀️'}</span>
                    </button>
                    <button 
                        onClick={handleLogout}
                        className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-red-50 dark:bg-red-900/20 text-red-600 font-bold active:scale-[0.98] transition-transform"
                    >
                        Sign Out
                    </button>
                </div>
            </div>
        )}

        {/* Page Content Container */}
        <div className="max-w-7xl mx-auto min-h-[calc(100vh-8rem)] px-4 lg:px-8 mt-20 lg:mt-0 animate-slide-in">
            {currentSection === Section.DASHBOARD && <Dashboard vocab={vocab} grammar={grammar} tests={tests} isLoading={dataLoading} />}
            {currentSection === Section.GENERATE && (
                <VocabularyGenerate 
                    onSave={onAddVocab} 
                    savedWordIds={vocab.map(v => v.word.toLowerCase())}
                />
            )}
            {currentSection === Section.ADD && (
                <VocabularyAdd onSave={onAddVocab} totalWords={vocab.length} />
            )}
            {currentSection === Section.READ && (
                <VocabularyRead 
                    vocab={vocab} 
                    onUpdate={onUpdateVocab}
                    onDelete={onDeleteVocab}
                    isLoading={dataLoading}
                />
            )}
            {currentSection === Section.TEST && (
                <Test vocab={vocab} onSaveResult={onAddTest} history={tests} />
            )}
            {currentSection === Section.GRAMMAR && (
                <Grammar 
                    notes={grammar} 
                    onSave={onAddGrammar}
                    onUpdate={onUpdateGrammar}
                    onDelete={onDeleteGrammar}
                    isLoading={dataLoading}
                />
            )}
        </div>
        
        {/* Global Footer */}
        <div className="px-4 lg:px-8">
            <Footer />
        </div>
      </main>
    </div>
  );
}

export default App;