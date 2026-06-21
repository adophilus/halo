// ============================================================================
// Halo — Content Script
// ============================================================================
//
// Injected into every page. Extracts readable content on demand.
// Responds to GET_PAGE_CONTENT messages from the side panel.

import { extractPageContent } from '../lib/browser/page-extractor';

// Listen for content extraction requests from the side panel
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === 'GET_PAGE_CONTENT') {
    try {
      const content = extractPageContent();
      sendResponse({ content });
    } catch (error) {
      console.error('[Halo] Content extraction error:', error);
      sendResponse({ error: 'Failed to extract page content' });
    }
  }
  return true; // Keep message channel open for async response
});

export {};
