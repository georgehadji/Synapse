-- Reports on an answer, sent by the Android app (changes/141_android-release). Run once in the Supabase dashboard:
-- SQL Editor, paste, Run. Then look under Integrations, Cron: the job "delete-old-reports" must be listed.

-- Google Play wants a way to report what an AI wrote. No account is needed for one, so anybody may add a row. Nobody
-- but the owner, in the dashboard, can read, change or delete one. A row does not say whose it is.
create table public.answer_reports (
    id          uuid        primary key, -- made by the app, so that a report sent twice is one
    created_at  timestamptz not null default now(),
    mode        text        not null check (mode in ('critique', 'refine', 'brainstorm', 'debate')),
    lang        text        not null check (lang in ('EN', 'GR')),
    app_version text        not null check (char_length(app_version) <= 20),
    reason      text        not null check (reason in ('offensive', 'harmful', 'sexual', 'other')),
    note        text        not null check (char_length(note) <= 1000),
    question    text        not null check (char_length(question) <= 20000),
    answer      text        not null check (char_length(answer) between 1 and 100000)
);

create index answer_reports_created on public.answer_reports (created_at);

alter table public.answer_reports enable row level security;
alter table public.answer_reports force row level security;
revoke all on public.answer_reports from public, anon, authenticated;
-- not created_at: the database says when a report came
grant insert (id, mode, lang, app_version, reason, note, question, answer) on public.answer_reports to anon, authenticated;
create policy "Anyone adds a report" on public.answer_reports for insert to anon, authenticated with check (true);

-- At most 30 in an hour and 300 in all: strangers can write here, and the accounts live in the same database. Reports
-- wait for each other, so that many at the same moment cannot pass the count together. A request brings one report:
-- many long ones would be written before the refusal. It runs with its owner's rights, since the sender may not read
-- the table. A report that already arrived is left to the primary key.
create function public.limit_answer_reports()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
    perform pg_advisory_xact_lock(hashtext('answer_reports'));
    if exists (select 1 from public.answer_reports where id = new.id) then
        return new;
    end if;
    if current_setting('synnous.reported', true) = 'yes' then
        raise exception 'one report in a request' using errcode = 'SY502';
    end if;
    perform set_config('synnous.reported', 'yes', true); -- until the transaction ends
    if (select count(*) from public.answer_reports) >= 300
        or (select count(*) from public.answer_reports where created_at > now() - interval '1 hour') >= 30 then
        raise exception 'report limit reached' using errcode = 'SY502';
    end if;
    return new;
end;
$$;
revoke all on function public.limit_answer_reports() from public, anon, authenticated;

create trigger answer_reports_limit before insert on public.answer_reports
    for each row execute function public.limit_answer_reports();

-- privacy.html promises that a report is gone after 90 days. The job runs once a day, so it takes those of 89.
create function public.delete_old_reports()
returns void
language sql
set search_path = ''
as $$
    delete from public.answer_reports where created_at < now() - interval '89 days';
$$;
revoke all on function public.delete_old_reports() from public, anon, authenticated;

create extension if not exists pg_cron;
select cron.schedule('delete-old-reports', '17 3 * * *', 'select public.delete_old_reports()');
