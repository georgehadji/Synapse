-- Synnous credit packs (changes/109_credit-packs). Run once in the Supabase dashboard: SQL Editor, paste, Run.
-- This folder is not deployed (.vercelignore).
--
-- Amounts are whole millionths of a US dollar (1 credit = 1000). The page can only read its own rows:
-- every write goes through the four functions below, which only the server (the secret key) may call.

-- One row per person who bought or was marked. A balance can go below zero (a refund of spent credits).
create table public.credit_accounts (
    user_id uuid primary key references auth.users (id) on delete cascade,
    balance bigint not null default 0,
    tester  boolean not null default false
);

-- Purchases, refunds and corrections. A purchase row outlives a deleted account, without the person,
-- so a later refund still finds its payment.
create table public.credit_ledger (
    id         bigint generated always as identity primary key,
    user_id    uuid references auth.users (id) on delete set null,
    amount     bigint not null,
    kind       text not null check (kind in ('purchase', 'refund', 'correction')),
    ref        text not null unique, -- Stripe's own id, so an event delivered twice moves credits once
    payment    text,                 -- Stripe's PaymentIntent
    created_at timestamptz not null default now()
);
create index credit_ledger_payment on public.credit_ledger (payment);
create index credit_ledger_owner on public.credit_ledger (user_id);

-- One row per model call: what was held for it and what it cost (null while it is open). No text.
create table public.credit_calls (
    id         uuid primary key default gen_random_uuid(),
    user_id    uuid not null references auth.users (id) on delete cascade,
    model      text not null,
    held       bigint not null check (held > 0),
    cost       bigint check (cost >= 0),
    created_at timestamptz not null default now()
);
create index credit_calls_owner on public.credit_calls (user_id, created_at desc);
create index credit_calls_open on public.credit_calls (user_id) where cost is null;

alter table public.credit_accounts enable row level security;
alter table public.credit_accounts force row level security;
alter table public.credit_ledger enable row level security;
alter table public.credit_ledger force row level security;
alter table public.credit_calls enable row level security;
alter table public.credit_calls force row level security;

revoke all on public.credit_accounts, public.credit_ledger, public.credit_calls from public, anon, authenticated;
grant select on public.credit_accounts, public.credit_ledger, public.credit_calls to authenticated;
grant select, insert, update, delete on public.credit_accounts, public.credit_ledger, public.credit_calls to service_role;

create policy credit_accounts_select on public.credit_accounts for select to authenticated
    using (user_id = (select auth.uid()));
create policy credit_ledger_select on public.credit_ledger for select to authenticated
    using (user_id = (select auth.uid()));
create policy credit_calls_select on public.credit_calls for select to authenticated
    using (user_id = (select auth.uid()));

-- Before a model call: set money aside. SY402 = not enough credits, SY429 = six calls already open.
-- The account row is locked, so two calls at once cannot both take the last of a balance.
create function public.credit_hold(p_user uuid, p_model text, p_amount bigint)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
    have     bigint;
    calls    int;
    reserved bigint;
    stale    int;
    call_id  uuid;
begin
    select balance into have from public.credit_accounts where user_id = p_user for update;
    if not found then
        raise exception 'no credits' using errcode = 'SY402';
    end if;

    -- A call left open this long belongs to a function that died: we lose its cost, the person does not.
    update public.credit_calls set cost = 0
        where user_id = p_user and cost is null and created_at < now() - interval '10 minutes';
    get diagnostics stale = row_count;
    if stale > 0 then
        raise warning 'credit_hold: released % stale hold(s) of %', stale, p_user;
    end if;

    select count(*), coalesce(sum(held), 0) into calls, reserved
        from public.credit_calls where user_id = p_user and cost is null;
    if calls >= 6 then
        raise exception 'too many open calls' using errcode = 'SY429';
    end if;
    if have - reserved < p_amount then
        raise exception 'no credits' using errcode = 'SY402';
    end if;

    insert into public.credit_calls (user_id, model, held) values (p_user, p_model, p_amount) returning id into call_id;
    return call_id;
end;
$$;

-- After a model call: take the real cost and close the hold. A second call does nothing.
create function public.credit_settle(p_call uuid, p_cost bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
    owner uuid;
begin
    select user_id into owner from public.credit_calls where id = p_call;
    -- the account first, as in credit_hold, so the two cannot deadlock
    perform 1 from public.credit_accounts where user_id = owner for update;
    update public.credit_calls set cost = greatest(p_cost, 0) where id = p_call and cost is null;
    if found then
        update public.credit_accounts set balance = balance - greatest(p_cost, 0) where user_id = owner;
    end if;
end;
$$;

-- A paid checkout. p_ref is the checkout session, so a repeated event adds nothing.
create function public.credit_purchase(p_user uuid, p_amount bigint, p_ref text, p_payment text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
    owner uuid;
begin
    -- an account deleted after paying: keep the purchase on record, for a refund
    select id into owner from auth.users where id = p_user;
    insert into public.credit_ledger (user_id, amount, kind, ref, payment)
        values (owner, p_amount, 'purchase', p_ref, p_payment)
        on conflict (ref) do nothing;
    if not found then
        return;
    end if;
    if owner is null then
        raise warning 'credit_purchase: no account for payment %', p_payment;
        return;
    end if;
    insert into public.credit_accounts as a (user_id, balance) values (owner, p_amount)
        on conflict (user_id) do update set balance = a.balance + excluded.balance;
end;
$$;

-- Money given back: take back the same share of the credits. p_returned is the total returned so far on
-- the payment (refunds and lost disputes), so a repeated or late event takes nothing twice. The total
-- taken only grows, so it makes each row's ref unique. SY404 = no such purchase.
create function public.credit_reverse(p_payment text, p_returned bigint, p_total bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
    owner  uuid;
    bought bigint;
    taken  bigint;
    more   bigint;
begin
    select user_id, amount into owner, bought from public.credit_ledger
        where payment = p_payment and kind = 'purchase' for update;
    if not found then
        raise exception 'no such purchase' using errcode = 'SY404';
    end if;
    select coalesce(-sum(amount), 0) into taken from public.credit_ledger
        where payment = p_payment and kind = 'refund';
    more := round(bought * least(p_returned, p_total)::numeric / p_total) - taken;
    if more <= 0 then
        return;
    end if;
    insert into public.credit_ledger (user_id, amount, kind, ref, payment)
        values (owner, -more, 'refund', p_payment || ':' || (taken + more), p_payment);
    update public.credit_accounts set balance = balance - more where user_id = owner;
end;
$$;

revoke all on function
    public.credit_hold(uuid, text, bigint),
    public.credit_settle(uuid, bigint),
    public.credit_purchase(uuid, bigint, text, text),
    public.credit_reverse(text, bigint, bigint)
    from public, anon, authenticated;
grant execute on function
    public.credit_hold(uuid, text, bigint),
    public.credit_settle(uuid, bigint),
    public.credit_purchase(uuid, bigint, text, text),
    public.credit_reverse(text, bigint, bigint)
    to service_role;
