# AGENTS.md — Halo

> **The single source of truth for this project.** Any AI agent (or human) should be able to read this file and understand exactly what we're building, why, how, and what to do next.

---

## Quick Context (Read This First)

**Halo** is a **privacy-first AI browsing companion** — a Chrome browser extension that helps you browse (summarize, answer questions, research, draft) while proving your data stays private. It's built for the **Zero Cup hackathon** (0G Labs), submission deadline **June 23, 2026**.

**The pitch in one line:** An AI companion that sees what you see — but with 0G's sealed inference and encrypted storage, it provably can't spy on you.

**Current status:** Project initialized. Docs being written. Build not yet started.

---

## The Hackathon: Zero Cup

### What It Is
A World Cup–style knockout hackathon tournament hosted by Zero Gravity Labs. Projects compete head-to-head through elimination rounds. $17,000 total prize pool.

### Key Dates
| Date | Milestone |
|------|-----------|
| **June 23, 2026** | **Submission deadline (first cut)** — must have public repo + working demo |
| June 27 | Top 32 announced |
| July 3 | Top 16 announced |
| July 7 | Top 8 announced (prize money locks here: $500 min) |
| July 8 | Final submission lock |
| July 8–10 | Community voting begins |
| July 11 | Top 4 announced (+$1,000) |
| July 15 | Top 2 announced (+$2,000) |
| July 19 | Champion crowned (+$5,000) |

### Rules That Matter
1. **Must be AI-native on 0G** — 0G must do *real work* (storage, compute, or chain). A bolt-on doesn't qualify.
2. **Vibe coding required** — AI-assisted build is the point ("prompts, copilots, agents, build with whatever ships"). No pure hand-coding claim.
3. **Original work** — built on or after June 15, 2026.
4. **Public repo + working demo** — public repo URL, description, and a live build or demo video.
5. **Improve and resubmit** — between rounds, push improvements. Each round's deadline locks a snapshot.
6. **One team, one project.**
7. **0G Studio is NOT mandatory** — we can use our own IDE + AI tools + 0G SDKs directly.

### Judging
- **Early rounds (Top 32 → Top 8):** Judges score. They reward technical depth and meaningful 0G usage.
- **Late rounds (Top 8 → Champion):** Community votes. They reward things that are instantly understandable and emotionally resonant.

### Strategy
- **Judges' angle:** 0G Compute (TEE-sealed inference) is 0G's crown jewel — we showcase it. Client-side encrypted storage shows deep platform understanding.
- **Community angle:** "Your AI companion can't spy on you" is universally relatable — no blockchain knowledge needed to get it.
- **Browser extension format** is a differentiator — most vibe-coded entries will be web apps.

---

## The Product: Halo

### What It Does
Halo lives in your browser sidebar. It can:
- **See the current page** — extract and understand content
- **Answer questions** — "What is this article about?", "Explain this concept"
- **Summarize** — long articles, documents, threads
- **Cross-reference** — "How does this compare to [other source]?"
- **Draft replies** — emails, comments, forms
- **Remember** — persistent memory of your preferences and context across sessions

### What Makes It Different
Every other AI browser tool (Arc Max, Copilot, Perplexity, etc.) sends your browsing data to central servers. Halo doesn't.

| Feature | Other AI Tools | Halo |
|---------|---------------|------|
| AI inference | Data sent to OpenAI/Anthropic servers | **Sealed in TEE via 0G Compute** — data processed but never exposed |
| Memory storage | Company's database, you can't access it | **Encrypted on 0G Storage** — client-side encrypted, you hold the key |
| Verifiability | Trust the company's privacy policy | **Cryptographic proof** — TEE attestation + Merkle-verified storage |
| Ownership | Rented from the company | **Yours** — portable, exportable, deletable |

### The Killer Demo
1. Browse something sensitive (health, legal, financial)
2. Halo helps in real-time — summarize, Q&A, cross-reference
3. Flip to privacy panel: "Data exposed to servers: 0 bytes. Inference: sealed (TEE). Memory: yours (encrypted on-chain)."
4. Show memory stored on 0G — yours, exportable, deletable

