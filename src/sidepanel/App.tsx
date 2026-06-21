// ============================================================================
// Halo — Main App Component
// ============================================================================

import { useEffect } from 'react';
import { useStore } from '../store';
import { isDevMode } from '../lib/ai';
import Onboarding from './components/Onboarding';
import ChatView from './components/ChatView';
import PrivacyPanel from './components/PrivacyPanel';

export default function App() {
  const { view, wallet, setView } = useStore();

  // If wallet disconnects, return to onboarding
  useEffect(() => {
    if (!wallet.connected && view !== 'onboarding') {
      setView('onboarding');
    }
  }, [wallet.connected, view, setView]);

  // Don't render main views until wallet is connected
  if (!wallet.connected || view === 'onboarding') {
    return <Onboarding />;
  }

  return (
    <div className="flex h-full flex-col bg-halo-dark">
      {/* Top Navigation */}
      <nav className="flex items-center justify-between border-b border-halo-border px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-halo-primary to-halo-accent">
            <svg viewBox="0 0 24 24" className="h-4 w-4 text-white" fill="none">
              <circle cx="12" cy="12" r="4" fill="currentColor" />
              <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5" opacity="0.4" />
            </svg>
          </div>
          <span className="font-semibold text-halo-text">Halo</span>
          {isDevMode() ? (
            <span className="privacy-badge bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" />
              DEV
            </span>
          ) : (
            <span className="privacy-badge privacy-badge-sealed">
              <span className="h-1.5 w-1.5 rounded-full bg-green-400 animate-pulse" />
              Sealed
            </span>
          )}
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => setView('chat')}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
              view === 'chat'
                ? 'bg-halo-card text-halo-text'
                : 'text-halo-text-dim hover:text-halo-text'
            }`}
          >
            Chat
          </button>
          <button
            onClick={() => setView('privacy')}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
              view === 'privacy'
                ? 'bg-halo-card text-halo-text'
                : 'text-halo-text-dim hover:text-halo-text'
            }`}
          >
            Privacy
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 overflow-hidden">
        {view === 'chat' && <ChatView />}
        {view === 'privacy' && <PrivacyPanel />}
      </main>

      {/* Footer — wallet address */}
      <footer className="border-t border-halo-border px-4 py-2">
        <div className="flex items-center justify-between">
          <span className="font-mono text-xs text-halo-text-muted">
            {wallet.address
              ? `${wallet.address.slice(0, 6)}...${wallet.address.slice(-4)}`
              : ''}
          </span>
          <span className="text-xs text-halo-text-muted">0G Galileo</span>
        </div>
      </footer>
    </div>
  );
}
