-- Only separately created Family ledgers are shareable. Owners invite by account ID.
create table public.ledger_members(
 ledger_id uuid references public.ledgers on delete cascade not null,
 member_id uuid references auth.users on delete cascade not null,
 primary key(ledger_id,member_id)
);
create index memberships_by_user on public.ledger_members(member_id);
create unique index one_family_per_owner on public.ledgers(owner_id) where name='Family';
alter table public.ledger_members enable row level security;
revoke all on public.ledger_members from public,anon,authenticated;
grant select,insert,delete on public.ledger_members to authenticated;
create policy see_membership on public.ledger_members for select to authenticated using(member_id=(select auth.uid()));
create policy family_owner on public.ledger_members to authenticated using(
 ledger_id in (select id from public.ledgers where owner_id=(select auth.uid()) and name='Family')
) with check(
 member_id<>(select auth.uid()) and ledger_id in (select id from public.ledgers where owner_id=(select auth.uid()) and name='Family')
);

create table public.ledger_records(
 ledger_id uuid references public.ledgers on delete cascade not null,
 id text not null check(length(id) between 1 and 100),
 author uuid default auth.uid() references auth.users on delete cascade not null,
 payload jsonb not null check(jsonb_typeof(payload)='object' and octet_length(payload::text)<500000),
 version integer not null default 1 check(version>0),
 primary key(ledger_id,id)
);
create index records_by_author on public.ledger_records(author);
alter table public.ledger_records enable row level security;
revoke all on public.ledger_records from public,anon,authenticated;
grant select,insert,update(payload,version) on public.ledger_records to authenticated;
create policy accessible_records on public.ledger_records for select to authenticated using(
 ledger_id in (select id from public.ledgers where owner_id=(select auth.uid()))
 or ledger_id in (select ledger_id from public.ledger_members where member_id=(select auth.uid()))
);
create policy contribute on public.ledger_records for insert to authenticated with check(
 author=(select auth.uid()) and (
 ledger_id in (select id from public.ledgers where owner_id=(select auth.uid()))
 or ledger_id in (select ledger_id from public.ledger_members where member_id=(select auth.uid()))));
create policy change_records on public.ledger_records for update to authenticated using(
 ledger_id in (select id from public.ledgers where owner_id=(select auth.uid()))
 or (author=(select auth.uid()) and ledger_id in (select ledger_id from public.ledger_members where member_id=(select auth.uid()))));
