// ============================================================================
// Inference Provider Factory
// ============================================================================
//
// Picks the right provider based on environment:
// - VITE_DEV_MODE='true' → OpenAICompatProvider (z.ai, no wallet needed)
// - Otherwise → ZeroGProvider (0G Compute, TEE-sealed)

import type { InferenceProvider } from './types';
import { OpenAICompatProvider } from './openai-compat';
import { ZeroGProvider } from './zerog';

export type { InferenceProvider, InferenceResult } from './types';
export { buildSystemPrompt } from './types';

let _provider: InferenceProvider | null = null;

export function isDevMode(): boolean {
  return import.meta.env.VITE_DEV_MODE === 'true';
}

/**
 * Get the active inference provider (singleton).
 * Switches between dev (z.ai) and production (0G Compute) based on env.
 */
export function getInferenceProvider(): InferenceProvider {
  if (_provider) return _provider;

  if (isDevMode()) {
    _provider = new OpenAICompatProvider();
    console.info('[Halo] Dev mode: using OpenAI-compatible API (no TEE)');
  } else {
    _provider = new ZeroGProvider();
    console.info('[Halo] Production mode: using 0G Compute (TEE-sealed)');
  }

  return _provider;
}
