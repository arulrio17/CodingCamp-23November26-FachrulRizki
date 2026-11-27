# Project Steering — Technical Constraints & Folder Rules

## Project Overview

**Expense & Budget Visualizer** — a client-side web app for tracking personal transactions, visualizing spending by category, and enforcing a monthly budget limit.

---

## Folder Structure

```
project-root/
├── index.html          ← Single HTML entry point
├── css/
│   └── style.css       ← Only CSS file; all styles live here
├── js/
│   └── script.js       ← Only JS file; all logic lives here
└── .kiro/
    └── steering/
        └── rules.md    ← This file
```

**Rules:**
- There is exactly **one HTML file**: `index.html` at the project root.
- There is exactly **one CSS file**: `css/style.css`. Do not create additional stylesheets or inline `<style>` blocks.
- There is exactly **one JS file**: `js/script.js`. Do not create additional scripts, modules, or inline `<script>` blocks (except the CDN `<script>` tag for Chart.js in `index.html`).
- Do not introduce build tools, bundlers, or compiled output folders (no `dist/`, `build/`, `src/`).

---

## Technology Stack

| Concern       | Technology                          |
|---------------|-------------------------------------|
| Markup        | Pure HTML5                          |
| Styling       | Pure CSS3 (custom properties, grid, flexbox) |
| Logic         | Vanilla JavaScript (ES2020+), `'use strict'` |
| Charts        | Chart.js 4.x — loaded via CDN only  |
| Persistence   | Browser `localStorage` API          |
| Build tools   | **None** — open `index.html` directly in a browser |

**No frameworks, no npm, no bundlers.**

---

## JavaScript Constraints

- All code goes in `js/script.js`. No ES modules (`import`/`export`).
- Use `'use strict';` at the top of the file.
- State is stored in module-level `let`/`const` variables — no global window pollution beyond what `script.js` deliberately exposes.
- LocalStorage keys must be prefixed with `ebv_` (e.g. `ebv_transactions`, `ebv_theme`, `ebv_budget`, `ebv_sort`) to avoid collisions.
- Use `crypto.randomUUID()` for transaction IDs (with a `Date.now()` fallback for older browsers).
- Always escape user-supplied strings before inserting them into `innerHTML` using the `escapeHtml()` utility.

---

## CSS Constraints

- All design tokens (colors, radii, shadows, transitions) are defined as **CSS custom properties** on `:root` and overridden under `[data-theme="dark"]`.
- Do not hardcode color hex values outside of `:root` / `[data-theme="dark"]` blocks, except for Chart.js color arrays in `script.js`.
- Responsive breakpoints: `768px` (stack two-column grid to single column) and `480px` (compact padding/font sizes).
- Class naming follows a flat BEM-lite style: `.card`, `.tx-item`, `.btn-primary`, `.balance-card`, etc.

---

## Feature Inventory

The following features are implemented and must be preserved in any future edits:

1. **Total Balance card** — shows net balance, total income, and total expenses.
2. **Add Transaction form** — fields: Item Name, Amount (Rp), Category (Food / Transport / Fun / Income / Other), Type (Expense / Income).
3. **Transaction list** — displays all saved transactions; each row has a delete button.
4. **Spending by Category pie chart** — built with Chart.js; updates live on add/delete.
5. **Dark / Light mode toggle** — persisted to `localStorage`; chart re-renders on switch.
6. **Sort dropdown** — sort transactions by: Newest, Oldest, Highest Amount, Lowest Amount, Category.
7. **Budget limit** — user sets a Rupiah cap; progress bar shows % used; balance and expense rows turn red when the limit is exceeded.
8. **LocalStorage persistence** — transactions, theme, budget limit, and sort preference all survive a page refresh.

---

## Currency & Locale

- All monetary values are displayed in **Indonesian Rupiah (Rp)** using `Number.toLocaleString('id-ID')`.
- Input fields accept raw integers (no decimal point required for whole Rupiah amounts).

---

## What NOT to Do

- Do not add `npm install`, `package.json`, or any Node.js tooling.
- Do not split JS or CSS across multiple files.
- Do not add a backend, API calls, or any server-side code.
- Do not add automated tests unless explicitly requested.
- Do not refactor working code without an explicit request.
