# CutePlants Accounting & Data Schema Reference

## Core Files
- Profit engine & helper ledger: `src/utils/profit.ts`
- IndexedDB storage & v1→v2 normalizer: `src/db/storage.ts`
- Backup & CSV exports: `src/utils/export.ts`
- Sanitization & security guards: `src/utils/security.ts`

## Exact Formulas

### 1. Per-Plant Direct Cost
```
directCost = potCost + basePlantCost + otherCost (+ legacy compostCost + legacy stonesCost if present)
```

### 2. Per-Sale Profit Division (`calculateSaleSplit`)
1. `materialReimbursement = directCost`
2. `totalFixedShares = sum(helper.rate for helpers where payType === 'fixed')`
3. Percentage commission base (`commissionBasis`):
   - `profit_after_materials_and_fixed` *(default)*: `max(0, salePrice - materialReimbursement - totalFixedShares)`
   - `profit_after_materials`: `max(0, salePrice - materialReimbursement)`
   - `sale_price`: `salePrice`
4. Each `%` helper earns `customAmount` (if explicitly overridden) or `Math.round(percentBase * (rate / 100))`.
5. `totalHelperShares = totalFixedShares + totalPercentShares`
6. `ownerNetProfit = salePrice - materialReimbursement - totalHelperShares`
7. `ownerTotalTakeHome = materialReimbursement + ownerNetProfit`

### 3. Overall Business Net Profit (`calculateBusinessNetProfit`)
```
bulkSuppliesTotal = sum(supply.totalCost where category in ['compost', 'stones', 'other'])
businessNetProfit = sum(soldPlant.sale.ownerNetProfit) - bulkSuppliesTotal
```

### 4. Helper Running Ledger (`buildHelperLedger`)
- Sold plants credit every entry in `plant.sale.helperShares`.
- Unsold plants credit fixed `pottingHelpers` **only** when `settings.pottingEarnsOn === 'potted'`.
- `owed = earned - sum(payouts for helperId)`.
- Archived helpers (`active === false`) remain visible if `earned > 0 || paid > 0`, and are hidden if unused.

## Schema & Backup Compatibility Checklist
- Any new field on `PlantItem`, `Helper`, `SupplyExpense`, `HelperPayout`, or `AppSettings` must have a safe default inside `normalizeDataset()` in `src/db/storage.ts`.
- Never allow raw untrusted strings into `photoDataUrl` — always pass through `sanitizeImageDataUrl()`.
- Never break v1 legacy backup import (`planterName`, `salesHelperName`, `pottedByPlanter`, `sale.planterEarned`, `payout.role`).
