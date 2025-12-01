
import React, { useState, useEffect } from 'react';
import { HashRouter, Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import { Header, Footer } from './components/Layout';
import { HomePage, ShopPage, ComparePage, AIAssistantPage, OlightPage, WubenPage, VictorinoxPage, TechPage, AccessoriesPage } from './pages/MainPages';
import { ProductDetail } from './pages/ProductDetail';
import { ContactPage } from './pages/ContactPage';
import { AuthPage } from './pages/AuthPage';
import { WatchdogOverlay } from './components/WatchdogUI';
import { SocialProof } from './components/SocialProof';
import { WelcomeModal } from './components/WelcomeModal';
import { Language, Translation } from './types';
import { dir } from './i18n';
import { Watchdog } from './watchdog';
import { auth, db } from './services/firebase';
import { isSignInWithEmailLink, signInWithEmailLink, updateProfile } from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';

// Wrapper to handle scroll to top on route change
const ScrollToTop = () => {
    const { pathname } = useLocation();
    useEffect(() => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }, [pathname]);
    return null;
}

// Global Auth Listener Component
const AuthVerification = () => {
    const navigate = useNavigate();
    const [verifying, setVerifying] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        // Detect if user is landing from an Email Link
        if (isSignInWithEmailLink(auth, window.location.href)) {
            setVerifying(true);
            let emailForSignIn = window.localStorage.getItem('emailForSignIn');
            
            // If email is missing (e.g. opened on different device), ask for it
            if (!emailForSignIn) {
                emailForSignIn = window.prompt('Please confirm your email for security:');
            }

            if (emailForSignIn) {
                signInWithEmailLink(auth, emailForSignIn, window.location.href)
                    .then(async (result) => {
                        window.localStorage.removeItem('emailForSignIn');
                        
                        const user = result.user;
                        const isNewUser = result._tokenResponse?.isNewUser || result.additionalUserInfo?.isNewUser;

                        if (isNewUser) {
                            // Automatic Setup for New Users
                            const autoName = emailForSignIn!.split('@')[0].replace(/[0-9]/g, '');
                            const displayName = autoName.charAt(0).toUpperCase() + autoName.slice(1);

                            // Update Profile
                            await updateProfile(user, {
                                displayName: displayName,
                                photoURL: `https://ui-avatars.com/api/?name=${displayName}&background=FDEB17&color=000`
                            });

                            // Create DB Record
                            await setDoc(doc(db, "users", user.uid), {
                                uid: user.uid,
                                email: user.email,
                                displayName: displayName,
                                username: displayName,
                                photoURL: user.photoURL,
                                createdAt: serverTimestamp(),
                                lastLogin: serverTimestamp(),
                                providers: ['email_only'],
                                isSpecialUser: false
                            });

                            // Trigger Welcome Coupon
                            window.sessionStorage.setItem('isNewSignup', 'true');
                        } else {
                            // Returning User Update
                            await setDoc(doc(db, "users", user.uid), { 
                                lastLogin: serverTimestamp() 
                            }, { merge: true });
                        }
                        
                        // Clear URL params and go home
                        navigate('/', { replace: true });
                        setVerifying(false);
                    })
                    .catch((err) => {
                        console.error("Auth Link Error", err);
                        setError("Verification failed. Link might be expired.");
                        setVerifying(false);
                    });
            } else {
                setVerifying(false);
            }
        }
    }, [navigate]);

    if (verifying) {
        return (
            <div className="fixed inset-0 z-[100] bg-[#050505] flex items-center justify-center text-white">
                <div className="text-center">
                    <div className="w-16 h-16 border-t-4 border-yellow-500 border-solid rounded-full animate-spin mx-auto mb-4"></div>
                    <h2 className="text-xl font-bold">Verifying Secure Login...</h2>
                    <p className="text-gray-500 text-sm mt-2">Please wait a moment.</p>
                </div>
            </div>
        );
    }
    
    if (error) {
        return (
             <div className="fixed bottom-10 left-10 z-[100] bg-red-900 text-white p-4 rounded-lg shadow-lg">
                {error}
                <button onClick={() => setError(null)} className="ml-4 underline text-xs">Dismiss</button>
             </div>
        );
    }

    return null;
}

const App: React.FC = () => {
  const [lang, setLang] = useState<Language>('en');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  useEffect(() => {
    // Initial App Load Signal
    Watchdog.markStable();

    // Theme handling
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }

    // Direction handling
    document.documentElement.dir = dir(lang);
    document.documentElement.lang = lang;

  }, [theme, lang]);

  const toggleTheme = () => setTheme(prev => prev === 'dark' ? 'light' : 'dark');

  return (
    <HashRouter>
      <div className={`min-h-screen flex flex-col font-sans ${dir(lang) === 'rtl' ? 'font-[Vazirmatn]' : 'font-[Inter]'}`}>
        <ScrollToTop />
        <AuthVerification /> {/* Handles Email Link Return Logic Globally */}
        <Routes>
            <Route path="/auth" element={<AuthPage lang={lang} />} />
            <Route path="*" element={
               <>
                 <Header lang={lang} setLang={setLang} theme={theme} toggleTheme={toggleTheme} />
                 <main className="flex-grow pt-0">
                    <Routes>
                       <Route path="/" element={<HomePage lang={lang} />} />
                       <Route path="/shop" element={<ShopPage lang={lang} />} />
                       <Route path="/wuben" element={<WubenPage lang={lang} />} />
                       <Route path="/olight" element={<OlightPage lang={lang} />} />
                       <Route path="/victorinox" element={<VictorinoxPage lang={lang} />} />
                       <Route path="/tech" element={<TechPage lang={lang} />} />
                       <Route path="/accessories" element={<AccessoriesPage lang={lang} />} />
                       <Route path="/product/:id" element={<ProductDetail lang={lang} />} />
                       <Route path="/compare" element={<ComparePage lang={lang} />} />
                       <Route path="/ai" element={<AIAssistantPage lang={lang} />} />
                       <Route path="/contact" element={<ContactPage lang={lang} />} />
                    </Routes>
                 </main>
                 <Footer lang={lang} />
                 <SocialProof lang={lang} />
                 <WatchdogOverlay lang={lang} />
                 <WelcomeModal lang={lang} />
               </>
            } />
        </Routes>
      </div>
    </HashRouter>
  );
};

export default App;
