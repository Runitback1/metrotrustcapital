import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import Admin from "./Admin";
import ThemeProvider from "../context/ThemeContext";
import { supabase } from "../lib/supabase";

const mockAccount = {
  id: "test-account-id",
  user_id: "test-user-id",
  full_name: "Test Customer",
  email: "test@example.com",
  account_number: "123456789",
  balance: 0,
  status: "Active",
  opening_date: "2026-01-01",
  card_number: null,
  expiry_date: null,
  cvv: null,
  last_seen_at: null,
  account_origin: "admin_created",
  welcome_email_status: "not_applicable",
};

let mockApprovalRequest = null;
let mockAccounts = [mockAccount];
let mockExternalTransfers = [];
let mockInsertedTransactions = [];

jest.mock("@supabase/supabase-js", () => ({
  createClient: () => ({ auth: { signUp: jest.fn() } }),
}));

jest.mock("../lib/supabase", () => ({
  supabase: {
    from: jest.fn(),
    functions: { invoke: jest.fn() },
    auth: { resetPasswordForEmail: jest.fn() },
  },
  SUPABASE_URL: "https://example.supabase.co",
  SUPABASE_ANON_KEY: "test-anon-key",
}));

const createQuery = (table) => {
  let limit;
  let insertedRow = null;
  const query = {
    select: jest.fn(() => query),
    update: jest.fn(() => query),
    insert: jest.fn((rows) => {
      insertedRow = rows?.[0] || null;
      if (table === "transactions" && insertedRow) {
        mockInsertedTransactions.push(insertedRow);
      }
      return query;
    }),
    not: jest.fn(() => query),
    order: jest.fn(() => query),
    limit: jest.fn((value) => {
      limit = value;
      return query;
    }),
    eq: jest.fn(() => query),
    single: jest.fn(() =>
      Promise.resolve({
        data: table === "accounts"
          ? { balance: 100 }
          : { id: "transaction-record-id", ...insertedRow },
        error: null,
      })
    ),
    range: jest.fn(() => Promise.resolve({ data: mockAccounts, error: null })),
    then: (resolve, reject) => {
      const data = table === "external_transfers"
        ? mockExternalTransfers
        : limit === 500
          ? (mockApprovalRequest ? [mockApprovalRequest] : [])
          : mockAccounts;
      return Promise.resolve({ data, error: null }).then(resolve, reject);
    },
  };
  return query;
};

const renderAdmin = () =>
  render(
    <ThemeProvider>
      <Admin isMobile={false} />
    </ThemeProvider>
  );

