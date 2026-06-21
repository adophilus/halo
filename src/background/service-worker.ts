// ============================================================================
// Halo — Background Service Worker
// ============================================================================
//
// Minimal service worker — handles extension lifecycle and side panel.
// All 0G SDK calls happen in the side panel context (which has window.ethereum).
// The service worker coordinates between the side panel and content scripts.

// Open side panel when toolbar icon is clicked
chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch((error) => console.error('[Halo] Side panel error:', error));

// Log installation
chrome.runtime.onInstalled.addListener((details) => {
  console.log('[Halo] Extension installed:', details.reason);
});

// Forward messages between side panel and content scripts when needed
chrome.runtime.onMessage.addListener((message, _sender, _sendResponse) => {
  // If the side panel needs page content from a specific tab,
  // it can use chrome.tabs.sendMessage directly.
  // This listener is for any background-level coordination.
  console.log('[Halo] Background message:', message.type);
  return false;
});

export {};
