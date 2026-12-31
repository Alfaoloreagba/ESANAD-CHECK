# ESANAD Check

**Education Fact-Checking & Isnad-Inspired Source Verification**

ESANAD Check is a full-stack web application for education-focused fact-checking and source-lineage analysis. It helps students, parents, educators, and journalists verify scholarships, exam notices, admissions rules, school policies, accreditation claims, and campus news against official records.

It adapts classical Islamic *Isnad* provenance concepts (*chain of transmission*, *'Adalah*, *Dabt*, *Matn*, *Mutaba'at*) strictly as a modern journalistic verification framework—not for issuing formal Hadith rulings—paired with plain-English verdicts and mandatory human editorial sign-off.

---

## Key Features

- **Education-First Fact-Checking (`/api/verify`)**: Submit text claims, article links, screenshots, videos, or audio clips across six education desks (`Admissions & Exams`, `Scholarships & Aid`, `School Policies & Fees`, `Accreditation & Degrees`, `Curriculum & Science`, `Campus Safety & EdTech`).
- **Live Open-Web Search & Official Source Priority (`server/webSearch.ts`)**: Uses **Tavily**, **Exa**, or **Serper** when configured, automatically prioritizing official government, ministry, exam-board, university, and DOI research sources. Falls back seamlessly to zero-key **Google News RSS + Crossref + Wikipedia** if no search key is set.
- **Scholarship & Exam Scam Red-Flag Detection (`server/educationSafety.ts`)**: Detects upfront-fee requests, BVN/NIN/OTP/card prompts, urgency/forwarding language, leaked-exam claims, URL shorteners, and unofficial blog hosts claiming official authority—surfacing an **Education Verification & Safety** card with academic session and official portal links.
- **Separated Verdict & 4-Tier Isnad Scale**:
  - **Fact-Check Verdict**: `true`, `mostly_true`, `mixed`, `unverified`, `mostly_false`, `false`.
  - **Isnad Source-Chain Grade**: `sahih` (Verified), `hasan` (Supported), `daif` (Weak), `mawdu` (Fabricated).
- **Evidence-Only Transmission Chain & Citation Audit**: Visualizes documented links without inventing missing intermediaries, checks every citation URL against retrieved sources, and strips unsupported URLs.
- **IFCN-Aligned Transparency & SEO**: Dedicated **Transparency & Funding** page (`?view=transparency`), **Corrections**, **Privacy**, and **Terms** pages, dynamic Schema.org `ClaimReview` JSON-LD on reports, clean shareable `/report/:id` permalinks, and one-tap **WhatsApp / X / Facebook** sharing.
- **Mandatory Human Editorial Review**: AI findings stay preliminary until a verified human editor signs off via the Review Desk (`HumanReviewDesk` + `EditorialSignOffPanel`). Admin Console includes role management, site controls, audit logs, and legacy label cleanup.
- **6 Languages (with RTL Arabic)**: English (`en`), Arabic (`ar`), French (`fr`), Hausa (`ha`), Yoruba (`yo`), and Igbo (`ig`).

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide icons
- **Backend**: Express 4 (`server.ts`) + Vercel serverless functions (`api/*.ts`)
- **Database & Auth**: Firebase Firestore & Firebase Authentication (Google + Email/Password)
- **AI Providers** (configured server-side):
  - **Groq** (`GROQ_API_KEY`) — recommended free-tier primary provider (`openai/gpt-oss-120b`)
  - **Google Gemini** (`GEMINI_API_KEY`, `@google/genai`) — multimodal & fallback provider
  - **xAI Grok** (`XAI_API_KEY`) / **Mistral** (`MISTRAL_API_KEY`) — optional providers
- **Live Web Search**: **Tavily** (`TAVILY_API_KEY`, recommended free tier), **Exa** (`EXA_API_KEY`), or **Serper** (`SERPER_API_KEY`), with automatic Google News RSS + Crossref + Wikipedia fallback
- **Security**: Server-side Firebase ID token verification (`server/firebaseAuth.ts`), SSRF-safe URL validation, prompt-injection delimiter handling, strict Firestore rules (`firestore.rules`), and sliding-window rate limiting

---

## Project Structure

