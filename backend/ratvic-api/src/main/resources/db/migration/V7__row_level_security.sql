-- Tenant isolation as a database control, independent of the application layer.
--
-- The application sets ratvic.org_id for the duration of a transaction
-- (see TenantRlsAspect). Every tenant-scoped table then filters by policy, so a
-- query that forgets its WHERE clause returns nothing rather than another
-- organisation's data. Tests in TenantIsolationTest prove both layers.

create or replace function ratvic_current_org() returns uuid
language sql stable as $$
  select nullif(current_setting('ratvic.org_id', true), '')::uuid;
$$;

do $$
declare
  t text;
  tenant_tables text[] := array[
    'memberships', 'audit_logs', 'vendors', 'purchase_orders', 'invoices', 'match_records',
    'exceptions', 'approval_requests', 'tolerance_settings', 'documents', 'agent_configs',
    'agent_runs', 'crm_companies', 'crm_contacts', 'crm_leads', 'crm_deals', 'crm_activities',
    'crm_tasks', 'crm_proposals', 'email_contacts', 'email_suppressions', 'email_templates',
    'email_segments', 'email_campaigns', 'campaign_recipients', 'cms_articles'
  ];
begin
  foreach t in array tenant_tables loop
    execute format('alter table %I enable row level security', t);
    execute format('alter table %I force row level security', t);
    execute format(
      'create policy %I on %I using (org_id = ratvic_current_org()) with check (org_id = ratvic_current_org())',
      t || '_tenant_isolation', t);
  end loop;
end $$;

-- Audit rows may be inserted and read, never modified or removed.
revoke update, delete on audit_logs from public;
