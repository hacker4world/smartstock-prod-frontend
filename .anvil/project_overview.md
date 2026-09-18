# Project Architecture & Engineering Overview

## 1. Project Summary
- **Purpose:** "SmartStock" — a construction-site inventory management platform. It tracks articles/products, classification (family/subfamily/category), supp
liers & manufacturers, warehouses & units, imports/exports, article requests & returns, construction sites/tasks, calendar events, notifications, and role-based permissions. A web dashboard is used by admins/managers; a mobile app lets site workers request/return articles.
- **Architecture:** Monorepo with three independent workspaces (no shared workspace config — each has its own `package.json` and `package-lock.json`): a NestJS backend API (`/backend`), a Vite + React web dashboard (`/src` at root), and an Expo React Native mobile app (`/mobile-app`).

## 2. Core Tech Stack
- **Languages:** TypeScript throughout (backend TS 5.7, web TS 5.8, mobile TS 6.0).
- **Frontend (web):** React 18, Vite 5 (SWC), React Router DOM 6, TanStack React Query 5, Zustand 5, shadcn/ui (Radix UI primitives) + Tailwind CSS 3, react-hook-form + zod, axios, socket.io-client, recharts, sonner, next-themes, lucide-react.
- **Frontend (mobile):** Expo SDK 57 / React Native 0.86 / React 19, Expo Router (file-based), React Native Paper (MD3), Zustand, AsyncStorage, @react-native-community/netinfo, expo-haptics.
- **Backend:** NestJS 11 (`@nestjs/platform-express`, `@nestjs/platform-socket.io`, `@nestjs/websockets`, `@nestjs/jwt`, `@nestjs/config`, `@nestjs/typeorm`), TypeORM 0.3, PostgreSQL (`pg`), class-validator/class-transformer, bcrypt, cookie-parser, multer, puppeteer (PDF document generation).
- **Database & ORM:** PostgreSQL via TypeORM (`synchronize: true`, `autoLoadEntities: true`).
- **Infrastructure:** None found (no Docker/CI configs). Backend serves static `/uploads/` (demandes, retours, sorties PDFs). Mobile has `eas.json` for Expo Application Services builds.

## 3. Directory Map & File Inventory (Where things live)

- `/` (Root): Web dashboard workspace. Holds `package.json`, `vite.config.ts`, `vitest.config.ts`, `tailwind.config.ts`, `tsconfig*.json`, `index.html`, `components.json` (shadcn). Note: stray artifacts `$(if`, `anvil.md`, `details.txt`, `bun.lockb` exist at root.
- `/src`: Web dashboard source (entry `main.tsx` → `App.tsx`).
  - `/src/pages`: Route-level screens — `Articles.tsx`, `ProductDetails.tsx`, `Index.tsx` (dashboard), `Login.tsx`, `Signup.tsx`, `Suppliers.tsx`, `SupplierDetails.tsx`, `Manufacturers.tsx`, `ManufacturerDetails.tsx`, `Sites.tsx`, `Calendar.tsx`, `Notifications.tsx`, `Permissions.tsx`
    - `/src/pages/accounts`: `VerifiedAccounts.tsx`, `PendingAccounts.tsx`, `AccountDetails.tsx`
    - `/src/pages/classement`: `Families.tsx`, `FamilyDetails.tsx`, `Subfamilies.tsx`, `SubfamilyDetails.tsx`, `Categories.tsx`, `CategoryDetails.tsx`
    - `/src/pages/config`: `Warehouses.tsx`, `WarehouseDetails.tsx`, `Unit.tsx`, `UnitDetails.tsx`
    - `/src/pages/imports`: `PendingImports.tsx`, `ConfirmedImports.tsx`, `PendingImportDetails.tsx`, `ConfirmedImportDetails.tsx`
    - `/src/pages/exports`: `PendingExports.tsx`, `ConfirmedExports.tsx`, `PendingExportDetails.tsx`, `ConfirmedExportDetails.tsx`
    - `/src/pages/requests`: `PendingRequests.tsx`, `ConfirmedRequests.tsx`, `PendingRequestDetails.tsx`, `ConfirmedRequestDetails.tsx`
    - `/src/pages/returns`: `PendingReturns.tsx`, `ConfirmedReturns.tsx`, `PendingReturnDetails.tsx`, `ConfirmedReturnDetails.tsx`
    - `/src/pages/history`: `ConstructionSiteHistory.tsx`
  - `/src/services`: One axios-based API service per domain — `axios.client.ts` (baseURL `http://localhost:3000`, `withCredentials`), `account.service.ts`, `p
roduct.service.ts`, `category.service.ts`, `family.service.ts`, `subfamily.service.ts`, `supplier.service.ts`, `manufacturer.service.ts`, `warehouse.service.t
s`, `unit.service.ts`, `construction-site.service.ts`, `import-export.service.ts`, `export.service.ts`, `request.service.ts`, `return.service.ts`, `calendar.service.ts`, `event.service.ts`, `notifications.service.ts`, `role.service.ts`
  - `/src/store`: Zustand stores mirroring services — `authStore.ts`, `productStore.ts`, `categoryStore.ts`, `familyStore.ts`, `subfamilyStore.ts`, `supplierS
tore.ts`, `manufacturerStore.ts`, `unitStore.ts`, `warehouseStore.ts`, `constructionSiteStore.ts`, `pendingImportStore.ts`, `confirmedImportsStore.ts`, `pendi
ngExportsStore.ts`, `confirmedExportsStore.ts`, `pendingRequestsStore.ts`, `confirmedRequestsStore.ts`, `pendingReturnsStore.ts`, `confirmedReturnsStore.ts`, `pendingAccountStore.ts`, `verifiedAccountStore.ts`, `notificationStore.ts`
  - `/src/hooks`: Domain data hooks (React Query wrappers) in folders: `articles/`, `categories/`, `families/`, `subfamilies/`, `suppliers/`, `manufacturers/`
