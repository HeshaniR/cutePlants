---
name: release-check
description: >-
  Use this skill when the user asks to run a release check, pre-deploy audit,
  ship-readiness verification, full quality gate, or verify tests, security CSP,
  bundle size, and mobile/tablet/desktop responsive UI before releasing CutePlants
  Nursery. Do NOT use for quick single-file unit test runs during active feature
  coding or for actually deploying/uploading files to a host (use deploy-pwa for
  deployment).
---

# CutePlants Release Check

Run the complete quality, security, performance, and responsive UI gate before shipping any update to CutePlants Nursery.

## Release Gate Steps

1. **Run Unit, UI Integration, Security & Performance Tests**
   ```powershell
   npm.cmd test
   ```
   Verify all suites pass (`profit`, `format`, `export`, `security`, `performance`, component tests, and `App.ui.test.tsx`).

2. **Type-Check & Build Production Bundle**
   ```powershell
   npm.cmd run build
   ```
   Verify `tsc --noEmit` exits 0 and `dist/` contains code-split chunks.

3. **Run Automated Production Artifact Verification**
   Run [verify-release.mjs](./scripts/verify-release.mjs):
   ```powershell
   node .agents/skills/release-check/scripts/verify-release.mjs
   ```
   Checks:
   - `dist/index.html` contains the strict `Content-Security-Policy` meta tag (`script-src 'self'`, `object-src 'none'`).
   - `dist/manifest.webmanifest`, `dist/sw.js`, and `dist/icons/icon.svg` exist and are non-empty.
   - `dist/sw.js` defines a valid `cuteplants-pwa-v*` cache name and enforces same-origin caching.
   - Main entry JS chunk stays under the initial gzip budget (`<= 110 kB` gzipped).

4. **Run Real-Browser Responsive E2E Tests (Mobile, Tablet, Desktop)**
   ```powershell
   npm.cmd run test:e2e
   ```
   Confirms zero horizontal overflow and passing user flows across Mobile (`390x844`), Tablet (`768x1024`), and Desktop (`1280x800`).

5. **Report Summary**
   Report pass/fail counts for each gate (Vitest, Build + CSP/Bundle check, Playwright Mobile/Tablet/Desktop). Block release if any check fails.

## Evals & Triggers

- Trigger benchmark: [triggers.json](./evals/triggers.json)
- Behavioral evals: [evals.json](./evals/evals.json)
