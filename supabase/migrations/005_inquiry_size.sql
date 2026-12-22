-- A size limit on saved inquiries (changes/116_audit-fixes). Run once in the Supabase dashboard, after 002: SQL Editor,
-- paste, Run. It replaces the function and the trigger of 002; no saved question is changed or removed.

-- At most 500 inquiries and 20 MB of results per account: a guard against filling the database, not an exact count
-- (two writes at the same moment may both pass). An update counts too, since a dialogue makes a saved result grow.
-- A repeat of an insert that already arrived is left to the primary key.
create or replace function public.limit_inquiries()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
    others int;
    size   bigint;
begin
    if tg_op = 'INSERT' and exists (select 1 from public.inquiries where id = new.id) then
        return new;
    end if;
    select count(*), coalesce(sum(pg_column_size(result)), 0) into others, size
        from public.inquiries where user_id = new.user_id and id <> new.id;
    if (tg_op = 'INSERT' and others >= 500) or size + pg_column_size(new.result) > 20000000 then
        raise exception 'inquiry limit reached' using errcode = 'SY501';
    end if;
    return new;
end;
$$;

drop trigger inquiries_limit on public.inquiries;
create trigger inquiries_limit before insert or update of result on public.inquiries
    for each row execute function public.limit_inquiries();
