-- Synnous saved inquiries (changes/98_saved-inquiries). Run once in the Supabase dashboard: SQL Editor, paste, Run.
-- This folder is not deployed (.vercelignore). Deleting an account removes its rows (on delete cascade).
-- The page is public code, so every rule about who may read or write is enforced here.

-- One question with its result. The id is made in the page, so a repeated insert cannot make a second row.
create table public.inquiries (
    id         uuid primary key,
    user_id    uuid not null references auth.users (id) on delete cascade,
    mode       text not null check (mode in ('debate', 'brainstorm', 'critique', 'refine')),
    lang       text not null check (lang in ('EN', 'GR')),
    question   text not null check (char_length(question) between 1 and 50000),
    version    smallint not null,
    result     jsonb not null check (octet_length(result::text) <= 524288),
    revision   uuid not null, -- new with every write, so a page that has an older copy cannot write over a newer one
    created_at timestamptz not null default now()
);
create index inquiries_owner_newest on public.inquiries (user_id, created_at desc, id);

-- The person's off switch. No row means saving is on.
create table public.inquiry_settings (
    user_id uuid primary key references auth.users (id) on delete cascade,
    saving  boolean not null
);

alter table public.inquiries enable row level security;
alter table public.inquiries force row level security;
alter table public.inquiry_settings enable row level security;
alter table public.inquiry_settings force row level security;

-- Nothing by default; then only what the page uses. A question, an owner or a date can never be rewritten.
revoke all on public.inquiries, public.inquiry_settings from public, anon, authenticated;
grant select, delete on public.inquiries to authenticated;
grant insert (id, user_id, mode, lang, question, version, result, revision) on public.inquiries to authenticated;
grant update (result, revision) on public.inquiries to authenticated;
grant select, insert, update on public.inquiry_settings to authenticated;

create policy inquiries_select on public.inquiries for select to authenticated
    using (user_id = (select auth.uid()));
create policy inquiries_delete on public.inquiries for delete to authenticated
    using (user_id = (select auth.uid()));
-- Insert and update also refuse while the person has saving turned off, on every device at once.
create policy inquiries_insert on public.inquiries for insert to authenticated
    with check (user_id = (select auth.uid())
        and not exists (select 1 from public.inquiry_settings s where s.user_id = (select auth.uid()) and not s.saving));
create policy inquiries_update on public.inquiries for update to authenticated
    using (user_id = (select auth.uid()))
    with check (user_id = (select auth.uid())
        and not exists (select 1 from public.inquiry_settings s where s.user_id = (select auth.uid()) and not s.saving));

create policy inquiry_settings_select on public.inquiry_settings for select to authenticated
    using (user_id = (select auth.uid()));
create policy inquiry_settings_insert on public.inquiry_settings for insert to authenticated
    with check (user_id = (select auth.uid()));
create policy inquiry_settings_update on public.inquiry_settings for update to authenticated
    using (user_id = (select auth.uid()))
    with check (user_id = (select auth.uid()));

-- At most 500 inquiries per account: a guard against filling the database, not an exact count (two inserts at the
-- same moment may both pass). A repeat of an insert that already arrived is left to the primary key.
create function public.limit_inquiries()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    if not exists (select 1 from public.inquiries where id = new.id)
        and (select count(*) from public.inquiries where user_id = new.user_id) >= 500 then
        raise exception 'inquiry limit reached' using errcode = 'SY501';
    end if;
    return new;
end;
$$;

revoke all on function public.limit_inquiries() from public, anon;

create trigger inquiries_limit before insert on public.inquiries
    for each row execute function public.limit_inquiries();
