// ============================================================================
// Halo — Global State (Zustand)
// ============================================================================

import { create } from 'zustand';
import type {
  ChatMessage,
  PageContent,
  PrivacyStatus,
  OgService,
  WalletState,
} from '../types';

interface HaloState {
  // --- View state ---
  view: 'onboarding' | 'chat' | 'privacy';
  setView: (view: 'onboarding' | 'chat' | 'privacy') => void;

  // --- Wallet ---
  wallet: WalletState;
  setWallet: (wallet: Partial<WalletState>) => void;

  // --- Chat ---
  messages: ChatMessage[];
  addMessage: (message: ChatMessage) => void;
  updateMessage: (id: string, updates: Partial<ChatMessage>) => void;
  clearMessages: () => void;

  // --- Page content ---
  pageContent: PageContent | null;
  setPageContent: (content: PageContent) => void;

  // --- 0G service info ---
  service: OgService | null;
  setService: (service: OgService | null) => void;

  // --- Privacy ---
  privacy: PrivacyStatus;
  setPrivacy: (updates: Partial<PrivacyStatus>) => void;

  // --- Loading states ---
  isLoading: boolean;
  loadingMessage: string;
  setLoading: (loading: boolean, message?: string) => void;

  // --- Errors ---
  error: string | null;
  setError: (error: string | null) => void;
}

const defaultPrivacy: PrivacyStatus = {
  inferenceSealed: false,
  teeVerified: false,
  dataExposedBytes: 0,
  memoryEncrypted: false,
  memoryOnChain: false,
  memoryRootHash: null,
  lastVerification: null,
  totalRequests: 0,
};

const defaultWallet: WalletState = {
  connected: false,
  address: null,
  balance: null,
  chainId: null,
};

export const useStore = create<HaloState>((set) => ({
  // --- View ---
  view: 'onboarding',
  setView: (view) => set({ view }),

  // --- Wallet ---
  wallet: defaultWallet,
  setWallet: (wallet) =>
    set((state) => ({ wallet: { ...state.wallet, ...wallet } })),

  // --- Chat ---
  messages: [],
  addMessage: (message) =>
    set((state) => ({ messages: [...state.messages, message] })),
  updateMessage: (id, updates) =>
    set((state) => ({
      messages: state.messages.map((m) =>
        m.id === id ? { ...m, ...updates } : m
      ),
    })),
  clearMessages: () => set({ messages: [] }),

  // --- Page content ---
  pageContent: null,
  setPageContent: (content) => set({ pageContent: content }),

  // --- 0G service ---
  service: null,
  setService: (service) => set({ service }),

  // --- Privacy ---
  privacy: defaultPrivacy,
  setPrivacy: (updates) =>
    set((state) => ({ privacy: { ...state.privacy, ...updates } })),

  // --- Loading ---
  isLoading: false,
  loadingMessage: '',
  setLoading: (isLoading, loadingMessage = '') =>
    set({ isLoading, loadingMessage }),

  // --- Errors ---
  error: null,
  setError: (error) => set({ error }),
}));
