import React, { useState } from 'react';
import axios from 'axios';
import { db, auth } from '../lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { X, ShieldAlert, BadgeInfo, FileText, Upload, User, Users, FileBarChart, Loader2, Search, Zap, ListChecks, Instagram, Facebook, Twitter, Youtube, Linkedin, Globe, Music, Lock } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI, Type } from "@google/genai";

interface ProfileFormProps {
  onClose: () => void;
  onSuccess: () => void;
}

const PLATFORMS = [
  { id: 'x', label: 'X (Twitter)', icon: Twitter, color: 'text-white' },
  { id: 'instagram', label: 'Instagram', icon: Instagram, color: 'text-pink-500' },
  { id: 'facebook', label: 'Facebook', icon: Facebook, color: 'text-blue-500' },
  { id: 'tiktok', label: 'TikTok', icon: Music, color: 'text-cyan-400' },
  { id: 'linkedin', label: 'LinkedIn', icon: Linkedin, color: 'text-blue-600' },
  { id: 'youtube', label: 'YouTube', icon: Youtube, color: 'text-red-500' },
  { id: 'other', label: 'Other', icon: Globe, color: 'text-slate-400' }
];

export default function ProfileForm({ onClose, onSuccess }: ProfileFormProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<'AUTO' | 'MANUAL'>('AUTO');
  const [file, setFile] = useState<File | null>(null);
  const [formData, setFormData] = useState({
    username: '',
    followers: '',
    following: '',
    posts: '',
    bio: '',
    platform: 'x'
  });

  const saveToLedger = async (profileData: any) => {
    try {
      const user = auth.currentUser;
      if (!user) throw new Error('Unauthenticated user.');
      
      if (!user.emailVerified) {
        throw new Error('OPERATIVE_CREDENTIALS_INVALID: Your forensic credentials are not verified. Please verify your email.');
      }

      const profilesRef = collection(db, 'profiles');
      await addDoc(profilesRef, {
        ...profileData,
        ownerId: user.uid,
        timestamp: serverTimestamp()
      });
    } catch (err: any) {
      console.error('Firestore save error:', err);
      if (err.code === 'permission-denied') {
        throw new Error('LEDGER_ACCESS_DENIED: Your security clearance is insufficient for this operation.');
      }
      throw err;
    }
  };

  const runAutoScan = async () => {
    if (!formData.username) {
      setError('Target ID is required for scanning.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      if (!process.env.GEMINI_API_KEY) {
        throw new Error('RECON_OFFLINE: GEMINI_API_KEY is not configured in the environment.');
      }

      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

      // Step 1: Try Direct API Verification
      let directData = null;
      try {
        const verifyRes = await axios.get(`/api/verify/${formData.platform}/${formData.username}`);
        if (verifyRes.data.success) {
          directData = verifyRes.data.data;
          console.log("Direct API Data found:", directData);
        }
      } catch (e) {
        console.warn("Direct verification bypass:", e);
      }

      const selectedPlatform = PLATFORMS.find(p => p.id === formData.platform)?.label || 'Social Media';
      
      const prompt = directData 
        ? `EXTERNAL DATA DETECTED: We have SECURED direct API data for the identity "${formData.username}" via the Meta Graph Node:
           - Platform ID: ${directData.id}
           - Source Username: ${directData.platform_username || formData.username}
           - Live Record Count: ${directData.posts} Posts
           - System Tag: ${directData.source}

           TASK: Perform a "Relational Drift" analysis. Compare this official Meta record with any other publicly available data found via search for "${formData.username}" on "${selectedPlatform}". 
           
           Required JSON Output:
           - perceived_followers (number)
           - perceived_following (number)
           - perceived_posts (number)
           - perceived_bio (string, incorporate the Direct API findings)
           - prediction ("REAL" or "FAKE") - If API source is "META_GRAPH_DIRECT", this is a strong indicator of legitimacy.
           - confidence (0.9 to 1.0)
           - reasoning (Explicitly mention the Meta API verification success)`
        : `Use Google Search to find and analyze the ACTUAL, CURRENT social media profile for the ID: "${formData.username}" on the platform: "${selectedPlatform}". 
           Verify the real followers count, following count, number of posts, and the current bio/description from the live web.
           Return a JSON object with:
           - perceived_followers (number)
           - perceived_following (number)
           - perceived_posts (number)
           - perceived_bio (string)
           - prediction ("REAL" or "FAKE")
           - confidence (0.1 to 1.0)
           - reasoning (Summarize web discovery findings)`;

      const response = await ai.models.generateContent({
        model: "gemini-3.1-pro-preview", // Upgrading to Pro for better Grounding/Search usage
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              perceived_followers: { type: Type.NUMBER },
              perceived_following: { type: Type.NUMBER },
              perceived_posts: { type: Type.NUMBER },
              perceived_bio: { type: Type.STRING },
              prediction: { type: Type.STRING, enum: ["REAL", "FAKE"] },
              confidence: { type: Type.NUMBER },
              reasoning: { type: Type.STRING }
            },
            required: ["perceived_followers", "perceived_following", "perceived_posts", "perceived_bio", "prediction", "confidence"]
          },
          tools: [
            { googleSearch: {} }
          ],
          toolConfig: { 
            includeServerSideToolInvocations: true 
          }
        }
      });

      if (!response.text) {
        throw new Error('RECON_EMPTY: Model returned no cryptographic evidence.');
      }

      const aiResult = JSON.parse(response.text);
      
      // Submit to backend with AI-enriched data to get blockchain hash
      const submitData = new FormData();
      submitData.append('username', formData.username);
      submitData.append('platform', formData.platform);
      submitData.append('followers', aiResult.perceived_followers.toString());
      submitData.append('following', aiResult.perceived_following.toString());
      submitData.append('posts', aiResult.perceived_posts.toString());
      submitData.append('bio', aiResult.perceived_bio);
      submitData.append('prediction', aiResult.prediction);
      submitData.append('confidence', aiResult.confidence.toString());
      if (file) submitData.append('profileImage', file);

      const res = await axios.post('/api/analyze', submitData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      const processedProfile = res.data.data;
      
      // Store in Firestore for real-time ledger
      await saveToLedger(processedProfile);
      
      onSuccess();
    } catch (err: any) {
      console.error('Deep Recon Error:', err);
      let errorMessage = 'AI Signal Interrupted. Try manual entry.';
      
      if (err.message?.includes('GEMINI_API_KEY')) {
        errorMessage = 'AI Node Offline: Missing API Key Configuration.';
      } else if (err.response?.status === 500) {
        errorMessage = 'Forensic Backend Error. Registry connection failed.';
      } else if (err.message?.includes('JSON')) {
        errorMessage = 'Neural Signal Corruption: Failed to parse AI payload.';
      }
      
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'AUTO') {
      await runAutoScan();
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const submitData = new FormData();
      Object.entries(formData).forEach(([key, value]) => {
        submitData.append(key, value as string);
      });
      if (file) {
        submitData.append('profileImage', file);
      }

      const res = await axios.post('/api/analyze', submitData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      await saveToLedger(res.data.data);
      onSuccess();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Analysis failed. System error.');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  return (
    <div className="p-8 relative bg-[#14141a]">
      <button 
        onClick={onClose}
        className="absolute top-6 right-6 p-2 text-slate-500 hover:text-white transition-all rounded-full hover:bg-white/5"
      >
        <X className="w-5 h-5" />
      </button>

      <div className="mb-8">
        <h2 className="text-xl font-semibold tracking-tight text-white uppercase flex items-center gap-2">
          <Zap className="w-5 h-5 text-blue-500" />
          AI Profile Analysis
        </h2>
        <div className="flex gap-4 mt-4 p-1 bg-black/40 rounded-lg border border-white/5 w-fit">
          <button 
            onClick={() => setMode('AUTO')}
            className={`px-4 py-2 text-[10px] font-bold uppercase tracking-widest rounded-md transition-all flex items-center gap-2 ${mode === 'AUTO' ? 'bg-blue-600 text-white' : 'text-slate-500 hover:text-white'}`}
          >
            <Zap className="w-3 h-3" />
            Automatic AI Fetch
          </button>
          <button 
            onClick={() => setMode('MANUAL')}
            className={`px-4 py-2 text-[10px] font-bold uppercase tracking-widest rounded-md transition-all flex items-center gap-2 ${mode === 'MANUAL' ? 'bg-blue-600 text-white' : 'text-slate-500 hover:text-white'}`}
          >
            <ListChecks className="w-3 h-3" />
            Manual Data Entry
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-[10px] text-slate-500 uppercase tracking-widest block font-bold">Investigation Target Platform</label>
            <span className="text-[9px] font-mono text-blue-500/60 uppercase">Selection Required</span>
          </div>
          <div className="grid grid-cols-4 sm:flex sm:flex-wrap gap-2">
            {PLATFORMS.map((p) => {
              const Icon = p.icon;
              const isActive = formData.platform === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setFormData({ ...formData, platform: p.id })}
                  className={`flex-1 flex flex-col items-center justify-center p-2.5 rounded-xl border transition-all duration-300 gap-1.5 min-w-[70px] ${
                    isActive 
                      ? 'bg-blue-600/10 border-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.1)] ring-1 ring-blue-500/20' 
                      : 'bg-white/5 border-white/5 hover:border-white/10 grayscale opacity-60 hover:grayscale-0 hover:opacity-100'
                  }`}
                  title={p.label}
                >
                  <Icon className={`w-4 h-4 transition-colors ${isActive ? p.color : 'text-slate-400'}`} />
                  <span className={`text-[8px] uppercase tracking-tighter truncate w-full text-center transition-colors ${isActive ? 'text-white font-black' : 'text-slate-600'}`}>
                    {p.id}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {mode === 'AUTO' ? (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
            <div className="relative group">
              <div className="absolute left-4 top-1/2 -translate-y-1/2 flex items-center gap-2 pointer-events-none">
                {(() => {
                  const p = PLATFORMS.find(p => p.id === formData.platform) || PLATFORMS[6];
                  const Icon = p.icon;
                  return <Icon className={`w-4 h-4 ${p.color}`} />;
                })()}
                <div className="w-[1px] h-3 bg-white/10" />
              </div>
              <InputGroup 
                label="Target Profile Identity" 
                name="username" 
                placeholder="Enter username, ID, or profile URL..." 
                value={formData.username}
                onChange={handleChange}
                required
                className="pl-14"
              />
            </div>
            <div className="p-4 bg-blue-950/10 border border-blue-500/20 rounded-xl">
              <p className="text-[10px] text-blue-400 uppercase font-bold tracking-widest mb-1 flex items-center gap-2">
                <Search className="w-3 h-3" />
                Gemini Reconnaissance Engine
              </p>
              <p className="text-[11px] text-slate-400 leading-tight">
                Our model will analyze pattern signatures, metadata reputation, and social graphs to estimate authenticity metrics.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
            <div className="relative group">
              <div className="absolute left-4 top-1/2 -translate-y-1/2 flex items-center gap-2 pointer-events-none">
                {(() => {
                  const p = PLATFORMS.find(p => p.id === formData.platform) || PLATFORMS[6];
                  const Icon = p.icon;
                  return <Icon className={`w-4 h-4 ${p.color}`} />;
                })()}
                <div className="w-[1px] h-3 bg-white/10" />
              </div>
              <InputGroup 
                label="Target Identity Username" 
                name="username" 
                placeholder="@investigation_target" 
                value={formData.username}
                onChange={handleChange}
                required
                className="pl-14"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <InputGroup 
                label="Follower Count" 
                name="followers" 
                type="number" 
                placeholder="0" 
                value={formData.followers}
                onChange={handleChange}
                required
              />
              <InputGroup 
                label="Following Count" 
                name="following" 
                type="number" 
                placeholder="0" 
                value={formData.following}
                onChange={handleChange}
                required
              />
            </div>

            <InputGroup 
              label="Public Posts Count" 
              name="posts" 
              type="number" 
              placeholder="0" 
              value={formData.posts}
              onChange={handleChange}
              required
            />

            <div className="space-y-1.5">
              <label className="text-[10px] text-slate-500 uppercase tracking-widest block font-medium">
                Profile Evidence / Bio Snippet
              </label>
              <textarea 
                name="bio"
                rows={3}
                placeholder="PASTE PROFILE BIO DATA HERE..."
                className="w-full bg-black/40 border border-white/10 rounded-lg p-3 text-sm text-slate-200 focus:outline-none focus:border-blue-500/50 placeholder:opacity-20 font-mono"
                value={formData.bio}
                onChange={handleChange}
              />
            </div>

            <div 
              onClick={() => document.getElementById('profileImageInput')?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                  setFile(e.dataTransfer.files[0]);
                }
              }}
              className={`border border-dashed p-6 rounded-xl flex flex-col items-center justify-center gap-2 bg-black/20 hover:bg-black/30 transition-colors cursor-pointer group ${file ? 'border-blue-500/50 bg-blue-500/5' : 'border-white/10'}`}
            >
              <input 
                id="profileImageInput"
                type="file"
                className="hidden"
                accept="image/*"
                onChange={handleFileChange}
              />
              <Upload className={`w-6 h-6 ${file ? 'text-blue-500' : 'text-slate-500 group-hover:text-blue-500'} transition-colors`} />
              <div className="text-center">
                <p className={`text-[10px] uppercase tracking-widest font-bold ${file ? 'text-blue-400' : 'text-slate-400'}`}>
                  {file ? file.name : 'Upload Identity Snapshot'}
                </p>
                <p className="text-[9px] text-slate-600 uppercase">
                  {file ? `${(file.size / 1024 / 1024).toFixed(2)} MB` : 'JPEG, PNG only (Max 5MB)'}
                </p>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="p-3 bg-red-950/20 border border-red-500/20 text-red-400 flex items-center gap-3 rounded-lg">
            <ShieldAlert className="w-4 h-4 flex-shrink-0" />
            <p className="text-[10px] font-mono uppercase font-bold tracking-tighter">{error}</p>
          </div>
        )}

        <button 
          disabled={loading}
          type="submit"
          className="w-full bg-blue-600 text-white py-3.5 rounded-xl font-bold uppercase tracking-[0.2em] flex items-center justify-center gap-3 hover:bg-blue-500 disabled:opacity-50 transition-all shadow-lg shadow-blue-900/40 text-xs"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              {mode === 'AUTO' ? 'RUNNING DEEP RECON...' : 'RUNNING NEURAL SCAN...'}
            </>
          ) : (
            <>
              {mode === 'AUTO' ? 'START AUTOMATIC SCAN' : 'INITIALIZE FORENSIC SCAN'}
              <Lock className="w-4 h-4" />
            </>
          )}
        </button>
      </form>

      <div className="mt-8 p-4 bg-blue-950/10 border border-blue-500/20 rounded-xl flex gap-3 items-start">
        <BadgeInfo className="w-4 h-4 text-blue-400 flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-[10px] text-blue-400 uppercase font-bold tracking-widest mb-1">Investigation Notice</p>
          <p className="text-[11px] text-slate-400 leading-tight">Submitted metadata will be cryptographically hashed and pinned to the Ethereum ledger for immutable evidentiary support.</p>
        </div>
      </div>
    </div>
  );
}

function InputGroup({ label, ...props }: any) {
  return (
    <div className="space-y-1.5">
      <label className="text-[10px] text-slate-500 uppercase tracking-widest block font-medium">
        {label}
      </label>
      <input 
        {...props}
        className="w-full bg-black/40 border border-white/10 rounded-lg px-4 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-blue-500/50 placeholder:opacity-20 transition-all"
      />
    </div>
  );
}
