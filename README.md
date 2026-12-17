# Memora AI — Intelligent Customer Support Agent with Long-Term Memory

Built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Hindsight Cloud** (`@vectorize-io/hindsight-client`), and **Groq** (`groq-sdk`).

## Features
- **Dashboard (`/`)**: Integration readiness overview, real-time memory + inference pipeline diagram, and customer bank directory.
- **AI Chat (`/chat`)**: Responsive split-pane customer support workspace that recalls long-term context from Hindsight Cloud, generates replies with Groq, and retains new interactions.
- **Customer Memory (`/memory`)**: Inspect stored facts (`world`, `experience`, `observation`), run semantic/temporal `recall` queries, `retain` manual notes, and run `reflect` synthesis.
- **Settings (`/settings`)**: Live connectivity tests (`/api/health?live=true`), model and recall-budget preferences, and server-side `.env.local` configuration guide.

## Getting Started

1. Copy `.env.example` to `.env.local` and fill in your credentials:
   ```env
   GROQ_API_KEY=...
   GROQ_MODEL=llama-3.3-70b-versatile
   HINDSIGHT_API_KEY=...
   HINDSIGHT_BASE_URL=https://api.hindsight.ai
   HINDSIGHT_DEFAULT_BANK_PREFIX=memora-customer
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```