---

## Technical Architecture

### High-Level Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                    Chrome Browser Extension                    │
│                                                               │
│  ┌─────────────┐  ┌───────────────┐  ┌────────────────────┐ │
│  │  Side Panel  │  │ Content Script │  │ Background Service  │ │
│  │  (React UI)  │  │ (Page Extract) │  │     Worker          │ │
│  │              │  │                │  │                     │ │
│  │ • Chat UI    │  │ • Read DOM     │  │ • Orchestrate AI    │ │
│  │ • Privacy    │  │ • Extract text │  │ • 0G Compute calls  │ │
│  │   Panel      │  │ • Send to BG   │  │ • 0G Storage calls  │ │
│  │ • Settings   │  │                │  │ • Wallet mgmt       │ │
│  └──────┬───────┘  └───────┬────────┘  └──────────┬─────────┘ │
│         │                  │                      │           │
│         └──────────────────┴──────────────────────┘           │
│                            │                                   │
└────────────────────────────┼──────────────────────────────────┘
                             │
                    ┌────────┴────────┐
                    │   0G Network     │
                    ├─────────────────┤
                    │ Compute Network  │ ← TEE-sealed AI inference
                    │ Storage Network  │ ← Encrypted memory persistence
                    │ Chain (L1)       │ ← Transactions, identity
                    └─────────────────┘
```

### Extension Structure (Chrome Manifest V3)

| Component | Purpose |
|-----------|---------|
| **Side Panel** (`side_panel/`) | Main UI — React app. Chat interface, privacy dashboard, settings. Uses Chrome Side Panel API. |
| **Content Script** (`content/`) | Injected into pages. Extracts readable content (title, text, metadata). Sends to background worker. |
| **Background Service Worker** (`background/`) | The brain. Orchestrates: page content → 0G Compute (inference) → response → UI. Manages 0G Storage operations. Handles wallet connection. |
| **Popup** (`popup/`) | Quick access toggle (optional, may skip for MVP). |

### Data Flow: A User Asks a Question

```
1. User opens side panel, types: "Summarize this page"
2. Side panel → sends message to background worker
3. Background worker → asks content script for page content
4. Content script → extracts page text, returns it
5. Background worker → constructs prompt with page context
6. Background worker → calls 0G Compute SDK (TEE-sealed inference)
7. 0G Compute → processes in TEE, returns response + TEE signature
8. Background worker → verifies TEE signature (processResponse)
9. Background worker → sends response to side panel
10. Side panel → displays answer + privacy indicator
```

### Data Flow: Memory Persistence

```
1. User ends session → conversation/context is serialized
2. Background worker → encrypts data client-side (AES-256)
3. Background worker → uploads encrypted blob to 0G Storage
4. 0G Storage → returns root hash (content-addressed)
5. Root hash stored locally (linked to wallet address)
6. Next session → background worker downloads via root hash
7. Decrypts locally → restores memory
```

---

## 0G Integration (Technical Details)

### 0G Compute Network — Sealed AI Inference

**SDK:** `@0gfoundation/0g-compute-ts-sdk`
**NPM:** `pnpm add @0gfoundation/0g-compute-ts-sdk`

This is the core of Halo's privacy promise. AI inference runs inside a **Trusted Execution Environment (TEE)** — the model processes your data but the server operator can't see it.

**Browser initialization:**
```typescript
import { BrowserProvider } from "ethers";
import { createZGComputeNetworkBroker } from "@0gfoundation/0g-compute-ts-sdk";

const provider = new BrowserProvider(window.ethereum);
const signer = await provider.getSigner();
const broker = await createZGComputeNetworkBroker(signer);
```

**Core inference flow:**
```typescript
// 1. Discover available services
const services = await broker.inference.listService();
const chatbotServices = services.filter(s => s.serviceType === 'chatbot');

// 2. Get provider metadata
const { endpoint, model } = await broker.inference.getServiceMetadata(providerAddress);

// 3. Generate auth headers (wallet-signed)
const headers = await broker.inference.getRequestHeaders(providerAddress);

