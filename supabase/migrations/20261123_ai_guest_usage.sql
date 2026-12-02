-- To Try · ai_guest_usage + check_guest_quota                       APPLIED 2 Dec 2026
--
-- APPLY THIS BEFORE DEPLOYING THE ai-proxy THAT CALLS IT. The function fails OPEN when this RPC is
-- missing (the same as check_ai_quota does), so deploying first leaves every guest uncapped again —
-- the size caps still hold, the count does not.
--
-- WHY IT EXISTS. ai-proxy metered only callers with a JWT. A guest sends the publishable key, which
-- is not a JWT, so getUserId() returned null and checkRateLimit() allowed null — driven against the
-- real handler with fetch stubbed: 250 guest calls in a row, 0 refused, 0 calls to any /rpc/. Every
-- guest is such a caller by design (the "Something's pulling at me right now" door), and so is any
-- script holding the public key. One scripted caller could drain the free chain and silence the coach
-- for everyone.
--
-- WHY NOT ai_usage. ai_usage keys on a uuid and check_ai_quota reads user_credits; a guest has
-- neither, and a forged uuid there is exactly the hole getUserId() was written to close.
--
-- WHAT IS STORED. Never an address. ai-proxy sends the first 16 bytes of
-- SHA-256(ip | UTC day | salt), so a bucket cannot be reversed to the address and cannot be linked
-- from one day to the next. Rows older than yesterday are deleted on every call: two days, never more.
-- The '*' row is the day's total across every guest.
create table if not exists public.ai_guest_usage (bucket text not null, day date not null default current_date,
  count int not null default 0, primary key (bucket, day));
alter table public.ai_guest_usage enable row level security; -- no policies: service role only
create or replace function public.check_guest_quota(p_bucket text, p_per_bucket int, p_total int)
returns json language plpgsql security definer set search_path = public as $$
declare v_mine int; v_all int;
begin
  delete from public.ai_guest_usage where day < current_date - 1;   -- two days, never more
  if p_bucket is not null then
    insert into public.ai_guest_usage(bucket,day,count) values (p_bucket,current_date,1)
    on conflict (bucket,day) do update set count = ai_guest_usage.count + 1 returning count into v_mine;
    if v_mine > p_per_bucket then return json_build_object('allowed',false,'why','mine'); end if;
  end if;
  insert into public.ai_guest_usage(bucket,day,count) values ('*',current_date,1)
  on conflict (bucket,day) do update set count = ai_guest_usage.count + 1 returning count into v_all;
  if v_all > p_total then return json_build_object('allowed',false,'why','all'); end if;
  return json_build_object('allowed',true);
end $$;
revoke all on function public.check_guest_quota(text,int,int) from public, anon, authenticated;

-- ADDED TO THE SPEC, ON PURPOSE. The revoke above relies on Supabase's default privileges having
-- already granted EXECUTE to service_role. If they did not (a function created by a role whose
-- defaults differ), PostgREST answers ai-proxy's call with a permission error, checkGuestLimit()
-- reads a non-OK response and fails open — and guests are uncapped with nothing saying so. An
-- explicit grant costs nothing and removes that silent case.
grant execute on function public.check_guest_quota(text,int,int) to service_role;

comment on table public.ai_guest_usage is
  'Daily AI call counts for callers with no account. bucket = 32 hex chars of a salted, daily-rotating hash of the connection (never the address), or ''*'' for the day''s total. Rows older than yesterday are deleted by check_guest_quota.';

-- ADDED AFTER REVIEW (2 Dec 2026). The delete inside check_guest_quota runs only when a guest call
-- arrives, so on a quiet day old rows would sit there and the privacy copy's "deleted within two
-- days" would stop being true. This hourly job makes it true whether or not anybody calls: it drops
-- every row before today (the quota only ever reads today's row), so nothing outlives ~25 hours.
-- cron.schedule with a name replaces a job of that name, so re-applying is safe.
select cron.schedule('totry-guest-usage-cleanup', '7 * * * *',
  $c$delete from public.ai_guest_usage where day < current_date$c$);

-- ADDED AFTER APPLYING (2 Dec 2026). Measured on the live project: Supabase's default privileges had
-- granted SELECT on the new table to anon. RLS with no policies already returns nothing, so this is
-- belt and braces, not a fix — but "service role only" should be true of the grants as well as the rows.
revoke all on table public.ai_guest_usage from anon, authenticated;
