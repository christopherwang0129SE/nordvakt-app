ALTER TABLE public.orders
  ADD COLUMN company_name text,
  ADD COLUMN provisioned_at timestamptz,
  ADD COLUMN provisioning_error text;
