---
name: deploy-pwa
description: >-
  Use this skill when the user asks to deploy, publish, release to HTTPS hosting
  (Netlify, Cloudflare Pages, or Vercel), bump the service worker offline cache
  version, or update the installed CutePlants PWA on their phone. Do NOT use for
  running local dev preview or for running the pre-release test/security gate
  alone (use release-check for verification).
---

# Deploy CutePlants PWA

Safely prepare and publish an updated CutePlants PWA build so installed Android and iOS home-screen apps receive the new version cleanly without stale cached bundles.

## Deployment Steps

1. **Bump the Service Worker Cache Version**
   Run [bump-sw-cache.mjs](./scripts/bump-sw-cache.mjs):
   - Preview first (dry run):
     ```powershell
     node .agents/skills/deploy-pwa/scripts/bump-sw-cache.mjs --dry-run
     ```
   - Apply bump:
     ```powershell
     node .agents/skills/deploy-pwa/scripts/bump-sw-cache.mjs
     ```
   This increments `CACHE_NAME` in `public/sw.js` (`cuteplants-pwa-vN` → `cuteplants-pwa-v(N+1)`), forcing old caches to clear on activate.

2. **Build Production Bundle**
   ```powershell
   npm.cmd run build
   ```
   Verify `dist/sw.js` reflects the bumped `CACHE_NAME` and `dist/index.html` includes the production CSP meta tag.

3. **Verify Release Artifacts**
   Run `node .agents/skills/release-check/scripts/verify-release.mjs` to ensure the built `dist/` folder is intact before uploading.

4. **Publish `dist/` Over HTTPS**
   - **Netlify Drop (manual)**: Drag `dist/` into `https://app.netlify.com/drop`.
   - **Netlify / Cloudflare CLI or Plugin**: Deploy the `dist/` directory (SPA fallback to `/index.html`, no build command needed if uploading `dist/` directly).
   - Confirm the deployed URL uses **HTTPS** (required for mobile camera and Home Screen PWA install).

5. **Post-Deploy Phone Update Note**
   Remind the user to open the app once while online on their phone so the new service worker activates, and to export a JSON backup in **Settings** before major schema upgrades.

## Evals & Triggers

- Trigger benchmark: [triggers.json](./evals/triggers.json)
- Behavioral evals: [evals.json](./evals/evals.json)
