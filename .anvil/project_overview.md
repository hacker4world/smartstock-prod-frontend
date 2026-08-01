# Project Architecture & Engineering Overview

## 1. Project Summary
- **Purpose:** A dashboard application ("smartstock-dashboard") likely used for inventory, warehouse, and supply chain management, featuring modules for manufacturers, suppliers, sites, and request tracking.
- **Architecture:** Client-side Single Page Application (SPA) using React and Vite.

## 2. Core Tech Stack
- **Languages:** TypeScript, JavaScript
- **Frontend:** React 18, Vite, Tailwind CSS, Radix UI, Lucide React
- **Backend:** N/A (Consumes APIs via Axios and Socket.io-client)
- **Database & ORM:** N/A (Client-side state managed by Zustand and TanStack Query)
- **Infrastructure:** N/A

## 3. Directory Map & File Inventory (Where things live)
- `/` (Root): Project configuration and build manifests.
- `/src/pages`: Main application views and route components.
  - Files: `Index.tsx`, `Login.tsx`, `Signup.tsx`, `Articles.tsx`, `Calendar.tsx`, `Permissions.tsx`, `Manufacturers.tsx`, `Notifications.tsx`, `Sites.tsx`, `Suppliers.tsx`
- `/src/components`: UI building blocks and layout components.
  - Sub-directories: `/ui` (base components), `/layout` (app shell), `/dashboard` (feature-specific), `/modals` (dialogs), `/reusables` (shared patterns)
  - Files: `ThemeToggle.tsx`, `NavLink.tsx`
- `/src/services`: API client definitions and business logic for data fetching.
  - Files: `axios.client.ts`, `account.service.ts`, `product.service.ts`, `supplier.service.ts`, `warehouse.service.ts`, `request.service.ts`, `notifications.service.ts`, `calendar.service.ts`
- `/src/store`: Global state management using Zustand.
- `/src/hooks`: Custom React hooks for shared logic.
- `/src/lib`: Utility libraries and shared configurations.
- `/src/models`: Type definitions and data models.

## 4. Architecture & Data Flow
- **Routing/Wiring:** Handled by `react-router-dom` (implied by dependencies), with the entry point at `src/main.tsx` rendering `App.tsx`.
- **State/Data Management:** 
  - **Server State:** Managed via `@tanstack/react-query` and `axios`.
  - **Client State:** Managed via `zustand`.
  - **Real-time:** `socket.io-client` is present for live updates.
- **Auth Strategy:** Handled via `Login.tsx` and `Signup.tsx` pages, likely utilizing tokens stored in local storage or cookies and managed via `account.service.ts`.

## 5. Execution Commands (DO NOT GUESS THESE)
- **Install Dependencies:** `npm install` or `bun install` (bun.lockb present)
- **Run Dev Server:** `npm run dev`
- **Run Linter/Formatter:** `npm run lint`
- **Run Tests:** `npm run test` (Vitest)

## 6. Coding Conventions & QA
- **Patterns:** Service-based API layer (separating axios calls into `.service.ts` files), Component-based UI with Tailwind CSS.
- **Naming Conventions:** PascalCase for components/pages, kebab-case for service files (e.g., `product.service.ts`).
- **Testing Setup:** Uses `vitest` and `@testing-library/react`. Test files are located in `src/test