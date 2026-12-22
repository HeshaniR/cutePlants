# CutePlants Nursery — Mobile Web App (PWA)

An offline-first mobile app for managing a small plant nursery business: capture potted plants with your phone camera, track supply expenses (pots, compost, stones, starter plants), share WhatsApp-ready plant price cards, and automatically split profits with your planter and sales helper.

## Key Features

- **Capture Plants & Pricing**: Take photos directly from your phone camera (or gallery), set the selling price in `Rs.`, and log per-plant material costs with 1-tap auto-fill from your supply purchases.
- **Supplies & Expenses Tracker**: Track bulk purchases of Pots, Compost, Stones, Plants, and Other items with automatic unit-cost calculation and supply-investment recovery tracking.
- **Unlimited Helpers & Flexible Profit Sharing**:
  1. Add as many team members as you need (planters, sales referrers, delivery helpers, or all-rounders) with fixed `Rs.` fees or `%` commissions, plus archive support.
  2. Reimburses your direct plant costs (pot & bought plant) first, deducts helper shares, and deducts bulk supplies (compost, stones, other) from overall Business Net Profit.
  3. Tracks running balances owed per helper and lets you record cash payouts.
- **WhatsApp Plant Cards**: Generate a clean branded price card image (`PNG`) for any plant to share directly on WhatsApp.
- **Offline-First & Private**: Stores all photos and records locally in IndexedDB on your phone, with JSON backup/restore and CSV spreadsheet exports.

## Running Locally & Testing

```bash
npm install
npm run dev

# Unit + React UI integration tests (Vitest + Testing Library)
npm test

# Real-browser responsive UI tests across Mobile (390x844), Tablet (768x1024), and Desktop (1280x800)
npm run build
npm run test:e2e

# Target a single viewport
npm run test:e2e:mobile
npm run test:e2e:tablet
npm run test:e2e:desktop

# Validate workspace skills, triggers, evals, and helper scripts
npm run test:skills
```

Open the local URL on your computer, or open the **Network** URL shown in the terminal on your phone (connected to the same Wi-Fi).

## Installing on Your Phone (Home Screen or Android APK)

### Option 1: Install as a PWA (Android & iPhone)
For full PWA offline install & camera access on mobile, host the built `dist/` folder on any free HTTPS static host (such as **Netlify**, **Cloudflare Pages**, or **Vercel**):

```bash
npm run build
```

Then open your HTTPS link on your phone:
- **Android (Chrome)**: Tap the **Install** button in the app header (or Chrome menu → *Add to Home screen*).
- **iPhone (Safari)**: Tap the **Share** button → *Add to Home Screen*.

### Option 2: Build an Android `.apk` (Capacitor)
```bash
npm run android:apk
```
The installable APK is generated at `android/app/build/outputs/apk/debug/app-debug.apk`.
You can also push to GitHub to trigger `.github/workflows/build-android-apk.yml` and download the APK from GitHub Actions.
