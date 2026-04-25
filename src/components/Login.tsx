import React, { useState } from 'react';
import { ShieldAlert, Zap, Lock, AlertCircle, Loader2 } from 'lucide-react';
import { signInWithGoogle } from '../lib/firebase';
import { motion, AnimatePresence } from 'motion/react';

export default function Login() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async () => {
    setLoading(true);
    setError(null);
    try {
      await signInWithGoogle();
    } catch (err: any) {
      if (err.code === 'auth/popup-closed-by-user') {
        setError('Authentication popup was closed before completion.');
      } else if (err.code === 'auth/cancelled-by-user') {
        setError('Authentication was cancelled.');
      } else {
        setError('An error occurred during authentication. Please check your connection.');
      }
      console.error('Login error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#09090b] flex items-center justify-center p-6 relative overflow-hidden">
      {/* Background Ambience */}
      <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-blue-600/10 blur-[150px] rounded-full" />
      <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-blue-900/10 blur-[150px] rounded-full" />

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md relative z-10"
      >
        <div className="bg-[#14141a] border border-white/5 rounded-3xl p-10 shadow-3xl text-center">
          <div className="mb-10 inline-flex p-4 rounded-2xl bg-blue-950/20 border border-blue-500/20">
            <ShieldAlert className="w-10 h-10 text-blue-500" />
          </div>
          
          <h1 className="text-3xl font-black text-white uppercase tracking-tighter mb-2">
            ChainTrace <span className="text-blue-500">Node</span>
          </h1>
          <p className="text-[10px] text-slate-500 uppercase tracking-widest font-mono mb-8">
            Investigative Identity Forensics v1.1.0
          </p>

          <div className="space-y-6">
            <AnimatePresence>
              {error && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-left flex items-start gap-3"
                >
                  <AlertCircle className="w-4 h-4 text-red-400 mt-0.5 flex-shrink-0" />
                  <p className="text-[10px] uppercase font-bold tracking-widest text-red-400 leading-tight">
                    {error}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="p-4 bg-white/5 border border-white/5 rounded-xl text-left">
              <div className="flex items-center gap-3 mb-2">
                <Lock className="w-4 h-4 text-blue-400" />
                <span className="text-[10px] uppercase font-bold tracking-widest text-blue-400">Restricted Access</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                This environment is restricted to authorized investigative personnel. Access is authenticated via the forensic directory.
              </p>
            </div>

            <button 
              onClick={handleLogin}
              disabled={loading}
              className="w-full bg-white text-black py-4 rounded-xl font-bold uppercase tracking-[0.2em] text-xs flex items-center justify-center gap-3 hover:bg-slate-200 transition-all shadow-xl shadow-white/5 group disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  <img 
                    src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" 
                    alt="Google" 
                    className="w-5 h-5 group-hover:scale-110 transition-transform"
                    referrerPolicy="no-referrer"
                  />
                  Authenticate with Google
                </>
              )}
            </button>

            <div className="pt-4 border-t border-white/5 flex items-center justify-center gap-2">
              <Zap className="w-3 h-3 text-slate-600" />
              <span className="text-[9px] font-mono text-slate-600 uppercase tracking-widest">
                Consensus Ledger Sync Ready
              </span>
            </div>
          </div>
        </div>
        
        <p className="mt-8 text-center text-[9px] text-slate-500 uppercase tracking-[0.3em]">
          Evidence Protection Protocol Active // Cluster 01-A
        </p>
      </motion.div>
    </div>
  );
}