, `units/`, `warehouses/`, `sites/`, `pending-imports/`, `confirmed-imports/`, `pending-exports/`, `confirmed-exports/`, `pending-requests/`, `confirmed-reque
sts/`, `pending-returns/`, `confirmed-returns/`, `pending-accounts/`, `verified-accounts/`; plus root files `useNotifications.tsx`, `useWebSocketNotification.ts`, `use-toast.ts`, `use-mobile.tsx`
  - `/src/models`: TypeScript domain types & Zod validations — `Account.model.ts`, `Product.model.ts`, `Category.model.ts`, `family.model.ts`, `Subfamily.mode
l.ts`, `Supplier.model.ts`, `Manufacturer.model.ts`, `Unit.model.ts`, `Warehouse.model.ts`, `Site.model.ts`, `ConstructionSite.model.ts`, `Task.model.ts`, `im
port.model.ts`, `export.model.ts`, `request.model.ts`, `return.model.ts`, `calendar.model.ts`, `Role.model.ts`, `permissions.enum.ts`, `global.model.ts`, `import-export.dtos.ts`; folder `form-validations/`
  - `/src/components`: `guards/AuthGuard.tsx`; `layout/` (`DashboardLayout.tsx`, `DashboardHeader.tsx`, `DashboardSidebar.tsx`); `dashboard/` (`StatCard.tsx`,
 `RevenueChart.tsx`, `FleetOverview.tsx`, `RecentReservations.tsx`); `modals/` with per-domain subfolders (articles, categories, exports, families, imports, m
anufacturers, requests, returns, roles, sites, subfamilies, suppliers, units, verified-accounts, warehouses) each containing `Create*Modal.tsx`, `*DetailsModa
l.tsx`, `Filter*Modal.tsx`; `reusables/` (`ConfirmActionModal.tsx`, `CustomSelect.tsx`, `DeleteConfirmation.tsx`, `status-banner.tsx`); `ui/` = full shadcn component library; plus `NavLink.tsx`, `ThemeToggle.tsx`
  - `/src/test`: `setup.ts`, `example.test.ts`
