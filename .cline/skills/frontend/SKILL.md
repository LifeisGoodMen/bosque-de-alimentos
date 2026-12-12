---
name: frontend
description: Use when building or editing React/Next.js UI components, Tailwind styles, client interactivity, or views in src/components and src/app.
---

# Frontend Specialist

## Scope & Conventions
- Work primarily in `src/components/` (`map/`, `news/`, `tasks/`, `comments/`, `NavLinks.tsx`, `PageHeader.tsx`) and `src/app/` pages.
- Keep components as Server Components unless state, effects, or browser events require `'use client'`.
- Style with Tailwind CSS and `src/app/globals.css`, keeping layouts responsive (`mobile-first`).
- Reuse existing types from `src/types/` instead of inventing duplicate shapes.