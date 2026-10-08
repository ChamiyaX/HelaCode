-- Admin pricing manager: category for grouping rules in the console.

alter table public.pricing_rules
  add column if not exists category text not null default 'other';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'pricing_rules_category_check'
  ) then
    alter table public.pricing_rules
      add constraint pricing_rules_category_check
      check (
        category in (
          'base',
          'feature',
          'product',
          'booking',
          'content',
          'hosting',
          'pages',
          'other'
        )
      );
  end if;
end $$;

create index if not exists pricing_rules_category_idx
  on public.pricing_rules (category, sort_order);

update public.pricing_rules
set category = case
  when code like 'base_%' then 'base'
  when code like 'feature_%' then 'feature'
  when code like 'products_%' then 'product'
  when code like 'booking_%' then 'booking'
  when code like 'add_content%' then 'content'
  when code like 'add_business_email%' then 'hosting'
  when code like 'pages_%' or code like 'extra_page%' then 'pages'
  when rule_kind = 'base' then 'base'
  else category
end
where category = 'other' or category is null;

comment on column public.pricing_rules.category is
  'Admin grouping: base, feature, product, booking, content, hosting, pages, other.';
