# Project Architecture & Engineering Overview

## 1. Project Summary
- **Purpose:** "SmartStock" is a stock/inventory management dashboard for construction materials: it manages products, suppliers, manufacturers, warehouses, units, product imports/exports, article requests and returns, construction sites, calendars, notifications, and role-based access control.
- **Architecture:** Client/server monorepo — a Vite + React SPA at the root (`src/`) talking to a NestJS REST API in `backend/`, both organized by feature modules/domains with a shared domain vocabulary (products, imports, exports, requests, returns, sites, classification).

## 2. Core Tech Stack
- **Languages:** TypeScript throughout (frontend ~5.8, backend ~5.7)
- **Frontend:** React 18, react-router-dom v6, TanStack Query v5, Zustand, axios, socket.io-client, recharts, Tailwind CSS 3 + shadcn/ui (Radix), react-hook-form + zod, next-themes, sonner
- **Backend:** NestJS 11 (Express platform), class-validator/class-transformer DTOs, multer uploads, puppeteer (document generation)
- **Database & ORM:** PostgreSQL (`pg`) with TypeORM 0.3.28 via `@nestjs/typeorm`
- **Infrastructure:** N/A — no Docker/CI configs found at root; backend has `.env.example` for env configuration

## 3. Directory Map & File Inventory (Where things live)

- `/` (Root): Frontend app + config. Files: `package.json`, `vite.config.ts`, `tailwind.config.ts`, `vitest.config.ts`, `tsconfig*.json`, `index.html`, `components.json` (shadcn), `README.md`, `anvil.md`, `details.txt`; plus `backend/` subproject
- `/src/pages`: Feature pages, one per domain route. Files: `Articles.tsx`, `Calendar.tsx`, `Index.tsx`, `Login.tsx`, `Signup.tsx`, `Manufacturers.tsx`, `ManufacturerDetails.tsx`, `Notifications.tsx`, `Permissions.tsx`, `ProductDetails.tsx` ... and 3 others (`Sites.tsx`, `Suppliers.tsx`, `SupplierDetails.tsx`)
  - `/src/pages/accounts`: Files: `AccountDetails.tsx`, `PendingAccounts.tsx`, `VerifiedAccounts.tsx`
  - `/src/pages/classement`: Product classification pages. Files: `Categories.tsx`, `CategoryDetails.tsx`, `Families.tsx`, `FamilyDetails.tsx`, `Subfamilies.tsx`, `SubfamilyDetails.tsx`
  - `/src/pages/config`: Files: `Unit.tsx`, `UnitDetails.tsx`, `Warehouses.tsx`, `WarehouseDetails.tsx`
  - `/src/pages/exports`: Files: `PendingExports.tsx`, `ConfirmedExports.tsx`, `PendingExportDetails.tsx`, `ConfirmedExportDetails.tsx`
  - `/src/pages/imports`: Files: `PendingImports.tsx`, `ConfirmedImports.tsx`, `PendingImportDetails.tsx`, `ConfirmedImportDetails.tsx`
  - `/src/pages/requests`: Files: `PendingRequests.tsx`, `ConfirmedRequests.tsx`, `PendingRequestDetails.tsx`, `ConfirmedRequestDetails.tsx`
  - `/src/pages/returns`: Files: `PendingReturns.tsx`, `ConfirmedReturns.tsx`, `PendingReturnDetails.tsx`, `ConfirmedReturnDetails.tsx`
  - `/src/pages/history`: Files: `ConstructionSiteHistory.tsx`
