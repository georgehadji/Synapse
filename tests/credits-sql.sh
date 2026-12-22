#!/usr/bin/env bash
# Run: bash tests/credits-sql.sh   (needs Docker running; downloads postgres:17-alpine the first time)
# The money rules of supabase/migrations/004_credits.sql and the limits of 005_inquiry_size.sql in a throwaway Postgres, set up like Supabase:
# the same roles and default rights, and tables owned by a role that is no superuser but may pass row rules.
set -euo pipefail
cd "$(dirname "$0")/.."

name="synnous-sql-$$"
trap 'docker rm -f "$name" >/dev/null 2>&1' EXIT
docker run -d --name "$name" -e POSTGRES_PASSWORD=throwaway postgres:17-alpine >/dev/null
sql() { docker exec -i "$name" psql -h 127.0.0.1 -U postgres -qtA -v ON_ERROR_STOP=1 "$@"; }
# over TCP: the image's first start listens on a socket only, then restarts
for _ in $(seq 60); do docker exec "$name" pg_isready -q -h 127.0.0.1 -U postgres && break; sleep 0.5; done

sql <<'SQL'
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create role owner_like_supabase nologin bypassrls;
grant all on schema public to owner_like_supabase;
grant usage on schema public to anon, authenticated, service_role;
alter default privileges for role owner_like_supabase in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges for role owner_like_supabase in schema public grant execute on functions to anon, authenticated, service_role;

