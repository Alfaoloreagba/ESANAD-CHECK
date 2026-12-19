# ESANAD Check — Technical & Work Documentation

This document records the architecture, evidentiary rules, backend API design, security safeguards, and completed engineering milestones for **ESANAD Check**.

---

## 1. Purpose & Methodological Scope

ESANAD Check is an AI-assisted journalistic fact-checking prototype combining modern verification workflows with an **Isnad-inspired provenance framework**.

- **Clear methodological boundary**: Classical Hadith terminology (*Isnad*, *Matn*, *'Adalah*, *Dabt*, *Mutaba'at*, *Sahih/Hasan/Da'if/Mawdu/Mu'allaq*, *Muttasil/Munqati/Mudallas*) is adapted strictly to evaluate **modern source traceability and editorial provenance**. The application never issues formal Islamic Hadith authentication rulings.
- **Preliminary vs. certified output**: All model output is labeled as a **preliminary AI-generated assessment** until reviewed and signed off by a named human editor.

---

## 2. Architecture Overview

ESANAD Check runs as a single full-stack Node.js process (`server.ts`):

1. **Client (`src/`)**: React 19 SPA styled with Tailwind CSS v4.
   - Manages dossier state and starter data (`seedDossiers.ts`) in browser `localStorage`, with safe backfilling when new schema fields are introduced.
   - Calls server endpoints (`/api/verify`, `/api/crosscheck`) using `fetch` with resilient JSON error handling (gracefully catches non-JSON proxy/timeout pages).
   - Never imports AI SDKs or holds API credentials.
2. **Server (`server.ts`)**: Express 4 server listening on `PORT` (default `3000`).
   - Mounts Vite middleware in development (`NODE_ENV !== "production"`) and serves `dist/` in production.
   - Resolves the active AI provider dynamically (`openrouter` preferred, `gemini` fallback).
   - Enforces security headers, 64 KB JSON payload limits, structured JSON parse error handling, and per-IP sliding-window rate limiters.
3. **Validation Layer (`server/validation.ts`)**:
   - Neutralizes prompt-injection delimiters before model invocation.
   - Validates and normalizes every AI JSON response against strict domain enums, bounds, and URL verification rules before returning data to the client.

---

## 3. Evidentiary Integrity Pipeline

Implemented across `server.ts`, `server/validation.ts`, and the frontend report views:

1. **Claim-by-Claim Decomposition (`claimBreakdown`)**: Complex reports are broken into 1–6 independently verifiable factual propositions, each with its own `rating`, `evidenceSummary`, `supportingSources`, `sourceUrls`, and `statusNote`.
2. **Dual Assessment Separation**:
   - `journalisticVerdict`: `{ rating, rationale }` — evaluates factual truth (`true`, `mostly_true`, `mixed`, `unverified`, `mostly_false`, `false`).
   - `provenanceAssessment`: `{ grade, chainCompleteness, rationale }` — evaluates source-lineage continuity (`complete`, `partial`, `incomplete`).
3. **Evidence-Only Transmission Chains (`isnadChain`)**:
   - Prohibits fabricating intermediate sources or publication dates.
   - Allows explicit `unknown` and `munqati` gap nodes when origins or links cannot be verified.
   - Requires a verified URL for `relationshipVerified` to remain true, and ensures `chainCompleteness` cannot report `complete` when unverified/gap links exist.
4. **Strict Citation URL Verification (`buildUrlVerifier`)**:
   - Cross-checks every URL emitted by the model against retrieved web-search `url_citation` annotations or the user-submitted `sourceUrl`.
   - Strips unverified/hallucinated URLs and records `unverified_removed` status instead of presenting them as live evidence.
5. **Explainable Source Scoring (`criteriaBasis`)**:
   - Every source receives 0–100 scores for `independence`, `precision`, `primaryAccess`, `transparency`, and `corroboration`.
   - Each numeric score carries an explicit evidentiary explanation in `criteriaBasis`.
