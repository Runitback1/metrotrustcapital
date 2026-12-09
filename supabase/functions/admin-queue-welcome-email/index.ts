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
    .select("id, status, welcome_email_status")
    .eq("id", accountId)
    .maybeSingle();

  if (accountError) {
    console.error("Could not load approved account for welcome email:", accountError.message);
    return json({ error: "Could not load the approved account" }, 500);
  }
  if (!account) return json({ error: "Account not found" }, 404);
  if (String(account.status || "").toLowerCase() !== "active") {
    return json({ error: "Only active accounts can be queued for a welcome email" }, 409);
  }
  if (account.welcome_email_status === "sent") {
    return json({ error: "The welcome email has already been sent" }, 409);
  }
  if (account.welcome_email_status === "awaiting_first_login") {
    return json({ queued: true, alreadyQueued: true });
  }
  if (account.welcome_email_status === "sending") {
    return json({ error: "The welcome email is already being sent" }, 409);
  }

  const { error: updateError } = await adminClient
    .from("accounts")
    .update({
      welcome_email_status: "awaiting_first_login",
      welcome_email_attempted_at: null,
      welcome_email_sent_at: null,
    })
    .eq("id", accountId);

  if (updateError) {
    console.error("Could not queue first-login welcome email:", updateError.message);
    return json({ error: "The welcome email could not be queued" }, 500);
  }

  return json({ queued: true });
});
