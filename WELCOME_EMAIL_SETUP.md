# MetroTrust email setup

There are two separate emails:

1. Supabase Auth sends the password setup/reset email. Its template and sender
   are configured in Supabase Auth.
2. The app sends the branded welcome email after a newly approved customer
   completes password setup and signs in normally for the first time.

Neither email contains a password, verification code, or account number.
Existing accounts are not queued for the welcome email.

## Password setup/reset email

The branded recovery template is
[`supabase/templates/password-recovery.html`](./supabase/templates/password-recovery.html).
It uses the uploaded banner, a single password button, and a short security
notice. It intentionally has no Admin Office signature; that signature appears
in the later welcome email.

The local Supabase config points local development at this file. **That does
not update the hosted project.** To brand live emails:

1. In Supabase Dashboard, open **Authentication > Email Templates > Reset
   Password**. Set the subject to
   `Set up or reset your MetroTrust Capital password` and paste in the contents
   of the template file.
2. Confirm the Auth **Site URL** is the deployed MetroTrust website, because
   the banner loads from `{{ .SiteURL }}/metrotrust-welcome-banner.jpeg`.
   Set it to `https://metrotrustcapital.com`. Add
   `https://metrotrustcapital.com/**` to the redirect allow-list and preserve
   existing development URLs so the reset link still returns to the password
   form.
3. In **Authentication > SMTP Settings**, enable custom SMTP and use the
   verified Zoho support mailbox. Set the sender name to `MetroTrust Capital
   Support` and the sender address to `support@metrotrustcapital.com`. For the
   current mailbox, use `smtp.zoho.com`, port `587`, TLS. The Zoho Mail
   **SMTP** tab controls sent-copy preferences; it does not display the
   server hostname. If Zoho two-factor authentication is enabled, use an
   app-specific password.
   In Zoho Mail **Settings > Send Mail As**, set the primary email's outgoing
   display name to `MetroTrust Capital` for the API-sent welcome email. This
   is separate from the Supabase Auth SMTP sender name above.

Keep the SMTP password in Supabase's SMTP settings only—never in the React
app, repository, or this chat. Until custom SMTP is enabled, the sender can
still appear as Supabase Auth even when the template is branded.

## Welcome email setup

### 1. Apply the database change

In the Supabase SQL Editor, run
[`sql/add_account_welcome_email_tracking.sql`](./sql/add_account_welcome_email_tracking.sql)
before deploying the updated app. This focused migration adds the tracking
columns and adds a small trigger to protect them without reapplying unrelated
table policies. Existing rows default to
`not_applicable`; approvals after this migration are queued as
`awaiting_first_login`.

### 2. Authorize Zoho Mail API

Create a server-based OAuth application in the
[Zoho API Console](https://api-console.zoho.com/). Authorize the Zoho Mail API
scopes `ZohoMail.messages.CREATE` and `ZohoMail.accounts.READ` with offline
access, then securely retain the client ID, client secret, and refresh token.
Use the Zoho Accounts and Mail API base URLs for the mailbox's data center. For
the mailbox shown in the supplied screenshot, the defaults are
`https://accounts.zoho.com` and `https://mail.zoho.com`.

The sender must belong to the authorized Zoho Mail account. Set the Mail
account ID from Zoho's **Get All Accounts of a User** API response.

### 3. Add Supabase Edge Function secrets

In the Supabase project dashboard, add these under Edge Function secrets. Do
not put these values in React environment files or commit them:

- `ZOHO_CLIENT_ID`
- `ZOHO_CLIENT_SECRET`
- `ZOHO_REFRESH_TOKEN`
- `ZOHO_MAIL_ACCOUNT_ID`
- `ZOHO_MAIL_FROM` (for example, `support@metrotrustcapital.com`)
- `METROTRUST_APP_URL` (the deployed app's HTTPS origin)

Optionally set `ZOHO_OAUTH_BASE_URL` and `ZOHO_MAIL_API_BASE_URL` for another
Zoho data center.

### 4. Deploy and test

After applying the SQL and setting the Zoho API secrets, deploy the Edge
Function and frontend through the existing deployment process:

```bash
npx supabase functions deploy send-account-welcome-email
npm run build
```

Test first with an account and mailbox you control: approve it, open the
password setup email, choose a password, then sign in normally. Verify the
password email comes from the configured MetroTrust sender and the welcome
email arrives afterward.

The function verifies the signed-in user, checks that their account is active
and queued, and records send status. Failed attempts return to the queue and
are retried on a later sign-in. A stale in-progress attempt can also be retried.
For an approved customer account that could not be queued during approval, use
**Retry Welcome Email Queue** in Admin > Accounts; it will send after their
next normal sign-in.

## Transaction receipt emails

Receipt delivery is queued by the database when an eligible transaction is
committed. Internal transfers use the updated
[`sql/transfer_internally.sql`](./sql/transfer_internally.sql) function;
approved external transfers are correlated with their approved transfer
records. A database retry job retries pending or failed email attempts, so
delivery does not depend on the browser being open or refreshed. Failed sends
are retried up to five times, while transaction completion remains unaffected.

Apply
[`sql/add_transaction_receipt_email_tracking.sql`](./sql/add_transaction_receipt_email_tracking.sql)
and then
[`sql/enable_automatic_transaction_receipts.sql`](./sql/enable_automatic_transaction_receipts.sql)
in the Supabase SQL Editor. Also run the updated
[`sql/transfer_internally.sql`](./sql/transfer_internally.sql) so already-open
app tabs use the receipt-enabled internal transfer RPC.

In addition to the Zoho API secrets above, configure the same high-entropy
`RECEIPT_DISPATCH_TOKEN` as a Supabase Edge Function secret and as the Vault
secret named `metrotrust_receipt_dispatch_token`. Do not commit or log this
token. The database uses it to call the receipt worker, whose JWT verification
is disabled for database-to-function requests; the worker rejects requests
without the matching token. User-initiated legacy calls still require a valid
Supabase session and sender/admin authorization.

Deploy the worker with
`npx supabase functions deploy send-transaction-receipt`. Receipts go only to
the sender and omit balances, transfer PINs, routing details, and full account
numbers. A receipt delivery failure does not undo a completed transaction.
The receipt header includes the MetroTrust Capital logo hosted at the public
site's `metrotrust-logo-512.png` asset; the brand name remains visible if an
email client blocks remote images.

## Welcome email copy

**Subject:** Welcome to MetroTrust Capital

> Dear [First name],
>
> Welcome to MetroTrust Capital. Your account has been approved and is ready to
> use.
>
> To sign in, visit MetroTrust Capital and use the email address you registered
> with and the password you chose.
>
> For your security, we will never ask you to send your password or verification
> codes by email. If you did not request this account or need assistance,
> contact support@metrotrustcapital.com.
>
> Visit our website: [metrotrustcapital.com](https://metrotrustcapital.com)
>
> Thank you for choosing MetroTrust Capital. We look forward to supporting you.
>
> *Signed,*  
> **Admin Office**  
> MetroTrust Capital

## Previews

- [Password setup/reset email](./email-previews/password-setup-email-preview.png)
- [First-login welcome email](./email-previews/welcome-email-preview.png)
