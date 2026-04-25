import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useCollectionData } from 'react-firebase-hooks/firestore';
import { collection, query, where, orderBy } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { Shield, Search, CheckCircle2, AlertTriangle, Database, Link as LinkIcon, RefreshCw, Plus, LogOut, User as UserIcon, ShieldCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import ProfileForm from './ProfileForm';
import ProfileTable from './ProfileTable';

export type Profile = {
  id: string;
  username: string;
  followers: number;
  following: number;
  posts: number;
  bio: string;
  platform: 'x' | 'instagram' | 'facebook' | 'tiktok' | 'linkedin' | 'youtube' | 'other';
  prediction: 'REAL' | 'FAKE';
  confidence: number;
  blockchainHash: string;
  timestamp: any; // Can be number or Firestore Timestamp
  ownerId?: string;
  profileImageUrl?: string;
};

export default function Dashboard() {
  const [showForm, setShowForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  
  const user = auth.currentUser;
  
  const profilesRef = collection(db, 'profiles');
  const profilesQuery = query(
    profilesRef, 
    where('ownerId', '==', user?.uid || ''),
    orderBy('timestamp', 'desc')
  );
  
  const [profilesData, loading] = useCollectionData(profilesQuery, { idField: 'id' });
  const profiles = (profilesData || []) as Profile[];
  const [apiProfiles, setApiProfiles] = useState<Profile[]>([]);

  useEffect(() => {
    const loadLocalProfiles = async () => {
      try {
        const response = await axios.get<Profile[]>('/api/profiles');
        setApiProfiles(response.data || []);
      } catch (error) {
        console.warn('Failed to load local evidence records:', error);
      }
    };

    loadLocalProfiles();
  }, []);

  const displayProfiles = profiles.length > 0
    ? profiles
    : apiProfiles;

  const stats = {
    total: displayProfiles.length,
    fake: displayProfiles.filter(p => p.prediction === 'FAKE').length,
    real: displayProfiles.filter(p => p.prediction === 'REAL').length,
    secured: displayProfiles.length 
  };

  return (
    <div className="min-h-screen bg-[#09090b] text-slate-200 font-sans selection:bg-blue-500 selection:text-white flex flex-col">
      {/* Header Section */}
      <header className="border-b border-white/10 p-6 flex justify-between items-center bg-[#14141a]/50 backdrop-blur-md sticky top-0 z-40">
        <div className="flex items-center gap-6">
          <div>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-blue-600 rounded flex items-center justify-center text-xs font-bold text-white shadow-[0_0_15px_rgba(37,99,235,0.4)]">V</div>
              <h1 className="text-2xl font-semibold tracking-tight text-white flex items-center gap-2">
                VERITAS-LINK <span className="text-blue-500 text-sm font-mono tracking-normal">v1.1.0</span>
              </h1>
            </div>
            <p className="text-[10px] text-slate-500 mt-1 uppercase tracking-widest italic font-medium flex items-center gap-2">
              <ShieldCheck className="w-3 h-3 text-emerald-500" />
              Blockchain Forensic Identity Protocol
            </p>
          </div>
          
          <div className="hidden lg:flex items-center gap-3 pl-6 border-l border-white/10">
            <div className="w-8 h-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center">
              <UserIcon className="w-4 h-4 text-slate-400" />
            </div>
            <div className="flex flex-col">
              <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">Active Operative</span>
              <span className="text-[10px] text-slate-300 font-mono italic">{user?.email?.split('@')[0]}</span>
            </div>
          </div>
        </div>

        <div className="flex gap-6 items-center">
          <div className="hidden md:flex gap-8 border-r border-white/10 pr-8">
            <StatBox label="Node Status" value="Secure_Sync" color="text-emerald-500" isMono />
            <StatBox label="Scan Yield" value={stats.total} isMono />
          </div>
          
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setShowForm(true)}
              className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider hover:bg-blue-500 transition-all shadow-lg shadow-blue-900/20 active:scale-95"
            >
              <Plus className="w-4 h-4" />
              Initialize Scan
            </button>
            
            <button 
              onClick={() => auth.signOut()}
              className="p-2.5 text-slate-500 hover:text-red-400 transition-all bg-white/5 rounded-lg border border-white/5 hover:border-red-500/30 group"
              title="Terminate Session"
            >
              <LogOut className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="p-6 flex-grow max-w-[1600px] mx-auto w-full">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8 bg-[#14141a] p-4 border border-white/5 rounded-xl shadow-inner shadow-black/40">
          <div className="relative w-full max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input 
              type="text" 
              placeholder="SEARCH IDENTITY HASH OR USERNAME..."
              className="w-full bg-black/40 border border-white/10 rounded-lg pl-10 pr-4 py-2.5 font-mono text-[11px] text-white uppercase focus:outline-none focus:border-blue-500/50 transition-all"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-6">
            <div className="flex gap-2 p-1 bg-black/40 rounded-lg border border-white/5">
              <FilterTab active label="All" />
              <FilterTab label="Real" />
              <FilterTab label="Fake" />
            </div>
            <button className="p-2 text-slate-500 hover:text-white transition-colors bg-white/5 rounded-lg border border-white/5">
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {loading && displayProfiles.length === 0 ? (
          <div className="h-96 flex flex-col items-center justify-center text-slate-500">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
              className="mb-4"
            >
              <Database className="w-12 h-12 opacity-20 text-blue-500" />
            </motion.div>
            <p className="text-sm font-mono uppercase tracking-widest opacity-40 animate-pulse">Decrypting case files from ledger...</p>
          </div>
        ) : (
          <div className="bg-[#14141a] border border-white/5 rounded-xl overflow-hidden shadow-2xl">
            <ProfileTable 
              profiles={displayProfiles.filter(p => 
                p.username.toLowerCase().includes(searchTerm.toLowerCase()) || 
                p.blockchainHash.includes(searchTerm)
              )} 
            />
          </div>
        )}
      </main>

      {/* Bottom Bar */}
      <footer className="h-12 border-t border-white/5 bg-[#09090b] px-6 flex items-center justify-between text-[10px] font-mono text-slate-500 sticky bottom-0 z-40">
        <div className="flex gap-8">
          <span className="flex items-center gap-2">
            <div className={`w-1.5 h-1.5 rounded-full ${loading ? 'bg-amber-500' : 'bg-emerald-500'}`} /> 
            DB_CONN: {loading ? 'FETCHING' : 'STABLE'}
          </span>
          <span>NET_SYNC: {loading ? '...' : '100%'}</span>
          <span className="hidden sm:inline italic opacity-50 uppercase tracking-tighter text-[9px]">ChainTrace Forensic Protocol Activated</span>
        </div>
        <div className="flex items-center gap-4">
          <p className="hidden sm:block">Operative ID: <span className="text-slate-300">#{user?.uid.slice(0, 8).toUpperCase()}</span></p>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="text-emerald-500/80 uppercase font-bold text-[9px]">Live Consensus</span>
          </div>
        </div>
      </footer>

      {/* Form Overlay */}
      <AnimatePresence>
        {showForm && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-6"
            onClick={() => setShowForm(false)}
          >
            <motion.div 
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="w-full max-w-xl bg-[#14141a] border border-white/10 rounded-2xl shadow-2xl overflow-hidden relative"
              onClick={e => e.stopPropagation()}
            >
              {/* Decorative Glow */}
              <div className="absolute -top-24 -left-24 w-48 h-48 bg-blue-500/20 blur-[60px] rounded-full pointer-events-none" />
              
              <ProfileForm 
                onClose={() => setShowForm(false)} 
                onSuccess={() => {
                  setShowForm(false);
                }} 
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function StatBox({ label, value, color = "text-white", isMono = false }: { label: string; value: number | string; color?: string; isMono?: boolean }) {
  return (
    <div className="text-right">
      <p className="text-[10px] text-slate-500 uppercase tracking-widest leading-none mb-1.5 font-bold">{label}</p>
      <p className={`text-xs font-bold leading-none ${color} ${isMono ? 'font-mono' : ''}`}>{isMono ? String(value).toUpperCase() : value}</p>
    </div>
  );
}

function FilterTab({ label, active = false }: { label: string; active?: boolean }) {
  return (
    <button className={`px-4 py-1.5 text-[10px] font-bold uppercase tracking-widest rounded-md transition-all ${active ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/40' : 'text-slate-500 hover:text-white hover:bg-white/5'}`}>
      {label}
    </button>
  );
}