```text
.
├── .env.example                 # Environment variable template (no secrets)
├── .gitignore                   # Excludes node_modules, dist, logs, .env*, .aistudio/
├── api/                         # Serverless API handlers (health, verify, crosscheck)
├── docs/TECHNICAL_DOCS.md       # Extended technical architecture notes
├── firestore.rules              # Deployed Firestore security rules
├── index.html                   # HTML entry point, OG meta, WebApplication JSON-LD
├── public/                      # og-card.jpg, robots.txt, sitemap.xml
├── server.ts                    # Express server, security headers, /report/:id redirect
├── server/
│   ├── educationSafety.ts       # Official host matching, scam red flags, academic session parser
│   ├── engine.ts                # Multi-provider AI routing, grounding & report pipeline
│   ├── firebaseAuth.ts          # Server-side Firebase ID token verifier
│   ├── httpHelpers.ts           # Security headers & HTTP utilities
│   ├── validation.ts            # Schema normalization, SSRF checks, rate limiting
│   └── webSearch.ts             # Tavily/Exa/Serper + News RSS/Crossref/Wikipedia fallback
├── src/
│   ├── App.tsx                  # App shell, URL routing (/report/:id + ?view=), Firestore sync
│   ├── auth/                    # Firebase Auth context & modal
│   ├── components/              # Intake, Archive, Report, Review Desk, Admin, Policy, Methodology
│   ├── i18n/                    # 6-language bundles (en, ar, fr, ha, yo, ig) + RTL support
│   ├── lib/firestoreService.ts  # Firestore persistence, roles & legacy migration
│   ├── types/esanad.ts          # Shared TypeScript interfaces
│   └── utils/                   # Verdict metadata, URL safety, Markdown export, media helpers
└── vercel.json                  # Vercel build, /report/:id redirect & SPA rewrites
```

---

## Getting Started Locally

### Prerequisites

- **Node.js 22.6+** for `npm start` (`node server.ts`), or **Node.js 20+** using `npm run dev` / `npx tsx server.ts`
- A **Groq API key** (free tier) or **Gemini API key**
- Recommended: a **Tavily API key** (free tier) for broad open-web search

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and fill in your credentials (never commit `.env`):

```bash
cp .env.example .env
```

| Variable | Required | Description |
| --- | --- | --- |
| `GROQ_API_KEY` | Recommended | Free-tier Groq API key (defaults to `openai/gpt-oss-120b`). |
| `GEMINI_API_KEY` | Optional | Google Gemini API key for multimodal analysis & fallback. |
| `TAVILY_API_KEY` | Recommended | Free-tier Tavily key for live open-web search. |
| `EXA_API_KEY` / `SERPER_API_KEY` | Optional | Alternative live web-search providers. |
| `XAI_API_KEY` / `MISTRAL_API_KEY` | Optional | Optional alternative AI providers. |
| `APP_URL` | Optional | Public hosted URL (used in headers & polite-pool User-Agent). |
| `CONTACT_EMAIL` | Optional | Contact email used in Crossref polite-pool User-Agent. |
| `PORT` | Optional | Server port (defaults to `3000`). |

### 3. Run in Development

```bash
npm run dev
```

### 4. Type Check & Production Build

```bash
npm run lint     # Runs tsc --noEmit
npm run build    # Builds frontend into dist/
NODE_ENV=production npm start
```

> **Note:** On hosts running Node 20 (without native TypeScript stripping), start the Express server with `NODE_ENV=production npx tsx server.ts`, or deploy via Vercel using `vercel.json` + `api/*.ts`.

---

## Post-Deployment Checklist

1. Add `GROQ_API_KEY`, `TAVILY_API_KEY`, and optional `GEMINI_API_KEY` / `APP_URL` in your hosting provider's environment settings.
2. Add your production domain to **Firebase Console → Authentication → Settings → Authorized domains** so Google sign-in works.
3. Update `public/robots.txt` and `public/sitemap.xml` with your final absolute domain URL.
4. Keep `firestore.rules` synced via Firebase CLI if modified.

---

## API Overview

| Method | Endpoint | Access / Rate Limit | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Returns service status, active AI provider, model, and active `webSearchProvider`. |
| `POST` | `/api/verify` | 10 / 10 min per IP (4.5 MB limit) | Verifies education claims, links, images, video keyframes, or audio with scam red-flag checks. |
| `POST` | `/api/crosscheck` | Firebase Auth Bearer token + 15 / 10 min per `uid:ip` (64 KB) | Runs a focused live evidence cross-check against retrieved sources. |
| `GET` | `/report/:id` | Public | Validates ID and redirects (`302`) to `/?view=verify&dossier=:id`. |

---

## Security Note

- `.gitignore` excludes `.env*` (keeping only `.env.example`) and `.aistudio/`.
- All AI and search API keys stay strictly server-side; the frontend only calls `/api/*`.
- `firestore.rules` enforces public read access only on visible reports, validates `educationContext` schema, and restricts moderation, roles, and settings to verified editorial staff.
