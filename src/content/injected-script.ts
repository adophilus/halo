// ============================================================================
// Halo — Injected Script (MAIN WORLD)
// ============================================================================
//
// Runs in the page's MAIN world where it has direct access to window.ethereum
// (MetaMask's injected provider). Communicates with the content script
// (ISOLATED world) via window.postMessage.
//
// This bridge is necessary because Chrome extension side panels/popups run
// on chrome-extension:// origin, which MetaMask does NOT inject into.

declare global {
  interface Window {
    ethereum?: {
      request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
      on?: (event: string, handler: (...args: unknown[]) => void) => void;
      removeListener?: (event: string, handler: (...args: unknown[]) => void) => void;
      isMetaMask?: boolean;
    };
  }
}

// Listen for wallet requests from the content script
window.addEventListener('message', async (event) => {
  if (event.source !== window) return;
  if (event.data?.type !== 'HALO_ETH_REQUEST') return;

  const { id, method, params } = event.data;

  try {
    if (!window.ethereum) {
      window.postMessage(
        { type: 'HALO_ETH_RESPONSE', id, error: 'MetaMask not found. Install MetaMask and refresh the page.' },
        '*'
      );
      return;
    }

    const result = await window.ethereum.request({ method, params });
    window.postMessage({ type: 'HALO_ETH_RESPONSE', id, result }, '*');
  } catch (error: any) {
    window.postMessage(
      {
        type: 'HALO_ETH_RESPONSE',
        id,
        error: error?.message || 'Wallet request failed',
        code: error?.code,
      },
      '*'
    );
  }
});

// Forward MetaMask events to the content script
if (window.ethereum?.on) {
  window.ethereum.on('accountsChanged', (accounts: unknown) => {
    window.postMessage({ type: 'HALO_ETH_EVENT', event: 'accountsChanged', data: accounts }, '*');
  });
  window.ethereum.on('chainChanged', (chainId: unknown) => {
    window.postMessage({ type: 'HALO_ETH_EVENT', event: 'chainChanged', data: chainId }, '*');
  });
}

// Announce readiness + whether MetaMask was detected
window.postMessage(
  { type: 'HALO_INJECTED_READY', hasMetaMask: !!window.ethereum },
  '*'
);

export {};
