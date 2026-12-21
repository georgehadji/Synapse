-- Synnous accounts (changes/94_accounts, phase C). Run once in the Supabase dashboard: SQL Editor, paste, Run.
-- This folder is not deployed (.vercelignore).

-- Delete account: a signed-in person removes their own identity. The page calls it as rpc('delete_account').
-- It runs with the function owner's rights (security definer) because a person cannot delete from auth.users
-- directly. The search path is empty so nothing can be swapped in, and it only ever touches the caller's own row.
create or replace function public.delete_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
    if (select auth.uid()) is null then
        raise exception 'not signed in';
    end if;
    delete from auth.users where id = (select auth.uid());
end;
$$;

revoke all on function public.delete_account() from public, anon;
grant execute on function public.delete_account() to authenticated;
