CREATE TABLE IF NOT EXISTS public.transaction_receipt_emails (
  receipt_key text NOT NULL,
  recipient_email text NOT NULL,
  status text NOT NULL CHECK (status IN ('pending', 'sending', 'sent', 'failed')),
  attempted_at timestamptz NOT NULL DEFAULT now(),
  sent_at timestamptz,
  transaction_id uuid,
  transfer_id bigint,
  PRIMARY KEY (receipt_key, recipient_email)
);

ALTER TABLE public.transaction_receipt_emails ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.transaction_receipt_emails FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.transaction_receipt_emails TO service_role;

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
      attempted_at
    )
    VALUES (
      p_receipt_key,
      lower(btrim(p_recipient_email)),
      'sending',
      now()
    )
    ON CONFLICT (receipt_key, recipient_email) DO UPDATE
      SET status = 'sending',
          attempted_at = now(),
          sent_at = NULL
      WHERE receipt.status IN ('pending', 'failed')
        OR (
          receipt.status = 'sending'
          AND receipt.attempted_at < now() - interval '10 minutes'
        )
    RETURNING true
  )
  SELECT EXISTS (SELECT 1 FROM claimed) INTO v_claimed;

  RETURN v_claimed;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_transaction_receipt(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_transaction_receipt(text, text) TO service_role;
