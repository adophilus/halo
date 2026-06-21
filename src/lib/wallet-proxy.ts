// ============================================================================
// Halo — Wallet Proxy (EIP-1193 Provider)
// ============================================================================
//
// Chrome extension side panels run on chrome-extension:// origin, which
// MetaMask does NOT inject into. This proxy bridges that gap:
//
//   wallet-proxy.request()  ──chrome.tabs.sendMessage──▶  Content Script
//   Content Script          ──window.postMessage──▶       Injected Script
//   Injected Script         ──window.ethereum.request──▶  MetaMask
//
// Implements the EIP-1193 provider interface so it's a drop-in replacement
// for `window.ethereum` in ethers' BrowserProvider.
//
// API: https://eips.ethereum.org/EIPS/eip-1193

/**
 * Get the currently active tab (where the user is browsing).
 */
async function getActiveTabId(): Promise<number> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) {
    throw new Error('No active tab found. Open a web page to use Halo.');
  }
  return tab.id;
}

/**
 * Check whether MetaMask is injected in the active tab.
 */
export async function isMetaMaskAvailable(): Promise<boolean> {
  try {
    const tabId = await getActiveTabId();
    return new Promise<boolean>((resolve) => {
      // Send a no-op request (eth_chainId) to check availability
      chrome.tabs
        .sendMessage(tabId, {
          type: 'HALO_ETH_REQUEST',
          method: 'eth_chainId',
          params: [],
        })
        .then(() => resolve(true))
        .catch(() => resolve(false));
    });
  } catch {
    return false;
  }
}

/**
 * EIP-1193 provider that proxies wallet requests through the content script
 * to the page's injected MetaMask provider.
 */
export const walletProxy = {
  /**
   * Send an EIP-1193 request to MetaMask via the content script bridge.
   * This is the only method ethers' BrowserProvider needs.
   */
  async request({ method, params }: { method: string; params?: unknown[] }): Promise<unknown> {
    const tabId = await getActiveTabId();

    return new Promise((resolve, reject) => {
      chrome.tabs.sendMessage(
        tabId,
        {
          type: 'HALO_ETH_REQUEST',
          method,
          params: params || [],
        },
        (response: { result?: unknown; error?: string; code?: number }) => {
          // Check for Chrome runtime errors (e.g., content script not loaded)
          if (chrome.runtime.lastError) {
            reject(
              new Error(
                `Cannot reach wallet on this page. Try refreshing the page.\n${
                  chrome.runtime.lastError.message || ''
                }`
              )
            );
            return;
          }

          if (response?.error) {
            const err = new Error(response.error) as Error & { code?: number };
            err.code = response.code;
            reject(err);
            return;
          }

          resolve(response?.result);
        }
      );
    });
  },

  // Minimal event support for ethers compatibility
  on(_event: string, _handler: (...args: unknown[]) => void): void {
    // Events handled at a higher level via chrome.runtime.onMessage
  },
  removeListener(_event: string, _handler: (...args: unknown[]) => void): void {
    // No-op
  },

  isMetaMask: true,
};

/**
 * Create a wallet proxy. Matches the createWalletProxy() call pattern
 * used throughout the og/ modules.
 */
export function createWalletProxy() {
  return walletProxy;
}
