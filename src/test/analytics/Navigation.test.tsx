import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { TooltipProvider } from "@/components/ui/tooltip";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PermissionName } from "@/models/permissions.enum";

vi.mock("@/components/ai/AiAgentWidget", () => ({
  PrismMascot: () => <span />,
}));

import { HomeRedirect } from "@/components/guards/HomeRedirect";
import { DashboardSidebar } from "@/components/layout/DashboardSidebar";
import { useAuthStore } from "@/store/authStore";

describe("Analytics navigation", () => {
  beforeEach(() => {
    useAuthStore.setState({
      account: null,
      token: null,
      role: null,
      permissions: null,
    });
  });

  it("redirects the root route to /analytics for authenticated users", () => {
    render(
      <MemoryRouter initialEntries={["/"]}>
        <Routes>
          <Route path="/" element={<HomeRedirect />} />
          <Route path="/analytics" element={<div>Page vue d’ensemble</div>} />
          <Route path="/products" element={<div>Page produits</div>} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText("Page vue d’ensemble")).toBeInTheDocument();
  });

  it("keeps /analytics as the landing page even when the user has other permissions", () => {
    useAuthStore.setState({
      permissions: [
        { id: 1, name: PermissionName.ACCESS_PRODUCTS_PAGE },
        { id: 2, name: PermissionName.ACCESS_IMPORTS_PAGE },
      ],
    });

    render(
      <MemoryRouter initialEntries={["/"]}>
        <Routes>
          <Route path="/" element={<HomeRedirect />} />
          <Route path="/analytics" element={<div>Page vue d’ensemble</div>} />
          <Route path="/products" element={<div>Page produits</div>} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText("Page vue d’ensemble")).toBeInTheDocument();
  });

  it("shows the Vue d’ensemble entry without requiring a permission and marks it active", () => {
    const queryClient = new QueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={["/analytics"]}>
          <TooltipProvider>
            <DashboardSidebar />
          </TooltipProvider>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    const nav = screen.getByRole("navigation", {
      name: "Navigation principale",
    });
    const analyticsLink = screen.getByRole("link", {
      name: "Vue d’ensemble",
    });
    expect(analyticsLink).toHaveAttribute("href", "/analytics");
    expect(analyticsLink).toHaveAttribute("aria-current", "page");
    expect(nav).toContainElement(analyticsLink);
  });

  it("places Vue d’ensemble before Produits in the sidebar", () => {
    useAuthStore.setState({
      permissions: [{ id: 1, name: PermissionName.ACCESS_PRODUCTS_PAGE }],
    });
    const queryClient = new QueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={["/analytics"]}>
          <TooltipProvider>
            <DashboardSidebar />
          </TooltipProvider>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    const analyticsLink = screen.getByRole("link", {
      name: "Vue d’ensemble",
    });
    const productsLink = screen.getByRole("link", { name: "Produits" });
    expect(
      analyticsLink.compareDocumentPosition(productsLink) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
});