6. **Human Editorial Sign-Off (`EditorialSignOffPanel.tsx`)**:
   - Displays AI preliminary banners separately from human-certified decisions.
   - Supports dual-verdict overrides (both journalistic rating and provenance grade).
   - Tracks editorial checklist verification across review states (including `amended` dossiers requiring 3 of 4 checklist items).
7. **Complete Markdown Export (`src/utils/reportExport.ts`)**:
   - `buildMarkdownReport` exports the claim, dual verdicts, `matnAnalysis` distortions, claim breakdown, Isnad chain, defects, per-criterion source scoring basis, URL validation summary, verified citations, and human review questions/notes.

---

## 4. AI Provider & OpenRouter Configuration

### Provider Resolution (`resolveAiProvider`)

1. Uses `OPENROUTER_API_KEY` if set (ignoring placeholder `MY_OPENROUTER_API_KEY`).
2. Otherwise checks if `GEMINI_API_KEY` begins with `sk-or-` and routes it through OpenRouter.
3. Otherwise falls back to `GEMINI_API_KEY` using `@google/genai` (`gemini-4-hydrogen` with `google_search` and optional `url_context` tools).
4. Otherwise throws `AI_PROVIDER_KEY_MISSING`, returning HTTP `503`.

### OpenRouter Execution Strategy (`runOpenRouterCompletion`)

- **Default Model**: `qwen/qwen3-coder` (overridable via `OPENROUTER_MODEL`).
  - Selected because it is the flagship Qwen3 model permitted by the active OpenRouter workspace guardrail policy and supports both tool calling and structured JSON output.
  - Lower-cost Qwen3 alternative on the same allowed list: `qwen/qwen3-coder-next`.
- **Bounded Web Search**:
  ```json
  {
    "type": "openrouter:web_search",
    "parameters": {
      "max_results": 5,
      "max_total_results": 10,
      "search_context_size": "medium"
    }
  }
  ```
  Bounding total results keeps multi-step search latency and token cost predictable while preserving `message.annotations[].url_citation` grounding links.
- **Timeout & Fallback Chain**:
  - Per-request `AbortController` timeout: **120 seconds** (raised from 55s after multi-part live verification measured ~70s).
  - Mode order: `web_search` → `json_object` → `plain`.
  - Auth failures (`401`, `403`) and timeouts (`AbortError`) fail immediately without triggering fallback calls.
  - Transient `429` and `5xx` errors retry with exponential backoff (`runWithRetry`, max 2 retries).
- **Guardrail Diagnostics**: OpenRouter workspace guardrail or data-policy rejections return HTTP `403` with actionable instructions pointing to `OPENROUTER_MODEL` and workspace guardrails.

---

## 5. API Reference

### `GET /api/health`
Returns service readiness and active provider/model metadata (no secrets).

```json
{
  "ok": true,
  "service": "esanad-check",
  "provider": "openrouter",
  "model": "qwen/qwen3-coder"
}
```

### `POST /api/verify`
- **Rate limit**: 10 requests per 10 minutes per client IP (`Retry-After` header included on `429`).
- **Body**:
  ```json
  {
    "claim": "Required string (10–4,000 characters)",
    "sourceUrl": "Optional public http(s) URL",
    "domain": "Optional desk hint (Public Policy | Science & Health | Historical & Quotes | Economics & Trade | Media & Viral | Geopolitics)"
  }
  ```
- **Response (`200`)**: `{ report, groundedCitations, provider, analyzedAt }`.
- **Key Error Codes**: `400` invalid input/URL/malformed JSON, `401` invalid key, `402` insufficient credits, `403` key permission or guardrail policy block, `413` payload > 64 KB, `429` rate limit/quota, `502` upstream/model/parse error, `503` missing API key, `504` timeout.

