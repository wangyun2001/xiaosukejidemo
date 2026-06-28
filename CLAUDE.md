# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

商机雷达 (Opportunity Radar) — an enterprise SaaS interactive prototype for automotive industry bid qualification pre-screening and opportunity management. **Frontend only** (no backend). All data, file parsing, auth, and agent results are local Mock; no real API calls.

## Commands

```bash
npm install
npm run dev              # Vite dev server (default port 5173)
npm run build            # tsc -b && vite build → dist/
npm run preview          # preview production build
npm run test             # vitest run (single run)
npm run test:coverage    # vitest run --coverage

# Run a single test file
npx vitest run src/workbenchModel.test.ts

# Run a specific test by name
npx vitest run -t "applyOpportunityFilters"
```

## Architecture

### Source Files (9 files, ~7300 lines total)

| File | Lines | Role |
|------|-------|------|
| `src/workbench.tsx` | ~3860 | **Largest file.** `WorkbenchShell` — the main dashboard shell with sidebar, tabs, and all tab-specific content panels (team, opportunities, monitoring, agents, templates, settings). Contains the agent graph canvas renderer. |
| `src/workbench-model.ts` | ~2030 | **Domain types + demo data + pure functions.** All TypeScript types (`Opportunity`, `Agent`, `TeamMember`, etc.), `createDemo*()` factory functions, and business logic (filters, stats, email building, agent architecture). |
| `src/App.tsx` | ~1030 | Top-level component: view routing, state initialization from demo factories, wizard flow, qualification view. Renders `WorkbenchShell` for the workbench view. |
| `src/ApiConfigTab.tsx` | ~370 | **Shared UI primitives** (`Badge`, `Button`, `Toggle`, `Chip`, `Modal`, `cx` helper) and API config tab content. These primitives are reused across the app. |
| `src/agent-graph-layout.ts` | ~300 | Pure geometry/transform functions for the agent graph canvas (node boxes, zoom, pan, edge paths). No React code — pure math. |
| `src/workbenchModel.test.ts` | ~350 | Unit tests for pure functions from both `workbench-model.ts` and `agent-graph-layout.ts`. |
| `src/styles.css` | ~13 | Tailwind CSS v4 import (`@import "tailwindcss"`) plus global resets and `animate-enter` keyframes. |
| `src/main.tsx` | ~10 | React entry point — mounts `<App />` into `#root`. |
| `src/vite-env.d.ts` | — | Vite client type reference. |

### State Management

No state library — all state lives in `App.tsx` via React `useState`. The App component is the single source of truth: wizard config, view routing, team members, opportunities, monitoring tasks, managed agents. It passes props down to child components.

`WorkbenchShell` in `workbench.tsx` receives all data + callbacks as props from `App`.

### View Routing

`App.tsx` uses a `View` union type (`'workbench' | 'wizard' | 'qualification' | 'success' | 'team' | 'opportunities' | 'monitoring'`) instead of React Router. The current view determines which top-level component renders.

### Data Flow

1. `workbench-model.ts` exports `createDemo*()` factory functions that return deep-cloned demo data
2. `App.tsx` initializes state from these factories on mount
3. All mutations flow through `setXxx` state setters passed as callbacks to child components
4. `localStorage` key `autobid-agent-demo-draft-v1` persists wizard draft (config + completed steps)

### Key Business Rules (must preserve)

- **Qualification gates**: FAIL results cannot be overridden by high scores into P0.资格结论在前，评分只对允许参与的项目生效。
- **Three-layer judgment**: 业务相关性 → 资格预审 → 商机评分 (G0-G4 gate rules, strict ordering)
- **100-point scoring**: 6 dimensions (业务匹配度/资质匹配度/项目预算/客户价值/时间紧迫度/数据可信度), weights must sum to 100
- **Human approval required**: System never auto-bids or auto-approves; all conclusions bind to evidence sources

### Design System

Primary color: `#0d3b87` (dark blue). Background: `#f5f7fb`. Components use Tailwind utility classes inline. Key UI primitives (`Badge`, `Button`, `Modal`, `Toggle`, `Chip`, `cx`) are defined in `src/ApiConfigTab.tsx`. Follow the existing Tailwind class patterns when adding UI.

### Test Patterns

Tests in `src/workbenchModel.test.ts` cover pure functions from both `workbench-model.ts` and `agent-graph-layout.ts`. Add tests for any new pure functions in the appropriate module's test section. Tests use vitest with no external mocking libraries.
