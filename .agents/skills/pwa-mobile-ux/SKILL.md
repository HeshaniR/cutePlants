---
name: pwa-mobile-ux
description: >-
  Use this skill when designing, building, or modifying UI screens, modals,
  cards, navigation, responsive Mobile/Tablet/Desktop layouts, accessibility
  attributes, or WhatsApp shareable plant cards in CutePlants Nursery. Do NOT
  use for pure profit-formula or database migration tasks (use nursery-accounting)
  or hosting deployment (use deploy-pwa).
---

# CutePlants Mobile-First PWA UI & Accessibility Guidelines

Keep every screen, modal, and shareable card fast, touch-friendly, accessible, and visually cohesive across Mobile (`390x844`), Tablet (`768x1024`), and Desktop (`1280x800`).

## UI & UX Standards

1. **Botanical Palette & Visual Language**
   - Follow the exact color tokens and typography in [design-system.md](./references/design-system.md) (deep botanical green `#1F5A3D`, terracotta accent `#C86D51`, warm linen canvas `#F6F4EE`, crisp white cards `#FFFFFF`).
   - Maintain clear high contrast for outdoor/bright-sunlight nursery readability.

2. **Responsive Breakpoints (Zero Horizontal Overflow)**
   - Outer page shell: `max-w-lg md:max-w-3xl lg:max-w-5xl mx-auto px-4 md:px-6`.
   - Use adaptive multi-column grids on Tablet (`md:`) and Desktop (`lg:`) while keeping single/two-column thumb-friendly layouts on Mobile (`390px`).
   - Keep bottom navigation centered (`max-w-lg md:max-w-xl`) and leave `bottom-24` clearance for toast notifications above the raised center Camera FAB.

3. **Modals, Accessibility & Media Performance**
   - Every modal overlay MUST include `role="dialog"`, `aria-modal="true"`, and a descriptive `aria-label`.
   - Use bottom-sheet presentation on mobile (`items-end rounded-t-3xl`) transitioning to centered cards on larger screens (`sm:items-center sm:rounded-3xl`).
   - Add `loading="lazy" decoding="async"` to all plant card `<img>` elements.
   - Lazy-load newly added tabs and modals via `React.lazy` in `src/App.tsx` to preserve the initial bundle budget.

4. **Verification**
   - After any UI or layout change, run:
     ```powershell
     npm.cmd run test:ui
     npm.cmd run build
     npm.cmd run test:e2e
     ```
   - Confirm zero horizontal overflow across `mobile`, `tablet`, and `desktop` Playwright projects.

## Evals & Triggers

- Trigger benchmark: [triggers.json](./evals/triggers.json)
- Behavioral evals: [evals.json](./evals/evals.json)
