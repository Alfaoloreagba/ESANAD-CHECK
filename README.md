# ESANAD Check

**Fact-Checking Desk | Isnad-inspired provenance review**

ESANAD Check is a full-stack web application for AI-assisted journalistic fact-checking and source-lineage analysis. It adapts classical Islamic *Isnad* provenance concepts (*chain of transmission*, *'Adalah*, *Dabt*, *Matn*, *Mutaba'at*) strictly as a modern analytical framework—not for issuing formal Hadith authentication rulings—alongside standard journalistic verdicts and mandatory human editorial review.

---

## Key Features

- **Claim Intake & Live Verification (`/api/verify`)**: Submit a claim or excerpt with an optional **Reference URL (optional)** and subject desk hint to generate a structured verification dossier.
- **Claim-by-Claim Breakdown**: Complex multi-part statements are decomposed into independently verifiable factual propositions, each with its own journalistic rating and evidence summary.
- **Separated Verdict & Provenance Assessment**:
  - **Journalistic Fact-Checking Verdict** (`true`, `mostly_true`, `mixed`, `unverified`, `mostly_false`, `false`) focused on factual accuracy.
  - **Isnad-Inspired Provenance Grade** (`sahih`, `hasan`, `daif`, `mawdu`, `muallaq`) focused on source-lineage traceability and chain completeness (`complete`, `partial`, `incomplete`).
- **Evidence-Only Transmission Chain (`IsnadChainGraph`)**: Visualizes documented transmission steps without inventing missing intermediaries; gaps and undocumented origins are explicitly marked as `unknown` or `munqati`.
- **URL Validation Against Retrieved Evidence**: Every source URL in a generated report is verified against retrieved web-search citations or the user-submitted reference URL; unsupported URLs are stripped and flagged rather than displayed as verified evidence.
- **Transparent Source Credibility Scoring**: Evaluates sources across five criteria (*independence*, *precision*, *primaryAccess*, *transparency*, *corroboration*), each paired with a plain-language evidentiary justification (`criteriaBasis`).
- **Targeted Cross-Checks (`/api/crosscheck`)**: Editors can run focused live web searches against a specific claim proposition or transmission link directly from the dossier view.
- **AI Preliminary vs. Human-Certified Editorial Sign-Off**: Clear visual separation between preliminary AI-generated findings and human-certified editorial decisions, with an interactive review checklist, dual-verdict overrides, and editorial notes.
- **Archive & Report Export**: Browse, filter, and search saved dossiers (persisted locally in browser `localStorage`) and export complete Markdown verification reports.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide icons
- **Backend**: Express 4 running on Node.js via `tsx` (`server.ts`)
- **AI Providers**:
  - **OpenRouter** (primary default): `qwen/qwen3-coder` with `openrouter:web_search` tool grounding and automatic fallbacks (`json_object` → `plain`)
  - **Gemini API** (fallback via `@google/genai` when no OpenRouter key is configured)
- **Validation & Security**: Custom server-side schema normalization, URL/SSRF filtering, prompt-injection delimiter neutralization, and sliding-window IP rate limiting (`server/validation.ts`)

---

## Project Structure

```text
.
├── .env.example              # Environment variable template (no secrets)
├── .gitignore                # Ignores node_modules, dist, logs, and .env* files
├── index.html                # App HTML entry point
├── metadata.json             # App metadata and capability declarations
├── package.json              # Scripts and dependencies
├── server.ts                 # Express server, AI routing, API endpoints, Vite dev middleware
├── server/
│   └── validation.ts         # Schema validation, URL/SSRF verification, prompt sanitization
├── src/
│   ├── App.tsx               # Main application shell, state, and localStorage persistence
│   ├── main.tsx              # React entry point
│   ├── index.css             # Tailwind CSS entry
│   ├── components/
│   │   ├── ArchiveView.tsx           # Dossier archive, filtering, and search
│   │   ├── ClaimIntakeView.tsx       # Fact-Checking Desk submission form
│   │   ├── DossierReportView.tsx     # Detailed dossier report and targeted cross-checks
│   │   ├── EditorialSignOffPanel.tsx # Human review checklist and dual-verdict sign-off
│   │   ├── HumanReviewDesk.tsx       # Editorial review queue and status tracking
│   │   ├── IsnadChainGraph.tsx       # Interactive chain-of-transmission visualization
│   │   ├── MethodologyView.tsx       # Analytical framework & methodology reference
│   │   └── TopBar.tsx                # Primary navigation bar
│   ├── data/
│   │   └── seedDossiers.ts           # Example starter dossiers
│   ├── types/
│   │   └── esanad.ts                 # Shared TypeScript interfaces
│   └── utils/
│       ├── reportExport.ts           # Complete Markdown export & download helpers
│       └── verdictMeta.ts            # Labels, colors, URL safety checks, and derived scores
└── docs/
    └── TECHNICAL_DOCS.md     # Detailed architecture, API, security, and milestone docs
```

---

## Getting Started Locally

### Prerequisites

- Node.js 20+ (or Bun)
- An **OpenRouter API key** (recommended) or a billing-enabled **Gemini API key**

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and fill in your credentials (never commit `.env` to GitHub—it is ignored by `.gitignore`):

```bash
cp .env.example .env
```

| Variable | Required | Description |
| --- | --- | --- |
| `OPENROUTER_API_KEY` | Recommended | OpenRouter API key (`sk-or-...`). Takes priority over `GEMINI_API_KEY`. |
| `OPENROUTER_MODEL` | Optional | Overrides the default OpenRouter model (`qwen/qwen3-coder`). Example alternative: `qwen/qwen3-coder-next`. |
| `GEMINI_API_KEY` | Fallback | Used only if `OPENROUTER_API_KEY` is unset. An `sk-or-` key placed here is also detected as OpenRouter. |
| `APP_URL` | Optional | Public hosted URL passed as `HTTP-Referer` to OpenRouter (validated as a public `http(s)` URL). |
| `PORT` | Optional | Server listening port (defaults to `3000`). |

### 3. Run in Development

```bash
npm run dev
```

The server starts at `http://localhost:3000` with Express API routes and Vite middleware mounted together.

### 4. Type Check & Production Build

```bash
npm run lint     # Runs tsc --noEmit
npm run build    # Builds frontend into dist/
NODE_ENV=production npm start
```

---

## API Overview

| Method | Endpoint | Rate Limit | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | None | Returns service status, active provider (`openrouter`, `gemini`, or `unconfigured`), and active model name. |
| `POST` | `/api/verify` | 10 / 10 min per IP | Verifies a submitted claim (10–4,000 chars) with optional public reference URL and desk hint. |
| `POST` | `/api/crosscheck` | 20 / 10 min per IP | Runs a targeted live evidence cross-check for a specific proposition or link. |

See [`docs/TECHNICAL_DOCS.md`](./docs/TECHNICAL_DOCS.md) for full request/response details, evidentiary rules, security safeguards, and development history.

---

## Security Note

- `.gitignore` excludes `.env*` (keeping only `.env.example`) so secrets are never pushed to GitHub.
- All AI API keys stay strictly server-side; the frontend communicates exclusively with `/api/*`.
