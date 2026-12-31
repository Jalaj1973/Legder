-- First cloud scope: personal INR ledgers, immutable expenses.
create table public.ledgers (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 name text not null check (length(trim(name)) between 1 and 80)
);
create index ledgers_owner on public.ledgers(owner_id);
create table public.expenses (
 ledger_id uuid not null references public.ledgers(id) on delete cascade,
 id uuid not null,
 amount_minor bigint not null check (amount_minor between 1 and 9007199254740991),
 description text not null check (length(description) between 1 and 80),
 created_at timestamptz not null,
 primary key (ledger_id,id)
);
create index expenses_recent on public.expenses(ledger_id,created_at desc);
alter table public.ledgers enable row level security;
alter table public.expenses enable row level security;
revoke all on public.ledgers, public.expenses from public, anon, authenticated;
grant select,insert on public.ledgers, public.expenses to authenticated;
create policy personal on public.ledgers to authenticated
 using (owner_id = (select auth.uid()))
 with check (owner_id = (select auth.uid()));
create policy owned_expenses on public.expenses to authenticated
 using (ledger_id in (select id from public.ledgers where owner_id = (select auth.uid())))
 with check (ledger_id in (select id from public.ledgers where owner_id = (select auth.uid())));
