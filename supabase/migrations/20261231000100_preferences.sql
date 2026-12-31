create table public.ledger_preferences (
 user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
 hi boolean not null default false,
 profiles integer[] not null default '{0}' check (
 array_ndims(profiles)=1 and cardinality(profiles) between 1 and 6 and profiles <@ array[0,1,2,3,4,5]),
 goal smallint not null default 0 check(goal between 0 and 2),
 quick smallint not null default 0 check(quick between 0 and 1),
 budget bigint not null default 0 check(budget between 0 and 9007199254740991)
);
alter table public.ledger_preferences enable row level security;
revoke all on public.ledger_preferences from public,anon,authenticated;
grant select,insert,update on public.ledger_preferences to authenticated;
create policy own_preferences on public.ledger_preferences to authenticated
 using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create unique index one_personal_ledger on public.ledgers(owner_id) where name='Personal';
alter table public.expenses alter column id set default gen_random_uuid();