// 4. Make inference request (OpenAI-compatible API)
const response = await fetch(`${endpoint}/chat/completions`, {
  method: "POST",
  headers: { "Content-Type": "application/json", ...headers },
  body: JSON.stringify({ messages, model })
});

// 5. Verify TEE signature (proves response came from sealed inference)
const chatID = response.headers.get("ZG-Res-Key") || data.id;
if (chatID) {
  const isValid = await broker.inference.processResponse(providerAddress, chatID);
}
```

**Key classes/methods:**
| Method | Description |
|--------|-------------|
| `broker.inference.listService()` | List all available AI services |
| `broker.inference.getServiceMetadata(addr)` | Get endpoint URL + model name |
| `broker.inference.getRequestHeaders(addr)` | Generate per-request auth headers |
| `broker.inference.processResponse(addr, chatID)` | Verify TEE response integrity |
| `broker.ledger.depositFund(amount)` | Deposit 0G tokens for inference |
| `broker.ledger.transferFund(addr, type, amount)` | Fund provider sub-account |

**TEE verification modes:**
- **TeeML** — Model runs entirely inside TEE; responses signed by TEE's private key
- **TeeTLS** — Broker runs in TEE, proxies to centralized LLM; provides routing proof + privacy preservation

**Rate limits:** 30 req/min sustained, 5 burst, 5 concurrent.

**Browser requirement:** Needs `vite-plugin-node-polyfills` (crypto, stream, util, buffer, process).

### 0G Storage Network — Encrypted Memory

**SDK:** `@0gfoundation/0g-storage-ts-sdk`
**NPM:** `pnpm add @0gfoundation/0g-storage-ts-sdk ethers`

Stores Halo's memory (conversation history, preferences, context) — **client-side encrypted** before upload. The 0G network never sees plaintext.

**Browser initialization:**
```typescript
import { ZgBlob, Indexer } from '@0gfoundation/0g-storage-ts-sdk';
import { BrowserProvider } from 'ethers';

const provider = new BrowserProvider(window.ethereum);
const signer = await provider.getSigner();
const indexer = new Indexer(INDEXER_RPC);
```

**Upload encrypted data:**
```typescript
// Generate encryption key (client-side, never shared)
const key = crypto.getRandomValues(new Uint8Array(32));

// Upload with AES-256 encryption
const zgBlob = new ZgBlob(dataBlob);
const [tree, treeErr] = await zgBlob.merkleTree();
const [tx, uploadErr] = await indexer.upload(zgBlob, RPC_URL, signer, {
  encryption: { type: 'aes256', key },
});

// Save root hash for later retrieval
const rootHash = tx.rootHash;
```

**Download + decrypt:**
```typescript
const [blob, err] = await indexer.downloadToBlob(rootHash, {
  proof: true, // Merkle proof verification
  decryption: { symmetricKey: key },
});
```

**Key classes/methods:**
| Method | Description |
|--------|-------------|
| `new Indexer(indexerRpc)` | Create indexer client |
| `new ZgBlob(file)` | Wrap browser File/Blob for upload |
| `new MemData(uint8array)` | Wrap in-memory data for upload |
| `indexer.upload(data, rpc, signer, opts?)` | Upload with optional encryption |
| `indexer.downloadToBlob(rootHash, opts)` | Download to blob with decryption + proof |
| `indexer.peekHeader(rootHash)` | Check encryption mode of stored data |
| `indexer.selectNodes(replicas)` | Select storage nodes |

**Browser caveat:** `indexer.download()` uses `fs` — doesn't work in browser. Use `indexer.downloadToBlob()` instead. Use `StorageNode.downloadSegmentByTxSeq()` for manual segment fetching.

**Browser requirement:** Needs `vite-plugin-node-polyfills` with stub aliases for `fs`.

### 0G Chain — Network Details

**Testnet (Galileo) — use for development:**
| Parameter | Value |
|-----------|-------|
| Network Name | 0G Galileo Testnet |
| Chain ID | `16602` |
| RPC URL | `https://evmrpc-testnet.0g.ai` |
| Token Symbol | `0G` |
| Block Explorer | `https://chainscan-galileo.0g.ai` |
| Storage Explorer | `https://storagescan-galileo.0g.ai` |
| Faucet | `https://faucet.0g.ai` (0.1 0G/day) |

