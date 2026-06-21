# Halo

> A privacy-first AI browsing companion that provably can't spy on you. Powered by 0G's sealed inference and encrypted storage.

[![Zero Cup](https://img.shields.io/badge/Zero%20Cup-2026-blue)](https://0g.ai/arena/zero-cup)
[![0G](https://img.shields.io/badge/Powered%20by-0G-purple)](https://0g.ai)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow)](LICENSE)

## What is Halo?

Halo is a Chrome browser extension that acts as your AI companion while you browse — it can summarize pages, answer questions, cross-reference sources, and draft replies. But unlike every other AI browsing tool, **your data never leaves your device unencrypted**.

| | Other AI Tools | Halo |
|---|---|---|
| **AI inference** | Data sent to OpenAI/Anthropic | Sealed in TEE via 0G Compute |
| **Memory** | Company's database | Encrypted on 0G Storage — you hold the key |
| **Verifiability** | Trust their privacy policy | Cryptographic proof (TEE attestation + Merkle proofs) |
| **Ownership** | Rented | Yours — portable, exportable, deletable |

## How It Works

```
You browse → Halo reads the page (content script)
           → AI processes it in TEE (0G Compute — sealed, encrypted)
           → Response verified via TEE signature
           → Memory encrypted & stored on 0G Storage
           → You get answers + cryptographic proof of privacy
```

## Built With

- **[0G Compute](https://docs.0g.ai/developer-hub/building-on-0g/compute-network/inference)** — TEE-sealed AI inference
- **[0G Storage](https://docs.0g.ai/developer-hub/building-on-0g/storage/sdk)** — Client-side encrypted memory
- **Chrome Extension (MV3)** — Side panel + content script
- **React + TypeScript + Tailwind CSS** — UI
- **Vite + @crxjs/vite-plugin** — Build tooling

## Quick Start

### Prerequisites
- [Node.js](https://nodejs.org/) >= 18
- [pnpm](https://pnpm.io/) (`npm i -g pnpm`)
- [MetaMask](https://metamask.io/) browser extension
- 0G testnet tokens from the [faucet](https://faucet.0g.ai)

### Install & Run

```bash
git clone <repo-url> halo && cd halo
pnpm install
pnpm dev
```

### Load in Chrome

1. Go to `chrome://extensions`
2. Enable **Developer mode** (top-right toggle)
3. Click **Load unpacked**
4. Select the `dist/` folder
5. Open any webpage and click the Halo icon in your toolbar

### Connect Wallet

When you first open Halo, it will prompt you to connect MetaMask. Make sure you're on the **0G Galileo Testnet** (Chain ID: `16602`). Get free test tokens at [faucet.0g.ai](https://faucet.0g.ai).

## Demo

*(Demo video coming soon)*

## Project Structure

```
halo/
├── src/
│   ├── manifest.json          # Chrome extension config (MV3)
│   ├── background/            # Service worker — the brain
│   ├── content/               # Page content extraction
│   ├── sidepanel/             # React UI (chat + privacy panel)
│   ├── lib/                   # 0G integration, AI, crypto utils
│   ├── store/                 # Zustand state management
│   └── types/                 # TypeScript definitions
├── docs/                      # Architecture & strategy docs
└── AGENTS.md                  # Full project context for AI agents
```

## Development

```bash
pnpm dev          # Dev build with HMR
pnpm build        # Production build
pnpm pack:extension  # Pack as .zip for distribution
```

## Privacy Architecture

Halo's privacy guarantee is cryptographic, not a promise:

1. **Sealed Inference** — AI runs inside a Trusted Execution Environment (TEE) on 0G Compute. The model processes your data, but the server operator cannot see it. Responses are signed by the TEE's private key.

2. **Client-Side Encryption** — Memory is encrypted with AES-256 *before* upload to 0G Storage. The network never sees plaintext. You hold the encryption key.

3. **Verifiable Proofs** — TEE attestation proves sealed execution. Merkle proofs verify storage integrity. Both are displayed in the privacy panel.

## Hackathon

Halo is built for the [Zero Cup](https://0g.ai/arena/zero-cup) hackathon by 0G Labs.

## License

MIT
