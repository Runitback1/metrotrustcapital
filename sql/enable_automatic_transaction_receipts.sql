-- Apply after add_transaction_receipt_email_tracking.sql.
-- Transaction completion is never rolled back because receipt delivery is unavailable.

CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS pg_cron;

ALTER TABLE public.transactions
  ADD COLUMN IF NOT EXISTS receipt_notification_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS external_transfer_id bigint;

ALTER TABLE public.external_transfers
  ADD COLUMN IF NOT EXISTS receipt_approved_at timestamptz;

ALTER TABLE public.transaction_receipt_emails
  DROP CONSTRAINT IF EXISTS transaction_receipt_emails_status_check,
  ADD CONSTRAINT transaction_receipt_emails_status_check
    CHECK (status IN ('pending', 'sending', 'sent', 'failed'));

ALTER TABLE public.transaction_receipt_emails
  ADD COLUMN IF NOT EXISTS transaction_id uuid,
  ADD COLUMN IF NOT EXISTS transfer_id bigint,
  ADD COLUMN IF NOT EXISTS attempt_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_error text;

CREATE OR REPLACE FUNCTION public.claim_transaction_receipt(
  p_receipt_key text,
  p_recipient_email text
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_claimed boolean;
BEGIN
  WITH claimed AS (
    INSERT INTO public.transaction_receipt_emails AS receipt (
      receipt_key,
      recipient_email,
      status,
      attempted_at,
      attempt_count
    )
    VALUES (
      p_receipt_key,
      lower(btrim(p_recipient_email)),
      'sending',
      now(),
      1
    )
    ON CONFLICT (receipt_key, recipient_email) DO UPDATE
      SET status = 'sending',
          attempted_at = now(),
          sent_at = NULL,
          attempt_count = receipt.attempt_count + 1,
          last_error = NULL
      WHERE (
        receipt.status IN ('pending', 'failed')
        AND receipt.attempt_count < 5
      ) OR (
        receipt.status = 'sending'
        AND receipt.attempted_at < now() - interval '10 minutes'
        AND receipt.attempt_count < 5
      )
    RETURNING true
  )
  SELECT EXISTS (SELECT 1 FROM claimed) INTO v_claimed;

  RETURN v_claimed;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_transaction_receipt(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_transaction_receipt(text, text) TO service_role;

CREATE OR REPLACE FUNCTION public.mark_external_transfer_receipt_approval()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
BEGIN
  IF lower(COALESCE(NEW.status, '')) = 'approved'
    AND lower(COALESCE(OLD.status, '')) <> 'approved' THEN
    NEW.receipt_approved_at := clock_timestamp();
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS external_transfers_mark_receipt_approval ON public.external_transfers;
CREATE TRIGGER external_transfers_mark_receipt_approval
  BEFORE UPDATE OF status ON public.external_transfers
  FOR EACH ROW
  EXECUTE FUNCTION public.mark_external_transfer_receipt_approval();

CREATE OR REPLACE FUNCTION public.enqueue_transaction_receipt()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_receipt_key text;
  v_transfer_id bigint;
  v_recipient_email text;
  v_dispatch_token text;
BEGIN
  IF lower(COALESCE(NEW.status, '')) <> 'completed' THEN
    RETURN NEW;
  END IF;

  IF NEW.external_transfer_id IS NOT NULL THEN
    SELECT transfer.id
      INTO v_transfer_id
      FROM public.external_transfers AS transfer
      WHERE transfer.id = NEW.external_transfer_id
        AND lower(COALESCE(transfer.status, '')) = 'approved'
        AND transfer.sender_account::text = NEW.sender_account::text
        AND transfer.external_account::text = NEW.receiver_account::text
        AND transfer.amount = NEW.amount;
    IF v_transfer_id IS NULL THEN
      RETURN NEW;
    END IF;
    v_receipt_key := 'external:' || v_transfer_id::text;
  ELSIF COALESCE(NEW.receipt_notification_enabled, false)
    AND COALESCE(NEW.reference, '') LIKE 'INT-%' THEN
    v_receipt_key := 'internal:' || NEW.id::text;
  ELSIF COALESCE(NEW.reference, '') LIKE 'EXT-%' THEN
    SELECT transfer.id
      INTO v_transfer_id
      FROM public.external_transfers AS transfer
      WHERE lower(COALESCE(transfer.status, '')) = 'approved'
        AND transfer.sender_account::text = NEW.sender_account::text
        AND transfer.external_account::text = NEW.receiver_account::text
        AND transfer.amount = NEW.amount
        AND transfer.receipt_approved_at >= clock_timestamp() - interval '5 minutes'
        AND NOT EXISTS (
          SELECT 1
            FROM public.transactions AS linked
            WHERE linked.external_transfer_id = transfer.id
              AND linked.id <> NEW.id
        )
      ORDER BY transfer.id DESC
      LIMIT 1;
    IF v_transfer_id IS NULL THEN
      RETURN NEW;
    END IF;
    v_receipt_key := 'external:' || v_transfer_id::text;
  ELSE
    RETURN NEW;
  END IF;

  SELECT lower(btrim(account.email))
    INTO v_recipient_email
    FROM public.accounts AS account
    WHERE account.account_number::text = NEW.sender_account::text
    LIMIT 1;
  IF COALESCE(v_recipient_email, '') = '' THEN
    RAISE WARNING 'Transaction receipt not queued: sender email is missing for transaction %', NEW.id;
    RETURN NEW;
  END IF;

  INSERT INTO public.transaction_receipt_emails (
    receipt_key,
    recipient_email,
    status,
    transaction_id,
    transfer_id,
    attempted_at
  )
  VALUES (
    v_receipt_key,
    v_recipient_email,
    'pending',
    NEW.id,
    v_transfer_id,
    now()
  )
  ON CONFLICT (receipt_key, recipient_email) DO NOTHING;

  IF NOT FOUND THEN
    RETURN NEW;
  END IF;

  BEGIN
    SELECT secret.decrypted_secret
      INTO v_dispatch_token
      FROM vault.decrypted_secrets AS secret
      WHERE secret.name = 'metrotrust_receipt_dispatch_token'
      LIMIT 1;
  EXCEPTION
    WHEN OTHERS THEN
      RAISE WARNING 'Transaction receipt queued but dispatch token could not be read: %', SQLERRM;
      RETURN NEW;
  END;

  IF COALESCE(v_dispatch_token, '') = '' THEN
    RAISE WARNING 'Transaction receipt queued but dispatch token is not configured';
    RETURN NEW;
  END IF;

  BEGIN
    PERFORM net.http_post(
      url := 'https://sssiuusragfwlpqpafjt.supabase.co/functions/v1/send-transaction-receipt',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'x-metrotrust-dispatch-token', v_dispatch_token
      ),
      body := jsonb_build_object('receiptKey', v_receipt_key),
      timeout_milliseconds := 10000
    );
  EXCEPTION
    WHEN OTHERS THEN
      RAISE WARNING 'Transaction receipt queued but immediate dispatch failed for transaction %: %', NEW.id, SQLERRM;
  END;

  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING 'Transaction receipt enqueue failed for transaction %: %', NEW.id, SQLERRM;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS transactions_enqueue_receipt ON public.transactions;
CREATE TRIGGER transactions_enqueue_receipt
  AFTER INSERT OR UPDATE OF status ON public.transactions
  FOR EACH ROW
  EXECUTE FUNCTION public.enqueue_transaction_receipt();

CREATE OR REPLACE FUNCTION public.dispatch_pending_transaction_receipts()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_dispatch_token text;
  v_receipt record;
BEGIN
  SELECT secret.decrypted_secret
    INTO v_dispatch_token
    FROM vault.decrypted_secrets AS secret
    WHERE secret.name = 'metrotrust_receipt_dispatch_token'
    LIMIT 1;

  IF COALESCE(v_dispatch_token, '') = '' THEN
    RAISE WARNING 'Transaction receipt retry skipped: dispatch token is not configured';
    RETURN;
  END IF;

  FOR v_receipt IN
    SELECT receipt.receipt_key
      FROM public.transaction_receipt_emails AS receipt
      WHERE receipt.attempt_count < 5
        AND (
          receipt.status = 'pending'
          OR (
            receipt.status = 'failed'
            AND receipt.attempted_at < now() - interval '1 minute'
          )
          OR (
            receipt.status = 'sending'
            AND receipt.attempted_at < now() - interval '10 minutes'
          )
        )
      ORDER BY receipt.attempted_at
      LIMIT 100
  LOOP
    BEGIN
      PERFORM net.http_post(
        url := 'https://sssiuusragfwlpqpafjt.supabase.co/functions/v1/send-transaction-receipt',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'x-metrotrust-dispatch-token', v_dispatch_token
        ),
        body := jsonb_build_object('receiptKey', v_receipt.receipt_key),
        timeout_milliseconds := 10000
      );
    EXCEPTION
      WHEN OTHERS THEN
        RAISE WARNING 'Could not dispatch transaction receipt %: %', v_receipt.receipt_key, SQLERRM;
    END;
  END LOOP;
END;
$$;

REVOKE ALL ON FUNCTION public.enqueue_transaction_receipt() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.mark_external_transfer_receipt_approval() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.dispatch_pending_transaction_receipts() FROM PUBLIC, anon, authenticated;

DO $$
DECLARE
  v_job_id integer;
BEGIN
  FOR v_job_id IN
    SELECT jobid FROM cron.job WHERE jobname = 'metrotrust-transaction-receipt-retry'
  LOOP
    PERFORM cron.unschedule(v_job_id);
  END LOOP;

  PERFORM cron.schedule(
    'metrotrust-transaction-receipt-retry',
    '* * * * *',
    'SELECT public.dispatch_pending_transaction_receipts()'
  );
END;
$$;