**Indexer endpoints (testnet):**
- Turbo: `https://indexer-storage-testnet-turbo.0g.ai`
- Standard: (check docs for current URL)

**Storage contract addresses (testnet, may change):**
- Flow: `0x22E03a6A89B950F1c82ec5e74F8eCa321a105296`
- Mine: `0x00A9E9604b0538e06b268Fb297Df333337f9593b`
- Reward: `0xA97B57b4BdFEA2D0a25e535bd849ad4e6C440A69`

**Mainnet (Aristole):**
- RPC: `https://evmrpc.0g.ai`
- Explorer: `https://chainscan.0g.ai`
- Live since September 2025

### Funding Requirements
- **Compute:** Min 3 0G to create ledger, 1 0G minimum per provider sub-account
- **Storage:** Requires 0G tokens for storage transactions
- **Get tokens:** Faucet at `https://faucet.0g.ai` (testnet) or `https://get.0g.ai` (mainnet)

---

## Tech Stack

| Layer | Technology | Why |
|-------|-----------|-----|
| **Extension framework** | Chrome Manifest V3 | Standard, widely supported |
| **Build tool** | Vite + `@crxjs/vite-plugin` | Fast HMR, first-class MV3 support |
| **UI** | React 18 + TypeScript | Component model, fast to build, looks great |
| **Styling** | Tailwind CSS | Rapid styling, consistent design, small bundle |
| **State** | Zustand | Lightweight, perfect for extensions, no boilerplate |
| **AI inference** | `@0gfoundation/0g-compute-ts-sdk` | 0G's TEE-sealed compute |
| **Storage** | `@0gfoundation/0g-storage-ts-sdk` | 0G's encrypted decentralized storage |
| **Blockchain** | `ethers` v6 | Wallet connection, chain interactions |
| **Wallet** | MetaMask (via `window.ethereum`) | Standard Web3 wallet |
| **Browser polyfills** | `vite-plugin-node-polyfills` | Required by 0G SDKs in browser context |
| **Page extraction** | `@mozilla/readability` | Clean article text extraction from pages |

---

## Project Structure

```
halo/
├── AGENTS.md                  # This file — project context for AI agents
├── README.md                  # Project overview for GitHub
├── docs/
│   ├── ARCHITECTURE.md        # Deep technical architecture
│   └── HACKATHON_STRATEGY.md  # Competition strategy & demo plan
├── src/
│   ├── manifest.json          # Chrome extension manifest (MV3)
│   ├── background/
│   │   └── service-worker.ts  # Extension brain — orchestrates everything
│   ├── content/
│   │   └── content-script.ts  # Page content extraction
│   ├── sidepanel/
│   │   ├── index.html         # Side panel entry HTML
│   │   ├── index.tsx          # React entry point
│   │   ├── App.tsx            # Main app component
│   │   └── components/
│   │       ├── ChatView.tsx   # Chat interface
│   │       ├── PrivacyPanel.tsx # Privacy dashboard
│   │       ├── Onboarding.tsx  # First-run wallet setup
│   │       └── Settings.tsx    # Settings/preferences
│   ├── lib/
│   │   ├── og/
│   │   │   ├── compute.ts     # 0G Compute wrapper (TEE-sealed inference)
│   │   │   ├── storage.ts     # 0G Storage wrapper (encrypted memory)
│   │   │   └── chain.ts       # 0G Chain config & helpers
│   │   ├── ai/
│   │   │   └── inference.ts   # AI inference orchestration layer
│   │   ├── browser/
│   │   │   └── page-extractor.ts # Page content extraction logic
│   │   └── crypto/
│   │       └── encryption.ts  # Client-side encryption utilities
│   ├── store/
│   │   └── index.ts           # Zustand store (global state)
│   ├── types/
│   │   └── index.ts           # TypeScript type definitions
│   └── styles/
│       └── global.css         # Tailwind + global styles
├── public/
│   └── icons/                 # Extension icons (16px, 48px, 128px)
├── package.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.js
├── postcss.config.js
├── .env.example               # Environment variable template
├── .gitignore
└── LICENSE
```

