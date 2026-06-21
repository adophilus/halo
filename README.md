<div align="center">

# Halo

**A privacy-first AI browsing companion that provably can't spy on you.**

[![Zero Cup](https://img.shields.io/badge/Zero%20Cup-2026-blue?style=for-the-badge)](https://0g.ai/arena/zero-cup)
[![0G](https://img.shields.io/badge/Powered%20by-0G-8B5CF6?style=for-the-badge)](https://0g.ai)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow?style=for-the-badge)](LICENSE)

---

Your AI companion sees what you see — but with 0G's sealed inference and
encrypted storage, it **provably** can't spy on you.

</div>

---

## The Problem

Every AI browsing tool works the same way: **read your page → send it to their servers → process it there → send back a response**.

Your browsing data — health searches, legal research, financial planning — becomes **their data**, stored on **their servers**, governed by **their privacy policy**. You have to trust them.

## The Solution

Halo flips the model. AI inference runs inside a **Trusted Execution Environment (TEE)** on 0G Compute — the server processes your data but **physically cannot read it**. Your memory is encrypted **before** it touches the network. And every response comes with a **cryptographic proof** you can verify yourself.

| | Other AI Tools | Halo |
|---|---|---|
| **AI inference** | Data sent to OpenAI/Anthropic servers | Sealed in TEE via 0G Compute |
| **Memory storage** | Company's database, you can't access it | AES-256 encrypted on 0G Storage — **you hold the key** |
| **Verifiability** | Trust their privacy policy | Cryptographic proof (TEE attestation + Merkle proofs) |
| **Ownership** | Rented from the company | **Yours** — portable, exportable, deletable |

No privacy policies. No trust required. Just math.

---

## How It Works

```
┌──────────────────────────────────────────────────────────────────┐
│                      Chrome Browser Extension                      │
│                                                                    │
│  ┌──────────────┐   ┌────────────────┐   ┌─────────────────────┐ │
│  │   Side Panel  │   │ Content Script  │   │ Background Service  │ │
│  │   (React UI)  │   │ (Page Extract)  │   │      Worker         │ │
│  │               │   │                 │   │                     │ │
│  │  • Chat       │◄──│  • Read DOM     │──►│  • Page extraction  │ │
│  │  • Privacy    │   │  • Extract text │   │  • AI orchestration │ │
│  │  • Settings   │   │  • Wallet relay │   │  • Wallet bridge    │ │
│  └───────┬───────┘   └────────┬────────┘   └──────────┬──────────┘ │
│          │                    │                       │            │
└──────────┼────────────────────┴───────────────────────┼────────────┘
           │                                             │
           ▼                                             ▼
  ┌─────────────────┐                          ┌──────────────────┐
  │   AI Inference   │                          │  Encrypted Memory │
  │  (0G Compute)    │                          │  (0G Storage)     │
  │                  │                          │                   │
  │  TEE-sealed      │                          │  AES-256 client-  │
  │  GLM-5.1 model   │                          │  side encryption  │
  │  Signed response │                          │  Merkle-verified  │
  └─────────────────┘                          └──────────────────┘
```

### Data Flow: You Ask "Summarize This Page"

1. **Side panel** sends request to content script
2. **Content script** extracts page text from the DOM
3. **Inference layer** constructs prompt with page context
4. **0G Compute** processes it inside a TEE — server operator can't see your data
5. **Response** comes back signed by the TEE's private key
6. **Client** verifies the signature (cryptographic proof, not a promise)
7. **Privacy panel** displays: *"Data exposed: 0 bytes. Inference: sealed. Proof: verified."*

### The Wallet Bridge

Chrome extension side panels run on `chrome-extension://` origin, where MetaMask **doesn't inject**. Halo solves this with a three-layer bridge:

```
Side Panel ──chrome.tabs.sendMessage──► Content Script (ISOLATED world)
Content Script ──window.postMessage──► Injected Script (MAIN world)
Injected Script ──window.ethereum──► MetaMask
```

The side panel uses an [EIP-1193](https://eips.ethereum.org/EIPS/eip-1193) provider proxy that ethers' `BrowserProvider` treats as a drop-in replacement — so all 0G SDK calls work transparently.

---

## Features

- **AI Chat** — Summarize, explain, and Q&A about any page you're browsing
- **Sealed Inference** — AI runs in a TEE via 0G Compute; responses are signed and verified
- **Privacy Dashboard** — Real-time proof: "Data exposed to servers: 0 bytes — ever"
- **TEE Verification** — Every response is cryptographically verified (not a privacy policy)
- **Encrypted Memory** — Conversations encrypted with AES-256, stored on 0G Storage
- **You Hold the Key** — Export, import, or destroy your encryption key at any time

---

## Quick Start

### Prerequisites

- [Node.js](https://nodejs.org/) >= 20
- [pnpm](https://pnpm.io/) (`npm i -g pnpm`)
- [Chrome](https://www.google.com/chrome/) or Chromium browser
- [MetaMask](https://metamask.io/) (for 0G Compute mode)

### Option A: Dev Mode (No Wallet Needed)

Uses any OpenAI-compatible API (z.ai, OpenAI, Together, etc.) — perfect for development and testing without 0G tokens.

```bash
git clone https://github.com/Adophilus/halo.git
cd halo
pnpm install
```

Create `.env.local`:
```bash
VITE_DEV_MODE=true
VITE_OPENAI_COMPATIBLE_API_URL=https://api.z.ai/api/coding/paas/v4
VITE_OPENAI_COMPATIBLE_API_KEY=your_api_key_here
VITE_OPENAI_COMPATIBLE_MODEL=glm-5.1
```

```bash
pnpm build
```

### Option B: Production Mode (0G Compute)

Uses 0G's TEE-sealed inference — the real deal.

```bash
git clone https://github.com/Adophilus/halo.git
cd halo
pnpm install
```

Create `.env.local`:
```bash
VITE_DEV_MODE=false
```

```bash
pnpm build
```

You'll need 0G testnet tokens from the [faucet](https://faucet.0g.ai) (minimum ~1.1 0G for inference).

### Load in Chrome

1. Go to `chrome://extensions`
2. Enable **Developer mode** (top-right toggle)
3. Click **Load unpacked**
4. Select the `dist/` folder
5. Open any webpage and click the Halo icon in your toolbar

### Connect Wallet (Production Mode Only)

When you first open Halo in production mode, click **Connect MetaMask**. Halo will:
1. Switch MetaMask to the 0G Galileo Testnet (Chain ID: `16602`)
2. Discover available AI services on 0G Compute
3. On first inference: deposit tokens + acknowledge the TEE signer (2 MetaMask transactions)

---

## Architecture

### Inference Provider Abstraction

Halo uses a provider interface so you can switch between dev and production seamlessly:

```typescript
// src/lib/ai/types.ts
interface InferenceProvider {
  readonly sealed: boolean;        // true for 0G, false for dev
  init(): Promise<void>;
  discoverService(): Promise<OgService>;
  runInference(messages): Promise<{ text, proof }>;
  isReady(): Promise<boolean>;
  setup(): Promise<void>;
}
```

| Provider | Wallet | TEE Sealed | Cost |
|----------|--------|------------|------|
| `OpenAICompatProvider` | No | No | Free (your API key) |
| `ZeroGProvider` | MetaMask | Yes (real TEE proof) | 0G tokens |

The factory in `src/lib/ai/index.ts` picks based on `VITE_DEV_MODE`.

### Project Structure

```
halo/
├── src/
│   ├── manifest.json              # Chrome MV3 config (ISOLATED + MAIN world scripts)
│   ├── background/
│   │   └── service-worker.ts      # Extension lifecycle + side panel
│   ├── content/
│   │   ├── content-script.ts      # Page extraction + wallet relay (ISOLATED world)
│   │   └── injected-script.ts     # window.ethereum access (MAIN world)
│   ├── sidepanel/
│   │   ├── index.html             # Side panel entry
│   │   ├── index.tsx              # React bootstrap
│   │   ├── App.tsx                # Nav + view routing
│   │   └── components/
│   │       ├── Onboarding.tsx     # Wallet connect / dev start
│   │       ├── ChatView.tsx       # Chat interface with TEE badges
│   │       └── PrivacyPanel.tsx   # Privacy dashboard ("0 bytes exposed")
│   ├── lib/
│   │   ├── ai/                    # Inference provider abstraction
│   │   │   ├── types.ts           # InferenceProvider interface
│   │   │   ├── openai-compat.ts   # Dev provider (Vercel AI SDK)
│   │   │   ├── zerog.ts           # Production provider (0G Compute)
│   │   │   └── index.ts           # Factory
│   │   ├── og/                    # 0G integration
│   │   │   ├── compute.ts         # TEE-sealed inference (deposit, acknowledge, infer, verify)
│   │   │   ├── storage.ts         # Encrypted memory on 0G Storage
│   │   │   └── chain.ts           # Network config + chain switching
│   │   ├── wallet-proxy.ts        # EIP-1193 provider bridge
│   │   ├── browser/
│   │   │   └── page-extractor.ts  # DOM content extraction
│   │   └── crypto/
│   │       └── encryption.ts      # AES-256 key management
│   ├── store/                     # Zustand global state
│   ├── types/                     # TypeScript definitions
│   └── styles/                    # Tailwind + global styles
├── AGENTS.md                      # Full project context
├── vite.config.ts                 # Vite + CRXJS + node polyfills
└── package.json
```

---

## Tech Stack

| Layer | Technology | Why |
|-------|-----------|-----|
| Extension | Chrome Manifest V3 | Standard, widely supported |
| Build | Vite + [@crxjs/vite-plugin](https://crxjs.dev/vite-plugin) | Fast HMR, first-class MV3 support |
| UI | React 18 + TypeScript | Component model, type safety |
| Styling | Tailwind CSS | Rapid styling, consistent design |
| State | Zustand | Lightweight, perfect for extensions |
| AI (prod) | [@0gfoundation/0g-compute-ts-sdk](https://github.com/0gfoundation/0g-compute-ts-starter-kit) | TEE-sealed inference on 0G |
| AI (dev) | [Vercel AI SDK](https://sdk.vercel.ai/) + [@ai-sdk/openai-compatible](https://github.com/vercel/ai) | Any OpenAI-compatible API |
| Storage | [@0gfoundation/0g-storage-ts-sdk](https://github.com/0gfoundation/0g-storage-ts-starter-kit) | Encrypted decentralized storage |
| Blockchain | ethers v6 | Wallet, chain interactions |

---

## 0G Integration

### 0G Compute — Sealed AI Inference

AI inference runs inside a **Trusted Execution Environment (TEE)** — the model processes your data but the server operator cannot see it. Responses are signed by the TEE's private key and verified client-side via `processResponse()`.

```typescript
// Create broker with wallet signer
const broker = await createZGComputeNetworkBroker(signer);

// Discover chatbot services
const services = await broker.inference.listService();

// One-time setup: deposit + acknowledge provider
await broker.ledger.depositFund(1);
await broker.inference.acknowledgeProviderSigner(providerAddress);

// Run inference (OpenAI-compatible API, sealed in TEE)
const headers = await broker.inference.getRequestHeaders(providerAddress);
const response = await fetch(`${endpoint}/chat/completions`, { ... });

// Verify TEE signature — proves sealed execution
const isValid = await broker.inference.processResponse(providerAddress, chatId);
```

### 0G Storage — Encrypted Memory

All memory is AES-256 encrypted **client-side before upload** — the 0G network never sees plaintext.

```typescript
// Generate key (client-side, never shared)
const key = crypto.getRandomValues(new Uint8Array(32));

// Upload encrypted data
const memData = new MemData(data);
const [tx, err] = await indexer.upload(memData, rpcUrl, signer, {
  encryption: { type: 'aes256', key },
});

// Download + decrypt + verify Merkle proof
const [blob, err] = await indexer.downloadToBlob(rootHash, {
  proof: true,
  decryption: { symmetricKey: key },
});
```

### 0G Chain — Testnet (Galileo)

| Parameter | Value |
|-----------|-------|
| Chain ID | `16602` |
| RPC | `https://evmrpc-testnet.0g.ai` |
| Explorer | `https://chainscan-galileo.0g.ai` |
| Faucet | `https://faucet.0g.ai` |

---

## Privacy Architecture

Halo's privacy guarantee is **cryptographic, not a promise**:

1. **Sealed Inference** — AI runs inside a TEE on 0G Compute. The model processes your data, but the server operator cannot see it. Responses are signed by the TEE's private key.

2. **Client-Side Encryption** — Memory is encrypted with AES-256 *before* upload to 0G Storage. The network never sees plaintext. You hold the encryption key in `chrome.storage.local` — it never leaves your device.

3. **Verifiable Proofs** — TEE attestation proves sealed execution. Merkle proofs verify storage integrity. Both are displayed in the privacy panel with real-time status.

4. **Zero Data Exposure** — Your page content goes directly to the TEE. No intermediary server reads it. No logs. No telemetry. The privacy panel shows "0 bytes exposed — ever."

---

## Development

```bash
pnpm dev              # Dev build with HMR
pnpm build            # Production build
pnpm pack:extension   # Pack as .zip for distribution
```

### Environment Variables

| Variable | Purpose | Default |
|----------|---------|---------|
| `VITE_DEV_MODE` | `true` = dev API, `false` = 0G Compute | `false` |
| `VITE_OPENAI_COMPATIBLE_API_URL` | OpenAI-compatible endpoint URL | — |
| `VITE_OPENAI_COMPATIBLE_API_KEY` | API key for the above | — |
| `VITE_OPENAI_COMPATIBLE_MODEL` | Model name (e.g., `glm-5.1`) | `glm-5.1` |

See [`.env.example`](.env.example) for all options.

---

## Demo

<div align="center">

[![Halo Demo](https://img.youtube.com/vi/8GwRRUqeBKo/maxresdefault.jpg)](https://youtu.be/8GwRRUqeBKo)

**▶ Watch the demo on YouTube →**

</div>

**The killer demo flow:**
1. Browse something sensitive (health, legal, financial)
2. Ask Halo to summarize
3. Flip to privacy panel: *"Data exposed: 0 bytes. Inference: sealed. Proof: verified."*

---

## Hackathon

Halo is built for the [Zero Cup](https://0g.ai/arena/zero-cup) hackathon by [0G Labs](https://0g.ai).

- **0G is load-bearing** — TEE-sealed inference and encrypted storage are the core of the privacy promise, not a bolt-on
- **Vibe coded** — built with AI assistance (opencode + GLM-5.1)
- **Browser extension format** — a differentiator; most entries are web apps

---

## License

MIT

---

<div align="center">

**[Report Bug](https://github.com/Adophilus/halo/issues)** · **[Request Feature](https://github.com/Adophilus/halo/issues)**

Built with privacy, powered by [0G](https://0g.ai).

</div>