- `/src/components`: UI components.
  - `/src/components/dashboard`: Dashboard widgets. Files: `FleetOverview.tsx`, `RecentReservations.tsx`, `RevenueChart.tsx`, `StatCard.tsx`
  - `/src/components/guards`: Files: `AuthGuard.tsx` (route-level auth/permission wrapper)
  - `/src/components/layout`: Files: `DashboardHeader.tsx`, `DashboardLayout.tsx`, `DashboardSidebar.tsx`
  - `/src/components/modals`: Per-feature CRUD/filter modals in subfolders (`articles/`, `categories/`, `exports/`, `families/`, `imports/`, `manufacturers/`,
 `requests/`, `returns/`, `roles/`, `sites/`, `subfamilies/`, `suppliers/`, `units/`, `verified-accounts/`, `warehouses/`), each containing Create*/Filter*/Details* modals (e.g., `CreateProductModal.tsx`, `FilterProductsModal.tsx`, `ImportDetailsModal.tsx`)
  - `/src/components/reusables`: Files: `ConfirmActionModal.tsx`, `CustomSelect.tsx`, `DeleteConfirmation.tsx`, `status-banner.tsx`
  - `/src/components/ui`: shadcn/ui primitives (button, card, dialog, form, table, tabs, etc.) — generic, not feature-specific
- `/src/hooks`: TanStack Query hooks organized per domain (`articles/`, `categories/`, `confirmed-exports/`, `confirmed-imports/`, `confirmed-requests/`, `con
firmed-returns/`, `families/`, `manufacturers/`, `pending-accounts/`, `pending-exports/`, `pending-imports/`, `pending-requests/`, `pending-returns/`, `sites/
`, `subfamilies/`, `suppliers/`, `units/`, `verified-accounts/`, `warehouses/`), e.g. `useArticles.ts`, `useCreateProduct.ts`, `usePendingImports.ts`; plus realtime: `useNotifications.tsx`, `useWebSocketNotification.ts`
- `/src/services`: Axios API clients per domain. Files: `account.service.ts`, `axios.client.ts`, `calendar.service.ts`, `category.service.ts`, `construction-s
ite.service.ts`, `event.service.ts`, `export.service.ts`, `family.service.ts`, `import-export.service.ts`, `manufacturer.service.ts` ... and 9 others (`notifi
cations.service.ts`, `product.service.ts`, `request.service.ts`, `return.service.ts`, `role.service.ts`, `subfamily.service.ts`, `supplier.service.ts`, `unit.service.ts`, `warehouse.service.ts`)
- `/src/store`: Zustand stores per domain. Files: `authStore.ts`, `categoryStore.ts`, `confirmedExportsStore.ts`, `confirmedImportsStore.ts`, `confirmedReques
tsStore.ts`, `confirmedReturnsStore.ts`, `constructionSiteStore.ts`, `familyStore.ts`, `manufacturerStore.ts`, `notificationStore.ts` ... and 11 others (`pend
ingAccountStore.ts`, `pendingExportsStore.ts`, `pendingImportStore.ts`, `pendingRequestsStore.ts`, `pendingReturnsStore.ts`, `productStore.ts`, `subfamilyStore.ts`, `supplierStore.ts`, `unitStore.ts`, `verifiedAccountStore.ts`, `warehouseStore.ts`)
- `/src/models`: Frontend TS models + zod form schemas. Files: `Account.model.ts`, `Category.model.ts`, `ConstructionSite.model.ts`, `export.model.ts`, `famil
y.model.ts`, `global.model.ts`, `import-export.dtos.ts`, `Manufacturer.model.ts`, `permissions.enum.ts`, `Product.model.ts` ... and 8 others (`request.model.t
s`, `return.model.ts`, `Role.model.ts`, `Site.model.ts`, `Subfamily.model.ts`, `Supplier.model.ts`, `Unit.model.ts`, `Warehouse.model.ts`) + `/src/models/form-validations/` zod schemas (e.g., `account.schema.ts`, `export.schema.ts`)
- `/backend/src`: NestJS app. Files: `main.ts`, `app.module.ts`, `app.controller.ts`, `app.service.ts`, `seed.ts`
  - Feature modules (each with `.controller.ts`, `.service.ts`, `.module.ts`, `entities/`, `dto/`): `accounts-module/`, `calendar-module/`, `classification-mo
dule/` (category/family/subfamily), `configuration-module/` (unit, warehouse), `construction-site-module/`, `events-module/`, `import-export-module/` (import 
+ export controllers/services/entities), `notifications-module/`, `product-module/` (+ `stock-change.service.ts`), `request-return-module/` (request + return), `roles-module/` (`Role.entity.ts`, `Permission.entity.ts`, `permission.enum.ts`), `supplier-manufacturer-module/`
  - `/backend/src/common`: Cross-cutting. Files: `guards/jwt-auth.guard.ts`, `guards/permissions.guard.ts`, `decorators/require-permission.decorator.ts`, `jwt
/jwt.module.ts`, `websocket/websocket.gateway.ts` (+ module/service), `document-generation/document-generation.service.ts` (+ document/company-config, uses puppeteer), `multer/multer.config.ts`, `enums/account-role.enum.ts`, `utils/success-response.ts`
- `/backend/test`: Jest e2e setup (`jest-e2e.json`)

