// ============================================================================
// Halo — Onboarding Component
// ============================================================================
//
// First-run experience. Connects MetaMask wallet and ensures the user
// is on the 0G Galileo testnet.

import { useState } from 'react';
import { useStore } from '../../store';
import { ensureCorrectChain, getWalletAddress } from '../../lib/og/chain';
import { getInferenceProvider, isDevMode } from '../../lib/ai';

export default function Onboarding() {
  const { setWallet, setView, setError, error, setLoading, isLoading, loadingMessage } =
    useStore();
  const [step, setStep] = useState<'intro' | 'connecting' | 'error'>('intro');

  // --- Dev Mode: skip wallet, go straight to chat ---
  async function handleDevStart() {
    setLoading(true, 'Starting in dev mode...');
    try {
      const provider = getInferenceProvider();
      await provider.init();
      const service = await provider.discoverService();
      useStore.getState().setService(service);

      // Fake wallet state for UI consistency
      setWallet({ connected: true, address: '0xDEV...MODE' });
      setLoading(false);
      setView('chat');
    } catch (err: any) {
      setError(err.message || 'Failed to start dev mode');
      setStep('error');
      setLoading(false);
    }
  }

  // --- Production Mode: connect MetaMask, switch chain, discover services ---
  async function handleConnect() {
    setStep('connecting');
    setError(null);
    setLoading(true, 'Connecting wallet...');

    try {
      // 1. Ensure MetaMask is on 0G testnet
      setLoading(true, 'Switching to 0G Galileo...');
      await ensureCorrectChain();

      // 2. Get wallet address
      setLoading(true, 'Getting account...');
      const address = await getWalletAddress();

      // 3. Update store
      setWallet({ connected: true, address });
      setStep('intro');

      // 4. Discover available AI services
      setLoading(true, 'Discovering AI services...');
      try {
        const provider = getInferenceProvider();
        await provider.init();
        const service = await provider.discoverService();
        useStore.getState().setService(service);
      } catch (svcErr) {
        console.warn('[Halo] Service discovery failed:', svcErr);
        // Non-fatal — user can retry later
      }

      setLoading(false);
      setView('chat');
    } catch (err: any) {
      console.error('[Halo] Wallet connection failed:', err);
      setError(err.message || 'Failed to connect wallet');
      setStep('error');
      setLoading(false);
    }
  }

  return (
    <div className="flex h-full flex-col items-center justify-center bg-halo-dark px-6 py-8 animate-fade-in">
      {/* Logo */}
      <div className="mb-8 flex flex-col items-center">
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-halo-primary to-halo-accent shadow-lg shadow-halo-primary/30">
          <svg viewBox="0 0 24 24" className="h-8 w-8 text-white" fill="none">
            <circle cx="12" cy="12" r="4" fill="currentColor" />
            <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5" opacity="0.4" />
          </svg>
        </div>
        <h1 className="text-2xl font-bold text-halo-text">Halo</h1>
        <p className="mt-1 text-sm text-halo-text-dim">
          Your privacy-first AI companion
        </p>
      </div>

      {/* Value Props */}
      <div className="mb-8 w-full space-y-3">
        <Feature
          icon="shield"
          title="Sealed Inference"
          desc="AI processes your data in a Trusted Execution Environment — provably private."
        />
        <Feature
          icon="lock"
          title="Encrypted Memory"
          desc="Your conversations are encrypted before storage. Only you hold the key."
        />
        <Feature
          icon="check"
          title="Verifiable Privacy"
          desc="Cryptographic proof that your data was never exposed."
        />
      </div>

      {/* Dev Mode Badge */}
      {isDevMode() && (
        <div className="mb-4 flex items-center justify-center gap-2 rounded-lg border border-amber-500/20 bg-amber-500/5 px-3 py-2">
          <span className="text-xs font-medium text-amber-400">DEV MODE</span>
          <span className="text-xs text-halo-text-muted">
            Using z.ai API directly (no wallet or 0G tokens needed)
          </span>
        </div>
      )}

      {/* Error State */}
      {step === 'error' && error && (
        <div className="mb-4 w-full rounded-lg border border-red-500/20 bg-red-500/5 p-3">
          <p className="text-sm text-red-400">{error}</p>
        </div>
      )}

      {/* Loading State */}
      {isLoading && (
        <div className="mb-4 w-full rounded-lg border border-halo-primary/20 bg-halo-primary/5 p-3">
          <div className="flex items-center gap-2">
            <div className="h-3 w-3 animate-spin rounded-full border-2 border-halo-primary border-t-transparent" />
            <span className="text-sm text-halo-text-dim">{loadingMessage}</span>
          </div>
        </div>
      )}

      {/* Connect / Start Button */}
      {isDevMode() ? (
        <button
          onClick={handleDevStart}
          disabled={isLoading}
          className="halo-btn-primary w-full flex items-center justify-center gap-2"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
            <path d="M5 3l14 9-14 9V3z" fill="currentColor" />
          </svg>
          Start (Dev Mode)
        </button>
      ) : (
        <button
          onClick={handleConnect}
          disabled={isLoading}
          className="halo-btn-primary w-full flex items-center justify-center gap-2"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14.2c-2.5 0-4.71-1.28-6-3.22.03-1.99 4-3.08 6-3.08 1.99 0 5.97 1.09 6 3.08-1.29 1.94-3.5 3.22-6 3.22z" />
          </svg>
          Connect MetaMask
        </button>
      )}

      {!isDevMode() && (
        <p className="mt-4 text-center text-xs text-halo-text-muted">
          You'll need 0G testnet tokens from{' '}
          <a
            href="https://faucet.0g.ai"
            target="_blank"
            rel="noopener noreferrer"
            className="text-halo-primary hover:underline"
          >
            faucet.0g.ai
          </a>
        </p>
      )}
    </div>
  );
}

// --- Sub-components ---

function Feature({
  icon,
  title,
  desc,
}: {
  icon: string;
  title: string;
  desc: string;
}) {
  return (
    <div className="flex items-start gap-3 rounded-lg border border-halo-border bg-halo-surface p-3">
      <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center">
        <FeatureIcon name={icon} />
      </div>
      <div>
        <p className="text-sm font-medium text-halo-text">{title}</p>
        <p className="text-xs text-halo-text-dim">{desc}</p>
      </div>
    </div>
  );
}

function FeatureIcon({ name }: { name: string }) {
  const icons: Record<string, React.ReactNode> = {
    shield: (
      <svg viewBox="0 0 24 24" className="h-5 w-5 text-halo-primary" fill="none">
        <path d="M12 2L4 6v6c0 5 3.5 9.5 8 10 4.5-.5 8-5 8-10V6l-8-4z" fill="currentColor" opacity="0.2" />
        <path d="M12 2L4 6v6c0 5 3.5 9.5 8 10 4.5-.5 8-5 8-10V6l-8-4z" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    ),
    lock: (
      <svg viewBox="0 0 24 24" className="h-5 w-5 text-halo-primary" fill="none">
        <rect x="5" y="11" width="14" height="10" rx="2" fill="currentColor" opacity="0.2" />
        <rect x="5" y="11" width="14" height="10" rx="2" stroke="currentColor" strokeWidth="1.5" />
        <path d="M8 11V8a4 4 0 018 0v3" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    ),
    check: (
      <svg viewBox="0 0 24 24" className="h-5 w-5 text-halo-primary" fill="none">
        <circle cx="12" cy="12" r="9" fill="currentColor" opacity="0.2" />
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5" />
        <path d="M8.5 12.5l2.5 2.5 4.5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  };
  return <>{icons[name]}</>;
}
