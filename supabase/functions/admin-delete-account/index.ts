import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const ADMIN_EMAIL = "admin@metrotrust.com";
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const json = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (request.method !== "POST") {
    return json({ error: "Method not allowed" }, 405);
  }

  const authorization = request.headers.get("Authorization");
  if (!authorization) return json({ error: "Unauthorized" }, 401);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !supabaseAnonKey || !serviceRoleKey) {
    return json({ error: "Function configuration is incomplete" }, 500);
  }

  const callerClient = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authorization } },
  });
  const { data: callerData, error: callerError } = await callerClient.auth.getUser();
  if (callerError || callerData.user?.email?.toLowerCase() !== ADMIN_EMAIL) {
    return json({ error: "Administrator access is required" }, 403);
  }

  let payload: { accountId?: string };
  try {
    payload = await request.json();
  } catch {
    return json({ error: "Invalid request body" }, 400);
  }

  const accountId = String(payload.accountId || "").trim();
  if (!accountId) return json({ error: "An account ID is required" }, 400);

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: account, error: accountError } = await adminClient
    .from("accounts")
    .select("id, user_id, email, account_number")
    .eq("id", accountId)
    .maybeSingle();

  if (accountError) {
    console.error("Could not find account to delete:", accountError.message);
    return json({ error: "Could not load the account for deletion" }, 500);
  }
  if (!account) return json({ error: "Account not found" }, 404);
  if (
    account.user_id === callerData.user.id ||
    String(account.email || "").toLowerCase() === ADMIN_EMAIL
  ) {
    return json({ error: "The administrator account cannot be deleted here" }, 403);
  }

  if (account.user_id) {
    const { error: authError } = await adminClient.auth.admin.deleteUser(account.user_id);
    if (authError && authError.code !== "user_not_found") {
      console.error("Could not delete account login:", authError.message);
      return json({ error: "Could not delete the login; no account data was removed" }, 502);
    }
  }

  const accountNumber = String(account.account_number || "").trim();
  if (accountNumber) {
    const { error: senderHistoryError } = await adminClient
      .from("transactions")
      .delete()
      .eq("sender_account", accountNumber);
    if (senderHistoryError) {
      console.error("Could not delete account sender history:", senderHistoryError.message);
      return json({ error: "The login was deleted, but account history could not be fully removed. Retry the deletion." }, 500);
    }

    const { error: receiverHistoryError } = await adminClient
      .from("transactions")
      .delete()
      .eq("receiver_account", accountNumber);
    if (receiverHistoryError) {
      console.error("Could not delete account receiver history:", receiverHistoryError.message);
      return json({ error: "The login was deleted, but account history could not be fully removed. Retry the deletion." }, 500);
    }

    const { error: externalHistoryError } = await adminClient
      .from("external_transfers")
      .delete()
      .eq("sender_account", accountNumber);
    if (externalHistoryError) {
      console.error("Could not delete external transfer history:", externalHistoryError.message);
      return json({ error: "The login was deleted, but account history could not be fully removed. Retry the deletion." }, 500);
    }
  }

  const { error: deleteAccountError } = await adminClient
    .from("accounts")
    .delete()
    .eq("id", accountId);
  if (deleteAccountError) {
    console.error("Could not delete account profile:", deleteAccountError.message);
    return json({ error: "The login and some history were deleted, but the account profile could not be removed. Retry the deletion." }, 500);
  }

  return json({ deleted: true });
});
