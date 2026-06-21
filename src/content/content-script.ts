// ============================================================================
// Halo — Content Script (ISOLATED WORLD)
// ============================================================================
//
// Injected into every page. Serves two roles:
// 1. Extracts readable page content on demand
// 2. Relays wallet (MetaMask) requests between the side panel and the
//    injected MAIN-world script that has access to window.ethereum
//
// Message routing:
//   Side Panel ──chrome.tabs.sendMessage──▶ Content Script
//   Content Script ──window.postMessage──▶ Injected Script (MAIN world)
//   Injected Script ──window.postMessage──▶ Content Script
//   Content Script ──chrome.runtime.sendMessage──▶ Side Panel

import { extractPageContent } from '../lib/browser/page-extractor';

// Track pending wallet requests by ID (for async response matching)
const pendingWalletRequests = new Map<
  string,
  (response: { result?: unknown; error?: string; code?: number }) => void
>();

// Listen for messages from the injected script (MAIN world)
window.addEventListener('message', (event) => {
  if (event.source !== window) return;

  // Wallet response to a forwarded request
  if (event.data?.type === 'HALO_ETH_RESPONSE') {
    const { id, result, error } = event.data;
    const resolver = pendingWalletRequests.get(id);
    if (resolver) {
      resolver({ result, error });
      pendingWalletRequests.delete(id);
    }
    return;
  }

  // Injected script announcing readiness
  if (event.data?.type === 'HALO_INJECTED_READY') {
    chrome.runtime.sendMessage({
      type: 'HALO_WALLET_STATUS',
      hasMetaMask: event.data.hasMetaMask,
    }).catch(() => {}); // Ignore errors if side panel isn't open
  }

  // MetaMask account/chain change events
  if (event.data?.type === 'HALO_ETH_EVENT') {
    chrome.runtime.sendMessage({
      type: 'HALO_WALLET_EVENT',
      event: event.data.event,
      data: event.data.data,
    }).catch(() => {});
  }
});

// Listen for messages from the side panel (via chrome.tabs.sendMessage)
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  // Page content extraction request
  if (message.type === 'GET_PAGE_CONTENT') {
    try {
      const content = extractPageContent();
      sendResponse({ content });
    } catch (error) {
      console.error('[Halo] Content extraction error:', error);
      sendResponse({ error: 'Failed to extract page content' });
    }
    return true;
  }

  // Wallet request — forward to injected script (MAIN world)
  if (message.type === 'HALO_ETH_REQUEST') {
    const { method, params } = message;
    const id = crypto.randomUUID();

    // Register resolver for async response
    pendingWalletRequests.set(id, (response) => {
      sendResponse(response);
    });

    // Forward to MAIN world
    window.postMessage({ type: 'HALO_ETH_REQUEST', id, method, params }, '*');

    // Timeout after 60s (MetaMask popups can take a while)
    setTimeout(() => {
      if (pendingWalletRequests.has(id)) {
        pendingWalletRequests.delete(id);
        sendResponse({ error: 'Wallet request timed out (60s)' });
      }
    }, 60_000);

    return true; // Keep channel open for async sendResponse
  }

  return false;
});

export {};
