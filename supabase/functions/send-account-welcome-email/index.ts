import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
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

const buildWelcomeEmail = ({
  appUrl,
  bannerUrl,
  logoUrl,
  fullName,
  email,
}: {
  appUrl: string;
  bannerUrl: string;
  logoUrl: string;
  fullName: string;
  email: string;
}) => {
  const firstName = escapeHtml(fullName.trim().split(/\s+/)[0] || "Valued Customer");
  const safeEmail = escapeHtml(email);
  const officialWebsiteUrl = "https://metrotrustcapital.com";

  return `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:24px;background:#f3f5f8;font-family:Arial,Helvetica,sans-serif;color:#172033;">
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:640px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;">
      <tr>
        <td style="padding:20px 24px 8px;">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0">
            <tr>
              <td style="padding-right:10px;vertical-align:middle;">
                <img src="${logoUrl}" alt="MetroTrust Capital" width="36" height="36" style="display:block;width:36px;height:36px;border:0;">
              </td>
              <td style="vertical-align:middle;font-size:13px;font-weight:700;letter-spacing:.3px;color:#142744;">MetroTrust Capital Support</td>
            </tr>
          </table>
        </td>
      </tr>
      <tr>
        <td align="center" style="padding:8px 24px 12px;">
          <img src="${bannerUrl}" alt="Welcome to MetroTrust Capital — Where banking is simplified" width="460" style="display:block;width:100%;max-width:460px;height:auto;margin:0 auto;border:0;">
        </td>
      </tr>
      <tr>
        <td style="padding:12px 24px 28px;font-size:15px;line-height:1.65;">
          <p>Dear ${firstName},</p>
          <p>Welcome to MetroTrust Capital. Your account has been approved and is ready to use.</p>
          <p>To sign in, visit <a href="${appUrl}" style="color:#174c89;">MetroTrust Capital</a> and use <strong>${safeEmail}</strong> with the password you chose.</p>
          <p>For your security, we will never ask you to send your password or verification codes by email. If you did not request this account or need assistance, contact <a href="mailto:support@metrotrustcapital.com" style="color:#174c89;">support@metrotrustcapital.com</a>.</p>
          <p style="margin:20px 0;padding:12px 16px;background:#f4f7fb;border-left:3px solid #174c89;border-radius:6px;"><span style="display:block;font-size:11px;font-weight:700;letter-spacing:.8px;color:#586174;">VISIT OUR WEBSITE</span><a href="${officialWebsiteUrl}" style="display:inline-block;margin-top:3px;color:#174c89;font-weight:700;text-decoration:none;">metrotrustcapital.com</a></p>
          <p>Thank you for choosing MetroTrust Capital. We look forward to supporting you.</p>
          <p style="margin:28px 0 0;color:#bd7a37;font-style:italic;">Signed,</p>
          <p style="margin:0;font-size:16px;"><strong>Admin Office</strong><br><span style="font-size:14px;color:#586174;">MetroTrust Capital</span></p>
        </td>
      </tr>
    </table>
  </body>
</html>`;
};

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
  const zohoClientId = Deno.env.get("ZOHO_CLIENT_ID");
  const zohoClientSecret = Deno.env.get("ZOHO_CLIENT_SECRET");
  const zohoRefreshToken = Deno.env.get("ZOHO_REFRESH_TOKEN");
  const zohoMailAccountId = Deno.env.get("ZOHO_MAIL_ACCOUNT_ID");
  const zohoMailFrom = Deno.env.get("ZOHO_MAIL_FROM");
  const configuredAppUrl = Deno.env.get("METROTRUST_APP_URL");

  if (
    !supabaseUrl ||
    !supabaseAnonKey ||
    !serviceRoleKey ||
    !zohoClientId ||
    !zohoClientSecret ||
    !zohoRefreshToken ||
    !zohoMailAccountId ||
    !zohoMailFrom ||
    !configuredAppUrl
  ) {
    return json({ error: "Welcome email service is not configured" }, 503);
  }

  let appUrl: URL;
  try {
    appUrl = new URL(configuredAppUrl);
  } catch {
    return json({ error: "Welcome email app URL is invalid" }, 500);
  }
  if (appUrl.protocol !== "https:" || appUrl.username || appUrl.password) {
    return json({ error: "Welcome email app URL must be a public HTTPS URL" }, 500);
  }
  appUrl.hash = "";
  appUrl.search = "";
  appUrl.pathname = "/";
  const appUrlString = appUrl.toString().replace(/\/$/, "");
  const bannerUrl = new URL("/metrotrust-welcome-banner.jpeg", appUrl).toString();
  const logoUrl = new URL("/metrotrust-logo-512.png", appUrl).toString();

  const callerClient = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authorization } },
  });
  const { data: callerData, error: callerError } = await callerClient.auth.getUser();
  if (callerError || !callerData.user) return json({ error: "Unauthorized" }, 401);

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: account, error: accountError } = await adminClient
    .from("accounts")
    .select("id, user_id, full_name, email, status, welcome_email_status, welcome_email_attempted_at")
    .eq("user_id", callerData.user.id)
    .maybeSingle();

  if (accountError) {
    console.error("Could not check welcome email eligibility:", accountError.message);
    return json({ error: "Could not check welcome email eligibility" }, 500);
  }
  if (!account || String(account.status || "").toLowerCase() !== "active") {
    return json({ sent: false, reason: "account-not-active" });
  }
  if (account.welcome_email_status === "sent") {
    return json({ sent: false, reason: "already-sent" });
  }

  const staleAttemptBefore = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  const isPending = account.welcome_email_status === "awaiting_first_login";
  const isStaleAttempt =
    account.welcome_email_status === "sending" &&
    account.welcome_email_attempted_at &&
    account.welcome_email_attempted_at < staleAttemptBefore;
  if (!isPending && !isStaleAttempt) {
    return json({ sent: false, reason: "not-eligible" });
  }

  let claimQuery = adminClient
    .from("accounts")
    .update({
      welcome_email_status: "sending",
      welcome_email_attempted_at: new Date().toISOString(),
    })
    .eq("id", account.id);
  claimQuery = isPending
    ? claimQuery.eq("welcome_email_status", "awaiting_first_login")
    : claimQuery
        .eq("welcome_email_status", "sending")
        .lt("welcome_email_attempted_at", staleAttemptBefore);

  const { data: claimedRows, error: claimError } = await claimQuery.select("id");
  if (claimError) {
    console.error("Could not claim welcome email:", claimError.message);
    return json({ error: "Could not prepare welcome email" }, 500);
  }
  if (!claimedRows?.length) {
    return json({ sent: false, reason: "already-in-progress" });
  }

  try {
    const oauthBaseUrl = (Deno.env.get("ZOHO_OAUTH_BASE_URL") || "https://accounts.zoho.com").replace(/\/$/, "");
    const mailApiBaseUrl = (Deno.env.get("ZOHO_MAIL_API_BASE_URL") || "https://mail.zoho.com").replace(/\/$/, "");
    const oauthResponse = await fetch(`${oauthBaseUrl}/oauth/v2/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        refresh_token: zohoRefreshToken,
        client_id: zohoClientId,
        client_secret: zohoClientSecret,
        grant_type: "refresh_token",
      }),
    });
    const oauthData = await oauthResponse.json();
    if (!oauthResponse.ok || !oauthData.access_token) {
      throw new Error("Zoho authorization failed");
    }

    const emailHtml = buildWelcomeEmail({
      appUrl: appUrlString,
      bannerUrl,
      logoUrl,
      fullName: String(account.full_name || ""),
      email: String(account.email || callerData.user.email || ""),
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
          toAddress: account.email || callerData.user.email,
          subject: "Welcome to MetroTrust Capital",
          content: emailHtml,
          mailFormat: "html",
          askReceipt: "no",
          encoding: "UTF-8",
        }),
      },
    );
    const sendData = await sendResponse.json();
    const zohoStatusCode = sendData?.status?.code;
    if (
      !sendResponse.ok ||
      (zohoStatusCode !== undefined &&
        zohoStatusCode !== 200 &&
        zohoStatusCode !== "200")
    ) {
      console.error("Zoho rejected welcome email:", zohoStatusCode || sendResponse.status);
      throw new Error("Zoho did not accept the welcome email");
    }

    const { error: completeError } = await adminClient
      .from("accounts")
      .update({
        welcome_email_status: "sent",
        welcome_email_sent_at: new Date().toISOString(),
      })
      .eq("id", account.id)
      .eq("welcome_email_status", "sending");
    if (completeError) throw new Error("Could not record welcome email delivery");

    return json({ sent: true });
  } catch (error) {
    const { error: releaseError } = await adminClient
      .from("accounts")
      .update({
        welcome_email_status: "awaiting_first_login",
        welcome_email_attempted_at: null,
      })
      .eq("id", account.id)
      .eq("welcome_email_status", "sending");
    if (releaseError) {
      console.error("Could not release welcome email for retry:", releaseError.message);
    }
    console.error("Welcome email delivery failed:", error);
    return json({ error: "Welcome email could not be sent; it will be retried on a later sign-in" }, 502);
  }
});