beforeEach(() => {
  mockApprovalRequest = null;
  mockAccounts = [mockAccount];
  mockExternalTransfers = [];
  mockInsertedTransactions = [];
  mockAccount.account_origin = "admin_created";
  mockAccount.welcome_email_status = "not_applicable";
  supabase.from.mockImplementation((table) => createQuery(table));
  supabase.functions.invoke.mockResolvedValue({ data: { deleted: true }, error: null });
  supabase.auth.resetPasswordForEmail.mockResolvedValue({ error: null });
  jest.spyOn(window, "confirm").mockReturnValue(true);
  jest.spyOn(window, "alert").mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

test("permanently deletes the account through the admin function and removes it from the list", async () => {
  renderAdmin();

  fireEvent.click(await screen.findByRole("button", { name: "Delete Account & History" }));

  await waitFor(() => {
    expect(supabase.functions.invoke).toHaveBeenCalledWith("admin-delete-account", {
      body: { accountId: mockAccount.id },
    });
    expect(screen.queryByText("Test Customer")).not.toBeInTheDocument();
  });
  expect(window.confirm).toHaveBeenCalledWith(
    expect.stringContaining("all account profiles using this email")
  );
});

test("removes every profile returned by account deletion", async () => {
  const duplicateAccount = {
    ...mockAccount,
    id: "duplicate-account-id",
    user_id: "duplicate-user-id",
    full_name: "Duplicate Customer",
    account_number: "987654321",
  };
  mockAccounts = [mockAccount, duplicateAccount];
  supabase.functions.invoke.mockResolvedValue({
    data: {
      deleted: true,
      accountIds: mockAccounts.map((account) => account.id),
      accountNumbers: mockAccounts.map((account) => account.account_number),
    },
    error: null,
  });
  renderAdmin();

  fireEvent.click((await screen.findAllByRole("button", { name: "Delete Account & History" }))[0]);

  await waitFor(() => {
    expect(screen.queryByText("Test Customer")).not.toBeInTheDocument();
    expect(screen.queryByText("Duplicate Customer")).not.toBeInTheDocument();
  });
});

test("does not delete an account when the administrator cancels confirmation", async () => {
  window.confirm.mockReturnValue(false);
  renderAdmin();

  fireEvent.click(await screen.findByRole("button", { name: "Delete Account & History" }));

  expect(supabase.functions.invoke).not.toHaveBeenCalled();
  expect(screen.getByText("Test Customer")).toBeInTheDocument();
});

test("queues the welcome email through the admin function after approval", async () => {
  mockApprovalRequest = {
    ...mockAccount,
    id: "pending-account-id",
    account_number: "REQ-123456",
    status: "Pending Approval",
    account_origin: "user_pending_approval",
  };
  supabase.functions.invoke.mockResolvedValue({ data: { queued: true }, error: null });
  renderAdmin();

  fireEvent.click(await screen.findByRole("button", { name: /Approval Requests/ }));
  fireEvent.click(await screen.findByRole("button", { name: "Approve" }));

  await waitFor(() => {
    expect(supabase.functions.invoke).toHaveBeenCalledWith("admin-queue-welcome-email", {
      body: { accountId: mockApprovalRequest.id },
    });
  });
  expect(supabase.auth.resetPasswordForEmail).toHaveBeenCalledWith(
    mockApprovalRequest.email,
    expect.objectContaining({ redirectTo: expect.stringContaining("mode=password-reset") })
  );
});

test("allows retrying a failed queue for an approved customer account", async () => {
  mockAccount.account_origin = "user_pending_approval";
  supabase.functions.invoke.mockResolvedValue({ data: { queued: true }, error: null });
  renderAdmin();

  fireEvent.click(await screen.findByRole("button", { name: "Retry Welcome Email Queue" }));

  await waitFor(() => {
    expect(supabase.functions.invoke).toHaveBeenCalledWith("admin-queue-welcome-email", {
      body: { accountId: mockAccount.id },
    });
    expect(screen.queryByRole("button", { name: "Retry Welcome Email Queue" })).not.toBeInTheDocument();
  });
  expect(window.alert).toHaveBeenCalledWith(
    expect.stringContaining("next normal sign-in")
  );
});

test("marks an approved external transaction for automatic receipt delivery", async () => {
  const transfer = {
    id: "123",
    sender_account: mockAccount.account_number,
    sender_name: mockAccount.full_name,
    beneficiary_name: "External Beneficiary",
    bank_name: "Example Bank",
    external_account: "987654321",
    amount: 25,
    status: "Pending",
    created_at: "2026-12-10T00:00:00.000Z",
  };
  mockExternalTransfers = [transfer];
  renderAdmin();

  fireEvent.click(await screen.findByRole("button", { name: /External Transfers/ }));
  fireEvent.click(await screen.findByRole("button", { name: "Approve" }));

  await waitFor(() => {
    expect(mockInsertedTransactions).toHaveLength(1);
    expect(mockInsertedTransactions[0]).toEqual(expect.objectContaining({
      external_transfer_id: transfer.id,
      status: "Completed",
    }));
    expect(supabase.functions.invoke).not.toHaveBeenCalledWith(
      "send-transaction-receipt",
      expect.anything()
    );
    expect(window.alert).toHaveBeenCalledWith("Transfer approved");
  });
});
