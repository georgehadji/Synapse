-- Search in saved inquiries (changes/101_sidebar). Run once in the Supabase dashboard, after 002: SQL Editor, paste, Run.
-- Until it has run, the page lists saved questions as before and only a typed search fails.

-- The question as search compares it: its first 2,000 characters without capitals and accents (polytonic too), with one
-- form of sigma. The same rule as foldText() in engine.js. Kept by the database for old rows and new, never by the page:
-- a generated column cannot be written to. The rules of 002 cover it, so a person reads only their own.
-- No index: an account has at most 500 rows, and inquiries_owner_newest already finds them.
alter table public.inquiries add column search_text text generated always as (
    replace(regexp_replace(normalize(lower(left(question, 2000)), NFD), '[\u0300-\u036f]', '', 'g'), 'ς', 'σ')
) stored;
