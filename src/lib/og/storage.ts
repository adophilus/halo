// ============================================================================
// 0G Storage — Encrypted Memory Persistence
// ============================================================================
//
// This module wraps the 0G Storage SDK for browser usage.
// All data is client-side encrypted (AES-256) BEFORE upload —
// the 0G network never sees plaintext. The user holds the encryption key.
//
// SDK: @0gfoundation/0g-storage-ts-sdk
// Docs: https://docs.0g.ai/developer-hub/building-on-0g/storage/sdk

import { BrowserProvider } from 'ethers';
import { Indexer, MemData } from '@0gfoundation/0g-storage-ts-sdk';
import { OG_CONFIG } from './chain';
import { createWalletProxy } from '../wallet-proxy';
import { getEncryptionKey, generateAndStoreKey } from '../crypto/encryption';

let indexer: Indexer | null = null;
let signer: any = null;

/**
 * Initialize the 0G Storage indexer and wallet signer.
 * Uses the content-script bridge for MetaMask access.
 */
export async function initStorage(): Promise<void> {
  if (indexer && signer) return;

  const wallet = createWalletProxy();
  const provider = new BrowserProvider(wallet);
  signer = await provider.getSigner();
  indexer = new Indexer(OG_CONFIG.indexerUrl);
}

/**
 * Upload encrypted data to 0G Storage.
 *
 * Data flow:
 * 1. Serialize memory → Uint8Array
 * 2. Ensure encryption key exists (AES-256, stored in chrome.storage)
 * 3. Upload via ZgBlob with encryption option
 * 4. Return root hash for later retrieval
 *
 * @param data - The data to encrypt and upload
 * @returns The root hash (content-addressed identifier)
 */
export async function uploadEncryptedMemory(
  data: Uint8Array
): Promise<string> {
  await initStorage();

  // Ensure we have an encryption key
  const key = await getOrCreateKey();

  // Wrap data as MemData (in-memory upload, browser-compatible)
  const memData = new MemData(data);

  // Compute merkle tree (required before upload)
  const [_tree, treeErr] = await memData.merkleTree();
  if (treeErr !== null) {
    throw new Error(`Merkle tree error: ${treeErr}`);
  }

  // Upload with AES-256 client-side encryption
  const [tx, uploadErr] = await indexer!.upload(
    memData,
    OG_CONFIG.rpcUrl,
    signer,
    {
      encryption: { type: 'aes256', key },
    }
  );

  if (uploadErr !== null) {
    throw new Error(`Upload error: ${uploadErr}`);
  }

  // Extract root hash
  if ('rootHash' in tx) {
    return tx.rootHash as string;
  } else {
    // Fragmented upload (>4GB) — return first root
    return tx.rootHashes[0] as string;
  }
}

/**
 * Download and decrypt memory from 0G Storage.
 *
 * @param rootHash - The content-addressed identifier from upload
 * @returns The decrypted data as Uint8Array
 */
export async function downloadDecryptedMemory(
  rootHash: string
): Promise<Uint8Array | null> {
  await initStorage();

  const key = await getOrCreateKey();

  const [blob, err] = await indexer!.downloadToBlob(rootHash, {
    proof: true, // Merkle proof verification
    decryption: { symmetricKey: key },
  });

  if (err !== null) {
    console.error('Download error:', err);
    return null;
  }

  // Convert blob to Uint8Array
  const arrayBuffer = await blob.arrayBuffer();
  return new Uint8Array(arrayBuffer);
}

/**
 * Check if data at a root hash is encrypted.
 * Returns the encryption mode or null for plaintext.
 */
export async function checkEncryption(
  rootHash: string
): Promise<{ encrypted: boolean; mode?: string }> {
  await initStorage();

  const [header, err] = await indexer!.peekHeader(rootHash);
  if (err !== null || header === null) {
    return { encrypted: false };
  }

  // version 1 = aes256, version 2 = ecies
  const mode = header.version === 1 ? 'aes256' : 'ecies';
  return { encrypted: true, mode };
}

/**
 * Get or create the encryption key.
 * The key is stored in chrome.storage.local, tied to the wallet.
 */
async function getOrCreateKey(): Promise<Uint8Array> {
  let key = await getEncryptionKey();
  if (!key) {
    key = await generateAndStoreKey();
  }
  return key;
}