## 4. Architecture & Data Flow
- **Routing/Wiring:** Frontend: all routes declared in `src/App.tsx` inside `BrowserRouter`; every protected route is wrapped in `<AuthGuard permission={Permi
ssionName.X}>`. Backend: NestJS feature modules registered in `app.module.ts`, each exposing REST controllers; realtime via Socket.IO gateway (`websocket.gateway.ts`).
- **State/Data Management:** Frontend fetches via TanStack Query hooks (`src/hooks/*`) calling per-domain axios services (`src/services/*`); UI state mirrored
 in Zustand stores (`src/store/*`); forms validated with zod schemas in `models/form-validations/`. Backend persists via TypeORM entities/repositories on PostgreSQL; `seed.ts` seeds the DB.
- **Auth Strategy:** JWT-based: backend uses `@nestjs/jwt`, bcrypt password hashing, cookie-parser (token likely cookie-stored), enforced by `JwtAuthGuard` + 
`PermissionsGuard` with a `require-permission` decorator and role/permission enums (`account-role.enum.ts`, `permission.enum.ts`). Frontend mirrors this via `authStore.ts` and the client-side `AuthGuard` checking the `PermissionName` enum.

## 5. Execution Commands (DO NOT GUESS THESE)
- **Install Dependencies:** `npm install` at root; `npm install` in `backend/` (both lockfiles present: `package-lock.json`, plus `bun.lockb` at root)
- **Run Dev Server:** Frontend: `npm run dev` (`vite`). Backend: `npm run start:dev` (`nest start --watch`) from `backend/`
- **Run Linter/Formatter:** Frontend: `npm run lint` (`eslint .`). Backend: `npm run lint` (eslint --fix) and `npm run format` (prettier)
- **Run Tests:** Frontend: `npm test` (`vitest run`) / `npm run test:watch`. Backend: `npm test` (jest, regex `.*\.spec\.ts$`, rootDir `src`), `npm run test:e2e` (config `backend/test/jest-e2e.json`). Also backend seed: `npm run seed`

## 6. Coding Conventions & QA
- **Patterns:** Feature-module pattern on both sides (controller/service/module/entity/dto in NestJS; page/hook/service/store/model per domain in React). Data
 fetching via custom TanStack Query hooks named after the domain action (`useX`, `useCreateX`, `useFilterXModal`); permission-gated routes with a shared `PermissionName` enum on client and server.
- **Naming Conventions:** Frontend: PascalCase `.tsx` for pages/components, camelCase dot-suffix files for services/stores/models (`account.service.ts`, `auth
Store.ts`). Backend: kebab-case module folders (`accounts-module/`), camelCase with role suffixes (`accounts.controller.ts`, `create-account.dto.ts`, `account.entity.ts`).
- **Testing Setup:** Frontend uses Vitest + @testing-library/react + jsdom; existing tests in `src/test/` (`example.test.ts`, `setup.ts`) — test files use `.test.ts`. Backend uses Jest with ts-jest (unit: `*.spec.ts` under `backend/src`; e2e via supertest using `backend/test/jest-e2e.json`).