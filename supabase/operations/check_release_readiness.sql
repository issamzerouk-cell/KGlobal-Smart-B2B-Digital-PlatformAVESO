-- Read-only KAVESO release-readiness check.
-- Run in Supabase SQL Editor. This script does not change data or schema.

select
  expected.table_name,
  coalesce(actual.table_type, 'MISSING') as current_status
from (
  values
    ('profiles'),
    ('companies'),
    ('products'),
    ('trade_inquiries'),
    ('promotion_requests'),
    ('subscription_plans'),
    ('subscription_requests'),
    ('payment_exchange_settings'),
    ('kaveso_app_owner'),
    ('kaveso_notifications'),
    ('kaveso_owner_audit_log'),
    ('public_directory')
) as expected(table_name)
left join information_schema.tables actual
  on actual.table_schema = 'public'
 and actual.table_name = expected.table_name
order by expected.table_name;

select
  table_name,
  column_name,
  data_type,
  is_nullable
from information_schema.columns
where table_schema = 'public'
  and table_name in (
    'profiles',
    'companies',
    'products',
    'trade_inquiries',
    'promotion_requests',
    'subscription_plans',
    'subscription_requests',
    'payment_exchange_settings',
    'kaveso_app_owner',
    'public_directory',
    'kaveso_notifications',
    'kaveso_owner_audit_log'
  )
order by table_name, ordinal_position;

select
  c.relname as table_name,
  c.relrowsecurity as row_level_security_enabled
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname in (
    'profiles',
    'companies',
    'products',
    'trade_inquiries',
    'promotion_requests',
    'subscription_plans',
    'subscription_requests',
    'payment_exchange_settings',
    'kaveso_app_owner',
    'public_directory',
    'kaveso_notifications',
    'kaveso_owner_audit_log'
  )
order by c.relname;

select to_regclass('public.kaveso_app_owner') as owner_registry_table;
