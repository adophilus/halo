// ============================================================================
// 0G Chain — Network Configuration
// ============================================================================

import type { OgConfig } from '../../types';

/**
 * 0G Galileo Testnet configuration.
 * Used for development and hackathon demo.
 */
export const OG_TESTNET: OgConfig = {
  rpcUrl: 'https://evmrpc-testnet.0g.ai',
  indexerUrl: 'https://indexer-storage-testnet-turbo.0g.ai',
  chainId: 16602,
  chainScanUrl: 'https://chainscan-galileo.0g.ai',
  storageScanUrl: 'https://storagescan-galileo.0g.ai',
};

/**
 * 0G Aristotle Mainnet configuration.
 * Used for production deployment.
 */
export const OG_MAINNET: OgConfig = {
  rpcUrl: 'https://evmrpc.0g.ai',
  indexerUrl: '', // Set when available
  chainId: 16601,
  chainScanUrl: 'https://chainscan.0g.ai',
  storageScanUrl: 'https://storagescan.0g.ai',
};

// Active network — testnet for hackathon
export const OG_CONFIG = OG_TESTNET;

/**
 * MetaMask network parameters for 0G testnet.
 * Used by `wallet_switchEthereumChain` / `wallet_addEthereumChain`.
 */
export const METAMASK_PARAMS = {
  chainId: `0x${OG_CONFIG.chainId.toString(16)}`,
  chainName: '0G Galileo Testnet',
  nativeCurrency: {
    name: '0G',
    symbol: '0G',
    decimals: 18,
  },
  rpcUrls: [OG_CONFIG.rpcUrl],
  blockExplorerUrls: [OG_CONFIG.chainScanUrl],
};

import { createWalletProxy } from '../wallet-proxy';

/**
 * Ensures MetaMask is connected to the 0G testnet.
 * Switches network if needed, adds it if it doesn't exist.
 *
 * Wallet requests go through the content-script bridge:
 *   side panel → chrome.tabs.sendMessage → content script → injected script → MetaMask
 */
export async function ensureCorrectChain(): Promise<void> {
  const wallet = createWalletProxy();

  try {
    // Try switching to 0G chain
    await wallet.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: METAMASK_PARAMS.chainId }],
    });
  } catch (switchError: any) {
    // Chain not added yet — add it
    if (switchError.code === 4902 || switchError.message?.includes('4902')) {
      await wallet.request({
        method: 'wallet_addEthereumChain',
        params: [METAMASK_PARAMS],
      });
    } else {
      throw switchError;
    }
  }
}

/**
 * Gets the wallet address from MetaMask via the content-script bridge.
 */
export async function getWalletAddress(): Promise<string> {
  const wallet = createWalletProxy();
  const accounts = (await wallet.request({
    method: 'eth_requestAccounts',
  })) as string[];
  return accounts[0];
}
