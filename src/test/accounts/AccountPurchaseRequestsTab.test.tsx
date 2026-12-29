import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AccountPurchaseRequestsTab } from "@/components/accounts/AccountPurchaseRequestsTab";
import { PermissionName } from "@/models/permissions.enum";
import { useAuthStore } from "@/store/authStore";

const mocks = vi.hoisted(() => ({
  listAccountPurchaseRequests: vi.fn(),
}));

vi.mock("@/services/account.service", () => ({
  listAccountPurchaseRequests: mocks.listAccountPurchaseRequests,
}));

function renderTab() {
  return render(
    <MemoryRouter>
      <AccountPurchaseRequestsTab accountId={5} active />
    </MemoryRouter>,
  );
}

describe("AccountPurchaseRequestsTab", () => {
  beforeEach(() => {
    mocks.listAccountPurchaseRequests.mockReset();
    useAuthStore.setState({
      permissions: [
        { id: 1, name: PermissionName.VIEW_PENDING_PURCHASE_REQUEST },
        { id: 2, name: PermissionName.VIEW_CONFIRMED_PURCHASE_REQUEST },
      ],
    });
  });

  it("loads and lists the account's pending and confirmed purchase requests", async () => {
    mocks.listAccountPurchaseRequests.mockResolvedValue({
      data: {
        items: [
          {
            id: 42,
            date: "2026-12-20",
            observation: "Reassort atelier",
            confirmed: true,
            purchaseRequestItems: [
              {
                id: 1,
                desiredStock: 5,
                product: { id: 2, name: "Ciment" },
              },
            ],
          },
          {
            id: 43,
            date: "2026-12-21",
            confirmed: false,
            purchaseRequestItems: [],
          },
        ],
        total: 2,
        page: 1,
        pageSize: 10,
        lastPage: true,
      },
    });

    renderTab();

    expect(await screen.findByText("Demande d’achat #42")).toBeInTheDocument();
    expect(screen.getByText("Demande d’achat #43")).toBeInTheDocument();
    expect(screen.getByText("Confirmée")).toBeInTheDocument();
    expect(screen.getByText("En attente")).toBeInTheDocument();
    expect(screen.getByText("Reassort atelier")).toBeInTheDocument();
    expect(mocks.listAccountPurchaseRequests).toHaveBeenCalledWith(5, {
      page: 1,
      pageSize: 10,
    });

    await waitFor(() => {
      expect(screen.getByRole("link", { name: "Demande d’achat #42" })).toHaveAttribute(
        "href",
        "/purchase-requests/confirmed/42",
      );
      expect(screen.getByRole("link", { name: "Demande d’achat #43" })).toHaveAttribute(
        "href",
        "/purchase-requests/pending/43",
      );
    });
  });

  it("shows the empty state when the account has no purchase requests", async () => {
    mocks.listAccountPurchaseRequests.mockResolvedValue({
      data: {
        items: [],
        total: 0,
        page: 1,
        pageSize: 10,
        lastPage: true,
      },
    });

    renderTab();

    expect(await screen.findByText("Aucune demande d’achat")).toBeInTheDocument();
    expect(
      screen.getByText("Ce compte n’a encore créé aucune demande d’achat."),
    ).toBeInTheDocument();
  });
});
