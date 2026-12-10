import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const ADMIN_EMAIL = "admin@metrotrust.com";
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-metrotrust-dispatch-token",
};

const json = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });

const maskAccount = (accountNumber: string) => {
  const normalized = accountNumber.trim();
  return normalized ? `ending in ${normalized.slice(-4)}` : "not available";
};

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);

const getLogoUrl = () => {
  const configuredAppUrl = Deno.env.get("METROTRUST_APP_URL") || "https://metrotrustcapital.com";
  const appUrl = new URL(configuredAppUrl);
  if (appUrl.protocol !== "https:" || appUrl.username || appUrl.password) {
    throw new Error("Receipt logo URL must use a public HTTPS origin");
  }
  appUrl.pathname = "/";
  appUrl.search = "";
  appUrl.hash = "";
  return new URL("/metrotrust-logo-512.png", appUrl).toString();
};

const tokensMatch = (provided: string, expected: string) => {
  if (provided.length !== expected.length) return false;
  let difference = 0;
  for (let index = 0; index < provided.length; index += 1) {
    difference |= provided.charCodeAt(index) ^ expected.charCodeAt(index);
  }
  return difference === 0;
};

const buildReceiptEmail = ({
  transaction,
  recipientName,
  isExternal,
  externalTransfer,
  logoUrl,
}: {
  transaction: {
    sender_account: string;
    receiver_account: string;
    receiver_name: string;
    amount: number;
    description: string;
    reference: string;
    created_at: string;
  };
  recipientName: string;
  isExternal: boolean;
  externalTransfer: {
    beneficiary_name: string;
    bank_name: string;
  } | null;
  logoUrl: string;
}) => {
  const firstName = escapeHtml(recipientName.trim().split(/\s+/)[0] || "Valued Customer");
  const amount = escapeHtml(formatCurrency(transaction.amount));
  const date = escapeHtml(
    `${new Intl.DateTimeFormat("en-US", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "UTC",
    }).format(new Date(transaction.created_at))} UTC`
  );
  const reference = escapeHtml(transaction.reference);
  const senderAccount = escapeHtml(maskAccount(transaction.sender_account));
  const transferDetails = isExternal
    ? `<tr><td style="padding:8px 0;color:#586174;">Beneficiary</td><td style="padding:8px 0;text-align:right;">${escapeHtml(externalTransfer?.beneficiary_name || transaction.receiver_name)}</td></tr>
       <tr><td style="padding:8px 0;color:#586174;">Bank</td><td style="padding:8px 0;text-align:right;">${escapeHtml(externalTransfer?.bank_name || "External bank")}</td></tr>
       <tr><td style="padding:8px 0;color:#586174;">Account</td><td style="padding:8px 0;text-align:right;">${escapeHtml(maskAccount(transaction.receiver_account))}</td></tr>`
    : `<tr><td style="padding:8px 0;color:#586174;">Recipient</td><td style="padding:8px 0;text-align:right;">${escapeHtml(transaction.receiver_name || "MetroTrust account holder")}</td></tr>
       <tr><td style="padding:8px 0;color:#586174;">Recipient account</td><td style="padding:8px 0;text-align:right;">${escapeHtml(maskAccount(transaction.receiver_account))}</td></tr>`;
  const description = escapeHtml(
    transaction.description || (isExternal ? "External transfer" : "Internal transfer")
  );

  return `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:24px;background:#f3f5f8;font-family:Arial,Helvetica,sans-serif;color:#172033;">
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:640px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;">
      <tr><td style="padding:24px 28px 8px;">
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center">
          <tr>
            <td valign="middle"><img src="${escapeHtml(logoUrl)}" alt="MetroTrust Capital logo" width="48" height="48" style="display:block;width:48px;height:48px;border:0;"></td>
            <td valign="middle" style="padding-left:12px;font-size:18px;font-weight:700;color:#142744;">MetroTrust Capital</td>
          </tr>
        </table>
      </td></tr>
      <tr><td style="padding:16px 28px 28px;font-size:15px;line-height:1.6;">
        <p>Dear ${firstName},</p>
        <p>Your ${isExternal ? "external" : "internal"} transfer was completed successfully.</p>
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="border-top:1px solid #e5e9ef;border-bottom:1px solid #e5e9ef;margin:20px 0;">
          <tr><td style="padding:8px 0;color:#586174;">Amount</td><td style="padding:8px 0;text-align:right;font-size:18px;font-weight:700;">${amount}</td></tr>
          <tr><td style="padding:8px 0;color:#586174;">Type</td><td style="padding:8px 0;text-align:right;">${isExternal ? "External transfer" : "Internal transfer"}</td></tr>
          ${transferDetails}
          <tr><td style="padding:8px 0;color:#586174;">From account</td><td style="padding:8px 0;text-align:right;">${senderAccount}</td></tr>
          <tr><td style="padding:8px 0;color:#586174;">Description</td><td style="padding:8px 0;text-align:right;">${description}</td></tr>
          <tr><td style="padding:8px 0;color:#586174;">Date</td><td style="padding:8px 0;text-align:right;">${date}</td></tr>
          <tr><td style="padding:8px 0;color:#586174;">Reference</td><td style="padding:8px 0;text-align:right;">${reference}</td></tr>
        </table>
        <p>This receipt does not show your account balance or full account details. If you did not make this transfer, contact <a href="mailto:support@metrotrustcapital.com" style="color:#174c89;">support@metrotrustcapital.com</a>.</p>
        <p style="margin-top:24px;">MetroTrust Capital Support<br><a href="https://metrotrustcapital.com" style="color:#174c89;">metrotrustcapital.com</a></p>
      </td></tr>
    </table>
  </body>
</html>`;
};

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const dispatchToken = Deno.env.get("RECEIPT_DISPATCH_TOKEN");
  const zohoClientId = Deno.env.get("ZOHO_CLIENT_ID");
  const zohoClientSecret = Deno.env.get("ZOHO_CLIENT_SECRET");
  const zohoRefreshToken = Deno.env.get("ZOHO_REFRESH_TOKEN");
  const zohoMailAccountId = Deno.env.get("ZOHO_MAIL_ACCOUNT_ID");
  const zohoMailFrom = Deno.env.get("ZOHO_MAIL_FROM");

  if (
    !supabaseUrl ||
    !supabaseAnonKey ||
    !serviceRoleKey ||
    !dispatchToken ||
    !zohoClientId ||
    !zohoClientSecret ||
    !zohoRefreshToken ||
    !zohoMailAccountId ||
    !zohoMailFrom
  ) {
    return json({ error: "Transaction receipt service is not configured" }, 503);
  }

  let payload: { receiptKey?: string; transactionId?: string; transferId?: string };
  try {
    payload = await request.json();
  } catch {
    return json({ error: "Invalid request body" }, 400);
  }

  const providedDispatchToken = request.headers.get("x-metrotrust-dispatch-token") || "";
  const isDispatcher = tokensMatch(providedDispatchToken, dispatchToken);
  if (providedDispatchToken && !isDispatcher) {
    return json({ error: "Unauthorized" }, 401);
  }

  let callerUser: { id: string; email?: string } | null = null;
  if (!isDispatcher) {
    const authorization = request.headers.get("Authorization");
    if (!authorization) return json({ error: "Unauthorized" }, 401);
    const callerClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authorization } },
    });
    const { data: callerData, error: callerError } = await callerClient.auth.getUser();
    if (callerError || !callerData.user) return json({ error: "Unauthorized" }, 401);
    callerUser = callerData.user;
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  let receiptKey = String(payload.receiptKey || "").trim();
  let requestedTransactionId = "";
  let requestedTransferId = "";
  if (!isDispatcher) {
    requestedTransactionId = String(payload.transactionId || "").trim();
    requestedTransferId = String(payload.transferId || "").trim();
    if (!requestedTransactionId) return json({ error: "A transaction ID is required" }, 400);

    const { data: transaction, error: transactionError } = await adminClient
      .from("transactions")
      .select("id, sender_account, receiver_account, amount, reference, status, receipt_notification_enabled")
      .eq("id", requestedTransactionId)
      .maybeSingle();
    if (transactionError) {
      console.error("Could not verify requested receipt transaction:", transactionError.message);
      return json({ error: "Could not verify the transaction" }, 500);
    }
    if (!transaction || String(transaction.status || "").toLowerCase() !== "completed") {
      return json({ error: "Only completed transactions can receive a receipt" }, 409);
    }

    if (requestedTransferId) {
      if (callerUser?.email?.toLowerCase() !== ADMIN_EMAIL) {
        return json({ error: "Administrator access is required" }, 403);
      }
      const { data: transfer, error } = await adminClient
        .from("external_transfers")
        .select("id, sender_account, external_account, amount, status")
        .eq("id", requestedTransferId)
        .maybeSingle();
      if (error) {
        console.error("Could not verify approved external transfer:", error.message);
        return json({ error: "Could not verify the approved transfer" }, 500);
      }
      if (
        !transfer ||
        String(transfer.status || "").toLowerCase() !== "approved" ||
        String(transfer.sender_account) !== String(transaction.sender_account) ||
        String(transfer.external_account) !== String(transaction.receiver_account) ||
        Number(transfer.amount) !== Number(transaction.amount)
      ) {
        return json({ error: "The transaction does not match an approved external transfer" }, 409);
      }
      receiptKey = `external:${requestedTransferId}`;
    } else {
      if (
        callerUser?.id == null ||
        !String(transaction.reference || "").startsWith("INT-") ||
        transaction.receipt_notification_enabled !== true
      ) {
        return json({ error: "This transaction is not an eligible internal transfer" }, 403);
      }
      const { data: senderAccount, error } = await adminClient
        .from("accounts")
        .select("id")
        .eq("account_number", transaction.sender_account)
        .eq("user_id", callerUser.id)
        .maybeSingle();
      if (error) {
        console.error("Could not verify transaction owner:", error.message);
        return json({ error: "Could not verify transaction ownership" }, 500);
      }
      if (!senderAccount) return json({ error: "Only the sender can request this receipt" }, 403);
      receiptKey = `internal:${requestedTransactionId}`;
    }
  }

  if (!receiptKey) return json({ error: "A receipt key is required" }, 400);

  const { data: receipt, error: receiptError } = await adminClient
    .from("transaction_receipt_emails")
    .select("receipt_key, recipient_email, status, transaction_id, transfer_id, attempt_count")
    .eq("receipt_key", receiptKey)
    .maybeSingle();
  if (receiptError) {
    console.error("Could not load queued transaction receipt:", receiptError.message);
    return json({ error: "Could not load the queued receipt" }, 500);
  }
  if (!receipt) return json({ error: "No queued receipt exists for this transaction" }, 404);
  if (
    (!isDispatcher && String(receipt.transaction_id) !== requestedTransactionId) ||
    (!isDispatcher && requestedTransferId && String(receipt.transfer_id) !== requestedTransferId)
  ) {
    return json({ error: "The queued receipt does not match the transaction" }, 409);
  }

  const recipientEmail = String(receipt.recipient_email || "").trim().toLowerCase();
  if (!recipientEmail) return json({ error: "The sender account has no email address" }, 409);
  if (receipt.status === "sent") return json({ sent: true, reason: "already-sent" });

  const { data: claimed, error: claimError } = await adminClient.rpc("claim_transaction_receipt", {
    p_receipt_key: receiptKey,
    p_recipient_email: recipientEmail,
  });
  if (claimError) {
    console.error("Could not claim queued transaction receipt:", claimError.message);
    return json({ error: "Could not prepare the transaction receipt" }, 500);
  }
  if (!claimed) {
    const { data: latestReceipt, error } = await adminClient
      .from("transaction_receipt_emails")
      .select("status")
      .eq("receipt_key", receiptKey)
      .eq("recipient_email", recipientEmail)
      .maybeSingle();
    if (error) {
      console.error("Could not check transaction receipt status:", error.message);
      return json({ error: "Could not check transaction receipt status" }, 500);
    }
    return json({
      sent: latestReceipt?.status === "sent" || latestReceipt?.status === "sending",
      reason: latestReceipt?.status === "sent" ? "already-sent" : "already-in-progress",
    });
  }

  try {
    const { data: transaction, error: transactionError } = await adminClient
      .from("transactions")
      .select(
        "id, sender_account, sender_name, receiver_account, receiver_name, amount, description, reference, status, created_at, receipt_notification_enabled, external_transfer_id"
      )
      .eq("id", receipt.transaction_id)
      .maybeSingle();
    if (transactionError || !transaction) {
      throw new Error(transactionError?.message || "Queued transaction was not found");
    }
    if (String(transaction.status || "").toLowerCase() !== "completed") {
      throw new Error("Queued transaction is no longer completed");
    }

    const transferId = receipt.transfer_id ? String(receipt.transfer_id) : "";
    let externalTransfer: {
      id: string;
      sender_account: string;
      beneficiary_name: string;
      bank_name: string;
      external_account: string;
      amount: number;
      status: string;
    } | null = null;

    if (transferId) {
      if (
        transaction.external_transfer_id != null &&
        String(transaction.external_transfer_id) !== transferId
      ) {
        throw new Error("Queued receipt transfer does not match the transaction");
      }
      const { data, error } = await adminClient
        .from("external_transfers")
        .select("id, sender_account, beneficiary_name, bank_name, external_account, amount, status")
        .eq("id", transferId)
        .maybeSingle();
      if (error || !data) {
        throw new Error(error?.message || "Approved external transfer was not found");
      }
      if (
        String(data.status || "").toLowerCase() !== "approved" ||
        String(data.sender_account) !== String(transaction.sender_account) ||
        String(data.external_account) !== String(transaction.receiver_account) ||
        Number(data.amount) !== Number(transaction.amount)
      ) {
        throw new Error("Queued transaction does not match the approved external transfer");
      }
      externalTransfer = data;
    } else if (
      !String(transaction.reference || "").startsWith("INT-") ||
      transaction.receipt_notification_enabled !== true
    ) {
      throw new Error("Queued transaction is not an eligible internal transfer");
    }

    const { data: senderAccount, error: senderAccountError } = await adminClient
      .from("accounts")
      .select("email, full_name")
      .eq("account_number", transaction.sender_account)
      .maybeSingle();
    if (senderAccountError || !senderAccount) {
      throw new Error(senderAccountError?.message || "Sender account was not found");
    }

    const amount = Number(transaction.amount);
    const createdAt = String(transaction.created_at || "");
    if (!Number.isFinite(amount) || amount <= 0 || !Number.isFinite(Date.parse(createdAt))) {
      throw new Error("Transaction details are incomplete");
    }

    const oauthBaseUrl = (Deno.env.get("ZOHO_OAUTH_BASE_URL") || "https://accounts.zoho.com")
      .replace(/\/$/, "");
    const mailApiBaseUrl = (Deno.env.get("ZOHO_MAIL_API_BASE_URL") || "https://mail.zoho.com")
      .replace(/\/$/, "");
    const oauthResponse = await fetch(`${oauthBaseUrl}/oauth/v2/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        refresh_token: zohoRefreshToken,
        client_id: zohoClientId,
        client_secret: zohoClientSecret,
        grant_type: "refresh_token",
      }),
      signal: AbortSignal.timeout(15000),
    });
    const oauthData = await oauthResponse.json();
    if (!oauthResponse.ok || !oauthData.access_token) {
      throw new Error("Zoho authorization failed");
    }

    const emailHtml = buildReceiptEmail({
      transaction: {
        sender_account: String(transaction.sender_account || ""),
        receiver_account: String(transaction.receiver_account || ""),
        receiver_name: String(transaction.receiver_name || ""),
        amount,
        description: String(transaction.description || ""),
        reference: String(transaction.reference || ""),
        created_at: createdAt,
      },
      recipientName: String(senderAccount.full_name || ""),
      isExternal: Boolean(externalTransfer),
      logoUrl: getLogoUrl(),
      externalTransfer: externalTransfer
        ? {
            beneficiary_name: externalTransfer.beneficiary_name,
            bank_name: externalTransfer.bank_name,
          }
        : null,
    });
    const sendResponse = await fetch(
      `${mailApiBaseUrl}/api/accounts/${encodeURIComponent(zohoMailAccountId)}/messages`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          Authorization: `Zoho-oauthtoken ${oauthData.access_token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          fromAddress: zohoMailFrom,
          toAddress: recipientEmail,
          subject: "Your MetroTrust Capital transaction receipt",
          content: emailHtml,
          mailFormat: "html",
          askReceipt: "no",
          encoding: "UTF-8",
        }),
        signal: AbortSignal.timeout(15000),
      }
    );
    const sendData = await sendResponse.json();
    const zohoStatusCode = sendData?.status?.code;
    if (
      !sendResponse.ok ||
      (zohoStatusCode !== undefined &&
        zohoStatusCode !== 200 &&
        zohoStatusCode !== "200")
    ) {
      console.error("Zoho rejected transaction receipt:", zohoStatusCode || sendResponse.status);
      throw new Error("Zoho did not accept the transaction receipt");
    }

    const { error: completeError } = await adminClient
      .from("transaction_receipt_emails")
      .update({ status: "sent", sent_at: new Date().toISOString(), last_error: null })
      .eq("receipt_key", receiptKey)
      .eq("recipient_email", recipientEmail)
      .eq("status", "sending");
    if (completeError) throw new Error("Could not record receipt delivery");

    return json({ sent: true });
  } catch (error) {
    const failure = error instanceof Error ? error.message : "Receipt delivery failed";
    const { error: releaseError } = await adminClient
      .from("transaction_receipt_emails")
      .update({ status: "failed", last_error: failure })
      .eq("receipt_key", receiptKey)
      .eq("recipient_email", recipientEmail)
      .eq("status", "sending");
    if (releaseError) {
      console.error("Could not mark transaction receipt as failed:", releaseError.message);
    }
    console.error("Transaction receipt delivery failed:", failure);
    return json({ error: "Receipt email could not be sent; the transaction remains completed" }, 502);
  }
});
