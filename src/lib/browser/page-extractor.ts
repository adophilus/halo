// ============================================================================
// Page Content Extractor
// ============================================================================
//
// Extracts clean, readable content from web pages.
// Uses the browser's DOM + a simplified Readability-like approach
// to get article text without boilerplate (nav, ads, footers).

import type { PageContent } from '../../types';

/**
 * Extract readable content from the current page.
 * Runs in the content script context.
 */
export function extractPageContent(): PageContent {
  // Get page metadata
  const title = document.title || 'Untitled';
  const url = window.location.href;
  const byline = getMetaContent('author') || getMetaContent('article:author');
  const siteName =
    getMetaContent('og:site_name') ||
    new URL(url).hostname.replace('www.', '');
  const description =
    getMetaContent('description') || getMetaContent('og:description') || '';

  // Extract main content
  const text = extractMainText();

  // Build excerpt (first ~500 chars of meaningful text)
  const excerpt = text.slice(0, 500).trim() + (text.length > 500 ? '...' : '');

  return {
    url,
    title,
    text,
    excerpt,
    byline,
    length: text.length,
    siteName,
  };
}

/**
 * Get meta tag content by name or property.
 */
function getMetaContent(name: string): string | null {
  const meta =
    document.querySelector(`meta[name="${name}"]`) ||
    document.querySelector(`meta[property="${name}"]`);
  return meta?.getAttribute('content') || null;
}

/**
 * Extract the main readable text from the page.
 * Strategy:
 * 1. Try <article> tag
 * 2. Try common content selectors
 * 3. Fall back to <main> or <body>
 */
function extractMainText(): string {
  // Try article tag first
  const article = document.querySelector('article');
  if (article && article.textContent && article.textContent.trim().length > 200) {
    return cleanText(article.textContent);
  }

  // Try common content containers
  const contentSelectors = [
    '[role="main"]',
    'main',
    '#content',
    '#main-content',
    '.post-content',
    '.article-content',
    '.entry-content',
    '.content',
  ];

  for (const selector of contentSelectors) {
    const el = document.querySelector(selector);
    if (el && el.textContent && el.textContent.trim().length > 200) {
      return cleanText(el.textContent);
    }
  }

  // Fall back to body, stripping non-content elements
  const body = document.body.cloneNode(true) as HTMLElement;

  // Remove non-content elements
  body
    .querySelectorAll(
      'script, style, nav, header, footer, aside, iframe, noscript, .ad, .ads, .advertisement, .sidebar, .comments, .related-posts, .share-buttons, .newsletter, .popup, .modal'
    )
    .forEach((el) => el.remove());

  return cleanText(body.textContent || '');
}

/**
 * Clean extracted text: normalize whitespace, remove excessive blank lines.
 */
function cleanText(text: string): string {
  return text
    .replace(/\s+/g, ' ') // Collapse whitespace
    .replace(/\n{3,}/g, '\n\n') // Max 2 consecutive newlines
    .trim();
}
