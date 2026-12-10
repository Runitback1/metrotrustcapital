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

test("completes internal transfers without relying on a client-side email request", async () => {
  const onTransferComplete = renderTransfers();
  enterInternalTransfer();

  await waitFor(() => {
    expect(supabase.rpc).toHaveBeenCalledWith("transfer_internally", expect.any(Object));
    expect(supabase.functions.invoke).not.toHaveBeenCalled();
    expect(window.alert).toHaveBeenCalledWith("Internal transfer completed successfully!");
    expect(onTransferComplete).toHaveBeenCalled();
  });
});

test("does not block an internal transfer on the browser email service", async () => {
  renderTransfers();
  enterInternalTransfer();

  await waitFor(() => {
    expect(supabase.rpc).toHaveBeenCalled();
    expect(supabase.functions.invoke).not.toHaveBeenCalled();
  });
});
