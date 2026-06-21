// ============================================================================
// Client-Side Encryption Utilities
// ============================================================================
//
// AES-256 key management for 0G Storage encryption.
// The key is generated client-side and stored in chrome.storage.local.
// It is NEVER sent to any server — including 0G's storage network.
// Without this key, the encrypted data on 0G Storage is unreadable.

const STORAGE_KEY = 'halo_encryption_key';

/**
 * Get the stored encryption key (32 bytes = 256 bits).
 * Returns null if no key exists yet.
 */
export async function getEncryptionKey(): Promise<Uint8Array | null> {
  return new Promise((resolve) => {
    chrome.storage.local.get([STORAGE_KEY], (result) => {
      if (result[STORAGE_KEY]) {
        const arr = new Uint8Array(result[STORAGE_KEY]);
        resolve(arr);
      } else {
        resolve(null);
      }
    });
  });
}

/**
 * Generate a new random AES-256 key and store it locally.
 * @returns The generated 32-byte key
 */
export async function generateAndStoreKey(): Promise<Uint8Array> {
  const key = crypto.getRandomValues(new Uint8Array(32));

  return new Promise((resolve, reject) => {
    chrome.storage.local.set(
      { [STORAGE_KEY]: Array.from(key) },
      () => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve(key);
        }
      }
    );
  });
}

/**
 * Check if an encryption key exists in storage.
 */
export async function hasEncryptionKey(): Promise<boolean> {
  const key = await getEncryptionKey();
  return key !== null;
}

/**
 * Delete the encryption key (effectively destroys access to encrypted memory).
 * The data still exists on 0G Storage but is permanently unreadable.
 */
export async function deleteEncryptionKey(): Promise<void> {
  return new Promise((resolve, reject) => {
    chrome.storage.local.remove([STORAGE_KEY], () => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
      } else {
        resolve();
      }
    });
  });
}

/**
 * Export the encryption key as a hex string.
 * Allows the user to back up their key (and thus their memory).
 */
export async function exportKeyHex(): Promise<string | null> {
  const key = await getEncryptionKey();
  if (!key) return null;
  return Array.from(key)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Import an encryption key from a hex string.
 * Allows the user to restore their memory on a new device.
 */
export async function importKeyHex(hex: string): Promise<void> {
  if (hex.length !== 64) {
    throw new Error('Invalid key: must be 64 hex characters (32 bytes)');
  }

  const key = new Uint8Array(32);
  for (let i = 0; i < 32; i++) {
    key[i] = parseInt(hex.substr(i * 2, 2), 16);
  }

  return new Promise((resolve, reject) => {
    chrome.storage.local.set(
      { [STORAGE_KEY]: Array.from(key) },
      () => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve();
        }
      }
    );
  });
}
