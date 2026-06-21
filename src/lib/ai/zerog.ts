// ============================================================================
// 0G Compute Provider (Production)
// ============================================================================
//
// Uses the 0G Compute SDK for TEE-sealed AI inference.
// This is the production provider — used for the hackathon demo.
//
// Delegates to the existing lib/og/compute.ts functions.

import type { InferenceProvider, InferenceResult } from './types';
import type { OgService } from '../../types';

import {
  initCompute,
  discoverService,
  runInference,
  setupComputeAccount,
  isProviderAcknowledged,
} from '../og/compute';

export class ZeroGProvider implements InferenceProvider {
  readonly id = '0g-compute';
  readonly displayName = '0G Compute (TEE)';
  readonly requiresWallet = true;
  readonly sealed = true;

  async init(): Promise<void> {
    await initCompute();
  }

  async discoverService(): Promise<OgService> {
    return discoverService();
  }

  async runInference(
    messages: { role: string; content: string }[]
  ): Promise<InferenceResult> {
    return runInference(messages);
  }

  async isReady(): Promise<boolean> {
    return isProviderAcknowledged();
  }

  async setup(): Promise<void> {
    await setupComputeAccount();
  }
}
