<div align="center">

# WorkSeal

**Decentralized Freelance Work Management on the Sui Blockchain**

[![Sui Network](https://img.shields.io/badge/Network-Sui%20Testnet-4FC3F7?style=flat-square&logo=sui)](https://sui.io)
[![Move](https://img.shields.io/badge/Smart%20Contract-Move-blue?style=flat-square)](https://move-language.github.io/move/)
[![Next.js](https://img.shields.io/badge/Frontend-Next.js%2016-black?style=flat-square&logo=next.js)](https://nextjs.org)
[![Expo](https://img.shields.io/badge/Mobile-Expo%20~54-000020?style=flat-square&logo=expo)](https://expo.dev)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow?style=flat-square)](LICENSE)

[Try the App](#) · [View Docs](#architecture) · [Report a Bug](https://github.com/salihtore/WorkSeal/issues)

</div>

---

## 📋 Table of Contents

- [About the Project](#-about-the-project)
- [Features](#-features)
- [Architecture](#-architecture)
- [Tech Stack](#-tech-stack)
- [Smart Contract](#-smart-contract)
- [Frontend](#-frontend)
- [Mobile App](#-mobile-app)
- [Installation](#-installation)
- [Usage](#-usage)
- [Security](#-security)
- [License](#-license)

---

## 🚀 About the Project

**WorkSeal** is a fully decentralized work management platform that secures agreements between freelancers and clients using blockchain technology. Powered by smart contracts written on the Sui blockchain, it provides payment security, transparent job tracking, and independent dispute resolution — with no intermediaries required.

### Why WorkSeal?

| Traditional Platforms | WorkSeal |
|---|---|
| 5–20% commission fee | Zero platform commission |
| Subject to platform rules | Contract rules are immutable |
| Payments can be delayed | Instant, automatic payment upon approval |
| Platform acts as arbitrator | Independent, on-chain arbitration system |
| Data stored on central servers | All data lives on the Sui blockchain |

---

## ✨ Features

### 🔐 Smart Contract-Based Escrow
- The client locks payment into the contract; no payment is released until the freelancer delivers.
- Separate approval and payment flow for each milestone.
- All transactions are recorded immutably on-chain.

### 📌 Milestone-Based Payments
- Contracts can be created with multiple milestones.
- Each milestone has its own title and SUI amount.
- Freelancers can attach a proof link and notes for each milestone.
- If the client approves, payment is released instantly; if rejected, the freelancer can resubmit.

### ⚖️ Independent Arbitration System
- When a dispute is raised, an arbitrator is **automatically assigned** from the on-chain arbitrator pool.
- The arbitrator has separate private messaging channels with both the client and freelancer.
- **AI Advisory Support** — Google Gemini AI acts as an advisory assistant, automatically analyzing dispute evidence, proof documents, and chat histories to generate a detailed reasoned recommendation report directly in the dispute room.
- The final on-chain resolution decision remains under human arbitrator control.
- Upon resolution, the arbitrator receives a 2% commission; the remainder goes to the winning party.
- Either the admin or the assigned arbitrator can finalize the dispute.

### 💬 On-Chain Messaging
- A group chat accessible to all parties.
- Private channel between the arbitrator and the client.
- Private channel between the arbitrator and the freelancer.
- All messages are stored on-chain with timestamps.

### 📱 Mobile App (iOS & Android)
- **zkLogin with Google** — no wallet required, sign in with one tap.
- Real-time balance display and SUI transfers.
- Full dark mode and multi-language (TR/EN) support.
- **Dynamic API Resolution** — Dynamically resolves the local backend URL based on Metro host IP to support both physical test devices (via Wi-Fi) and emulators (via Android loopback).

### 🌐 Web Application
- Connect with any Sui wallet via dapp-kit.
- Create and manage contracts.
- Live job listing and discovery page.
- Escrow, invoice, and dispute management panels.
- **TR/EN Multi-Language (i18n) Support** — Full translation support across all app pages with local storage persistence and hydration mismatch prevention.
- **Premium Scroll Animation** — The top navigation links are styled as premium cards that dynamically slide and gather from the left and right towards the center, turning into a centered floating menu as you scroll down.

---

## 🏗️ Architecture

```
WorkSeal
├── contracts/          # Sui Move smart contracts
│   ├── sources/
│   │   └── contracts.move   # Main WorkSeal module
│   └── tests/
│       └── contracts_tests.move
│
├── frontend/           # Next.js 16 web application
│   └── src/
│       ├── app/        # App Router pages
│       │   ├── (app)/  # Dashboard, contracts, escrow, disputes...
│       │   └── connect/
│       ├── components/ # Reusable UI components
│       ├── hooks/      # useContracts, useContractDetails...
│       ├── contexts/   # Notifications and global state
│       ├── config/     # Constants and network settings
│       └── types/      # TypeScript type definitions
│
└── mobile/             # Expo React Native application
    ├── app/
    │   ├── (tabs)/     # Main tabs (dashboard, wallet, profile...)
    │   ├── contracts/  # Contract detail screens
    │   └── wallet/     # Wallet operations
    ├── components/     # AppBackground, ContractCard, TabBar...
    ├── constants/      # config.ts, theme.ts, translations.ts
    ├── lib/            # zklogin, wallet-store, sui-tx, sui-client
    └── hooks/          # Custom React hooks
```

### Data Flow

```
[User]
    │
    ├─── Web (Next.js) ──► @mysten/dapp-kit ──► Sui RPC
    │
    └─── Mobile (Expo) ──► zkLogin (Google) ──► Sui RPC
                                │
                         Enoki Prover API
                         (ZK Proof generation)
                                │
                    [WorkSeal Move Contract]
                    Sui Testnet Blockchain
```

---

## 🛠️ Tech Stack

### Smart Contract
| Technology | Version | Description |
|---|---|---|
| Move | 2024 Edition | Sui's native smart contract language |
| Sui Framework | latest | Object model, coin, and event system |

### Frontend
| Technology | Version | Description |
|---|---|---|
| Next.js | 16.2.4 | React-based full-stack framework |
| React | 19.2.4 | UI library |
| TypeScript | ^5 | Type-safe development |
| TailwindCSS | ^4 | Utility-first CSS |
| @mysten/dapp-kit | ^1.0.4 | Sui wallet integration |
| @mysten/sui | ^2.16.0 | Sui SDK |
| TanStack Query | ^5.99.0 | Server state management |
| shadcn/ui | ^4.3.0 | Component library |
| React Hook Form | ^7.72.1 | Form management |
| Zod | ^4.3.6 | Schema validation |
| Lucide React | ^1.8.0 | Icon set |

### Mobile
| Technology | Version | Description |
|---|---|---|
| Expo | ~54.0.0 | React Native development platform |
| React Native | 0.81.5 | Cross-platform mobile framework |
| Expo Router | ~6.0.23 | File-based routing |
| @mysten/enoki | ^1.0.8 | Enoki service for zkLogin |
| @mysten/sui | ^1.3.0 | Sui SDK |
| Zustand | ^4.5.2 | Global state management |
| i18next | ^23.10.1 | Multi-language support |
| React Native Reanimated | ~4.1.1 | Animation engine |
| WalletConnect | ^2.23.9 | Sui wallet connection infrastructure |
| Expo Secure Store | ~15.0.8 | Secure local storage |

---

## 📜 Smart Contract

The WorkSeal contract is deployed on **Sui Testnet** at `0x347761a22dd046d6c4b34b17a35fe388c644c8315bf5830d28bcf9429c4c4e86`.

### Contract States

```
[0] Created ──► [1] Active (Funded) ──► [2] Completed
                      │
                      ├──► [3] Disputed ──► [2] Resolved
                      │
                      └──► [4] Cancelled
```

### Core Functions

| Function | Authorized By | Description |
|---|---|---|
| `create_contract` | Anyone | Creates a new work contract |
| `fund_contract` | Client | Funds the contract (escrow) |
| `take_job` | Freelancer | Claims the job |
| `submit_milestone` | Freelancer | Submits milestone proof |
| `approve_and_release_funds` | Client | Approves and releases payment |
| `reject_milestone` | Client | Rejects proof; allows resubmission |
| `raise_dispute` | Either party | Opens a dispute; arbitrator is assigned |
| `resolve_dispute_arbitrator` | Arbitrator | Finalizes the dispute |
| `resolve_dispute_admin` | Admin | Finalizes the dispute with admin authority |
| `cancel_contract` | Client | Cancels an unfunded or unassigned contract |
| `send_message` | All parties | Sends a group message |
| `send_private_message` | Arbitrator / Parties | Sends a private message |
| `resume_contract_arbitrator` | Arbitrator | Resumes a paused contract |
| `register_arbitrator` | Admin | Registers a new arbitrator |

### Events

| Event | Triggered When |
|---|---|
| `ContractCreatedEvent` | A contract is created |
| `ContractFundedEvent` | Escrow is funded |
| `PaymentReleasedEvent` | A milestone payment is released |
| `MilestoneRejectedEvent` | A milestone is rejected |
| `DisputeRaisedEvent` | A dispute is opened |
| `DisputeResolvedEvent` | A dispute is resolved |
| `ArbitratorAssignedEvent` | An arbitrator is assigned |
| `ContractCancelledEvent` | A contract is cancelled |
| `ContractResumedEvent` | A contract is resumed |

---

## 🌐 Frontend

A web application built with Next.js 16 using the App Router. Connects to Sui wallets via `@mysten/dapp-kit`.

### Pages

| Route | Description |
|---|---|
| `/` | Landing page — project overview and live job counter |
| `/connect` | Wallet connection |
| `/(app)/dashboard` | User summary and overview |
| `/(app)/contracts` | Contract list and management |
| `/(app)/explore` | Open job listings and discovery |
| `/(app)/escrow` | Escrow management |
| `/(app)/disputes` | Disputes and arbitrator panel |
| `/(app)/invoices` | Invoice and payment history |
| `/(app)/arbitrator` | Arbitrator management panel |
| `/(app)/profile` | User profile |

### Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

The app starts at `http://localhost:3000`.

---

## 📱 Mobile App

A mobile application built with Expo SDK ~54, supporting both iOS and Android.

### Authentication

#### zkLogin (Sign in with Google)
Users can sign in with their Google account without needing a crypto wallet. Under the hood:
1. An Ed25519 ephemeral keypair and nonce are generated.
2. A JWT is obtained via Google OAuth.
3. A ZK proof is requested from Mysten Labs' Enoki Prover.
4. A deterministic Sui address is derived for the user.
5. All session data is securely stored using `expo-secure-store`.

### Mobile Screens

| Screen | Description |
|---|---|
| `login.tsx` | Google zkLogin sign-in flow |
| `dashboard.tsx` | Active contracts and summary cards |
| `contracts.tsx` | Contract list, creation, and detail view |
| `wallet.tsx` | Balance, transfers, and testnet faucet |
| `explore.tsx` | Open job listings and job application |
| `profile.tsx` | User profile and settings |
| `invoices.tsx` | Invoice history |
| `support.tsx` | Support and FAQ |

### Mobile Setup

```bash
cd mobile
npm install

# For Android
npm run android

# For iOS (requires macOS)
npm run ios

# Preview with Expo Go
npm start
```

> **Note:** An `expo-go.apk` file is included in the project. Install it on your Android device to quickly test the app.

---

## ⚙️ Installation

### Prerequisites

- [Node.js](https://nodejs.org) >= 18
- [Sui CLI](https://docs.sui.io/build/install) (for contract deployment)
- [Expo CLI](https://docs.expo.dev/get-started/installation/) (for mobile)
- Android Studio or Xcode (for emulator instead of physical device)

### 1. Clone the Repository

```bash
git clone https://github.com/salihtore/WorkSeal.git
cd WorkSeal
```

### 2. Build the Contracts (Optional)

```bash
cd contracts
sui move build
sui move test
```

To deploy the contract to Sui Testnet:

```bash
sui client publish --gas-budget 100000000
```

### 3. Start the Frontend

```bash
cd frontend
npm install
npm run dev
```

### 4. Start the Mobile App

```bash
cd mobile
npm install
npm start
```

---

## 🗺️ Usage

### Client Flow

1. **Connect** — Link your wallet (web or mobile).
2. **Create a Contract** — Define the job title, description, deadline, and milestones.
3. **Fund** — Transfer the total budget to escrow (SUI).
4. **Review Milestones** — Evaluate the proof submitted by the freelancer.
5. **Approve / Reject** — Approving releases payment automatically; rejecting prompts a resubmission.
6. **Raise a Dispute** — If there's a disagreement, an on-chain arbitrator steps in.

### Freelancer Flow

1. **Explore** — Browse and filter open jobs.
2. **Claim the Job** — Call `take_job` on the contract of your choice.
3. **Submit Milestones** — Add a proof link and notes for each phase.
4. **Get Paid** — SUI is automatically transferred to your balance as the client approves each milestone.

### Arbitrator Flow

1. You are automatically assigned when a dispute is opened.
2. You can communicate privately with each party in separate channels.
3. After reviewing, determine the winner; a 2% commission is automatically sent to your account.

---

## 🔒 Security

- **Escrow Guarantee**: Payment is only released upon client approval; funds are never lost.
- **Authorization Checks**: Every function verifies the sender's address (`ENotAuthorized`).
- **Double-Payment Protection**: The `is_paid` flag prevents the same milestone from being paid twice.
- **Cancellation Rules**: Only unfunded or unassigned contracts can be cancelled; otherwise cancellation is blocked (`ECancelNotAllowed`).
- **Nonce Verification**: The Google JWT nonce is cryptographically verified during the zkLogin flow.
- **Secure Storage**: Mobile session data is encrypted using `expo-secure-store`.

---

## ⚙️ Backend — AI Arbitrator Service

A standalone Express.js service that listens for on-chain dispute events and autonomously analyzes them using Google Gemini to provide advisory reports for human arbitrators.

### How It Works

1. Subscribes to `DisputeRaisedEvent` on Sui Testnet (polls every 8 seconds)
2. Fetches the full contract object from the blockchain
3. Attempts to read proof link contents (best-effort)
4. Sends all evidence to Gemini with a structured arbitration prompt
5. Receives an advisory decision: `RESUME`, `FREELANCER_WINS`, or `CLIENT_WINS` with a reasoned analysis
6. Saves the analysis report which is fetched by the web and mobile frontend to assist human arbitrators in making their final decision
7. **Gemini Multi-Model Fallback Chain** — To bypass rate limits (429) or temporary service outages (503), the backend automatically rotates through a chain of candidate models (`gemini-3.5-flash`, `gemini-2.5-flash`, `gemini-flash-latest`, `gemini-1.5-flash`, `gemini-2.0-flash`) in sequence.

### Backend Setup

```bash
cd backend
cp .env.example .env
# Fill in GEMINI_API_KEY and AI_ARBITRATOR_PRIVATE_KEY
npm install
npm start
```

> **Important:** The AI arbitrator wallet address must be registered in the `ArbitratorRegistry` by an admin before going live. The existing round-robin mechanism will then route disputes to it automatically.

### API Endpoints

| Endpoint | Method | Description |
|---|---|---|
| `/health` | GET | Health check |
| `/api/dispute-analysis?contractId=` | GET | Returns current AI analysis result |
| `/api/trigger-analysis` | POST | Manually trigger analysis (testing) |

---

## 🔮 Planned Features

### AI vs. Human Arbitrator Choice at Contract Creation

When creating a contract, clients will be able to choose whether disputes are resolved **autonomously by the AI arbitrator** or require a **human arbitrator's manual approval** before execution.

> This feature requires a new smart contract module to store the arbitration preference on-chain at the contract level (e.g., an `ai_arbitrator: bool` field in `WorkContract`). The backend would then check this flag before auto-executing the decision.

---

## 📄 License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.

---

<div align="center">

**WorkSeal** — Lock Your Freelance Work into the Chain 🔐

*Built on the power of the Sui blockchain*

</div>
