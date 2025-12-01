
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Mail, Lock, User, Check, AlertCircle, ArrowRight, 
  Upload, Camera, Key, Shield, Eye, EyeOff, Loader2 
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { auth, googleProvider, db, functions } from '../services/firebase';
import { signInWithPopup, createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { supabase } from '../services/supabase';
import { translations, Language, dir } from '../i18n';

interface AuthPageProps {
  lang: Language;
}

export const AuthPage: React.FC<AuthPageProps> = ({ lang }) => {
  const t = translations[lang];
  const isRtl = dir(lang) === 'rtl';
  const navigate = useNavigate();

  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  
  // Form State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [specialCode, setSpecialCode] = useState('');
  const [codeVerified, setCodeVerified] = useState(false);
  
  // File Upload State
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);

  const toggleMode = () => {
    setIsLogin(!isLogin);
    setError(null);
    setEmail('');
    setPassword('');
    setConfirmPassword('');
    setName('');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setAvatarFile(file);
      setAvatarPreview(URL.createObjectURL(file));
    }
  };

  const uploadAvatar = async (uid: string): Promise<string | null> => {
    if (!avatarFile) return null;
    const fileExt = avatarFile.name.split('.').pop();
    const filePath = `avatars/${uid}.${fileExt}`;
    
    const { error: uploadError } = await supabase.storage
      .from('public-assets') // Assuming 'public-assets' bucket
      .upload(filePath, avatarFile);

    if (uploadError) {
      console.error('Upload error:', uploadError);
      return null;
    }

    const { data } = supabase.storage
      .from('public-assets')
      .getPublicUrl(filePath);
      
    return data.publicUrl;
  };

  const verifyCode = async () => {
    if (!specialCode) return;
    setLoading(true);
    try {
      // Call Cloud Function
      const validateFn = httpsCallable(functions, 'validateSpecialCode');
      const result = await validateFn({ code: specialCode });
      
      // @ts-ignore
      if (result.data.valid) {
        setCodeVerified(true);
        setError(null);
      } else {
        setError("Invalid or expired access code.");
      }
    } catch (err) {
      // Fallback for demo if function not deployed
      if (specialCode === 'Sean and Aria') {
          setCodeVerified(true);
          setError(null);
      } else {
          setError("Validation failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      let userCredential;
      
      if (isLogin) {
        userCredential = await signInWithEmailAndPassword(auth, email, password);
      } else {
        if (password !== confirmPassword) throw new Error("Passwords do not match");
        userCredential = await createUserWithEmailAndPassword(auth, email, password);
        
        // Handle Profile Image
        let photoURL = null;
        if (avatarFile) {
           photoURL = await uploadAvatar(userCredential.user.uid);
        }

        await updateProfile(userCredential.user, {
          displayName: name,
          photoURL: photoURL || "https://cdn-icons-png.flaticon.com/512/149/149071.png"
        });

        // Create Firestore Document
        await setDoc(doc(db, "users", userCredential.user.uid), {
           uid: userCredential.user.uid,
           email: email,
           username: name,
           displayName: name,
           photoURL: photoURL,
           createdAt: serverTimestamp(),
           lastLogin: serverTimestamp(),
           providers: ['password'],
           isSpecialUser: codeVerified,
           specialCode: codeVerified ? specialCode : null
        });
      }

      // Log Login Activity (Fire & Forget)
      try {
        const logLoginFn = httpsCallable(functions, 'logLogin');
        logLoginFn({ uid: userCredential.user.uid, provider: 'password' });
      } catch (e) { console.warn("Logging failed", e); }

      navigate('/'); // Redirect home
    } catch (err: any) {
      setError(err.message.replace('Firebase: ', ''));
    } finally {
      setLoading(false);
    }
  };

  const handleSocialSignIn = async (provider: any, providerName: string) => {
    setLoading(true);
    try {
      const result = await signInWithPopup(auth, provider);
      const user = result.user;
      
      // Update/Create User in Firestore
      const userRef = doc(db, "users", user.uid);
      const userSnap = await getDoc(userRef);

      if (!userSnap.exists()) {
        await setDoc(userRef, {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
          photoURL: user.photoURL,
          createdAt: serverTimestamp(),
          lastLogin: serverTimestamp(),
          providers: [providerName],
          isSpecialUser: false
        });
      } else {
        await setDoc(userRef, { lastLogin: serverTimestamp() }, { merge: true });
      }

      navigate('/');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-[#020202] text-white font-sans overflow-hidden">
      
      {/* Left Panel - Cinematic Video (Desktop Only) */}
      <div className="hidden lg:flex w-1/2 relative overflow-hidden items-center justify-center">
        <video 
           src="https://wafisohswxqutsttotkb.supabase.co/storage/v1/object/public/Tek/Nitecore%20Iran.mp4" 
           className="absolute inset-0 w-full h-full object-cover opacity-60"
           autoPlay muted loop playsInline
        />
        <div className="absolute inset-0 bg-gradient-to-r from-transparent to-[#020202] z-10"></div>
        <div className="relative z-20 text-center p-12 backdrop-blur-sm bg-black/20 rounded-3xl border border-white/10 max-w-lg">
           <h1 className="text-5xl font-black italic tracking-tighter mb-4 text-white">
             NITECORE <span className="text-yellow-400">IRAN</span>
           </h1>
           <p className="text-xl font-light text-gray-300">
             Join the elite community of tactical gear enthusiasts. Access exclusive products, member-only discounts, and AI-powered support.
           </p>
        </div>
      </div>

      {/* Right Panel - Auth Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 relative">
         {/* Background Glows */}
         <div className="absolute top-0 right-0 w-96 h-96 bg-blue-600/10 rounded-full blur-[100px] pointer-events-none"></div>
         <div className="absolute bottom-0 left-0 w-96 h-96 bg-yellow-400/5 rounded-full blur-[100px] pointer-events-none"></div>

         <div className="w-full max-w-md relative z-10">
            {/* Header */}
            <div className="text-center mb-8">
               <motion.h2 
                 initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}
                 className="text-3xl font-bold mb-2"
               >
                 {isLogin ? t['auth.welcome'] : t['auth.signup']}
               </motion.h2>
               <p className="text-gray-400 text-sm">
                 {isLogin ? t['auth.subtitle'] : "Create your Nitecore ID"}
               </p>
            </div>

            {/* Glass Card */}
            <motion.div 
               layout
               className="bg-white/5 backdrop-blur-xl border border-white/10 p-8 rounded-3xl shadow-2xl"
            >
               <AnimatePresence mode="wait">
                 {error && (
                    <motion.div 
                      initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                      className="bg-red-500/10 border border-red-500/50 text-red-200 p-3 rounded-lg flex items-center gap-2 text-xs mb-6"
                    >
                       <AlertCircle size={14} /> {error}
                    </motion.div>
                 )}
               </AnimatePresence>

               <form onSubmit={handleAuth} className="space-y-4">
                  
                  {/* Avatar Upload (Sign Up Only) */}
                  <AnimatePresence>
                    {!isLogin && (
                      <motion.div 
                        initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                        className="flex justify-center mb-4"
                      >
                         <div className="relative group cursor-pointer">
                            <input type="file" onChange={handleFileChange} accept="image/*" className="hidden" id="avatar-upload" />
                            <label htmlFor="avatar-upload" className="w-24 h-24 rounded-full bg-gray-800 border-2 border-dashed border-gray-600 flex items-center justify-center overflow-hidden hover:border-yellow-400 transition-colors">
                               {avatarPreview ? (
                                 <img src={avatarPreview} className="w-full h-full object-cover" />
                               ) : (
                                 <Camera className="text-gray-500 group-hover:text-yellow-400" />
                               )}
                            </label>
                            <div className="absolute bottom-0 right-0 bg-yellow-400 text-black p-1 rounded-full shadow-lg">
                               <Upload size={12} />
                            </div>
                         </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {!isLogin && (
                    <div className="relative">
                       <User className="absolute left-4 top-3.5 text-gray-500" size={18} />
                       <input 
                         type="text" 
                         placeholder={t['auth.name']} 
                         value={name}
                         onChange={e => setName(e.target.value)}
                         className="w-full bg-black/20 border border-white/10 rounded-xl py-3 pl-12 pr-4 text-white focus:border-yellow-400 focus:ring-1 focus:ring-yellow-400 transition-all outline-none"
                         required={!isLogin}
                       />
                    </div>
                  )}

                  <div className="relative">
                     <Mail className="absolute left-4 top-3.5 text-gray-500" size={18} />
                     <input 
                       type="email" 
                       placeholder={t['auth.email']} 
                       value={email}
                       onChange={e => setEmail(e.target.value)}
                       className="w-full bg-black/20 border border-white/10 rounded-xl py-3 pl-12 pr-4 text-white focus:border-yellow-400 focus:ring-1 focus:ring-yellow-400 transition-all outline-none"
                       required
                     />
                  </div>

                  <div className="relative">
                     <Lock className="absolute left-4 top-3.5 text-gray-500" size={18} />
                     <input 
                       type={showPassword ? "text" : "password"} 
                       placeholder={t['auth.password']} 
                       value={password}
                       onChange={e => setPassword(e.target.value)}
                       className="w-full bg-black/20 border border-white/10 rounded-xl py-3 pl-12 pr-12 text-white focus:border-yellow-400 focus:ring-1 focus:ring-yellow-400 transition-all outline-none"
                       required
                     />
                     <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-3.5 text-gray-500 hover:text-white">
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                     </button>
                  </div>

                  {!isLogin && (
                    <div className="relative">
                       <Lock className="absolute left-4 top-3.5 text-gray-500" size={18} />
                       <input 
                         type="password" 
                         placeholder={t['auth.password_confirm']} 
                         value={confirmPassword}
                         onChange={e => setConfirmPassword(e.target.value)}
                         className="w-full bg-black/20 border border-white/10 rounded-xl py-3 pl-12 pr-4 text-white focus:border-yellow-400 focus:ring-1 focus:ring-yellow-400 transition-all outline-none"
                         required
                       />
                    </div>
                  )}

                  {/* Special Access Code Section */}
                  <div className="border border-white/5 rounded-xl p-4 bg-black/20">
                      <div className="flex items-center justify-between mb-2">
                          <label className="text-xs font-bold uppercase text-gray-400 flex items-center gap-1">
                             <Key size={10} /> {t['auth.code']}
                          </label>
                          {codeVerified && <span className="text-green-400 text-[10px] font-bold flex items-center gap-1"><Check size={10} /> Verified</span>}
                      </div>
                      <div className="flex gap-2">
                          <input 
                            type="text" 
                            placeholder="VIP Code"
                            value={specialCode}
                            onChange={e => setSpecialCode(e.target.value)}
                            disabled={codeVerified}
                            className="flex-1 bg-transparent border-b border-gray-600 py-1 text-sm focus:border-yellow-400 outline-none transition-colors uppercase tracking-widest disabled:opacity-50"
                          />
                          {!codeVerified && (
                             <button type="button" onClick={verifyCode} className="text-xs bg-gray-700 hover:bg-gray-600 px-3 py-1 rounded text-white transition-colors">
                                Verify
                             </button>
                          )}
                      </div>
                  </div>

                  <button 
                     type="submit" 
                     disabled={loading}
                     className="w-full bg-yellow-400 hover:bg-yellow-300 text-black font-black uppercase py-3.5 rounded-xl transition-all shadow-[0_0_20px_rgba(250,204,21,0.3)] hover:shadow-[0_0_30px_rgba(250,204,21,0.5)] flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                  >
                     {loading ? <Loader2 className="animate-spin" /> : (isLogin ? t['auth.submit_login'] : t['auth.submit_register'])}
                  </button>
               </form>

               <div className="my-6 flex items-center gap-4 text-gray-500 text-xs uppercase font-bold tracking-wider">
                  <div className="h-px bg-white/10 flex-1"></div>
                  <span>{t['auth.or']}</span>
                  <div className="h-px bg-white/10 flex-1"></div>
               </div>

               <div className="grid grid-cols-1 gap-4">
                  <button onClick={() => handleSocialSignIn(googleProvider, 'google')} className="flex items-center justify-center gap-2 bg-white text-black py-3 rounded-xl font-bold hover:bg-gray-200 transition-colors text-sm w-full">
                     <svg className="w-5 h-5" viewBox="0 0 24 24"><path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" /><path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" /><path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.26z" /><path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" /></svg>
                     {t['auth.google']}
                  </button>
               </div>

               <div className="mt-8 text-center">
                  <p className="text-gray-400 text-sm">
                     {isLogin ? t['auth.no_account'] : t['auth.have_account']} 
                     <button onClick={toggleMode} className="ml-2 text-yellow-400 font-bold hover:underline">
                        {isLogin ? t['auth.signup'] : t['auth.signin']}
                     </button>
                  </p>
               </div>
            </motion.div>
         </div>
      </div>
    </div>
  );
};
