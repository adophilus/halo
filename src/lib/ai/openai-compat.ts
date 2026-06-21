// ============================================================================
// OpenAI-Compatible Provider (Development)
// ============================================================================
//
// Uses any OpenAI-compatible API endpoint (z.ai, OpenAI, Together, etc.)
// for local development and testing without needing 0G tokens or wallet.
//
// Responses are NOT TEE-sealed — proof is always null.
// This is for development only. Production uses ZeroGProvider.

import type { InferenceProvider, InferenceResult } from './types';
import type { OgService } from '../../types';

const API_URL = import.meta.env.VITE_ZAI_API_URL || '';
const API_KEY = import.meta.env.VITE_ZAI_API_KEY || '';
const MODEL = import.meta.env.VITE_ZAI_MODEL || 'glm-4.5-air';

export class OpenAICompatProvider implements InferenceProvider {
  readonly id = 'openai-compat';
  readonly displayName = `${MODEL} (Dev)`;
  readonly requiresWallet = false;
  readonly sealed = false;

  private service: OgService | null = null;

  async init(): Promise<void> {
    if (!API_URL || !API_KEY) {
      throw new Error(
        'Dev mode requires VITE_ZAI_API_URL and VITE_ZAI_API_KEY in .env.local'
      );
    }
  }

  async discoverService(): Promise<OgService> {
    if (this.service) return this.service;

    this.service = {
      provider: 'dev-mode-zai',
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

    const response = await fetch(`${API_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${API_KEY}`,
      },
      body: JSON.stringify({ messages, model: MODEL }),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`API error (${response.status}): ${errText}`);
    }

    const data = await response.json();
    const text = data.choices?.[0]?.message?.content || '';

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
