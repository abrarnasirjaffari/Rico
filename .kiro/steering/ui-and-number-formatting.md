---
inclusion: always
---

# Rico UI, Generative A2UI & Number Formatting Steering

1. **Design System (`brand.md`):**
   - Maintain calm, executive financial UI across both light (`#FFFFFF` / `#FAFAFA`) and dark (`#161618` / `#121214`) themes using `--rico-iui-*` alpha-stacked ink tokens.
   - Compose responses as interactive financial cards (Google A2UI v1.0, KPI summaries, filterable tables, action buttons) inside `RicoFrame13Canvas` and `RicoSplitWorkspace` (`RICO-Browser`, `RICO-DOC`, `RICO-Excel`).

2. **Numeric & Currency Display:**
   - Use `Geist Mono` with `tabular-nums` for all prices, budget ceilings, deltas, and formulas.
   - Format all fiat values, percentages, and deltas consistently through `src/lib/format-number.ts`.
