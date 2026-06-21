// ============================================================================
// 0G Compute — TEE-Sealed AI Inference
// ============================================================================
//
// This module wraps the 0G Compute SDK for browser usage.
// AI inference runs inside a Trusted Execution Environment (TEE) —
// the model processes data but the server operator cannot see it.
// Responses are signed by the TEE's private key and verified client-side.
//
// SDK: @0gfoundation/0g-compute-ts-sdk
// Docs: https://docs.0g.ai/developer-hub/building-on-0g/compute-network/inference

import { BrowserProvider, formatEther } from 'ethers';
import { createZGComputeNetworkBroker } from '@0gfoundation/0g-compute-ts-sdk';
import { createWalletProxy } from '../wallet-proxy';
import type { OgService, TeeProof } from '../../types';

// The broker is our gateway to 0G Compute
let broker: any = null;
let activeService: OgService | null = null;

// Minimum funds needed:
// - 1 0G for provider sub-account creation (contract-enforced MIN_TRANSFER_AMOUNT)
// - ~0.1 0G for gas across deposit + transfer + acknowledge transactions
const MIN_BALANCE_0G = 1.1;

/**
 * Initialize the 0G Compute broker using the browser wallet (MetaMask).
 * Must be called before any inference operation.
 *
 * Wallet access goes through the content-script bridge since the side panel
 * runs on chrome-extension:// origin (MetaMask doesn't inject there).
 */
export async function initCompute(): Promise<void> {
  if (broker) return;

  const wallet = createWalletProxy();
  const provider = new BrowserProvider(wallet);
  const signer = await provider.getSigner();
  broker = await createZGComputeNetworkBroker(signer);
}

/**
 * Get the wallet's 0G token balance (in whole tokens, e.g. 0.5).
 */
export async function getWalletBalance(): Promise<number> {
  const wallet = createWalletProxy();
  const provider = new BrowserProvider(wallet);
  const signer = await provider.getSigner();
  const address = await signer.getAddress();
  const balance = await provider.getBalance(address);
  return parseFloat(formatEther(balance));
}

/**
 * Set up the 0G Compute account for first use.
 *
 * This is a one-time on-chain operation:
 * 1. Deposit 0G tokens from wallet into the compute ledger
 * 2. Acknowledge the provider's TEE signer (creates sub-account with 1 0G)
 *
 * Requires wallet balance >= 1.1 0G (1 0G for sub-account + gas).
 *
 * @throws Error if balance is insufficient or on-chain tx fails.
 */
export async function setupComputeAccount(): Promise<void> {
  await initCompute();
  const svc = await getActiveService();

  // Check if already set up
  try {
    const alreadyDone = await broker.inference.acknowledged(svc.provider);
    if (alreadyDone) return;
  } catch {
    // Ignore — will attempt setup below
  }

  // Check wallet balance
  const balance = await getWalletBalance();
  if (balance < MIN_BALANCE_0G) {
    throw new Error(
      `Insufficient balance: ${balance.toFixed(4)} 0G. ` +
        `You need at least ${MIN_BALANCE_0G} 0G for AI inference ` +
        `(1 0G sub-account + gas). Get tokens from faucet.0g.ai`
    );
  }

  // Step 1: Deposit to ledger
  // Keep a small reserve for gas, deposit the rest
  const gasReserve = 0.05;
  const depositAmount = balance - gasReserve;
  await broker.ledger.depositFund(depositAmount);

  // Step 2: Acknowledge provider + create sub-account
  // This transfers 1 0G from ledger to provider sub-account (contract minimum)
  await broker.inference.acknowledgeProviderSigner(svc.provider);
}

/**
 * Ensure the compute account is set up before running inference.
 * If not, calls setupComputeAccount() (one-time on-chain setup).
 */
async function ensureComputeReady(): Promise<void> {
  await initCompute();
  const svc = await getActiveService();

  try {
    const isAck = await broker.inference.acknowledged(svc.provider);
    if (isAck) return;
  } catch {
    // Account check failed — try setup
  }

  await setupComputeAccount();
}

/**
 * Discover available chatbot services on 0G Compute.
 * Caches the first suitable service for subsequent requests.
 */
export async function discoverService(): Promise<OgService> {
  await initCompute();

  const services = await broker.inference.listService();
  const chatbots = services.filter((s: any) => s.serviceType === 'chatbot');

  if (chatbots.length === 0) {
    throw new Error('No chatbot services available on 0G Compute');
  }

  // Pick the first available chatbot service
  const svc = chatbots[0];
  activeService = {
    provider: svc.provider || svc.address,
    serviceType: svc.serviceType,
    model: svc.model,
    teeMode: svc.teeMode || 'TeeTLS',
  };

  return activeService;
}

/**
 * Get the cached active service, or discover one if not set.
 */
export async function getActiveService(): Promise<OgService> {
  if (activeService) return activeService;
  return discoverService();
}

/**
 * Run AI inference through 0G Compute (TEE-sealed).
 *
 * This is the core of Halo's privacy promise:
 * 1. The prompt (including page content) is sent to a TEE
 * 2. The TEE processes it — the server operator cannot see the data
 * 3. The response is signed by the TEE's private key
 * 4. We verify the signature client-side (processResponse)
 *
 * @param messages - Chat messages (OpenAI-compatible format)
 * @returns The AI response text + TEE verification proof
 */
export async function runInference(
  messages: { role: string; content: string }[]
): Promise<{ text: string; proof: TeeProof | null }> {
  await initCompute();
  const svc = await getActiveService();

  // Ensure compute account is funded and provider is acknowledged
  await ensureComputeReady();

  // Step 1: Get provider metadata (endpoint URL + model name)
  const { endpoint, model } = await broker.inference.getServiceMetadata(
    svc.provider
  );

  // Step 2: Generate wallet-signed auth headers
  const headers = await broker.inference.getRequestHeaders(svc.provider);

  // Step 3: Make inference request (OpenAI-compatible API)
  const response = await fetch(`${endpoint}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
    body: JSON.stringify({ messages, model }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Inference failed (${response.status}): ${errText}`);
  }

  const data = await response.json();
  const text = data.choices?.[0]?.message?.content || '';

  // Step 4: Verify TEE signature (proves response came from sealed inference)
  const chatId =
    response.headers.get('ZG-Res-Key') ||
    response.headers.get('zg-res-key') ||
    data.id;

  let proof: TeeProof | null = null;

  if (chatId) {
    try {
      const isValid = await broker.inference.processResponse(
        svc.provider,
        chatId
      );
      proof = {
        verified: isValid !== false && isValid !== null,
        providerAddress: svc.provider,
        chatId,
        timestamp: Date.now(),
        mode: svc.teeMode,
      };
    } catch (verifyErr) {
      // Verification failed but we still have the response
      console.warn('TEE verification error:', verifyErr);
      proof = {
        verified: false,
        providerAddress: svc.provider,
        chatId,
        timestamp: Date.now(),
        mode: svc.teeMode,
      };
    }
  }

  return { text, proof };
}

/**
 * Check if the provider has been acknowledged (account is set up).
 */
export async function isProviderAcknowledged(): Promise<boolean> {
  await initCompute();
  const svc = await getActiveService();
  try {
    return await broker.inference.acknowledged(svc.provider);
  } catch {
    return false;
  }
}

/**
 * Build the system prompt that gives Halo its personality and instructions.
 * Includes page context for page-aware responses.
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
