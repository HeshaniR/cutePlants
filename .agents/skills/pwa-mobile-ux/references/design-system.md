# CutePlants Design System & Responsive Spec

## Color Tokens
- **Canvas Background**: `#F6F4EE` (warm linen)
- **Card Surface**: `#FFFFFF` with border `#E6E2D8`
- **Primary Brand Green**: `#1F5A3D` (buttons, active tabs, hero gradient start)
- **Secondary Leaf Green**: `#2D7A53` (progress bars, subtle highlights)
- **Soft Sage Tint**: `#EBF4EE` / `#E7F3EC` (chips, secondary CTAs, info banners)
- **Terracotta Accent**: `#C86D51` (sales referral badges, sold pills, WhatsApp price pill)
- **Warm Bulk Expense Tint**: `#FBF4EB` with text `#8A5A2B`
- **Primary Ink**: `#1A2620` | **Muted Ink**: `#64756C`

## Responsive Breakpoints Tested in Playwright
| Target | Viewport | Layout Rules |
| --- | --- | --- |
| **Android Compact** | `320 x 658` | Small budget Android phones & large display scaling; compact card padding, non-truncating Growth Stage title |
| **Android Common** | `360 x 800` | #1 Android width (Samsung Galaxy A/S, Redmi, Realme); 1-col plant cards, 2-col home grid, bottom-sheet modals |
| **Standard Mobile** | `390 x 844` | Standard portrait phone; 1-col plant cards, 2-col home grid, stacked search+filter |
| **Android Large** | `412 x 915` | #2 Android width (Pixel, Galaxy Ultra, OnePlus); generous portrait spacing |
| **Android Landscape** | `800 x 360` | Rotated phone; all modals (`max-h-[92dvh]` + scrollable body) and `PlantDetailModal` photo (`max-h-[38dvh]`) stay usable |
| **Tablet** | `768 x 1024` | `max-w-3xl`, 2-col plant/supply/profit grids, 4-col home ready-to-sell, inline search+filter |
| **Desktop** | `1280 x 800` | `max-w-5xl`, 3-col plant grid, 2-col ledger/supply grids, centered modal cards |

## Accessibility & Touch Targets
- Interactive controls should be at least `40-48px` tall on mobile for comfortable one-handed thumb use.
- Never disable pinch-to-zoom (`user-scalable=no` is forbidden in `index.html`).
- All modals must set `role="dialog" aria-modal="true" aria-label="..."`.
- All icon-only buttons must have an explicit `aria-label`.

## WhatsApp Plant Card Spec (`src/utils/image.ts`)
- Canvas size: `900 x 1160` PNG.
- Must display: nursery name, `AVAILABLE NOW` / `SOLD OUT` badge, cropped cover photo, high-contrast terracotta `Rs.` price pill, plant name, category + pot size, optional notes, and WhatsApp/phone line.
- Uses `navigator.share({ files })` on mobile with automatic PNG download fallback on desktop.
