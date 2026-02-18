import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { User } from '../types';
import { supabase } from '../services/supabase';

interface LoginProps {
  onLogin: (user?: Partial<User>) => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  
  // Form State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleGoogleLogin = () => {
    // Google Login Disabled intentionally
    setErrorMsg("Google Login is currently disabled. Please create an account using Email and Password below.");
  };

  const handleSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      setIsLoading(true);
      setErrorMsg(null);
      
      try {
          if (isSignUp) {
              const { error } = await supabase.auth.signUp({
                  email,
                  password,
              });
              if (error) throw error;
              alert('Registration successful! Please check your email to confirm.');
              setIsSignUp(false);
              setIsLoading(false); // Allow user to switch to login
          } else {
              const { error } = await supabase.auth.signInWithPassword({
                  email,
                  password,
              });
              if (error) throw error;
              // On success, leave isLoading=true. 
              // The parent component (App) will detect the session change and unmount this component.
          }
      } catch (e: any) {
          setErrorMsg(e.message);
          setIsLoading(false); // Only stop loading on error
      }
  };

  return (
    <div className="min-h-screen bg-[#0F172A] flex items-center justify-center relative overflow-hidden font-sans">
      
      {/* Animated Background Mesh */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
         <motion.div 
            animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.5, 0.3] }} 
            transition={{ duration: 8, repeat: Infinity }}
            className="absolute -top-[20%] -left-[10%] w-[800px] h-[800px] bg-indigo-600/20 rounded-full blur-[120px]" 
         />
         <motion.div 
            animate={{ scale: [1, 1.1, 1], opacity: [0.2, 0.4, 0.2] }} 
            transition={{ duration: 10, repeat: Infinity, delay: 1 }}
            className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] bg-purple-600/20 rounded-full blur-[100px]" 
         />
      </div>

      <div className="container max-w-6xl mx-auto px-4 relative z-10 flex flex-col lg:flex-row items-center justify-between gap-12 lg:gap-24">
        
        {/* Left Side: Brand & Hero */}
        <div className="flex-1 text-center lg:text-left hidden lg:block">
           <motion.div 
             initial={{ opacity: 0, y: 20 }}
             animate={{ opacity: 1, y: 0 }}
             transition={{ duration: 0.6 }}
           >
             <div className="inline-flex items-center gap-3 mb-6 bg-white/5 backdrop-blur-sm border border-white/10 px-4 py-2 rounded-full">
                <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></span>
                <span className="text-indigo-200 text-xs font-bold tracking-widest uppercase">AI-Powered Learning V2.0</span>
             </div>
             
             <h1 className="text-5xl lg:text-7xl font-black text-white mb-6 tracking-tight leading-[1.1]">
                Master English <br/>
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-purple-400 to-indigo-400 animate-gradient-x">Without Limits.</span>
             </h1>
             
             <p className="text-lg text-slate-400 mb-8 max-w-lg mx-auto lg:mx-0 leading-relaxed">
                Unlock your potential with VocaVault. The smartest way to build vocabulary, practice pronunciation, and master grammar using generative AI.
             </p>

             <div className="flex items-center justify-center lg:justify-start gap-8 opacity-60 grayscale hover:grayscale-0 transition-all duration-500">
                {/* Trust Badges / Fake Logos */}
                <div className="h-8 w-24 bg-white/20 rounded opacity-20"></div>
                <div className="h-8 w-24 bg-white/20 rounded opacity-20"></div>
                <div className="h-8 w-24 bg-white/20 rounded opacity-20"></div>
             </div>
           </motion.div>
        </div>

        {/* Right Side: Login Card */}
        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="w-full max-w-md"
        >
          <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-8 md:p-10 rounded-[2.5rem] shadow-2xl shadow-indigo-500/10 relative overflow-hidden group">
             
             {/* Card Glow Effect */}
             <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 to-purple-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-700"></div>

             <div className="relative z-10">
                 <div className="text-center mb-8">
                    <div className="w-16 h-16 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl flex items-center justify-center text-3xl font-bold text-white mb-4 shadow-lg shadow-indigo-500/20 mx-auto">
                        V
                    </div>
                    <h2 className="text-2xl font-bold text-white">{isSignUp ? 'Create Account' : 'Welcome Back'}</h2>
                    <p className="text-slate-400 text-sm mt-1">
                        {isSignUp ? 'Start your learning journey today.' : 'Sign in to sync your progress.'}
                    </p>
                 </div>
                
                 {errorMsg && (
                     <div className="mb-4 p-3 bg-red-500/20 border border-red-500/50 rounded-lg text-red-200 text-sm text-center font-medium">
                         {errorMsg}
                     </div>
                 )}

                 {/* Google Button */}
                 <button 
                    onClick={handleGoogleLogin}
                    disabled={isLoading}
                    className="w-full bg-white hover:bg-slate-50 text-slate-900 font-bold py-3.5 px-6 rounded-xl flex items-center justify-center gap-3 transition-all transform hover:scale-[1.02] active:scale-[0.98] shadow-lg mb-6 opacity-80"
                    title="Google Login Disabled"
                 >
                    <svg className="w-5 h-5" viewBox="0 0 24 24">
                        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                    </svg>
                    <span>Continue with Google</span>
                 </button>

                 <div className="flex items-center gap-3 mb-6">
                    <div className="h-px bg-slate-700 flex-1"></div>
                    <span className="text-slate-500 text-xs font-medium uppercase">Or with email</span>
                    <div className="h-px bg-slate-700 flex-1"></div>
                 </div>

                 {/* Auth Form */}
                 <form onSubmit={handleSubmit} className="space-y-4">
                     
                     <input 
                        type="email" 
                        placeholder="Email Address"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full bg-slate-800/50 border border-slate-700 rounded-xl px-4 py-3.5 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
                        required
                     />
                     <input 
                        type="password" 
                        placeholder="Password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full bg-slate-800/50 border border-slate-700 rounded-xl px-4 py-3.5 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
                        required
                     />

                     <button 
                        type="submit"
                        disabled={isLoading}
                        className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold py-3.5 px-6 rounded-xl shadow-lg shadow-indigo-500/20 transition-all transform active:scale-[0.98] mt-2"
                     >
                        {isLoading ? (
                            <span className="flex items-center justify-center gap-2">
                                <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                                {isSignUp ? 'Creating...' : 'Signing In...'}
                            </span>
                        ) : (
                            isSignUp ? 'Create Account' : 'Sign In'
                        )}
                     </button>
                 </form>

                 <div className="mt-6 text-center">
                    <button 
                        onClick={() => setIsSignUp(!isSignUp)}
                        className="text-sm text-slate-400 hover:text-white transition-colors"
                    >
                        {isSignUp ? 'Already have an account?' : "Don't have an account?"} <span className="text-indigo-400 font-bold">{isSignUp ? 'Sign In' : 'Sign Up'}</span>
                    </button>
                 </div>
             </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Login;