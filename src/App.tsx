/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useAuthState } from 'react-firebase-hooks/auth';
import { auth } from './lib/firebase';
import Dashboard from './components/Dashboard';
import Login from './components/Login';
import { Loader2 } from 'lucide-react';

export default function App() {
  const [user, loading] = useAuthState(auth);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#09090b] flex flex-col items-center justify-center gap-4">
        <Loader2 className="w-10 h-10 text-blue-500 animate-spin" />
        <p className="text-[10px] font-mono uppercase tracking-[0.4em] text-slate-500">Decrypting Node Identity...</p>
      </div>
    );
  }

  return user ? <Dashboard /> : <Login />;
}