---

## Development Workflow

### Setup
```bash
# Clone the repo
git clone <repo-url> halo && cd halo

# Install dependencies
pnpm install

# Copy env template
cp .env.example .env
# Add your PRIVATE_KEY (testnet wallet with 0G tokens from faucet)

# Start dev server (builds extension with HMR)
pnpm dev

# Load in Chrome:
# 1. Go to chrome://extensions
# 2. Enable "Developer mode"
# 3. Click "Load unpacked"
# 4. Select the dist/ folder
```

### Build
```bash
# Production build
pnpm build

# Pack for distribution (.zip)
pnpm pack:extension
```

### Key Environment Variables
```
# 0G Network (testnet for development)
VITE_0G_RPC_URL=https://evmrpc-testnet.0g.ai
VITE_0G_INDEXER_URL=https://indexer-storage-testnet-turbo.0g.ai
VITE_0G_CHAIN_ID=16602

# Wallet (for server-side operations only; browser uses MetaMask)
PRIVATE_KEY=your_testnet_private_key_here
```

### Vibe Coding Conventions
- **Use AI aggressively** — this is a vibe coding hackathon. Use Cursor, Claude, Copilot, etc.
- **Commit frequently** — small, descriptive commits. The public repo is part of the submission.
- **Keep the demo in mind** — every feature should be demoable and visually clear.
- **0G must be load-bearing** — never add a feature where 0G is just a bolt-on.
- **Privacy is the narrative** — every UI element should reinforce the privacy story.

---

## Build Phases & Roadmap

### Phase 1: MVP — Due June 23 (FIRST CUT)
**Goal:** Valid submission. Public repo + working demo.

| Feature | Status | Priority |
|---------|--------|----------|
| Project scaffold (Vite + CRXJS + React + Tailwind) | TODO | P0 |
| Chrome extension manifest + side panel shell | TODO | P0 |
| Page content extraction (content script) | TODO | P0 |
| 0G Compute integration (TEE-sealed inference) | TODO | P0 |
| Chat interface in side panel | TODO | P0 |
| Wallet connection (MetaMask) | TODO | P0 |
| Fund 0G account (faucet → deposit → transfer) | TODO | P0 |
| Basic privacy indicator ("Inference: Sealed") | TODO | P1 |
| Demo video (2-3 min) | TODO | P0 |

**MVP demo flow:** Load extension → connect wallet → browse a page → ask Halo to summarize → get answer with "sealed inference" indicator.

### Phase 2: Polish — June 23 → July 4 (Rounds of 32 → 16)
**Goal:** Make judges say "wow."

| Feature | Priority |
|---------|----------|
| 0G Storage integration (encrypted memory) | P0 |
| Client-side encryption (AES-256) | P0 |
| Privacy dashboard panel (full UI) | P0 |
| TEE verification display (show the proof) | P0 |
| Memory persistence across sessions | P0 |
| UI polish (animations, design, branding) | P1 |
| Cross-reference feature (compare pages) | P1 |
| Draft/reply feature | P2 |

### Phase 3: Deepen — July 4 → July 8 (Quarter Finals prep)
**Goal:** Win the community vote.

| Feature | Priority |
|---------|----------|
| Full memory system (preferences, context, research threads) | P0 |
| Privacy proof export (shareable attestation) | P0 |
| Memory export/import (proves ownership) | P0 |
| Onboarding flow (first-run experience) | P1 |
| Settings panel | P1 |
| Agentic ID integration (ERC-7857, if time permits) | P2 |
| Polished demo video for community voting | P0 |

---

## Key Technical Decisions

### Why Chrome Extension (not a web app)?
1. It's the literal definition of a "companion" — sits with you as you browse.
2. Almost no other hackathon entries will be extensions — instant differentiation.
3. Demos incredibly well — live, interactive, in a familiar browser context.
4. Has access to page content, which makes the AI genuinely useful.

