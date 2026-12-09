-- Run once in the Supabase SQL Editor before deploying the app changes.
-- Existing accounts remain excluded; only approvals after deployment are queued.

ALTER TABLE public.accounts
  ADD COLUMN IF NOT EXISTS welcome_email_status text NOT NULL DEFAULT 'not_applicable',
  ADD COLUMN IF NOT EXISTS welcome_email_attempted_at timestamptz,
  ADD COLUMN IF NOT EXISTS welcome_email_sent_at timestamptz;

CREATE OR REPLACE FUNCTION public.prevent_unauthorized_welcome_email_updates()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog, public
AS $$
BEGIN
  IF auth.role() IS DISTINCT FROM 'service_role'
    AND (auth.jwt() ->> 'email') IS DISTINCT FROM 'admin@metrotrust.com'
    AND (
      NEW.welcome_email_status IS DISTINCT FROM OLD.welcome_email_status
      OR NEW.welcome_email_attempted_at IS DISTINCT FROM OLD.welcome_email_attempted_at
      OR NEW.welcome_email_sent_at IS DISTINCT FROM OLD.welcome_email_sent_at
    ) THEN
    RAISE EXCEPTION 'Direct updates to welcome email tracking fields are not allowed'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS prevent_unauthorized_welcome_email_updates ON public.accounts;
CREATE TRIGGER prevent_unauthorized_welcome_email_updates
BEFORE UPDATE ON public.accounts
FOR EACH ROW
EXECUTE FUNCTION public.prevent_unauthorized_welcome_email_updates();