create schema auth;
create table auth.users (id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.user', true), '')::uuid $$;
grant usage on schema auth to owner_like_supabase, anon, authenticated, service_role;
grant select, references, delete on auth.users to owner_like_supabase;
insert into auth.users select ('00000000-0000-0000-0000-00000000000' || n)::uuid from generate_series(1, 5) n;

-- fails(statement, code): the statement must fail with this error code
create schema t;
grant usage on schema t to public;
create function t.fails(statement text, code text) returns void language plpgsql as $$
begin
    begin
        execute statement;
    exception when others then
        if sqlstate = code then return; end if;
        raise exception '% failed with % (%), expected %', statement, sqlstate, sqlerrm, code;
    end;
    raise exception '% did not fail, expected %', statement, code;
end $$;
create function t.same(got bigint, want bigint, what text) returns void language plpgsql as $$
begin
    if got is distinct from want then raise exception '%: got %, expected %', what, got, want; end if;
end $$;
SQL

for file in 001_accounts 002_inquiries 003_inquiry_search 004_credits 005_inquiry_size; do
    { echo 'set role owner_like_supabase;'; cat "supabase/migrations/$file.sql"; } | sql
done

sql <<'SQL' | sed '/^$/d'
set client_min_messages = error;
set role service_role;
\set a '''00000000-0000-0000-0000-000000000001'''
\set b '''00000000-0000-0000-0000-000000000002'''
\set c '''00000000-0000-0000-0000-000000000003'''
\set d '''00000000-0000-0000-0000-000000000004'''

-- purchase: once per checkout, even when repeated
select t.fails($$select public.credit_hold('00000000-0000-0000-0000-000000000001', 'm', 1)$$, 'SY402');
select public.credit_purchase(:a, 1000000, 'cs_a', 'pi_a');
select public.credit_purchase(:a, 1000000, 'cs_a', 'pi_a');
select t.same(balance, 1000000, 'a repeated purchase') from public.credit_accounts where user_id = :a;
\echo ok purchase

-- hold and settle: the cost is taken once; open holds count against the balance
select public.credit_hold(:a, 'm', 600000) as call \gset
select t.fails($$select public.credit_hold('00000000-0000-0000-0000-000000000001', 'm', 600000)$$, 'SY402');
select public.credit_settle(:'call', 100000);
select public.credit_settle(:'call', 100000);
select t.same(balance, 900000, 'a repeated settle') from public.credit_accounts where user_id = :a;
select count(public.credit_hold(:a, 'm', 1)) as six from generate_series(1, 6) \gset
select t.fails($$select public.credit_hold('00000000-0000-0000-0000-000000000001', 'm', 1)$$, 'SY429');
update public.credit_calls set created_at = now() - interval '11 minutes' where user_id = :a and cost is null;
select public.credit_hold(:a, 'm', 1) as late \gset
select t.same(count(*), 1, 'old holds are released') from public.credit_calls where user_id = :a and cost is null;
select t.same(balance, 900000, 'a released hold costs nothing') from public.credit_accounts where user_id = :a;
\echo ok hold and settle

-- money returned: the total so far, in any order and any number of times; a balance may go below zero
select t.fails($$select public.credit_reverse('pi_unknown', 1, 1)$$, 'SY404');
select public.credit_purchase(:b, 5500000, 'cs_b', 'pi_b');
select public.credit_reverse('pi_b', 1, 1000);    -- one cent
select public.credit_reverse('pi_b', 500, 1000);
select public.credit_reverse('pi_b', 500, 1000);  -- repeated
select public.credit_reverse('pi_b', 1, 1000);    -- late
select t.same(balance, 2750000, 'half returned') from public.credit_accounts where user_id = :b;
select public.credit_hold(:b, 'm', 1) as call \gset
select public.credit_settle(:'call', 2000000);
select public.credit_reverse('pi_b', 1200, 1000); -- more than was paid counts as all
select t.same(balance, -2000000, 'all returned after spending') from public.credit_accounts where user_id = :b;
select public.credit_purchase(:c, 1000000, 'cs_c', 'pi_c');
select public.credit_reverse('pi_c', 1, 1000);
select public.credit_reverse('pi_c', 1, 1);       -- review finding 5: the same figure of another total
select t.same(balance, 0, 'one cent, then all') from public.credit_accounts where user_id = :c;
\echo ok money returned

-- a signed-in person reads only their own rows and writes nothing
reset role;
select set_config('test.user', :a, false) as me \gset
set role authenticated;
select t.same(count(*), 1, 'own account only') from public.credit_accounts;
select t.same(count(*), 1, 'own purchases only') from public.credit_ledger;
select t.same(count(*), 8, 'own calls only') from public.credit_calls;
select t.fails($$update public.credit_accounts set balance = 9$$, '42501');
select t.fails($$insert into public.credit_ledger (amount, kind, ref) values (1, 'purchase', 'x')$$, '42501');
select t.fails($$select public.credit_hold('00000000-0000-0000-0000-000000000001', 'm', 1)$$, '42501');
select t.fails($$select public.credit_settle(gen_random_uuid(), 1)$$, '42501');
select t.fails($$select public.credit_purchase('00000000-0000-0000-0000-000000000001', 1, 'x', 'x')$$, '42501');
select t.fails($$select public.credit_reverse('pi_a', 1, 1)$$, '42501');
reset role;
set role anon;
select t.fails($$select * from public.credit_accounts$$, '42501');
select t.fails($$select public.credit_purchase('00000000-0000-0000-0000-000000000001', 1, 'x', 'x')$$, '42501');
\echo ok rights

-- deleting an account keeps the purchase, without the person, and a refund still works
reset role;
set role authenticated;
select public.delete_account();
reset role;
set role service_role;
select t.same(count(*), 0, 'no account left') from public.credit_accounts where user_id = :a;
select t.same(count(*), 0, 'no calls left') from public.credit_calls where user_id = :a;
select t.same(count(*), 1, 'the purchase stays') from public.credit_ledger where ref = 'cs_a' and user_id is null;
select public.credit_reverse('pi_a', 1, 1);
select public.credit_purchase(:a, 5, 'cs_late', 'pi_late'); -- paid, then deleted before the event came
select t.same(count(*), 1, 'a late purchase is kept') from public.credit_ledger where ref = 'cs_late' and user_id is null;
select public.credit_purchase(:d, 1000, 'cs_d', 'pi_d'); -- for the test below
\echo ok deleted account
SQL

# Two requests at the same moment: the second waits for the first, then sees what it did.
both() {
    { echo "set role service_role; begin; select $1; select pg_sleep(1.5); commit;" | sql >/dev/null; } &
    sleep 0.5
    echo "set role service_role; select $1;" | sql 2>&1 || true
    wait
}
both "public.credit_hold('00000000-0000-0000-0000-000000000004', 'm', 600)" | grep -q 'no credits'
both "public.credit_purchase('00000000-0000-0000-0000-000000000005', 700, 'cs_e', 'pi_e')" >/dev/null
sql <<'SQL' | sed '/^$/d'
select t.same(count(*), 1, 'two holds at once') from public.credit_calls where user_id = '00000000-0000-0000-0000-000000000004';
select t.same(balance, 700, 'two purchases at once') from public.credit_accounts where user_id = '00000000-0000-0000-0000-000000000005';
\echo ok at the same moment
SQL

# Saved inquiries, as the signed-in person writes them. A result of random text keeps its size: it cannot be packed.
sql <<'SQL' | sed '/^$/d'
create function t.result(kb int) returns jsonb language sql as $$ select jsonb_build_object('t', string_agg(md5(random()::text), '')) from generate_series(1, kb * 32) $$;
create function t.save(n int, kb int) returns void language sql as $$
    insert into public.inquiries (id, user_id, mode, lang, question, version, result, revision)
    values (('10000000-0000-0000-0000-' || lpad(n::text, 12, '0'))::uuid, auth.uid(), 'debate', 'EN', 'q', 1, t.result(kb), gen_random_uuid())
$$;
select set_config('test.user', '00000000-0000-0000-0000-000000000002', false) as me \gset
set role authenticated;
select t.save(n, 1) from generate_series(1, 500) n;
select t.fails('select t.save(501, 1)', 'SY501');
select t.fails('select t.save(1, 1)', '23505'); -- a repeat is told it is there, not that the history is full
update public.inquiries set result = t.result(2), revision = gen_random_uuid() where question = 'q' and id = '10000000-0000-0000-0000-000000000001';
select t.same(count(*), 500, 'at most 500') from public.inquiries;
\echo ok at most 500 inquiries

select set_config('test.user', '00000000-0000-0000-0000-000000000003', false) as me \gset
select t.save(1000 + n, 500) from generate_series(1, 39) n; -- 19.97 MB, and another person's 500 do not count
select t.save(1100, 10);
select t.fails('select t.save(1101, 100)', 'SY501');
select t.fails($$update public.inquiries set result = t.result(100) where id = '10000000-0000-0000-0000-000000001100'$$, 'SY501');
update public.inquiries set result = t.result(5) where id = '10000000-0000-0000-0000-000000001100';
delete from public.inquiries where id = '10000000-0000-0000-0000-000000001001';
select t.save(1101, 100);
select t.same(count(*), 40, 'room again after a delete') from public.inquiries;
\echo ok at most 20 MB
SQL
echo 'all passed'
