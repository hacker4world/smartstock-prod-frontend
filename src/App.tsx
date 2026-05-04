import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { VerifiedAccounts } from "./pages/accounts/VerifiedAccounts";
import { PendingAccounts } from "./pages/accounts/PendingAccounts";
import { Articles } from "./pages/Articles";
import { Index } from "./pages/Index";
import { Suppliers } from "./pages/Suppliers";
import { Manufacturers } from "./pages/Manufacturers";
import { Warehouses } from "./pages/config/Warehouses";
import { Units } from "./pages/config/Unit";
import { Login } from "./pages/Login";
import { Signup } from "./pages/Signup";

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
            <Route path="/articles" element={<Articles />} />
            <Route path="/suppliers" element={<Suppliers />} />
            <Route path="/manufacturers" element={<Manufacturers />} />
            <Route path="/config/warehouses" element={<Warehouses />} />
            <Route path="/config/units" element={<Units />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
