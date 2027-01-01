import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { VerifiedAccounts } from "./pages/accounts/VerifiedAccounts";
import { PendingAccounts } from "./pages/accounts/PendingAccounts";
import { Products } from "./pages/Articles";
import { CreateProductPage } from "./pages/CreateProductPage";
import { InventoryCorrections } from "./pages/inventory-corrections/InventoryCorrections";
import { InventoryCorrectionDetails } from "./pages/inventory-corrections/InventoryCorrectionDetails";
import { AnalyticsOverview } from "./pages/analytics/AnalyticsOverview";
import { Suppliers } from "./pages/Suppliers";
import { Manufacturers } from "./pages/Manufacturers";
import { Warehouses } from "./pages/config/Warehouses";
import { Units } from "./pages/config/Unit";
import { Tva } from "./pages/config/Tva";
import { AiConfiguration } from "./pages/config/AiConfiguration";
import { AiSkills } from "./pages/config/AiSkills";
import { CreateAiSkillPage } from "./pages/config/CreateAiSkillPage";
import { AiSkillDetails } from "./pages/config/AiSkillDetails";
import { AiDocuments } from "./pages/config/AiDocuments";
import { CreateAiDocumentPage } from "./pages/config/CreateAiDocumentPage";
import { Login } from "./pages/Login";
import { Signup } from "./pages/Signup";
import { ForgotPassword } from "./pages/ForgotPassword";
import { Families } from "./pages/classement/Families";
import { Subfamilies } from "./pages/classement/Subfamilies";
import { Categories } from "./pages/classement/Categories";
import { Sites } from "./pages/Sites";
import { CreateSitePage } from "./pages/sites/CreateSitePage";
import { PendingImports } from "./pages/imports/PendingImports";
import { ConfirmedImports } from "./pages/imports/ConfirmedImports";
import { PendingExports } from "./pages/exports/PendingExports";
import { ConfirmedExports } from "./pages/exports/ConfirmedExports";
import { PendingRequests } from "./pages/requests/PendingRequests";
import { ConfirmedRequests } from "./pages/requests/ConfirmedRequests";
import { PendingReturns } from "./pages/returns/PendingReturns";
import { ConfirmedReturns } from "./pages/returns/ConfirmedReturns";
import { Calendar } from "./pages/Calendar";
import { Permissions } from "./pages/Permissions";
import { CreateRolePage } from "./pages/roles/CreateRolePage";
import { RoleDetails } from "./pages/roles/RoleDetails";
import { ProductDetails } from "./pages/ProductDetails";
import { ConstructionSiteHistory } from "./pages/history/ConstructionSiteHistory";
import { AddSiteActionPage } from "./pages/history/AddSiteActionPage";
import { AccountDetails } from "./pages/accounts/AccountDetails";
import { PasswordResetRequests } from "./pages/accounts/PasswordResetRequests";
import { PendingImportDetails } from "./pages/imports/PendingImportDetails";
import { CreateImportPage } from "./pages/imports/CreateImportPage";
import { ConfirmedImportDetails } from "./pages/imports/ConfirmedImportDetails";
import { PendingExportDetails } from "./pages/exports/PendingExportDetails";
import { CreateExportPage } from "./pages/exports/CreateExportPage";
import { ConfirmedExportDetails } from "./pages/exports/ConfirmedExportDetails";
import { PendingRequestDetails } from "./pages/requests/PendingRequestDetails";
import { CreateRequestPage } from "./pages/requests/CreateRequestPage";
import { ConfirmedRequestDetails } from "./pages/requests/ConfirmedRequestDetails";
import { PendingReturnDetails } from "./pages/returns/PendingReturnDetails";
import { CreateReturnPage } from "./pages/returns/CreateReturnPage";
import { ConfirmedReturnDetails } from "./pages/returns/ConfirmedReturnDetails";
import { PendingPurchaseRequests } from "./pages/purchase-requests/PendingPurchaseRequests";
import { ConfirmedPurchaseRequests } from "./pages/purchase-requests/ConfirmedPurchaseRequests";
import { CreatePurchaseRequestPage } from "./pages/purchase-requests/CreatePurchaseRequestPage";
import { PendingPurchaseRequestDetails } from "./pages/purchase-requests/PendingPurchaseRequestDetails";
import { ConfirmedPurchaseRequestDetails } from "./pages/purchase-requests/ConfirmedPurchaseRequestDetails";
import { SupplierDetails } from "./pages/SupplierDetails";
import { ManufacturerDetails } from "./pages/ManufacturerDetails";
import { UnitDetails } from "./pages/config/UnitDetails";
import { WarehouseDetails } from "./pages/config/WarehouseDetails";
import { FamilyDetails } from "./pages/classement/FamilyDetails";
import { SubfamilyDetails } from "./pages/classement/SubfamilyDetails";
import { CategoryDetails } from "./pages/classement/CategoryDetails";
import { AuthGuard } from "./components/guards/AuthGuard";
import { HomeRedirect } from "./components/guards/HomeRedirect";
import { PermissionName } from "./models/permissions.enum";
import { AiAssistant } from "./pages/AiAssistant";
import { NotificationsPage } from "./pages/notifications/NotificationsPage";
import { NotFound } from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            {/* ── Public routes (no guard) ── */}
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />

            {/* ── Root: redirect to the first accessible page ── */}
            <Route
              path="/"
              element={
                <AuthGuard>
                  <HomeRedirect />
                </AuthGuard>
              }
            />

            {/* ── Analytics overview (all authenticated users) ── */}
            <Route
              path="/analytics"
              element={
                <AuthGuard>
                  <AnalyticsOverview />
                </AuthGuard>
              }
            />

            {/* ── Account management ── */}
            <Route
              path="/account-management/confirmed"
              element={
                <AuthGuard
                  permission={PermissionName.ACCESS_CONFIRMED_ACCOUNTS_PAGE}
                >
                  <VerifiedAccounts />
                </AuthGuard>
              }
            />
            <Route
              path="/account-management/pending"
              element={
                <AuthGuard
                  permission={PermissionName.ACCESS_PENDING_ACCOUNTS_PAGE}
                >
                  <PendingAccounts />
                </AuthGuard>
              }
            />
            <Route
              path="/account-management/confirmed/:id"
              element={
                <AuthGuard permission={PermissionName.VIEW_CONFIRMED_ACCOUNT}>
                  <AccountDetails />
                </AuthGuard>
              }
            />
            <Route
              path="/account-management/password-reset-requests"
              element={
                <AuthGuard
                  permission={PermissionName.ACCESS_PASSWORD_RESET_REQUESTS_PAGE}
                >
                  <PasswordResetRequests />
                </AuthGuard>
              }
            />

            {/* ── Imports ── */}
            <Route
              path="/imports/pending"
              element={
                <AuthGuard permission={PermissionName.ACCESS_IMPORTS_PAGE}>
                  <PendingImports />
                </AuthGuard>
              }
            />
            <Route
              path="/imports/confirmed"
              element={
                <AuthGuard permission={PermissionName.ACCESS_IMPORTS_PAGE}>
                  <ConfirmedImports />
                </AuthGuard>
              }
            />
            <Route
              path="/imports/pending/create"
              element={
                <AuthGuard permission={PermissionName.CREATE_IMPORT}>
                  <CreateImportPage />
                </AuthGuard>
              }
            />
            <Route
              path="/imports/pending/:id"
              element={
                <AuthGuard permission={PermissionName.VIEW_IMPORT}>
                  <PendingImportDetails />
                </AuthGuard>
              }
            />
            <Route
              path="/imports/confirmed/:id"
              element={
                <AuthGuard permission={PermissionName.VIEW_IMPORT}>
                  <ConfirmedImportDetails />
                </AuthGuard>
              }
            />

            {/* ── Exports ── */}
            <Route
              path="/exports/pending"
              element={
                <AuthGuard permission={PermissionName.ACCESS_EXPORTS_PAGE}>
                  <PendingExports />
                </AuthGuard>
              }
            />
            <Route
              path="/exports/confirmed"
              element={
                <AuthGuard permission={PermissionName.ACCESS_EXPORTS_PAGE}>
                  <ConfirmedExports />
                </AuthGuard>
              }
            />
            <Route
              path="/exports/pending/create"
              element={
                <AuthGuard permission={PermissionName.CREATE_EXPORT}>
                  <CreateExportPage />
                </AuthGuard>
              }
            />
            <Route
              path="/exports/pending/:id"
              element={
                <AuthGuard permission={PermissionName.VIEW_EXPORT}>
                  <PendingExportDetails />
                </AuthGuard>
              }
            />
            <Route
              path="/exports/confirmed/:id"
              element={
                <AuthGuard permission={PermissionName.VIEW_EXPORT}>
                  <ConfirmedExportDetails />
                </AuthGuard>
              }
            />

            {/* ── Article Requests ── */}
            <Route
              path="/article-requests/pending-requests"
              element={
                <AuthGuard
                  permission={PermissionName.ACCESS_PENDING_REQUESTS_PAGE}
                >
                  <PendingRequests />
                </AuthGuard>
              }
            />
            <Route
              path="/article-requests/confirmed-requests"
              element={
                <AuthGuard
                  permission={PermissionName.ACCESS_CONFIRMED_REQUESTS_PAGE}
                >
                  <ConfirmedRequests />
                </AuthGuard>
              }
            />
            <Route
              path="/article-requests/pending-requests/create"
              element={
                <AuthGuard
                  permission={PermissionName.ACCESS_PENDING_REQUESTS_PAGE}
                >
                  <CreateRequestPage />
                </AuthGuard>
              }
            />
            <Route
              path="/article-requests/pending-requests/:id"
              element={
                <AuthGuard permission={PermissionName.VIEW_PENDING_REQUEST}>
                  <PendingRequestDetails />
                </AuthGuard>
              }
            />
            <Route
              path="/article-requests/confirmed-requests/details/:id"
              element={
                <AuthGuard permission={PermissionName.VIEW_CONFIRMED_REQUEST}>
                  <ConfirmedRequestDetails />
                </AuthGuard>
              }
            />

            {/* ── Article Returns ── */}
            <Route
              path="/article-returns/pending-returns"
              element={
                <AuthGuard permission={PermissionName.ACCESS_RETURNS_PAGE}>
                  <PendingReturns />
                </AuthGuard>
              }
            />
            <Route
              path="/article-returns/confirmed-returns"
              element={
                <AuthGuard permission={PermissionName.ACCESS_RETURNS_PAGE}>
                  <ConfirmedReturns />
                </AuthGuard>
              }
            />
            <Route
              path="/article-returns/pending-returns/create"
              element={
                <AuthGuard permission={PermissionName.ACCESS_RETURNS_PAGE}>
                  <CreateReturnPage />
                </AuthGuard>
              }
            />
            <Route
              path="/article-returns/pending-returns/:id"
              element={
                <AuthGuard permission={PermissionName.VIEW_RETURN}>
                  <PendingReturnDetails />
                </AuthGuard>
              }
            />
            <Route
              path="/article-returns/confirmed-returns/:id"
              element={
                <AuthGuard permission={PermissionName.VIEW_RETURN}>
                  <ConfirmedReturnDetails />
                </AuthGuard>
              }
            />

            {/* ── Purchase Requests (Demandes d'achat) ── */}
            <Route
              path="/purchase-requests/pending"
              element={
                <AuthGuard
                  permission={PermissionName.ACCESS_PENDING_PURCHASE_REQUESTS_PAGE}
                >
                  <PendingPurchaseRequests />
                </AuthGuard>
              }
            />
            <Route
              path="/purchase-requests/confirmed"
              element={
                <AuthGuard
                  permission={PermissionName.ACCESS_CONFIRMED_PURCHASE_REQUESTS_PAGE}
                >
                  <ConfirmedPurchaseRequests />
                </AuthGuard>
              }
            />
            <Route
              path="/purchase-requests/pending/create"
              element={
                <AuthGuard
                  permission={PermissionName.CREATE_PENDING_PURCHASE_REQUEST}
                >
                  <CreatePurchaseRequestPage />
                </AuthGuard>
              }
            />
            <Route
              path="/purchase-requests/pending/:id"
              element={
                <AuthGuard
                  permission={PermissionName.VIEW_PENDING_PURCHASE_REQUEST}
                >
                  <PendingPurchaseRequestDetails />
                </AuthGuard>
              }
            />
            <Route
              path="/purchase-requests/confirmed/:id"
              element={
                <AuthGuard
                  permission={PermissionName.VIEW_CONFIRMED_PURCHASE_REQUEST}
                >
                  <ConfirmedPurchaseRequestDetails />
                </AuthGuard>
              }
            />

            {/* ── Products ── */}
            <Route
              path="/products"
              element={
                <AuthGuard permission={PermissionName.ACCESS_PRODUCTS_PAGE}>
                  <Products />
                </AuthGuard>
              }
            />
            <Route
              path="/products/create"
              element={
                <AuthGuard permission={PermissionName.CREATE_PRODUCT}>
                  <CreateProductPage />
                </AuthGuard>
              }
            />
            <Route
              path="/product/:id"
              element={
                <AuthGuard permission={PermissionName.VIEW_PRODUCT}>
                  <ProductDetails />
                </AuthGuard>
              }
            />

            {/* ── Inventory corrections ── */}
            <Route
              path="/inventory-corrections"
              element={
                <AuthGuard
                  permission={PermissionName.ACCESS_INVENTORY_CORRECTIONS_PAGE}
                >
                  <InventoryCorrections />
                </AuthGuard>
              }
            />
            <Route
              path="/inventory-corrections/:id"
              element={
                <AuthGuard
                  permission={PermissionName.VIEW_INVENTORY_CORRECTION}
                >
                  <InventoryCorrectionDetails />
                </AuthGuard>
              }
            />

            {/* ── Suppliers ── */}
            <Route
              path="/suppliers"
              element={
                <AuthGuard permission={PermissionName.ACCESS_SUPPLIERS_PAGE}>
                  <Suppliers />
                </AuthGuard>
              }
            />
            <Route
              path="/suppliers/:id"
              element={
                <AuthGuard permission={PermissionName.VIEW_SUPPLIER}>
                  <SupplierDetails />
                </AuthGuard>
              }
            />

            {/* ── Manufacturers ── */}
            <Route
              path="/manufacturers"
              element={
                <AuthGuard
                  permission={PermissionName.ACCESS_MANUFACTURERS_PAGE}
                >
                  <Manufacturers />
                </AuthGuard>
              }
            />
            <Route
              path="/manufacturers/:id"
              element={
                <AuthGuard permission={PermissionName.VIEW_MANUFACTURER}>
                  <ManufacturerDetails />
                </AuthGuard>
              }
            />

            {/* ── Configuration (Warehouses & Units) ── */}
            <Route
              path="/config/warehouses"
              element={
                <AuthGuard permission={PermissionName.ACCESS_WAREHOUSES_PAGE}>
                  <Warehouses />
                </AuthGuard>
              }
            />
            <Route
              path="/config/warehouses/:id"
              element={
                <AuthGuard permission={PermissionName.VIEW_WAREHOUSE}>
                  <WarehouseDetails />
                </AuthGuard>
              }
            />
            {/* NOTE: Units don't have a dedicated ACCESS_* permission in the enum.
                You may want to add one, or reuse an existing one like WAREHOUSES */}
            <Route
              path="/config/units"
              element={
                <AuthGuard permission={PermissionName.ACCESS_UNITS_PAGE}>
                  <Units />
                </AuthGuard>
              }
            />
            <Route
              path="/config/units/:id"
              element={
                <AuthGuard permission={PermissionName.VIEW_UNIT}>
                  <UnitDetails />
                </AuthGuard>
              }
            />
            <Route
              path="/config/tva"
              element={
                <AuthGuard permission={PermissionName.ACCESS_TVA_PAGE}>
                  <Tva />
                </AuthGuard>
              }
            />
            <Route
              path="/config/ai"
              element={<Navigate to="/config/ai/permissions" replace />}
            />
            <Route
              path="/config/ai/permissions"
              element={
                <AuthGuard>
                  <AiConfiguration />
                </AuthGuard>
              }
            />
            <Route
              path="/config/ai/skills"
              element={
                <AuthGuard>
                  <AiSkills />
                </AuthGuard>
              }
            />
            <Route
              path="/config/ai/skills/create"
              element={
                <AuthGuard>
                  <CreateAiSkillPage />
                </AuthGuard>
              }
            />
            <Route
              path="/config/ai/skills/:id"
              element={
                <AuthGuard>
                  <AiSkillDetails />
                </AuthGuard>
              }
            />
            <Route
              path="/config/ai/documents"
              element={
                <AuthGuard>
                  <AiDocuments />
                </AuthGuard>
              }
            />
            <Route
              path="/config/ai/documents/create"
              element={
                <AuthGuard>
                  <CreateAiDocumentPage />
                </AuthGuard>
              }
            />

            {/* ── Classification ── */}
            <Route
              path="/classement/families"
              element={
                <AuthGuard permission={PermissionName.ACCESS_FAMILIES_PAGE}>
                  <Families />
                </AuthGuard>
              }
            />
            <Route
              path="/classement/families/:id"
              element={
                <AuthGuard permission={PermissionName.VIEW_FAMILY}>
                  <FamilyDetails />
                </AuthGuard>
              }
            />
            <Route
              path="/classement/subfamilies"
              element={
                <AuthGuard permission={PermissionName.ACCESS_SUBFAMILIES_PAGE}>
                  <Subfamilies />
                </AuthGuard>
              }
            />
            <Route
              path="/classement/subfamilies/:id"
              element={
                <AuthGuard permission={PermissionName.VIEW_SUBFAMILY}>
                  <SubfamilyDetails />
                </AuthGuard>
              }
            />
            <Route
              path="/classement/categories"
              element={
                <AuthGuard permission={PermissionName.ACCESS_CATEGORIES_PAGE}>
                  <Categories />
                </AuthGuard>
              }
            />
            <Route
              path="/classement/categories/:id"
              element={
                <AuthGuard permission={PermissionName.VIEW_CATEGORY}>
                  <CategoryDetails />
                </AuthGuard>
              }
            />

            {/* ── Sites ── */}
            <Route
              path="/sites"
              element={
                <AuthGuard
                  permission={PermissionName.ACCESS_CONSTRUCTION_SITES_PAGE}
                >
                  <Sites />
                </AuthGuard>
              }
            />
            <Route
              path="/sites/create"
              element={
                <AuthGuard
                  permission={PermissionName.CREATE_CONSTRUCTION_SITE}
                >
                  <CreateSitePage />
                </AuthGuard>
              }
            />
            <Route
              path="/construction-site/:id"
              element={
                <AuthGuard permission={PermissionName.VIEW_CONSTRUCTION_SITE}>
                  <ConstructionSiteHistory />
                </AuthGuard>
              }
            />
            <Route
              path="/construction-site/:id/add-action"
              element={
                <AuthGuard permission={PermissionName.VIEW_CONSTRUCTION_SITE}>
                  <AddSiteActionPage />
                </AuthGuard>
              }
            />

            {/* ── Calendar ── */}
            <Route
              path="/calendar"
              element={
                <AuthGuard permission={PermissionName.ACCESS_CALENDAR_PAGE}>
                  <Calendar />
                </AuthGuard>
              }
            />

            {/* ── Notifications ── */}
            <Route
              path="/notifications"
              element={
                <AuthGuard permission={PermissionName.RECEIVE_NOTIFICATIONS}>
                  <NotificationsPage />
                </AuthGuard>
              }
            />

            {/* ── Permissions (auth only, likely admin-only) ── */}
            <Route
              path="/permissions"
              element={
                <AuthGuard permission={PermissionName.ACCESS_ROLES_PAGE}>
                  <Permissions />
                </AuthGuard>
              }
            />
            <Route
              path="/permissions/create"
              element={
                <AuthGuard permission={PermissionName.CREATE_ROLE}>
                  <CreateRolePage />
                </AuthGuard>
              }
            />
            <Route
              path="/permissions/:id"
              element={
                <AuthGuard permission={PermissionName.VIEW_ROLE}>
                  <RoleDetails />
                </AuthGuard>
              }
            />

            {/* ── Full-page AI Assistant (outside DashboardLayout) ── */}
            <Route
              path="/ai-assistant"
              element={
                <AuthGuard>
                  <AiAssistant />
                </AuthGuard>
              }
            />

            {/* ── Catch-all: unknown routes ── */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
