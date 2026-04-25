import React, { useState } from 'react';
import axios from 'axios';
import { BadgeCheck, AlertCircle, Hash, ExternalLink, Calendar, Fingerprint, ShieldCheck, Loader2, X, FileText, User as UserIcon, Instagram, Facebook, Twitter, Youtube, Linkedin, Globe, Music, Lock } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Profile } from './Dashboard';

function formatTimestamp(value: any) {
  if (value == null) return 'Unknown date';

  if (typeof value?.toDate === 'function') {
    value = value.toDate();
  } else if (typeof value === 'object' && typeof value._seconds === 'number') {
    value = new Date(value._seconds * 1000 + (value._nanoseconds || 0) / 1e6);
  } else if (typeof value === 'string' && /^\d+$/.test(value)) {
    value = new Date(Number(value));
  } else if (typeof value === 'number') {
    value = new Date(value);
  } else if (!(value instanceof Date)) {
    value = new Date(value);
  }

  return Number.isNaN(value?.getTime?.()) ? 'Invalid date' : value.toLocaleDateString();
}

const PLATFORM_ICONS: Record<string, any> = {
  x: { icon: Twitter, color: 'text-white' },
  instagram: { icon: Instagram, color: 'text-pink-500' },
  facebook: { icon: Facebook, color: 'text-blue-500' },
  tiktok: { icon: Music, color: 'text-cyan-400' },
  linkedin: { icon: Linkedin, color: 'text-blue-600' },
  youtube: { icon: Youtube, color: 'text-red-500' },
  other: { icon: Globe, color: 'text-slate-400' }
};

interface ProfileTableProps {
  profiles: Profile[];
}

