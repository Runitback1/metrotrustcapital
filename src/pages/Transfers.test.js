import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import Transfers from "./Transfers";
import ThemeProvider from "../context/ThemeContext";
import { supabase } from "../lib/supabase";

jest.mock("../lib/supabase", () => ({
  supabase: {
    rpc: jest.fn(),
    from: jest.fn(),
    functions: { invoke: jest.fn() },
  },
}));

const renderTransfers = (onTransferComplete = jest.fn()) => {
  render(
    <ThemeProvider>
      <Transfers
        fullName="Test Customer"
        balance={100}
        isMobile={false}
        accountNumber="123456789"
        onTransferComplete={onTransferComplete}
      />
    </ThemeProvider>
  );
  return onTransferComplete;
};

const enterInternalTransfer = () => {
  fireEvent.change(screen.getByPlaceholderText("Enter recipient account number"), {
    target: { value: "987654321" },
  });
  fireEvent.change(screen.getByPlaceholderText("0.00"), {
    target: { value: "25.00" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Transfer Now" }));
};

beforeEach(() => {
  const query = {
    select: jest.fn(() => query),
    eq: jest.fn(() => query),
    maybeSingle: jest.fn().mockResolvedValue({
      data: { id: "transaction-id" },
      error: null,
    }),
  };
  supabase.rpc.mockResolvedValue({ data: "INT-REFERENCE", error: null });
  supabase.from.mockReturnValue(query);
  supabase.functions.invoke.mockResolvedValue({ data: { sent: true }, error: null });
  jest.spyOn(window, "prompt").mockReturnValue("1234");
  jest.spyOn(window, "alert").mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

test("sends a receipt after an internal transfer completes", async () => {
  const onTransferComplete = renderTransfers();
  enterInternalTransfer();

  await waitFor(() => {
    expect(supabase.functions.invoke).toHaveBeenCalledWith("send-transaction-receipt", {
      body: { transactionId: "transaction-id" },
    });
    expect(window.alert).toHaveBeenCalledWith(
      "Internal transfer completed successfully. A receipt email has been sent."
    );
    expect(onTransferComplete).toHaveBeenCalled();
  });
});

test("keeps a completed internal transfer successful when receipt email fails", async () => {
  const consoleError = jest.spyOn(console, "error").mockImplementation(() => {});
  supabase.functions.invoke.mockResolvedValue({
    data: null,
    error: { message: "Email service unavailable" },
  });
  renderTransfers();
  enterInternalTransfer();

  await waitFor(() => {
    expect(window.alert).toHaveBeenCalledWith(
      "Internal transfer completed successfully, but the receipt email could not be sent."
    );
  });
  expect(supabase.rpc).toHaveBeenCalledWith("transfer_internally", expect.any(Object));
  expect(consoleError).toHaveBeenCalledWith(
    "Could not send transaction receipt:",
    "Email service unavailable"
  );
});
