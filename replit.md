# NEVERLATE.AI Workspace

## Overview

Full-stack AI-powered student assignment manager. Helps students track assignments, predict optimal start times, and prioritize tasks intelligently to avoid last-minute stress.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite + TailwindCSS + shadcn/ui
- **Routing**: Wouter
- **State management**: TanStack React Query

## Key Artifacts

- **`artifacts/neverlate`** — React frontend (served at `/`)
- **`artifacts/api-server`** — Express backend (served at `/api`)

## Features

1. **Assignment Tracking** — Full CRUD with title, subject, deadline, difficulty, estimated hours
2. **Smart Priority** — Rule-based scoring combining urgency, difficulty, and time remaining
3. **Start Time Prediction** — Suggests when to begin based on deadline + difficulty × procrastination buffer
4. **Daily Study Plan** — Recommends which assignments to work on today with reasons
5. **Deadline Monitoring** — Highlights overdue + upcoming deadlines
6. **AI Chatbot** — Rule-based chatbot providing study advice and planning help
7. **Calendar View** — Shows assignment deadlines across the month by priority color

## AI Logic

Located in `artifacts/api-server/src/lib/ai-logic.ts`:
- `calcPriorityScore()` — combines urgency (0-60pts) + difficulty (0-30pts) + time (0-10pts)
- `calcSuggestedStartDate()` — factors in difficulty multiplier × 1.3 procrastination buffer
- `generateTodaysPlan()` — picks top 5 overdue/urgent assignments with contextual reasons
- `generateChatResponse()` — pattern-matching chatbot with workload-aware responses

## DB Schema

- `assignments` table in `lib/db/src/schema/assignments.ts`

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally
- `pnpm --filter @workspace/neverlate run dev` — run frontend locally
