---
name: backend-supabase
description: Use when working on Supabase queries, server actions, auth/session checks, admin permissions, or database schema and migrations.
---

# Backend & Supabase Specialist

## Scope & Conventions
- Use `@/lib/supabase/server` on the server, `@/lib/supabase/client` on the client, and `@/lib/supabase/proxy` with `src/proxy.ts` for session handling.
- Check auth and role/permission helpers in `src/lib/auth.ts` and `src/app/admin/` before changing protected flows.
- Cross-check `supabase/schema.sql` and `notas/04-base-datos.md` before modifying queries or database definitions.
- Never expose secret/service keys to client code.

## Database Changes & Supabase SQL Editor
- Never execute or assume schema, column, index, trigger, or RLS changes exist in the live database until the user confirms they ran the SQL in the Supabase SQL Editor.
- When a feature or fix requires database changes, provide the exact SQL script first (and note any updates needed for `supabase/schema.sql` or `notas/04-base-datos.md`) before modifying TypeScript types, queries, server actions, or UI code.
- If a change is purely application code using already-existing columns and RLS policies, proceed directly after checking `supabase/schema.sql` and `notas/04-base-datos.md`.