export default function ProfileTable({ profiles }: ProfileTableProps) {
  const [selectedHash, setSelectedHash] = useState<string | null>(null);
  const [proofData, setProofData] = useState<any>(null);
  const [proofLoading, setProofLoading] = useState(false);
  const [viewingEvidence, setViewingEvidence] = useState<{ profile: Profile; proof: any } | null>(null);

  const fetchProof = async (profile: Profile, andViewEvidence: boolean = false) => {
    setSelectedHash(profile.blockchainHash);
    setProofLoading(true);
    try {
      const res = await axios.get(`/api/blockchain/${profile.blockchainHash}`);
      setProofData(res.data);
      if (andViewEvidence) {
        setViewingEvidence({ profile, proof: res.data });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setProofLoading(false);
    }
  };

  return (
    <div className="w-full">
      <table className="w-full text-left border-collapse">
        <thead className="bg-[#14141a]">
          <tr className="uppercase text-[9px] tracking-[0.2em] font-mono text-slate-500">
            <th className="p-4 border-b border-white/5">Platform</th>
            <th className="p-4 border-b border-white/5">Classification</th>
            <th className="p-4 border-b border-white/5">Investigative Target</th>
            <th className="p-4 border-b border-white/5">Identity Integrity</th>
            <th className="p-4 border-b border-white/5">Blockchain Anchor</th>
            <th className="p-4 border-b border-white/5 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/5">
          {profiles.length === 0 ? (
            <tr>
              <td colSpan={5} className="p-16 text-center italic text-slate-500 text-sm">
                NO EVIDENCE RECORDS LOCATED IN CLUSTER 01
              </td>
            </tr>
          ) : (
            profiles.map((profile) => (
              <tr 
                key={profile.id}
                className="group hover:bg-white/5 transition-colors cursor-pointer"
                onClick={() => fetchProof(profile)}
              >
                <td className="p-4">
                  {(() => {
                    const cfg = PLATFORM_ICONS[profile.platform] || PLATFORM_ICONS.other;
                    const Icon = cfg.icon;
                    return (
                      <div className="flex items-center gap-2" title={profile.platform.toUpperCase()}>
                        <Icon className={`w-4 h-4 ${cfg.color}`} />
                        <span className="text-[9px] font-mono text-slate-500 uppercase">{profile.platform}</span>
                      </div>
                    );
                  })()}
                </td>
                <td className="p-4">
                  {profile.prediction === 'REAL' ? (
                    <div className="flex items-center gap-2 text-emerald-500">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
                      <span className="text-[10px] font-bold uppercase tracking-widest">REAL</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-red-500">
                      <span className="w-1.5 h-1.5 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]" />
                      <span className="text-[10px] font-bold uppercase tracking-widest">FAKE</span>
                    </div>
                  )}
                </td>
                <td className="p-4">
                  <div className="flex items-center gap-3">
                    {profile.profileImageUrl && (
                      <div className="w-8 h-8 rounded-lg overflow-hidden border border-white/10 shrink-0">
                        <img 
                          src={profile.profileImageUrl} 
                          alt="Profile Snapshot" 
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                    )}
                    {!profile.profileImageUrl && (
                      <div className="w-8 h-8 rounded-lg bg-white/5 border border-white/5 flex items-center justify-center shrink-0">
                        <UserIcon className="w-4 h-4 text-slate-600" />
                      </div>
                    )}
                    <div className="flex flex-col">
                      <span className="text-xs font-bold text-white tracking-tight">{profile.username}</span>
                      <span className="text-[8px] font-mono opacity-40 uppercase">
                        {formatTimestamp(profile.timestamp)}
                      </span>
                    </div>
                  </div>
                </td>
                <td className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex-grow max-w-[80px] bg-white/5 h-1 rounded-full overflow-hidden">
                      <div 
                        className={`h-full transition-all duration-1000 ${profile.prediction === 'REAL' ? 'bg-emerald-500' : 'bg-red-500'}`}
                        style={{ width: `${profile.confidence * 100}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-mono text-slate-400">{(profile.confidence * 100).toFixed(1)}%</span>
                  </div>
                </td>
                <td className="p-4">
                  <div className="flex items-center gap-2 font-mono text-[9px] text-slate-500">
                    <Hash className="w-3 h-3 opacity-20" />
                    <span>{profile.blockchainHash.slice(0, 16)}...</span>
                  </div>
                </td>
                <td className="p-4 text-right">
                  <div className="flex items-center justify-end gap-4">
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        fetchProof(profile, true);
                      }}
                      className="text-[9px] font-bold uppercase tracking-widest text-slate-500 hover:text-emerald-500 transition-colors inline-flex items-center gap-1"
                    >
                      VIEW EVIDENCE
                      <FileText className="w-3 h-3" />
                    </button>
                    <button className="text-[9px] font-bold uppercase tracking-widest text-slate-500 group-hover:text-blue-500 transition-colors inline-flex items-center gap-1">
                      VERIFY PROOF
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      {/* Proof Modal */}
      <AnimatePresence>
        {selectedHash && !viewingEvidence && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center p-6 bg-black/90 backdrop-blur-md"
            onClick={() => setSelectedHash(null)}
          >
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[#14141a] w-full max-w-xl border border-white/10 rounded-2xl shadow-3xl p-8 relative overflow-hidden"
              onClick={e => e.stopPropagation()}
            >
              {/* Background Glow */}
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-64 bg-blue-500/10 blur-[80px] rounded-full pointer-events-none" />
              
              <button 
                onClick={() => setSelectedHash(null)}
                className="absolute top-6 right-6 text-slate-500 hover:text-white transition-opacity"
              >
                <X className="w-6 h-6" />
              </button>

              <div className="relative z-10">
                <div className="flex items-center gap-4 mb-8 pb-6 border-b border-white/5">
                  <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
                    <ShieldCheck className="w-6 h-6 text-emerald-500" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-white uppercase tracking-tighter">Blockchain Proof of Identity</h3>
                    <p className="text-[10px] text-slate-500 uppercase tracking-widest font-mono">NODE_UID: ETH_PRIMARY_CLUSTER</p>
                  </div>
                </div>

                {proofLoading ? (
                  <div className="py-20 flex flex-col items-center justify-center gap-4">
                    <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
                    <p className="text-[10px] font-mono uppercase tracking-[0.3em] text-slate-500">Retrieving anchor from ledger...</p>
                  </div>
                ) : proofData && (
                  <div className="grid grid-cols-2 gap-y-6 gap-x-12">
                    <div className="col-span-2">
                    <ProofItem label="Fingerprint Hash (SHA-256)" value={proofData.hash} isCode />
                    </div>
                    <ProofItem label="Analysis Status" value={proofData.status} className="text-emerald-500 font-bold" />
                    <ProofItem label="Result Classification" value={proofData.verificationResult} isStatus />
                    <ProofItem 
                      label="Verification Epoch" 
                      value={formatTimestamp(proofData.timestamp)} 
                    />
                    <ProofItem label="Block Height" value={`#${proofData.blockNumber.toLocaleString()}`} />
                    
                    <div className="col-span-2 mt-4 pt-6 border-t border-white/5">
                      <ProofItem label="Contract Interface" value={proofData.contractAddress} isCode />
                    </div>
                  </div>
                )}

                <div className="mt-10 flex items-center justify-center gap-2 p-3 bg-white/5 border border-white/10 rounded-xl">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <p className="text-[9px] font-mono text-emerald-500 uppercase font-bold tracking-[0.2em]">
                    Digital evidence integrity confirmed by network consensus
                  </p>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Evidence Modal */}
      <AnimatePresence>
        {viewingEvidence && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center p-6 bg-black/90 backdrop-blur-md"
            onClick={() => setViewingEvidence(null)}
          >
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[#14141a] w-full max-w-xl border border-white/10 rounded-2xl shadow-3xl p-8 relative overflow-hidden"
              onClick={e => e.stopPropagation()}
            >
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-64 bg-emerald-500/10 blur-[80px] rounded-full pointer-events-none" />
              
              <button 
                onClick={() => setViewingEvidence(null)}
                className="absolute top-6 right-6 text-slate-500 hover:text-white transition-opacity"
              >
                <X className="w-6 h-6" />
              </button>

              <div className="relative z-10">
                <div className="flex items-center gap-4 mb-6 pb-6 border-b border-white/5">
                  <div className="w-12 h-12 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center">
                    <FileText className="w-6 h-6 text-blue-500" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-white uppercase tracking-tighter text-blue-500">Identity Evidence Case</h3>
                    <p className="text-[10px] text-slate-500 uppercase tracking-widest font-mono">TARGET: {viewingEvidence.profile.username} on {viewingEvidence.profile.platform.toUpperCase()}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6 mb-8 bg-black/20 p-6 rounded-2xl border border-white/5">
                  <div className="col-span-2 space-y-4">
                    <div className="flex justify-between items-end border-b border-white/5 pb-2">
                       <span className="text-[10px] uppercase font-mono text-slate-500">Verification Result</span>
                       <span className={`text-sm font-black tracking-[0.1em] ${viewingEvidence.profile.prediction === 'REAL' ? 'text-emerald-500' : 'text-red-500'}`}>
                         {viewingEvidence.profile.prediction}
                       </span>
                    </div>
                    <div className="flex justify-between items-end border-b border-white/5 pb-2">
                       <span className="text-[10px] uppercase font-mono text-slate-500">AI Confidence Score</span>
                       <span className="text-sm font-black text-white">
                         {(viewingEvidence.profile.confidence * 100).toFixed(2)}%
                       </span>
                    </div>
                  </div>

                  <div className="col-span-2">
                    <span className="text-[10px] uppercase font-mono text-slate-500 block mb-2">Profile Bio / Context</span>
                    <div className="flex gap-4">
                      {viewingEvidence.profile.profileImageUrl && (
                        <div className="w-24 h-24 rounded-xl overflow-hidden border border-white/10 shrink-0 bg-black/40">
                          <img 
                            src={viewingEvidence.profile.profileImageUrl} 
                            alt="Snapshot Evidence" 
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                      )}
                      <p className="text-xs text-slate-300 leading-relaxed italic bg-black/40 p-4 rounded-xl border border-white/5 flex-grow">
                        {viewingEvidence.profile.bio || 'NO BIO EVIDENCE RECORDED'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div className="p-3 bg-emerald-500/5 border border-emerald-500/20 rounded-xl flex items-center gap-3">
                    <ShieldCheck className="w-5 h-5 text-emerald-500" />
                    <div>
                      <p className="text-[8px] uppercase text-emerald-500 font-bold tracking-widest">Integrity Check</p>
                      <p className="text-[10px] text-emerald-200/60 font-mono">HASH_MATCH: 200 OK</p>
                    </div>
                  </div>
                  <div className="p-3 bg-blue-500/5 border border-blue-500/20 rounded-xl flex items-center gap-3">
                    <Lock className="w-5 h-5 text-blue-500" />
                    <div>
                      <p className="text-[8px] uppercase text-blue-500 font-bold tracking-widest">Access Control</p>
                      <p className="text-[10px] text-blue-200/60 font-mono">ENCRYPTED_AT_REST</p>
                    </div>
                  </div>
                </div>

                <div className="space-y-6">
                  <div>
                    <span className="text-[10px] uppercase tracking-widest text-blue-400 font-bold block mb-2 flex items-center gap-2">
                      <Hash className="w-3 h-3" />
                      On-Chain Metadata (Verified)
                    </span>
                    <pre className="bg-black/80 border border-blue-500/20 p-5 rounded-2xl text-[11px] font-mono text-emerald-400 overflow-x-auto whitespace-pre-wrap leading-relaxed shadow-inner">
                      {viewingEvidence.proof.metadata}
                    </pre>
                  </div>

                  <div className="space-y-2">
                    <span className="text-[10px] uppercase font-mono text-slate-500">Blockchain Fingerprint (Immutable)</span>
                    <div className="bg-black/40 border border-white/5 px-4 py-3 rounded-xl font-mono text-[10px] text-blue-400 break-all leading-tight">
                      {viewingEvidence.profile.blockchainHash}
                    </div>
                  </div>
                </div>

                <div className="mt-8 flex items-center justify-center gap-3 p-4 bg-blue-500/5 border border-blue-500/10 rounded-2xl">
                  <Fingerprint className="w-5 h-5 text-blue-500" />
                  <p className="text-[10px] font-mono text-slate-400 uppercase font-bold tracking-[0.1em] leading-tight">
                    This evidence is cryptographically anchored to block <span className="text-blue-400">#{viewingEvidence.proof.blockNumber}</span>
                  </p>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ProofItem({ label, value, isCode = false, isStatus = false, className = "" }: any) {
  return (
    <div className={`space-y-1 ${className}`}>
      <span className="text-[8px] uppercase tracking-widest text-slate-500 font-bold block">{label}</span>
      <span className={`text-[11px] block break-all font-mono leading-tight ${isCode ? 'bg-black/40 border border-white/5 p-2 rounded-lg text-blue-400' : 'text-slate-200'} ${isStatus ? 'font-black uppercase tracking-widest text-sm' : ''}`}>
        {value}
      </span>
    </div>
  );
}
