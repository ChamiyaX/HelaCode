-- Dynamic pricing engine: answer-key conditions, custom quotes, stable rule codes.
-- Apply after 20261007000000_platform_foundation.sql and 20261007120000_onboarding_draft.sql.

alter table public.pricing_rules
  add column if not exists code text,
  add column if not exists answer_key text not null default '',
  add column if not exists conditions jsonb not null default '[]'::jsonb,
  add column if not exists line_label text not null default '';

alter table public.pricing_rules
  alter column amount drop not null;

alter table public.pricing_rules
  drop constraint if exists pricing_rules_amount_check;

alter table public.pricing_rules
  add constraint pricing_rules_amount_check check (amount is null or amount >= 0);

do $$
declare
  kind_name text;
begin
  select con.conname into kind_name
  from pg_constraint con
  join pg_class rel on rel.oid = con.conrelid
  join pg_namespace nsp on nsp.oid = rel.relnamespace
  where nsp.nspname = 'public'
    and rel.relname = 'pricing_rules'
    and con.contype = 'c'
    and pg_get_constraintdef(con.oid) ilike '%rule_kind%';
  if kind_name is not null then
    execute format('alter table public.pricing_rules drop constraint %I', kind_name);
  end if;
end $$;

alter table public.pricing_rules
  add constraint pricing_rules_rule_kind_check check (rule_kind in ('base', 'add', 'custom'));

do $$
declare
  op_name text;
begin
  select con.conname into op_name
  from pg_constraint con
  join pg_class rel on rel.oid = con.conrelid
  join pg_namespace nsp on nsp.oid = rel.relnamespace
  where nsp.nspname = 'public'
    and rel.relname = 'pricing_rules'
    and con.contype = 'c'
    and pg_get_constraintdef(con.oid) ilike '%operator%';
  if op_name is not null then
    execute format('alter table public.pricing_rules drop constraint %I', op_name);
  end if;
end $$;

alter table public.pricing_rules
  add constraint pricing_rules_operator_check
  check (operator in ('eq', 'neq', 'includes', 'gt', 'lt', 'gte', 'lte', 'in', 'not_in', 'between', 'always'));

create unique index if not exists pricing_rules_code_uidx
  on public.pricing_rules (code)
  where code is not null and length(btrim(code)) > 0;

comment on column public.pricing_rules.code is
  'Stable seed key. Insert-only for defaults; admin edits amounts without changing code.';
comment on column public.pricing_rules.conditions is
  'JSON array of {key, op, value?, values?, min?, max?}. All conditions must match (AND).';
comment on column public.pricing_rules.line_label is
  'Label shown on the estimate line item. Falls back to name.';
comment on column public.pricing_rules.rule_kind is
  'base = project type foundation, add = surcharge, custom = marks estimate as custom quote.';

