import { supabase } from "../lib/supabase";

export const sendTransactionReceipt = async ({ transactionId, transferId }) => {
  const normalizedTransactionId = String(transactionId || "").trim();
  if (!normalizedTransactionId) {
    console.error("Could not send transaction receipt: transaction ID is missing");
    return false;
  }

  const body = { transactionId: normalizedTransactionId };
  if (transferId) body.transferId = String(transferId);

  try {
    const { data, error } = await supabase.functions.invoke("send-transaction-receipt", {
      body,
    });

    if (error) {
      console.error("Could not send transaction receipt:", error.message);
      return false;
    }

    if (data?.sent === true || data?.reason === "already-sent") return true;

    console.error(
      "Could not send transaction receipt:",
      data?.error || data?.reason || "The email service did not confirm delivery"
    );
    return false;
  } catch (error) {
    console.error("Could not send transaction receipt:", error);
    return false;
  }
};
