# Flower Monorepo

Simple website template monorepo using **npm workspaces**.

## Structure

- `apps/web` — Main website application (Vite + TypeScript)
- `packages/ui` — Shared UI components and base styles (`@flower/ui`)
- `packages/utils` — Shared helper utilities (`@flower/utils`)

## Commands

```bash
npm install
npm run dev      # Start development server for apps/web
npm run build    # Build all workspaces
npm run preview  # Preview production build
```