-- Seed defaults only when the table has no coded rules yet.
insert into public.pricing_rules (
  code, name, line_label, rule_kind, amount, currency, active, sort_order, answer_key, operator, expected_value, conditions
)
select * from (values
  (
    'base_business',
    'Business Website',
    'Business Website',
    'base',
    35000::numeric,
    'LKR',
    true,
    10,
    'project_type',
    'eq',
    'business',
    '[{"key":"project_type","op":"eq","value":"business"}]'::jsonb
  ),
  (
    'base_ecommerce',
    'E-commerce Website',
    'E-commerce Website',
    'base',
    60000::numeric,
    'LKR',
    true,
    20,
    'project_type',
    'eq',
    'ecommerce',
    '[{"key":"project_type","op":"eq","value":"ecommerce"}]'::jsonb
  ),
  (
    'base_portfolio',
    'Portfolio Website',
    'Portfolio Website',
    'base',
    30000::numeric,
    'LKR',
    true,
    30,
    'project_type',
    'eq',
    'portfolio',
    '[{"key":"project_type","op":"eq","value":"portfolio"}]'::jsonb
  ),
  (
    'base_booking',
    'Booking Website',
    'Booking Website',
    'base',
    40000::numeric,
    'LKR',
    true,
    40,
    'project_type',
    'eq',
    'booking',
    '[{"key":"project_type","op":"eq","value":"booking"}]'::jsonb
  ),
  (
    'base_landing',
    'Landing Page',
    'Landing Page',
    'base',
    20000::numeric,
    'LKR',
    true,
    50,
    'project_type',
    'eq',
    'landing',
    '[{"key":"project_type","op":"eq","value":"landing"}]'::jsonb
  ),
  (
    'base_webapp',
    'Web Application',
    'Web Application',
    'custom',
    null::numeric,
    'LKR',
    true,
    60,
    'project_type',
    'eq',
    'webapp',
    '[{"key":"project_type","op":"eq","value":"webapp"}]'::jsonb
  ),
  (
    'base_update',
    'Existing Website Update',
    'Existing Website Update',
    'custom',
    null::numeric,
    'LKR',
    true,
    70,
    'project_type',
    'eq',
    'update',
    '[{"key":"project_type","op":"eq","value":"update"}]'::jsonb
  ),
  (
    'base_unsure',
    'Not Sure Yet',
    'Scope to be confirmed',
    'custom',
    null::numeric,
    'LKR',
    true,
    80,
    'project_type',
    'eq',
    'unsure',
    '[{"key":"project_type","op":"eq","value":"unsure"}]'::jsonb
  ),
  (
    'pages_6_10',
    'Extra pages (6–10)',
    'Extra pages (6–10)',
    'add',
    9000::numeric,
    'LKR',
    true,
    110,
    'page_count',
    'eq',
    '6-10',
    '[{"key":"page_count","op":"eq","value":"6-10"}]'::jsonb
  ),
  (
    'pages_10_plus',
    'Extra pages (10+)',
    'Extra pages (10+)',
    'custom',
    null::numeric,
    'LKR',
    true,
    120,
    'page_count',
    'eq',
    '10+',
    '[{"key":"page_count","op":"eq","value":"10+"}]'::jsonb
  ),
  (
    'products_20_100',
    'Product catalogue (20–100)',
    'Product catalogue (20–100)',
    'add',
    5000::numeric,
    'LKR',
    true,
    210,
    'product_count',
    'eq',
    '20-100',
    '[{"key":"project_type","op":"eq","value":"ecommerce"},{"key":"product_count","op":"eq","value":"20-100"}]'::jsonb
  ),
  (
    'products_100_500',
    'Product catalogue (100–500)',
    'Product catalogue (100–500)',
    'add',
    15000::numeric,
    'LKR',
    true,
    220,
    'product_count',
    'eq',
    '100-500',
    '[{"key":"project_type","op":"eq","value":"ecommerce"},{"key":"product_count","op":"eq","value":"100-500"}]'::jsonb
  ),
  (
    'products_500_plus',
    'Product catalogue (500+)',
    'Product catalogue (500+)',
    'custom',
    null::numeric,
    'LKR',
    true,
    230,
    'product_count',
    'eq',
    '500+',
    '[{"key":"project_type","op":"eq","value":"ecommerce"},{"key":"product_count","op":"eq","value":"500+"}]'::jsonb
  ),
  (
    'booking_simple',
    'Simple booking',
    'Simple booking',
    'add',
    15000::numeric,
    'LKR',
    true,
    310,
    'booking_complexity',
    'eq',
    'simple',
    '[{"key":"project_type","op":"eq","value":"booking"},{"key":"booking_complexity","op":"eq","value":"simple"}]'::jsonb
  ),
  (
    'booking_advanced',
    'Advanced booking',
    'Advanced booking',
    'add',
    30000::numeric,
    'LKR',
    true,
    320,
    'booking_complexity',
    'eq',
    'advanced',
    '[{"key":"project_type","op":"eq","value":"booking"},{"key":"booking_complexity","op":"eq","value":"advanced"}]'::jsonb
  ),
  (
    'feature_admin_panel',
    'Admin panel',
    'Admin panel',
    'add',
    15000::numeric,
    'LKR',
    true,
    410,
    'features',
    'includes',
    'admin_panel',
    '[{"key":"features","op":"includes","value":"admin_panel"}]'::jsonb
  ),
  (
    'feature_booking_system',
    'Booking system',
    'Booking system',
    'add',
    20000::numeric,
    'LKR',
    true,
    420,
    'features',
    'includes',
    'booking_system',
    '[{"key":"features","op":"includes","value":"booking_system"},{"key":"project_type","op":"not_in","values":["booking"]}]'::jsonb
  ),
  (
    'feature_payment_gateway',
    'Payment gateway',
    'Payment gateway',
    'add',
    10000::numeric,
    'LKR',
    true,
    430,
    'features',
    'includes',
    'payment_gateway',
    '[{"key":"features","op":"includes","value":"payment_gateway"}]'::jsonb
  ),
  (
    'feature_seo',
    'Advanced SEO',
    'Advanced SEO',
    'add',
    15000::numeric,
    'LKR',
    true,
    440,
    'features',
    'includes',
    'seo',
    '[{"key":"features","op":"includes","value":"seo"}]'::jsonb
  ),
  (
    'add_content_writing',
    'Content writing',
    'Content writing',
    'add',
    10000::numeric,
    'LKR',
    true,
    510,
    'need_copywriting',
    'eq',
    'yes',
    '[{"key":"need_copywriting","op":"eq","value":"yes"}]'::jsonb
  ),
  (
    'add_business_email',
    'Business email setup',
    'Business email setup',
    'add',
    5000::numeric,
    'LKR',
    true,
    520,
    'need_business_email',
    'eq',
    'yes',
    '[{"key":"need_business_email","op":"eq","value":"yes"}]'::jsonb
  ),
  (
    'extra_page_unit',
    'Extra page',
    'Extra page',
    'add',
    3000::numeric,
    'LKR',
    false,
    130,
    'page_count',
    'always',
    '',
    '[]'::jsonb
  )
) as seed(
  code, name, line_label, rule_kind, amount, currency, active, sort_order, answer_key, operator, expected_value, conditions
)
where not exists (
  select 1 from public.pricing_rules where code is not null limit 1
);