### `POST /api/crosscheck`
- **Rate limit**: 20 requests per 10 minutes per client IP.
- **Body**: `{ claim, focusQuery }` (`focusQuery` required, min 5 chars, truncated safely to 1,000 chars).
- **Response (`200`)**: `{ finding, groundedCitations, provider, checkedAt }`.

---

## 6. Security Safeguards

- **Secrets isolation**: API keys live exclusively in server-side environment variables; `.gitignore` excludes `.env*` (except `.env.example`).
- **SSRF & URL validation (`parseSafeExternalUrl`)**: Accepts only public `http(s)` URLs without embedded credentials, blocking loopback, private RFC1918, link-local, CGNAT (`100.64.0.0/10`), and IPv4-mapped IPv6 addresses. Applied to user-submitted `sourceUrl`, OpenRouter `HTTP-Referer`, and every extracted citation link.
- **Prompt-injection protection (`neutralizePromptDelimiters`)**: Wraps user claims and cross-check queries inside explicit `<untrusted_claim_input>` / `<untrusted_editor_query>` delimiters and instructs models to treat embedded directives as inert text.
- **HTTP hardening**: Disables `x-powered-by`; sets `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, and `Permissions-Policy: camera=(), microphone=(), geolocation=()`.
- **Payload safety**: 64 KB JSON body limit with structured JSON error middleware for malformed (`400`) and oversized (`413`) requests.
- **Abuse controls**: Sliding-window rate limiters per IP on both AI routes.

---

## 7. Summary of Completed Work

| Area | Summary of Changes |
| --- | --- |
| **UI Terminology & Copy** | Updated label to `Reference URL (optional)`, button to `Submit Claim`, and main heading to inline **`Fact-Checking Desk | Isnad-inspired provenance review`** (responsive across desktop and mobile). |
| **Core Verification Engine** | Upgraded to evidence-only transmission chains, citation-verified URLs, claim-by-claim decomposition, separated journalistic verdict vs. Isnad-inspired provenance assessment, per-criterion `criteriaBasis`, and preliminary AI vs. human-certified review workflow. |
| **Quality & Audit Fixes** | Added JSON error middleware, tightened CGNAT/IPv6 SSRF checks, enforced `relationshipVerified` URL requirement and `chainCompleteness` consistency, included `amended` in certified counts and 3-of-4 checklist gates, added dual-verdict editing, clipboard fallback, enriched starter dossiers with safe `localStorage` backfilling, and expanded Markdown exports. |
| **OpenRouter Migration** | Replaced Gemini-only / Groq configurations with OpenRouter, switched default model to `qwen/qwen3-coder` (verified allowed under workspace guardrails), enabled live `openrouter:web_search` citation extraction, added guardrail error handling, and updated `.env.example`. |
| **Timeout & Reliability Fix** | Resolved `AbortError` (`This operation was aborted`) on multi-part claims by bounding `openrouter:web_search` (`max_results: 5`, `max_total_results: 10`, `search_context_size: "medium"`), raising OpenRouter request timeout from 55s to 120s, preventing timeout fallback retries, and hardening frontend JSON error parsing on `/api/verify` and `/api/crosscheck`. |
| **Lockfile Check** | Verified `bun.lock` integrity (clean lockfile with valid entries, no corruption). |
| **GitHub Preparation** | Created `README.md` and `docs/TECHNICAL_DOCS.md`; verified `.gitignore` excludes `.env*` secrets. |

---

## 8. Pushing Updates to GitHub

Use the AI Studio **GitHub** panel (inline button in chat) to authorize and push this repository securely. Confirm before pushing that:

1. Only `.env.example` (empty placeholders) is tracked—never `.env`.
2. `npm run lint` and `npm run build` pass without errors.
3. Secrets (`OPENROUTER_API_KEY`, optional `OPENROUTER_MODEL`, `GEMINI_API_KEY`) are configured in the target hosting environment rather than committed to the repo.
