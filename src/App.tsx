import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { VerifiedAccounts } from "./pages/accounts/VerifiedAccounts";
import { PendingAccounts } from "./pages/accounts/PendingAccounts";
import { Products } from "./pages/Articles";
import { Index } from "./pages/Index";
import { Suppliers } from "./pages/Suppliers";
import { Manufacturers } from "./pages/Manufacturers";
import { Warehouses } from "./pages/config/Warehouses";
import { Units } from "./pages/config/Unit";
import { Login } from "./pages/Login";
import { Signup } from "./pages/Signup";
import { Families } from "./pages/classement/Families";
import { Subfamilies } from "./pages/classement/Subfamilies";
import { Categories } from "./pages/classement/Categories";
import { Sites } from "./pages/Sites";
import { PendingImports } from "./pages/imports/PendingImports";
import { ConfirmedImports } from "./pages/imports/ConfirmedImports";
import { PendingExports } from "./pages/exports/PendingExports";
import { ConfirmedExports } from "./pages/exports/ConfirmedExports";
import { Notifications } from "./pages/Notifications";
import { PendingRequests } from "./pages/requests/PendingRequests";
import { ConfirmedRequests } from "./pages/requests/ConfirmedRequests";
import { PendingReturns } from "./pages/returns/PendingReturns";
import { ConfirmedReturns } from "./pages/returns/ConfirmedReturns";
import { Calendar } from "./pages/Calendar";
import { Permissions } from "./pages/Permissions";
import { ProductHistory } from "./pages/history/ProductHIstory";
import { ConstructionSiteHistory } from "./pages/history/ConstructionSiteHistory";
import { AccountDetails } from "./pages/accounts/AccountDetails";
import { PendingImportDetails } from "./pages/imports/PendingImportDetails";
import { ConfirmedImportDetails } from "./pages/imports/ConfirmedImportDetails";
import { PendingExportDetails } from "./pages/exports/PendingExportDetails";
import { ConfirmedExportDetails } from "./pages/exports/ConfirmedExportDetails";
import { PendingRequestDetails } from "./pages/requests/PendingRequestDetails";
import { ConfirmedRequestDetails } from "./pages/requests/ConfirmedRequestDetails";
import { PendingReturnDetails } from "./pages/returns/PendingReturnDetails";
import { ConfirmedReturnDetails } from "./pages/returns/ConfirmedReturnDetails";
import { SupplierDetails } from "./pages/SupplierDetails";
import { ManufacturerDetails } from "./pages/ManufacturerDetails";
import { UnitDetails } from "./pages/config/UnitDetails";
import { WarehouseDetails } from "./pages/config/WarehouseDetails";
import { FamilyDetails } from "./pages/classement/FamilyDetails";
import { SubfamilyDetails } from "./pages/classement/SubfamilyDetails";
import { CategoryDetails } from "./pages/classement/CategoryDetails";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/" element={<Index />} />
            <Route
              path="/account-management/confirmed"
              element={<VerifiedAccounts />}
            />
            <Route
              path="/account-management/pending"
              element={<PendingAccounts />}
            />
            <Route
              path="/account-management/confirmed/:id"
              element={<AccountDetails />}
            />

            <Route
              path="/imports/pending/:id"
              element={<PendingImportDetails />}
            />

            <Route
              path="/imports/confirmed/:id"
              element={<ConfirmedImportDetails />}
            />

            <Route
              path="/exports/confirmed/:id"
              element={<ConfirmedExportDetails />}
            />

            <Route
              path="/article-requests/pending-requests/:id"
              element={<PendingRequestDetails />}
            />

            <Route
              path="/article-requests/confirmed-requests/details/:id"
              element={<ConfirmedRequestDetails />}
            />

            <Route
              path="/article-returns/pending-returns/:id"
              element={<PendingReturnDetails />}
            />
            <Route
              path="/article-returns/confirmed-returns/:id"
              element={<ConfirmedReturnDetails />}
            />

            <Route path="/products" element={<Products />} />
            <Route path="/suppliers" element={<Suppliers />} />
            <Route path="/suppliers/:id" element={<SupplierDetails />} />
            <Route path="/manufacturers" element={<Manufacturers />} />
            <Route
              path="/manufacturers/:id"
              element={<ManufacturerDetails />}
            />
            <Route path="/config/warehouses" element={<Warehouses />} />
            <Route
              path="/config/warehouses/:id"
              element={<WarehouseDetails />}
            />
            <Route path="/config/units" element={<Units />} />
            <Route path="/config/units/:id" element={<UnitDetails />} />
            <Route path="/classement/families" element={<Families />} />
            <Route
              path="/classement/families/:id"
              element={<FamilyDetails />}
            />
            <Route path="/classement/subfamilies" element={<Subfamilies />} />
            <Route
              path="/classement/subfamilies/:id"
              element={<SubfamilyDetails />}
            />
            <Route path="/classement/categories" element={<Categories />} />
            <Route
              path="/classement/categories/:id"
              element={<CategoryDetails />}
            />
            <Route path="/sites" element={<Sites />} />
            <Route path="/imports/pending" element={<PendingImports />} />
            <Route path="/imports/confirmed" element={<ConfirmedImports />} />
            <Route path="/exports/pending" element={<PendingExports />} />
            <Route path="/exports/confirmed" element={<ConfirmedExports />} />
            <Route
              path="/exports/pending/:id"
              element={<PendingExportDetails />}
            />
            <Route
              path="/article-requests/pending-requests"
              element={<PendingRequests />}
            />

            <Route
              path="/article-requests/confirmed-requests"
              element={<ConfirmedRequests />}
            />
            <Route
              path="/article-returns/pending-returns"
              element={<PendingReturns />}
            />
            <Route
              path="/article-returns/confirmed-returns"
              element={<ConfirmedReturns />}
            />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/calendar" element={<Calendar />} />
            <Route path="/permissions" element={<Permissions />} />
            <Route path="/product/:id" element={<ProductHistory />} />
            <Route
              path="/construction-site/:id"
              element={<ConstructionSiteHistory />}
            />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