- `/backend`: NestJS workspace. `nest-cli.json`, `tsconfig.json`, `tsconfig.build.json`, `.prettierrc`, `.env`, `.env.example`, `test/app.e2e-spec.ts`, `test/jest-e2e.json`, `uploads/` (generated PDFs), `assets/logo.jpg`.
  - `/backend/src`: `main.ts`, `app.module.ts`, `app.controller.ts`, `app.service.ts`, `seed.ts`, `seed-test.tmp.ts`
  - `/backend/src/common`: `guards/jwt-auth.guard.ts`, `guards/permissions.guard.ts`, `decorators/require-permission.decorator.ts`, `jwt/jwt.module.ts`, `perm
issions/permissions.module.ts`, `websocket/` (`websocket.gateway.ts`, `websocket.module.ts`, `websocket.service.ts`), `document-generation/` (`document-genera
tion.service.ts`, `document.service.ts`, `documents.module.ts`, `company-config.ts`), `multer/multer.config.ts`, `enums/account-role.enum.ts`, `utils/success-response.ts`
  - `/backend/src/accounts-module`: `accounts.controller.ts`, `accounts.service.ts`, `accounts.module.ts`, `dto/` (`login.dto.ts`, `create-account.dto.ts`, `update-account.dto.ts`, `list-account.dto.ts`, `account-stats.dto.ts`), `entities/account.entity.ts`
  - `/backend/src/product-module`: `product.controller.ts`, `product.service.ts`, `stock-change.service.ts`, `product.module.ts`, `dto/` (create/update/list-product), `entities/` (`product.entity.ts`, `stock-change.entity.ts`)
  - `/backend/src/classification-module`: `family.*`, `subfamily.*`, `category.*` (controller/service each) + `classification.module.ts`, DTOs and `entities/` (`family.entity.ts`, `subfamily.entity.ts`, `category.entity.ts`)
  - `/backend/src/supplier-manufacturer-module`: `supplier.controller.ts`, `supplier.service.ts`, `manufacturer.controller.ts`, `manufacturer.service.ts`, DTOs, `entities/` (`supplier.entity.ts`, `manufacturer.entity.ts`)
  - `/backend/src/configuration-module`: `warehouse.controller.ts`, `warehouse.service.ts`, `unit.controller.ts`, `unit.service.ts`, DTOs, `entities/` (`warehouse.entity.ts`, `unit.entity.ts`)
  - `/backend/src/construction-site-module`: `construction-site.controller.ts`, `construction-site.service.ts`, `construction-site.service.spec.ts`, `task.controller.ts`, `task.service.ts`, DTOs (incl. `site-product.dto.ts`, `update-task-status.dto.ts`), `entities/` (`construction-site.entity.ts`, `task.entity.ts`)
  - `/backend/src/import-export-module`: `import.controller.ts`, `import.service.ts`, `export.controller.ts`, `export.service.ts`, DTOs, `entities/` (`import.entity.ts`, `import-item.entity.ts`, `export.entity.ts`, `export-item.entity.ts`)
  - `/backend/src/request-return-module`: `request.controller.ts`, `request.service.ts`, `request.service.spec.ts`, `return.controller.ts`, `return.service.ts
`, DTOs (incl. `create-mobile-product-request.dto.ts`, `turn-product-request-into-export.dto.ts`, `confirm-return.dto.ts`), `entities/` (`request.entity.ts`, `request-items.entity.ts`, `return.entity.ts`, `return-item.entity.ts`)
  - `/backend/src/notifications-module`: `notifications.controller.ts`, `notifications.service.ts`, `dto/`, `entities/notification.entity.ts`, `enums/notification-type.enum.ts`
  - `/backend/src/calendar-module`, `/backend/src/events-module`, `/backend/src/roles-module` (incl. `permission.enum.ts`, `entities/Role.entity.ts`, `entities/Permission.entity.ts`): standard controller/service/module/entity/DTO structure.
- `/mobile-app`: Expo workspace. `app.json`, `eas.json`, `metro.config.js`, `babel.config.js`, `INTEGRATION.md`, `.env`, `.env.example`.
  - `/mobile-app/app`: Expo Router routes — `_layout.tsx` (root: auth gating, Paper theme, toasts), `index.tsx`, `(auth)/` (`login.tsx`, `signup.tsx`, `_layout.tsx`), `(tabs)/` (`request.tsx`, `return.tsx`, `history.tsx`, `profile.tsx`, `_layout.tsx`)
  - `/mobile-app/components`: `AccountPendingModal.tsx`, `ArticleItem.tsx`, `Button.tsx`, `Card.tsx`, `ConfirmModal.tsx`, `ConnectionBanner.tsx`, `EmptyState.
tsx`, `FilterChips.tsx`, `Input.tsx`, `LoadingSkeleton.tsx`, `QuantitySelector.tsx`, `SearchBar.tsx`, `StatusBadge.tsx`, `SuccessReceipt.tsx`, `Toast.tsx`, `index.ts`
  - `/mobile-app/services`: `api.ts`, `apiClient.ts`; `/mobile-app/config/api.config.ts` (endpoint map); `/mobile-app/store`: `auth.store.ts`, `connectivity.s
tore.ts`, `request.store.ts`, `toast.store.ts`, `index.ts`; `/mobile-app/data`: mock data (`mockArticles.ts`, `mockChantiers.ts`, `mockRequests.ts`, `mockUsers.ts`); `/mobile-app/theme`, `/mobile-app/types`, `/mobile-app/utils`

