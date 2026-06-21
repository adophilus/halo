// ============================================================================
// AI Inference Provider Interface
// ============================================================================
//
// Abstraction layer for AI inference. Two implementations:
// - ZeroGProvider: uses 0G Compute SDK (TEE-sealed inference) for production
// - OpenAICompatProvider: uses any OpenAI-compatible API for development
//
// The factory in index.ts picks the right one based on VITE_DEV_MODE env var.

import type { OgService, TeeProof } from '../../types';

export interface InferenceResult {
  text: string;
  proof: TeeProof | null;
}

export interface InferenceProvider {
  /** Unique identifier for this provider */
  readonly id: string;

  /** Human-readable name for UI display */
  readonly displayName: string;

  /** Whether this provider requires a wallet connection */
  readonly requiresWallet: boolean;

  /** Whether responses are TEE-sealed (true for 0G, false for dev) */
  readonly sealed: boolean;

  /**
   * Initialize the provider (create broker, validate API key, etc.)
   */
  init(): Promise<void>;

  /**
   * Get info about the active AI service (model name, provider, etc.)
   */
  discoverService(): Promise<OgService>;

  /**
   * Run inference and return response + optional TEE proof.
   *
   * @param messages - Chat messages in OpenAI format [{role, content}]
   * @returns The AI response text + TEE verification proof (null for dev)
   */
  runInference(messages: { role: string; content: string }[]): Promise<InferenceResult>;

  /**
   * Check if the provider is ready for inference (account funded, API valid, etc.)
   */
  isReady(): Promise<boolean>;

  /**
   * One-time setup (deposit funds, acknowledge provider, etc.)
   * No-op for providers that don't need on-chain setup.
   */
  setup(): Promise<void>;
}

/**
 * Build the system prompt with Halo's personality + optional page context.
 * Shared between all providers — not inference-specific.
 */
export function buildSystemPrompt(pageContext?: {
  title: string;
  url: string;
  excerpt: string;
}): string {
  const base = `You are Halo, a privacy-first AI browsing companion. You help users understand, summarize, and interact with web content. You are concise, helpful, and intelligent. When referencing the page, be specific about what it contains.`;

  if (pageContext) {
    return `${base}\n\nThe user is currently viewing:\nTitle: ${pageContext.title}\nURL: ${pageContext.url}\nExcerpt: ${pageContext.excerpt}\n\nUse this context to give relevant answers. If the user asks about "this page" or "this article", refer to the content above.`;
  }

  return base;
}
