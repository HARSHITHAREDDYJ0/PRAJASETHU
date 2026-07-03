# PRAJASETHU — Digital Civic Governance Portal

<div align="center">

🇮🇳 **Empowering citizens through secure digital governance**

![React](https://img.shields.io/badge/React-18-blue?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?logo=typescript)
![Vite](https://img.shields.io/badge/Vite-6-purple?logo=vite)
![Node.js](https://img.shields.io/badge/Node.js-Express-green?logo=node.js)
![License](https://img.shields.io/badge/License-MIT-yellow)

</div>

---

## Overview

PRAJASETHU (meaning "Bridge to the People" in Telugu) is a full-stack prototype of a **Digital India civic governance platform**. It simulates secure digital voting with liveness detection, citizen registration, tax management, civic engagement tools, and real-time election results — all built as a modern single-page application.

> **Demo/Prototype Notice:** This is a proof-of-concept application. No real votes are cast, no real SMS is sent, and no personal data is stored on any production server.

---

## Features

### 🗳️ Digital Voting System
- Citizen registration with OTP-based mobile verification (demo mode)
- **AI-powered liveness detection** using MediaPipe Face Landmarker — blink, look left/right, open mouth challenges
- Encrypted vote submission using AES-GCM with PBKDF2 key derivation
- Anonymized vote tallies stored in IndexedDB (no voter identity linkage)
- Encrypted vote payloads posted to a local Express demo server

### 🔐 Security Architecture
- Client-side AES-GCM encryption before any data leaves the browser
- Sensitive fields (`citizenId`, `aadharNumber`, etc.) are stripped/redacted server-side before storage
- RSA keypair generation helpers in `sec/` for demo key management
- Admin-only `/admin` endpoint with automatic field redaction
- One-time cleanup endpoint (`POST /admin/cleanup`) to sanitize legacy plaintext entries

### 📊 Civic Dashboard
- Election results with live vote tallies and charts (Recharts)
- Government transparency and governance tools
- Tax management interface
- Civic engagement and community services

### 🤖 AI Assistant
- Built-in ChatBot component for citizen support

### 🌐 Multilingual Support
- Language selector supporting multiple Indian languages

### 📱 Responsive Design
- Mobile-first UI built with Tailwind CSS and Radix UI primitives
- Indian flag color theming (saffron, white, green)

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, TypeScript, Vite 6 |
| UI Components | Radix UI, Tailwind CSS, shadcn/ui |
| Face Detection | MediaPipe Tasks Vision (Face Landmarker) |
| Charts | Recharts |
| Forms | React Hook Form |
| Crypto | Web Crypto API (AES-GCM, PBKDF2) |
| Storage | localStorage, IndexedDB |
| Backend | Node.js, Express |
| Icons | Lucide React |

---

## Getting Started

### Prerequisites

- Node.js 18+
- npm 9+

### Installation

```bash
git clone https://github.com/HARSHITHAREDDYJ0/PRAJASETHU.git
cd PRAJASETHU
npm install
```

### Running the Frontend

```bash
npm run dev
```

Opens at `http://localhost:5173` by default.

### Running the Demo Vote Server (optional)

The Express server receives encrypted vote payloads and stores them locally. It is **not required** to use the app but enables the server-side vote storage demo.

```bash
npm run server
```

Server starts at `http://localhost:4000`.

Available endpoints:
- `POST /api/votes` — store encrypted vote payload
- `GET /api/votes` — retrieve stored votes
- `POST /api/voterstore` — store plaintext voter summary (admin/testing)
- `GET /api/voterstore` — retrieve voter summaries
- `GET /admin` — admin view (fields redacted)
- `POST /admin/cleanup` — sanitize existing entries

---

## Demo Walkthrough

1. Open the app and fill in your name, email, and a 10-digit mobile number
2. Click **Send Demo OTP** — the OTP is `123456` (shown in the UI)
3. Enter the OTP and proceed to the **Digital Voting** section
4. Complete the **liveness detection** challenges (blink, look left/right, open mouth) using your webcam
5. Select a candidate and cast your vote
6. View anonymized tallies via the **View Votes** button

---

## Security Notes

- **Never commit private keys.** Use `sec/generate_keys_node.js` to generate keys locally.
- The `sec/private.pem` file is gitignored by default — keep it that way.
- Vote encryption uses a demo passphrase (`demo-passphrase`) stored in localStorage. Replace this with a proper KMS/HSM in production.
- The voterstore endpoint stores plaintext summaries for admin/testing purposes only — **disable this in any real deployment**.
- Liveness detection runs entirely in the browser — no camera frames are sent to any server.

```bash
# Generate demo RSA keypair (Node.js, cross-platform)
node sec/generate_keys_node.js
```

---

## Project Structure

```
PRAJASETHU/
├── src/
│   ├── components/
│   │   ├── VotingSystem.tsx       # Main voting flow
│   │   ├── LivenessCheck.tsx      # MediaPipe liveness detection
│   │   ├── SignupForm.tsx         # Citizen registration
│   │   ├── ElectionResults.tsx    # Live results & charts
│   │   ├── Dashboard.tsx          # Civic dashboard
│   │   ├── TaxManagement.tsx      # Tax services
│   │   ├── CivicEngagement.tsx    # Community tools
│   │   ├── ChatBot.tsx            # AI assistant
│   │   └── ui/                    # shadcn/ui primitives
│   ├── utils/
│   │   ├── crypto.ts              # AES-GCM encryption helpers
│   │   ├── indexedVotes.ts        # IndexedDB anonymized tallies
│   │   └── faceUtils.ts           # Face detection utilities
│   └── App.tsx                    # Root SPA with routing
├── server/
│   ├── index.js                   # Express demo vote server
│   └── votes_store.json           # Local encrypted vote store
├── sec/
│   ├── generate_keys_node.js      # RSA keypair generator
│   └── README.md                  # Security helper docs
└── index.html
```

---

## Screenshots

> Coming soon — run the app locally to see it in action.

---

## Roadmap

- [ ] Real OTP integration (Twilio / MSG91)
- [ ] Aadhaar-based eKYC simulation
- [ ] Multi-constituency support
- [ ] Production-grade key management (AWS KMS / HashiCorp Vault)
- [ ] Audit trail with cryptographic vote receipts
- [ ] PWA support for mobile

---

## Contributing

Pull requests are welcome. For major changes, please open an issue first to discuss what you'd like to change.

---

## License

MIT © [HARSHITHAREDDYJ0](https://github.com/HARSHITHAREDDYJ0)

---

<div align="center">
Made with ❤️ for Digital India
</div>