### Why 0G Compute (TEE) is the core, not just 0G Storage?
1. TEE-sealed inference is 0G's most unique capability — no other chain offers this.
2. It directly serves the privacy narrative — "your data is processed but never exposed."
3. Judges will reward showcasing the crown jewel of the 0G stack.
4. TEE signature verification (`processResponse`) gives a tangible proof to show in the UI.

### Why client-side encryption for storage?
1. Makes the privacy story airtight — even the storage network can't read your data.
2. The 0G Storage SDK supports it natively (`encryption: { type: 'aes256', key }`).
3. "You hold the key" is a powerful ownership narrative for community voting.

### Why testnet for the hackathon?
1. Free tokens via faucet (mainnet costs real money).
2. Safe to experiment without losing funds.
3. Demo doesn't require real value — the tech is what matters.

---

## Known Risks & Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| 0G SDKs don't work well in browser (MV3 service worker) | High | Test early. Service workers have limited APIs. May need to move 0G calls to offscreen documents or a companion page. |
| `vite-plugin-node-polyfills` conflicts with CRXJS | Medium | Both are commonly used together. Test the build early. |
| TEE inference is slow for live demo | Medium | Pre-warm the provider account. Cache responses for demo. Show loading states that explain what's happening. |
| Rate limits (30 req/min) hit during demo | Low | Cache, throttle requests, use a dedicated provider. |
| Wallet connection UX is clunky in extension | Medium | Smooth onboarding flow. Use offscreen document for wallet operations if needed. |
| `indexer.download()` doesn't work in browser | Known | Use `indexer.downloadToBlob()` instead. Already accounted for. |

---

## Resources

### 0G Documentation
- **Main docs:** https://docs.0g.ai
- **Storage SDK docs:** https://docs.0g.ai/developer-hub/building-on-0g/storage/sdk
- **Compute SDK docs:** https://docs.0g.ai/developer-hub/building-on-0g/compute-network/inference
- **Testnet overview:** https://docs.0g.ai/developer-hub/testnet/testnet-overview
- **Builder Hub:** https://build.0g.ai
- **ChainScan (mainnet):** https://chainscan.0g.ai
- **ChainScan (testnet):** https://chainscan-galileo.0g.ai
- **Storage Explorer:** https://storagescan-galileo.0g.ai
- **Faucet:** https://faucet.0g.ai

### 0G GitHub
- **Foundation:** https://github.com/0gfoundation
- **Storage TS starter kit:** https://github.com/0gfoundation/0g-storage-ts-starter-kit
- **Compute TS starter kit:** https://github.com/0gfoundation/0g-compute-ts-starter-kit
- **Awesome 0G:** https://github.com/0gfoundation/awesome-0g

### Hackathon
- **Zero Cup:** https://0g.ai/arena/zero-cup
- **Submission criteria:** https://0g.ai/arena/zero-cup/submission-criteria
- **Competition rules:** https://0g.ai/arena/zero-cup/competition-rules
- **0G App (Studio):** https://app.0g.ai
- **Builder Hub:** https://build.0g.ai

### Community
- **Discord:** https://discord.gg/0glabs
- **Twitter:** https://x.com/0G_labs
- **Telegram:** https://t.me/zgcommunity

---

## 0G SDKs Quick Reference

### Packages to Install
```bash
pnpm add @0gfoundation/0g-compute-ts-sdk @0gfoundation/0g-storage-ts-sdk ethers
pnpm add -D vite-plugin-node-polyfills @types/chrome
```

### Key NPM Packages
| Package | Purpose |
|---------|---------|
| `@0gfoundation/0g-compute-ts-sdk` | TEE-sealed AI inference |
| `@0gfoundation/0g-storage-ts-sdk` | Encrypted decentralized storage |
| `ethers` (v6) | Wallet, blockchain interactions |
| `vite-plugin-node-polyfills` | Browser polyfills for 0G SDKs |
| `@crxjs/vite-plugin` | Chrome extension Vite integration |
| `@mozilla/readability` | Page content extraction |
| `zustand` | State management |
| `react` + `react-dom` | UI framework |
| `tailwindcss` | Styling |
