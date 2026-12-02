-- Demonstration data for a local run. Never apply this to a shared environment.
-- It creates one organisation, one vendor, one purchase order and three invoices so
-- the reconciliation screens have something to show. All names are fictional.
begin;

insert into organisations (id, name, slug, status, plan_code)
values ('11111111-1111-1111-1111-111111111111', 'Northwind Components (demo)', 'northwind-demo', 'ACTIVE', 'GROWTH')
on conflict do nothing;

insert into vendors (id, org_id, code, name)
values ('22222222-2222-2222-2222-222222222222', '11111111-1111-1111-1111-111111111111', 'V-100', 'Meridian Components (demo)')
on conflict do nothing;

insert into purchase_orders (id, org_id, reference, vendor_id, tax_amount)
values ('33333333-3333-3333-3333-333333333333', '11111111-1111-1111-1111-111111111111', 'PO-24118',
        '22222222-2222-2222-2222-222222222222', 54000.00)
on conflict do nothing;

insert into purchase_order_lines (id, purchase_order_id, line_ref, item_code, quantity, unit_price, received_quantity)
values
  ('44444444-4444-4444-4444-444444444401', '33333333-3333-3333-3333-333333333333', '1', 'SKU-100', 120, 1200.00, 120),
  ('44444444-4444-4444-4444-444444444402', '33333333-3333-3333-3333-333333333333', '2', 'SKU-200', 40, 250.50, 40)
on conflict do nothing;

insert into tolerance_settings (id, org_id, price_tolerance_pct, quantity_tolerance_units, require_receipt, min_confidence)
values ('55555555-5555-5555-5555-555555555555', '11111111-1111-1111-1111-111111111111', 0.500, 0, true, 0.750)
on conflict do nothing;

commit;
