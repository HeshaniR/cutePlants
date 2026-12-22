---
name: nursery-accounting
description: >-
  Use this skill whenever modifying profit calculations, helper commissions,
  potting fees, payout balances, supply cost categories (direct vs. bulk compost
  and stones), IndexedDB schema, JSON backup/restore migrations, or CSV exports
  in CutePlants Nursery. Do NOT use for pure visual/CSS styling edits (use
  pwa-mobile-ux) or deployment tasks (use deploy-pwa).
---

# CutePlants Nursery Accounting & Backup Safety

Enforce the core financial invariants and backwards-compatible storage rules of CutePlants Nursery whenever changing business logic or persistence.

## Non-Negotiable Rules

1. **Direct vs. Bulk Material Costs**
   - **Direct per-plant costs** (`Pot`, `Base Plant`, optional `Other Direct Cost`) are stored on each `PlantItem` and reimbursed to the owner first on sale.
   - **Bulk supplies** (`Compost`, `Stones`, `Other`) are NEVER asked per plant; they are logged in `Supplies` and deducted from overall **Business Net Profit** (`Owner Profit from Plant Sales − Bulk Supplies`).
   - Keep optional legacy `compostCost` / `stonesCost` fields readable in `getMaterialTotal()` for older backups.

2. **Generalized Unlimited Helpers (Never Hardcode Helper Count)**
   - Never hardcode fixed helper slots (like `planter` vs `sales`). All contributors come from the `helpers` store (`Helper[]`) and are recorded as `HelperAllocation[]` snapshots (`pottingHelpers` on plants, `helperShares` on sales, `helperId` on payouts).
   - Archiving a helper (`active: false`) must hide them from pickers while preserving their past earnings, payout history, and unpaid balance in `buildHelperLedger()`.

3. **Profit Split Order & Accounting Balance**
   - For every sold plant, enforce exact balance:
     `salePrice === materialReimbursement + totalHelperShares + ownerNetProfit`
   - Order: `Direct Costs → Fixed Helper Shares → Percentage Helper Shares → Owner Sale Profit`.
   - Clamp net-profit percentage commissions to `0` on loss sales (never generate negative commission).

4. **Storage, Security & Migration Safety**
   - Bump `DB_VERSION` in `src/db/storage.ts` for any new IndexedDB object store.
   - Update `normalizeDataset()` in `src/db/storage.ts` so older JSON backups (`v1` and `v2`) still restore cleanly with full sanitization (`sanitizeImageDataUrl`, `sanitizeText`, `sanitizeNonNegativeNumber`, `safeJsonParse`).
   - Keep `escapeCsv()` neutralizing Excel/Sheets formula injection (`=`, `+`, `@`, `\t`, `\r`, formula `-`).
   - Use incremental `O(1)` React state updates in `src/App.tsx` instead of calling `loadAllData()` after single writes.

5. **Detailed Reference & Verification**
   - Read [accounting-rules.md](./references/accounting-rules.md) for exact formulas and schema contracts.
   - After any accounting or storage change, verify:
     ```powershell
     npm.cmd test
     ```
     Confirm `profit.test.ts`, `export.test.ts`, `security.test.ts`, and `performance.test.tsx` all pass.

## Evals & Triggers

- Trigger benchmark: [triggers.json](./evals/triggers.json)
- Behavioral evals: [evals.json](./evals/evals.json)