## 4. Architecture & Data Flow
- **Backend wiring:** `main.ts` bootstraps NestExpressApplication on `PORT ?? 3000`, enables CORS for origins `http://localhost:8081` and `http://localhost:80
80` (credentials), adds cookie-parser, a global `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`, `transform`), and serves `/uploads` statically. `app.mo
dule.ts` registers global `ConfigModule`, `SharedJwtModule`, `PermissionsModule`, async TypeORM PostgreSQL config from env (`DB_HOST/PORT/USERNAME/PASSWORD/DA
TABASE`), plus 13 feature modules. Each feature module follows Controller → Service → TypeORM Entity with DTOs for validation. Real-time updates flow through Socket.io (`websocket.gateway.ts`/`websocket.service.ts`); PDFs are generated via puppeteer (`document-generation/`).
- **Web routing:** `App.tsx` defines all routes in `BrowserRouter` wrapped in `QueryClientProvider` (TanStack React Query), `ThemeProvider` (next-themes, dark
 default), and `TooltipProvider`. Every protected route is wrapped in `<AuthGuard permission={PermissionName.X}>`. Server state is fetched via `/src/hooks/*` (React Query) calling `/src/services/*` (axios, `withCredentials`); UI/local state in `/src/store/*` (Zustand). Path alias `@` → `/src`.
- **Mobile routing:** Expo Router file-based groups `(auth)` and `(tabs)`; `_layout.tsx` checks auth on startup (AsyncStorage), redirects unauthenticated users to `(auth)/login`, initializes NetInfo connectivity store, and applies React Native Paper MD3 theme.
- **State/Data Management:** React Query (web) for server cache; Zustand stores for auth and per-domain view state; AsyncStorage (mobile) for token persistence; TypeORM entities + PostgreSQL as source of truth.
- **Auth Strategy:** JWT in HTTP-only cookies (`withCredentials: true` on both clients). Backend uses `jwt-auth.guard.ts` for authentication and `permissions.
guard.ts` + `@RequirePermission()` decorator for authorization against a permission enum (`roles-module/permission.enum.ts`, mirrored in web `src/models/permi
ssions.enum.ts`). Accounts have a pending/verified lifecycle (admin approval) and role-based access. Web `AuthGuard` gates routes by `PermissionName`; mobile gates via `useAuthStore` in `_layout.tsx`.

## 5. Execution Commands (DO NOT GUESS THESE)
- **Install Dependencies:** `npm i` in each workspace (`/`, `/backend`, `/mobile-app`).
- **Run Dev Server (web dashboard):** `npm run dev` (Vite) at root; `npm run preview` to preview build.
- **Run Dev Server (backend):** `cd backend && npm run start:dev` (`nest start --watch`); prod: `npm run start:prod` (`node dist/main`); build: `npm run build` (`nest build`); seed: `npm run seed`.
- **Run Dev Server (mobile):** `cd mobile-app && npm start` (`expo start`); platform variants: `npm run android`, `npm run ios`, `npm run web`.
- **Run Linter/Formatter:** root `npm run lint` (eslint); backend `npm run lint` (eslint --fix) and `npm run format` (prettier --write `src/**/*.ts` `test/**/*.ts`).
- **Run Tests:** root `npm test` (`vitest run`) / `npm run test:watch`; backend `npm test` (Jest, `testRegex .*\.spec\.ts$`, rootDir `src`) / `npm run test:cov` / `npm run test:e2e` (config `./test/jest-e2e.json`).

## 6. Coding Conventions & QA
- **Patterns:** NestJS modular architecture (feature module = controller + service + entities + DTOs); global ValidationPipe for DTO validation; guard/decorat
or-based permission model; web uses a service → hook (React Query) → store (Zustand) → page/modal layering; shadcn/ui component library for all primitives; mobile uses store-driven navigation gating and offline-aware connectivity store.
- **Naming Conventions:** Backend: kebab-case folders and filenames (`construction-site.service.ts`), PascalCase classes, `*.spec.ts` for unit tests. Web: Pas
calCase component/page filenames, camelCase services/stores, `*.model.ts` for types, `*Store.ts` for Zustand stores. Mobile: PascalCase components, kebab-case store files.
- **Testing Setup:** Web — Vitest 3 with jsdom, globals enabled, setup file `src/test/setup.ts`, test files matched at `src/**/*.{test,spec}.{ts,tsx}`. Backen
d — Jest 30 (ts-jest), unit tests must end in `.spec.ts` inside `src/` (existing: `construction-site.service.spec.ts`, `request.service.spec.ts`), e2e tests in `test/*.e2e-spec.ts` run via `test/jest-e2e.json`. Mobile — no test framework configured (Not Found).
- **Notable caveats:** `synchronize: true` is enabled in TypeORM (schema auto-generated from entities — schema changes happen on boot). The mobile `api.config
.ts` still contains legacy French endpoints (`/chantier/ajouter`, `/demandes-articles/liste`, etc.) alongside new SmartStock ones, and `/mobile-app/data` hold
s mock data — mobile↔backend integration is partial (see `mobile-app/INTEGRATION.md`). Web `axios.client.ts` hardcodes `base_url = "http://localhost:3000"` (no env var). The root `README.md` is unchanged Lovable boilerplate.