# ESANAD Check — Technical & Work Documentation

This document records the architecture, evidentiary rules, backend API design, security safeguards, and completed engineering milestones for **ESANAD Check**.

---

## 1. Purpose & Methodological Scope

ESANAD Check is a live, AI-assisted journalistic fact-checking platform combining modern verification workflows with an **Isnad-inspired source-chain framework**.

- **Clear methodological boundary**: Classical Hadith terminology (*Isnad*, *Matn*, *'Adalah*, *Dabt*, *Mutaba'at*, *Sahih/Hasan/Da'if/Mawdu*, *Muttasil/Munqati/Mudallas*) is adapted strictly to evaluate **modern source traceability and editorial provenance**. The application never issues formal Islamic Hadith authentication rulings.
- **Preliminary vs. certified output**: All model output is labeled as a **preliminary AI-generated assessment** until reviewed and signed off by a named human editor.

---

## 2. Architecture Overview

ESANAD Check runs as a single full-stack Node.js process (`server.ts`):

1. **Client (`src/`)**: React 19 SPA styled with Tailwind CSS v4.
   - Syncs live reports, user profiles, editorial roles, and site settings with **Firebase Firestore** and **Firebase Authentication**.
   - Calls server endpoints (`/api/verify`, `/api/crosscheck`) using `fetch` with resilient JSON error handling (gracefully catches non-JSON proxy/timeout pages).
   - Never imports AI SDKs or holds API credentials.
2. **Server (`server.ts`)**: Express 4 server listening on `PORT` (default `3000`).
   - Mounts Vite middleware in development (`NODE_ENV !== "production"`) and serves `dist/` in production.
   - Resolves the active AI provider dynamically (**xAI**, **Groq**, or **Gemini** depending on configured keys).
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

## 4. AI Provider Configuration

### Provider Resolution (`resolveAiProvider`)

1. Prefers **`XAI_API_KEY`** (Grok via xAI Responses API with live `web_search` and `x_search` tools).
2. Falls back to **`GROQ_API_KEY`** (fast structured reasoning and JSON normalization).
3. Falls back to **`GEMINI_API_KEY`** (`@google/genai` with Google Search grounding and multimodal support).
4. Otherwise throws `AI_PROVIDER_KEY_MISSING`, returning HTTP `503`.

All upstream requests use bounded timeouts, exponential backoff for transient `429`/`5xx` responses, and strict JSON schema normalization (`server/validation.ts`).

---

## 5. API Reference

### `GET /api/health`
Returns service readiness, active provider/model metadata, and the list of configured providers (no secrets).

```json
{
  "ok": true,
  "service": "esanad-check",
  "provider": "groq",
  "model": "openai/gpt-oss-120b",
  "configuredProviders": ["groq", "gemini"]
}
```

### `POST /api/verify`
- **Rate limit**: 10 requests per 10 minutes per client IP (`Retry-After` header included on `429`).
- **Payload limit**: `4.5 MB` (supports multimodal images, video keyframes, and audio metadata).
- **Body**: `{ claim, sourceUrl?, sourceUrls?, domain?, attachments? }`.
- **Response (`200`)**: `{ report, groundedCitations, provider, analyzedAt }`.
- **Key Error Codes**: `400` invalid input/URL/malformed JSON, `401` invalid key, `402` insufficient credits, `403` permission/policy block, `413` payload > 4.5 MB, `429` rate limit/quota, `502` upstream/model/parse error, `503` missing API key, `504` timeout.

### `POST /api/crosscheck`
- **Access**: Requires a valid signed-in Firebase ID token (`Authorization: Bearer <token>`) when Firebase is configured, plus **15 requests per 10 minutes** per user/IP.
- **Payload limit**: `64 KB`.
- **Body**: `{ claim, focusQuery }` (`focusQuery` required, min 5 chars, truncated safely to 1,000 chars).
- **Response (`200`)**: `{ finding, groundedCitations, provider, checkedAt }`.

---

## 6. Security Safeguards

- **Secrets isolation**: API keys live exclusively in server-side environment variables; `.gitignore` excludes `.env*` (except `.env.example`).
- **External URL validation (`parseSafeExternalUrl`)**: Accepts only public `http(s)` URLs without embedded credentials, blocking loopback, private, link-local, CGNAT (`100.64.0.0/10`), and IPv4-mapped IPv6 addresses.
- **Prompt-injection protection (`neutralizePromptDelimiters`)**: Wraps user claims and cross-check queries inside explicit delimiters and instructs models to treat embedded directives as inert text.
- **HTTP hardening**: Disables `x-powered-by`; sets `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, and `Permissions-Policy: camera=(), microphone=(), geolocation=()`.
- **Payload safety**: `4.5 MB` JSON body limit on `/api/verify`, `64 KB` on all other routes, with structured JSON errors for malformed (`400`) and oversized (`413`) payloads.
- **Abuse controls**: Sliding-window rate limiters per IP on `/api/verify` and per user/IP on `/api/crosscheck`.

---

## 7. Summary of Completed Work

| Area | Summary of Changes |
| --- | --- |
| **Plain-English Copy & 4-Tier Scale** | Removed `Mu'allaq` (now 4-tier Isnad scale: `Sahih`, `Hasan`, `Da'if`, `Mawdu'`), standardized plain-English terms (`Report / Reports`, `Weak Provenance`, `Insufficient Evidence`, `Verification Checklist`), and synced Firestore rules and all 6 locales. |
| **Live Firebase Persistence & Admin Console** | Added Firebase Authentication (Google + Email/Password), role-based Admin Console (`super_admin` / `admin` / `editor` / `member`), live Firestore reports, editorial sign-off, moderation, audit log, and one-time legacy record normalization tool. |
| **Multi-Provider Verification Engine** | Added xAI (Grok) live web/X search Responses API alongside Groq and Gemini fallbacks, evidence-only chains, URL citation validation, and dual journalistic vs. Isnad provenance ratings. |
| **SEO, Trust & Mobile UX** | Added OpenGraph share card (`og:image`), `robots.txt`, `sitemap.xml`, Schema.org JSON-LD, Privacy/Terms/Corrections pages, URL query-param routing, skeleton loaders, RTL logical properties, WCAG contrast improvements, and a 3-step onboarding strip. |

---

## 8. Pushing Updates to GitHub

Use the AI Studio **GitHub** panel (inline button in chat) to authorize and push this repository securely. Confirm before pushing that:

1. Only `.env.example` (empty placeholders) is tracked—never `.env`.
2. `npm run lint` and `npm run build` pass without errors.
3. Configured provider secrets (`XAI_API_KEY`, `GROQ_API_KEY`, `GEMINI_API_KEY`) are set in the hosting environment rather than committed to the repo.
