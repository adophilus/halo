// ============================================================================
// OpenAI-Compatible Provider (Development)
// ============================================================================
//
// Uses the Vercel AI SDK with any OpenAI-compatible API endpoint.
// For local development and testing without needing 0G tokens or wallet.
//
// Responses are NOT TEE-sealed — proof is always null.
// This is for development only. Production uses ZeroGProvider.

import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import { generateText } from 'ai';
import type { InferenceProvider, InferenceResult } from './types';
import type { OgService } from '../../types';

const API_URL = import.meta.env.VITE_OPENAI_COMPATIBLE_API_URL || '';
const API_KEY = import.meta.env.VITE_OPENAI_COMPATIBLE_API_KEY || '';
const MODEL = import.meta.env.VITE_OPENAI_COMPATIBLE_MODEL || 'glm-4.5-air';

export class OpenAICompatProvider implements InferenceProvider {
  readonly id = 'openai-compat';
  readonly displayName = `${MODEL} (Dev)`;
  readonly requiresWallet = false;
  readonly sealed = false;

  private service: OgService | null = null;
  private client: ReturnType<typeof createOpenAICompatible> | null = null;

  async init(): Promise<void> {
    if (this.client) return;

    if (!API_URL || !API_KEY) {
      throw new Error(
        'Dev mode requires VITE_OPENAI_COMPATIBLE_API_URL and VITE_OPENAI_COMPATIBLE_API_KEY in .env.local'
      );
    }

    this.client = createOpenAICompatible({
      name: 'openai-compatible',
      baseURL: API_URL,
      apiKey: API_KEY,
    });
  }

  async discoverService(): Promise<OgService> {
    if (this.service) return this.service;

    this.service = {
      provider: 'dev-mode',
      serviceType: 'chatbot',
      model: MODEL,
      teeMode: 'DEV',
    };
    return this.service;
  }

  async runInference(
    messages: { role: string; content: string }[]
  ): Promise<InferenceResult> {
    await this.init();

    const { text } = await generateText({
      model: this.client!(MODEL),
      messages: messages as any,
    });

    // No TEE proof in dev mode
    return { text, proof: null };
  }

  async isReady(): Promise<boolean> {
    return true; // Always ready in dev mode
  }

  async setup(): Promise<void> {
    // No setup needed
  }
}
