
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, Loader2, Inbox, ArrowRight, CheckCircle } from 'lucide-react';
import { auth } from '../services/firebase';
import { sendSignInLinkToEmail } from 'firebase/auth';
import { translations, Language } from '../i18n';

interface AuthPageProps {
  lang: Language;
}

export const AuthPage: React.FC<AuthPageProps> = ({ lang }) => {
  const t = translations[lang];

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [emailSent, setEmailSent] = useState(false);
  
  // Minimal Form State
  const [email, setEmail] = useState('');

  const handleContinue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setError(null);
    setLoading(true);

    // CRITICAL FIX: Use the production domain explicitly to avoid invalid-continue-uri errors
    // Make sure 'https://nitecoreiran.vercel.app' is added to:
    // Firebase Console -> Authentication -> Settings -> Authorized Domains
    const actionCodeSettings = {
      url: 'https://nitecoreiran.vercel.app', 
      handleCodeInApp: true,
    };

    try {
      await sendSignInLinkToEmail(auth, email, actionCodeSettings);
      window.localStorage.setItem('emailForSignIn', email);
      setEmailSent(true);
    } catch (err: any) {
      console.error("Auth Error", err);
      // Friendly error message for domain issues
      if (err.code === 'auth/invalid-continue-uri') {
          setError('Configuration Error: Domain not authorized in Firebase Console.');
      } else {
          setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#050505] text-white font-sans overflow-hidden p-6 relative">
      
      {/* Cinematic Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] bg-blue-900/10 rounded-full blur-[120px]"></div>
          <div className="absolute bottom-[-20%] right-[-10%] w-[600px] h-[600px] bg-yellow-600/5 rounded-full blur-[120px]"></div>
          <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-10"></div>
      </div>

      <div className="w-full max-w-md relative z-10">
         
         {/* Logo Section */}
         <div className="text-center mb-10">
            <h1 className="text-4xl md:text-5xl font-black italic tracking-tighter text-white mb-2">
              NITECORE <span className="text-nitecore-yellow">IRAN</span>
            </h1>
            <p className="text-gray-400 text-sm tracking-widest uppercase font-bold">
              {t['auth.welcome']}
            </p>
         </div>

         {/* Main Card */}
         <motion.div 
            layout
            className="bg-[#111] border border-gray-800 p-8 rounded-3xl shadow-2xl relative overflow-hidden"
         >
            {/* Top Highlight Line */}
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-nitecore-yellow to-transparent opacity-50"></div>

            <AnimatePresence mode="wait">
              {emailSent ? (
                <motion.div 
                  key="sent"
                  initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
                  className="text-center py-6"
                >
                    <div className="w-16 h-16 bg-green-500/10 rounded-full flex items-center justify-center mx-auto mb-6 text-green-500 border border-green-500/20">
                        <Inbox size={32} />
                    </div>
                    <h3 className="text-xl font-bold text-white mb-2">{t['auth.magic_sent']}</h3>
                    <p className="text-gray-400 text-sm mb-8 leading-relaxed">
                        {t['auth.magic_desc']} <br/>
                        <span className="text-white font-bold">{email}</span>
                    </p>
                    <button 
                      onClick={() => setEmailSent(false)}
                      className="text-gray-500 hover:text-white text-xs font-bold uppercase tracking-wider transition-colors"
                    >
                        {t['auth.try_diff_email']}
                    </button>
                </motion.div>
              ) : (
                <motion.form 
                   key="form"
                   initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}
                   onSubmit={handleContinue} 
                   className="space-y-6"
                >
                   {error && (
                     <div className="bg-red-900/20 border border-red-900/50 text-red-400 p-3 rounded-lg text-xs text-center">
                        {error}
                     </div>
                   )}

                   <div className="space-y-2">
                      <label className="text-xs font-bold text-gray-500 uppercase tracking-wider ml-1">
                        {t['auth.email']}
                      </label>
                      <div className="relative group">
                         <Mail className="absolute left-4 top-3.5 text-gray-500 group-focus-within:text-nitecore-yellow transition-colors" size={20} />
                         <input 
                           type="email" 
                           value={email}
                           onChange={e => setEmail(e.target.value)}
                           className="w-full bg-[#080808] border border-[#333] rounded-xl py-3.5 pl-12 pr-4 text-white placeholder-gray-600 focus:border-nitecore-yellow focus:ring-1 focus:ring-nitecore-yellow transition-all outline-none text-lg"
                           placeholder="name@example.com"
                           autoFocus
                           required
                         />
                      </div>
                   </div>

                   <button 
                      type="submit" 
                      disabled={loading || !email}
                      className="w-full bg-nitecore-yellow hover:bg-yellow-400 text-black font-black uppercase py-4 rounded-xl transition-all shadow-[0_0_20px_rgba(253,235,23,0.2)] hover:shadow-[0_0_30px_rgba(253,235,23,0.4)] flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed group relative overflow-hidden"
                   >
                      {loading ? (
                        <Loader2 className="animate-spin" /> 
                      ) : (
                        <>
                          <span className="relative z-10">{t['auth.continue']}</span>
                          <ArrowRight size={20} className="relative z-10 group-hover:translate-x-1 transition-transform" />
                        </>
                      )}
                   </button>
                   
                   <p className="text-center text-[10px] text-gray-600">
                      {t['auth.terms']}
                   </p>
                </motion.form>
              )}
            </AnimatePresence>
         </motion.div>
         
         <div className="mt-8 text-center flex items-center justify-center gap-6 opacity-40 grayscale hover:grayscale-0 transition-all duration-500">
             <div className="flex items-center gap-2 text-xs font-bold text-gray-400">
                <CheckCircle size={14} className="text-green-500" /> Secure
             </div>
             <div className="flex items-center gap-2 text-xs font-bold text-gray-400">
                <CheckCircle size={14} className="text-green-500" /> Passwordless
             </div>
             <div className="flex items-center gap-2 text-xs font-bold text-gray-400">
                <CheckCircle size={14} className="text-green-500" /> Fast
             </div>
         </div>
      </div>
    </div>
  );
};
