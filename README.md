# ProofDeck · 证据成稿
An Anna-native evidence-first slide authoring app for technical briefings. The author supplies numbered source notes; Anna's LLM produces a constrained JSON storyboard. The app validates structure and references, permits per-slide editing and optional targeted rewrites, and renders editable PowerPoint slides using PptxGenJS. Sample data is explicitly labeled and never billed.

## Run
Requires Node 22 and uv. Run `npm ci --legacy-peer-deps`, `npm run build`, `npm run validate`, and `npm test`. Use `npx anna-app dev` for local UI, or authenticate with `npx anna-app login --host https://staging.anna.partners` and run the official real-LLM harness. Publishing uses the official CLI, a verified user account and platform review.

`node tests/browser-smoke.mjs` runs an independent Chromium smoke test (Google Chrome and unzip required; use CHROME to override the executable). It checks manual editing, responsive widths 1440/1024/768/390, and downloads a real PPTX, verifying the editable text and speaker-note XML. This local test does not claim Anna staging integration or quota measurements.

## Design
One AI call for the initial deck, one optional call for a targeted rewrite. No auto retries; CU is shown from Anna metadata. Themes, editing and native PPTX export run locally. Source IDs are range-checked, not semantically verified; humans must review claims. Notes carry full referenced source text. The sample is synthetic and is not evidence of real AI execution.

## Privacy
The explicit material-only mode remains usable during provider outages and is labeled non-AI; it groups source notes without inventing claims, consumes no model credits, and preserves original notes for manual refinement. Staging testing on 2026-12-02 connected successfully to the official real-LLM harness, but the hosted default upstream model returned `APP_PROVIDER_ERROR` (404, model unavailable), including with a routing hint. This is not a successful AI-generation test. No external API key or substitute service was used.

The supplied brief is sent to Anna only after an explicit generation/rewrite action. The current deck is saved in the application's own Anna storage. No external LLM or third-party service.

