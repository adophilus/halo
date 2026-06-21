// ============================================================================
// Halo — Core Type Definitions
// ============================================================================

// --- Extension Messaging ---------------------------------------------------

export type ExtensionMessage =
  | { type: 'GET_PAGE_CONTENT'; tabId?: number }
  | { type: 'PAGE_CONTENT'; content: PageContent }
  | { type: 'CHAT_REQUEST'; messages: ChatMessage[]; pageContent?: PageContent }
  | { type: 'CHAT_RESPONSE'; message: ChatMessage; proof: TeeProof | null }
  | { type: 'CHAT_ERROR'; error: string }
  | { type: 'CONNECT_WALLET' }
  | { type: 'WALLET_CONNECTED'; address: string }
  | { type: 'WALLET_ERROR'; error: string }
  | { type: 'FUND_ACCOUNT'; amount: number }
  | { type: 'FUND_SUCCESS' }
  | { type: 'FUND_ERROR'; error: string }
  | { type: 'SAVE_MEMORY'; data: SerializedMemory }
  | { type: 'MEMORY_SAVED'; rootHash: string }
  | { type: 'LOAD_MEMORY' }
  | { type: 'MEMORY_LOADED'; memory: SerializedMemory | null }
  | { type: 'GET_PRIVACY_STATUS' }
  | { type: 'PRIVACY_STATUS'; status: PrivacyStatus }
  | { type: 'GET_SERVICE_INFO' }
  | { type: 'SERVICE_INFO'; service: OgService | null };

// --- Page Content ----------------------------------------------------------

export interface PageContent {
  url: string;
  title: string;
  text: string;
  excerpt: string;
  byline: string | null;
  length: number;
  siteName: string | null;
}

// --- Chat ------------------------------------------------------------------

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
  // Privacy metadata (only for assistant messages)
  sealed?: boolean;
  teeVerified?: boolean | null;
  providerAddress?: string;
}

// --- 0G Compute -----------------------------------------------------------

export interface OgService {
  provider: string;
  serviceType: string;
  model: string;
  teeMode: string;
}

export interface TeeProof {
  verified: boolean;
  providerAddress: string;
  chatId: string;
  timestamp: number;
  mode: string; // 'TeeML' | 'TeeTLS'
}

// --- Privacy ---------------------------------------------------------------

export interface PrivacyStatus {
  inferenceSealed: boolean;
  teeVerified: boolean;
  dataExposedBytes: number;
  memoryEncrypted: boolean;
  memoryOnChain: boolean;
  memoryRootHash: string | null;
  lastVerification: number | null;
  totalRequests: number;
}

// --- Memory ----------------------------------------------------------------

export interface SerializedMemory {
  conversations: ChatMessage[][];
  preferences: UserPreferences;
  savedAt: number;
}

export interface UserPreferences {
  temperature: number;
  systemPrompt: string;
  autoSummarize: boolean;
}

// --- 0G Network Config -----------------------------------------------------

export interface OgConfig {
  rpcUrl: string;
  indexerUrl: string;
  chainId: number;
  chainScanUrl: string;
  storageScanUrl: string;
}

// --- Wallet ----------------------------------------------------------------

export interface WalletState {
  connected: boolean;
  address: string | null;
  balance: string | null;
  chainId: number | null;
}
