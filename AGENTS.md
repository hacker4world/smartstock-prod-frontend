# AGENTS.md

## Repo layout

- Root is the **SmartStock web dashboard**: Vite 5 + React 18 + TypeScript + Tailwind + shadcn/ui. Entry is `src/main.tsx` → `src/App.tsx`; `@` aliases `src/`.
- `backend/` is the NestJS 11 + TypeORM + PostgreSQL API. **It is a separate git repository** (own remote, branch `master`); make/commit backend changes from inside `backend/`, not the root repo.
- `mobile/` is empty. Root `README.md` is untouched Lovable boilerplate; `anvil.md` documents frontend UI conventions (still mostly accurate); `.anvil/project_overview.md` is partly stale (wrong DB/mobile paths).
- Dev servers: web on `http://localhost:8080` (`vite.config.ts`), API on `http://localhost:3000` (`PORT`). Web reads `VITE_API_BASE_URL` from root `.env`; backend CORS uses `CORS_ORIGINS` (must include the web origin). Auth is an httpOnly `access_token` cookie with `withCredentials: true` on both sides.

## Commands

Web (from repo root, uses `package-lock.json`):
- `npm run dev` — Vite dev server on port 8080.
- `npm test` — Vitest (`vitest.config.ts`, jsdom, setup `src/test/setup.ts`).
- Single test: `npx vitest run src/test/products/productStore.test.ts`
- `npm run build` — Vite build only; it does **not** typecheck.
- `npm run lint` is declared but currently **fails: no ESLint config exists** anywhere in root or `backend/`.
- Typecheck: `npx tsc -p tsconfig.app.json --noEmit` — currently has pre-existing errors (see caveats).

Backend (run inside `backend/`):
- `npm install`; copy `.env.example` → `.env`. Requires PostgreSQL (`DB_*`), `JWT_SECRET`; Redis (`REDIS_*`) is optional for local dev (notification queue falls back to direct delivery, AI conversation cache falls back to DB). AI vars are optional until AI features are used.
- `npm run start:dev` — Nest watch mode. `npm run build` — `nest build`.
- `npm test` — Jest, tests must live in `src/**/*.spec.ts` (colocated). Single test: `npx jest --runTestsByPath src/request-return-module/return.service.spec.ts`
- `npm run test:e2e` — separate config `test/jest-e2e.json`; boots full `AppModule`, so needs a working DB.
- `npm run seed` — ts-node seed (`src/seed.ts`), idempotently creates/backfills Super admin role, permissions and sample data. `npm run inject-admin` runs compiled `dist/scripts/inject-admin`, so run `npm run build` first.
- `npm run lint` — no ESLint config either; `npm run format` uses Prettier (`singleQuote`, `trailingComma: all`).

## Backend conventions

- TypeORM uses `synchronize: true` in both `app.module.ts` and `data-source.ts`; migrations are not used/current, so entity edits alter schema on boot.
- Global `ValidationPipe` has `whitelist`, `forbidNonWhitelisted`, `transform`: DTO fields need class-validator decorators, and unexpected body keys are rejected.
- Guards are opt-in per controller/route: add `@UseGuards(PermissionsGuard)` + `@RequirePermission(PermissionName.X)` (or `JwtAuthGuard`). There is no global auth guard.
- JWT is read from the `access_token` cookie, falling back to `Authorization: Bearer`. Permission names are duplicated in `backend/src/roles-module/permission.enum.ts` and `src/models/permissions.enum.ts`; keep both in sync, then run `seed`/`inject-admin` so Super admin gets new permissions.
- Responses use `successResponse(data, message)` → `{ message, data }`; paginated listings are `{ items, total, page, pageSize, lastPage }` returned from `POST .../list` with a list DTO.
- Feature modules use kebab-case folders (`*-module/`) with `controller`/`service`/`entities`/`dto`. Uploads are served from `backend/uploads/` at `/uploads/`; generated AI documents are forced to download via headers in `main.ts`.
- AI calls go through `src/common/ai` using an OpenAI-compatible endpoint (`AI_BASE_URL`, `AI_MODEL`, `AI_API_KEY`); module is `@Global()`.

## Frontend conventions

- User-visible text is **French**; code identifiers are English.
- Layering: `src/pages` and `src/components/modals` → per-component hooks in `src/hooks/<domain>/` → `src/services/*.service.ts` (use shared `apiClient` from `src/services/axios.client.ts`) → Zustand stores in `src/store/`. Types and Zod form schemas live in `src/models/` and `src/models/form-validations/`. Some newer pages (e.g. analytics) call services directly, but the hook → service → store pattern is the norm.
- Listing pattern (`src/store/productStore.ts` is the reference): paginated listing via POST `/list`, `createPageCache` for page navigation, reset+fetch page 1 on mount/unmount, search/filter resets page to 1 and clears cache, store updated locally after mutations. `useArticles.ts` shows the hook wiring.
- Modals/forms: `CustomSelect` for selects, Zod schema in `form-validations`, hook owns state/submit, `StatusBanner` for errors (API error → response `message`; network error → generic French message), spinner/disabled buttons while loading, success toast + store update.
- Auth/permissions: `useAuthStore` is in-memory only; `AuthGuard` restores the session via `getMe()` (`GET /accounts/me`) on refresh. Every protected route in `src/App.tsx` is wrapped in `<AuthGuard permission={PermissionName.X}>`; UI actions check `useAuthStore` permissions.
- Tests live in `src/test/` mirroring domains; setup mocks `matchMedia`, `ResizeObserver`, `scrollIntoView` (needed for Radix). Mock services before importing stores, e.g. the `vi.hoisted` pattern in `src/test/products/productStore.test.ts`.

## Known caveats

- Model import casing is inconsistent: files are lowercase (`family.model.ts`) but some imports use `@/models/Family.model` (and `createFamily.hook.ts` imports missing `@/models/categories.model`). This breaks `tsc` on Windows and would fail on case-sensitive filesystems; fix casing when touching those files.
- Do not trust `src/` imports of `@/models/...` to be case-insensitive in CI/Linux.
