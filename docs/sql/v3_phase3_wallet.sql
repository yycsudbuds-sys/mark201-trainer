-- Imperium V3 Phase 3: the wallet. Applied to the imperium-study project on 2026-12-21 (migrations v3_phase3_wallet
-- and v3_phase3_wallet_privileges), after backups/export-2026-12-21-0946. Tested by tools/wallet_sql_test.py.
-- The wallet. Additive only: two new tables and four functions. Nothing existing is altered
-- except that the functions write the denarii balance back to profiles.coins as a mirror (the column old clients read).
--
--   ledger   append only. One row per movement of money, unique idem_key: the same movement can be sent any number
--            of times and is applied once.
--   wallets  the cached balance per profile and currency, plus coins_seen: the highest profiles.coins value the
--            wallet has ever reconciled, which is how an old client's stale copy is told from new earnings.
--
-- The public key can read both tables and can call the functions. It cannot insert, update or delete a row itself:
-- RLS is on with a read policy only, and all writes happen inside security definer functions.

create table if not exists public.ledger (
  id bigint generated always as identity primary key,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  currency text not null check (currency in ('denarii', 'laurels')),
  delta integer not null,
  reason text not null,
  ref text,
  idem_key text not null unique,
  created_at timestamptz not null default now()
);
create index if not exists ledger_profile_idx on public.ledger (profile_id, id desc);

create table if not exists public.wallets (
  profile_id uuid not null references public.profiles(id) on delete cascade,
  currency text not null check (currency in ('denarii', 'laurels')),
  balance integer not null default 0 check (balance >= 0),
  coins_seen integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (profile_id, currency)
);

alter table public.ledger enable row level security;
alter table public.wallets enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'ledger' and policyname = 'ledger_read') then
    create policy ledger_read on public.ledger for select to anon, authenticated using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'wallets' and policyname = 'wallets_read') then
    create policy wallets_read on public.wallets for select to anon, authenticated using (true);
  end if;
end $$;
grant select on public.ledger, public.wallets to anon, authenticated;

-- Open a profile's wallet if it has none: one ledger row "open:<profile id>" equal to profiles.coins at that moment.
-- Internal: called by the public functions below with the profile row already locked.
create or replace function public.imperium_wallet_open(p_profile uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_coins integer;
begin
  if exists (select 1 from public.wallets w where w.profile_id = p_profile and w.currency = 'denarii') then return; end if;
  select greatest(0, coalesce(p.coins, 0)) into v_coins from public.profiles p where p.id = p_profile;
  if not found then raise exception 'unknown profile' using errcode = 'P0002'; end if;
  insert into public.ledger (profile_id, currency, delta, reason, ref, idem_key)
    values (p_profile, 'denarii', v_coins, 'opening balance', null, 'open:' || p_profile::text)
    on conflict (idem_key) do nothing;
  insert into public.wallets (profile_id, currency, balance, coins_seen) values (p_profile, 'denarii', v_coins, v_coins)
    on conflict (profile_id, currency) do nothing;
  insert into public.wallets (profile_id, currency, balance, coins_seen) values (p_profile, 'laurels', 0, 0)
    on conflict (profile_id, currency) do nothing;
end $$;

-- The balances as json: { "denarii": n, "laurels": n }.
create or replace function public.imperium_wallet_balances(p_profile uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(w.currency, w.balance), '{}'::jsonb) from public.wallets w where w.profile_id = p_profile;
$$;

-- Apply a batch of movements atomically. p_entries: [{ currency, delta, reason, ref, idem_key, clamp }].
--   * an entry whose idem_key is already in the ledger is skipped (idempotent);
--   * a negative delta that would take the balance below zero raises 'insufficient funds' and the WHOLE batch is
--     rolled back, unless the entry says clamp: true (a lost wager), which takes what is there and no more;
--   * the denarii balance is written back to profiles.coins.
-- Returns { applied, skipped, balances }.
create or replace function public.wallet_apply(p_profile uuid, p_entries jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  e jsonb; v_cur text; v_delta integer; v_key text; v_bal integer; v_applied integer := 0; v_skipped integer := 0; v_new bigint; v_den integer;
begin
  if p_entries is null or jsonb_typeof(p_entries) <> 'array' then raise exception 'entries must be an array' using errcode = '22023'; end if;
  if jsonb_array_length(p_entries) > 2000 then raise exception 'too many entries' using errcode = '22023'; end if;
  perform 1 from public.profiles p where p.id = p_profile for update;
  if not found then raise exception 'unknown profile' using errcode = 'P0002'; end if;
  perform public.imperium_wallet_open(p_profile);
  for e in select * from jsonb_array_elements(p_entries) loop
    v_cur := e->>'currency'; v_delta := (e->>'delta')::integer; v_key := e->>'idem_key';
    if v_cur is null or v_cur not in ('denarii', 'laurels') or v_delta is null or v_key is null or length(v_key) < 6 or length(v_key) > 200 then
      raise exception 'bad entry' using errcode = '22023';
    end if;
    if abs(v_delta) > 1000000 then raise exception 'bad entry' using errcode = '22023'; end if;
    if v_delta = 0 then v_skipped := v_skipped + 1; continue; end if;
    if exists (select 1 from public.ledger l where l.idem_key = v_key) then v_skipped := v_skipped + 1; continue; end if;
    select w.balance into v_bal from public.wallets w where w.profile_id = p_profile and w.currency = v_cur for update;
    if v_delta < 0 and v_bal + v_delta < 0 then
      if coalesce((e->>'clamp')::boolean, false) then v_delta := -v_bal;
      else raise exception 'insufficient funds' using errcode = 'P0001'; end if;
    end if;
    v_new := null;
    insert into public.ledger (profile_id, currency, delta, reason, ref, idem_key)
      values (p_profile, v_cur, v_delta, left(coalesce(e->>'reason', ''), 60), left(e->>'ref', 120), v_key)
      on conflict (idem_key) do nothing returning id into v_new;
    if v_new is null then v_skipped := v_skipped + 1; continue; end if;
    update public.wallets w set balance = w.balance + v_delta, updated_at = now() where w.profile_id = p_profile and w.currency = v_cur;
    v_applied := v_applied + 1;
  end loop;
  select w.balance into v_den from public.wallets w where w.profile_id = p_profile and w.currency = 'denarii';
  update public.profiles p set coins = v_den where p.id = p_profile and p.coins is distinct from v_den;
  update public.wallets w set coins_seen = greatest(w.coins_seen, v_den) where w.profile_id = p_profile and w.currency = 'denarii';
  return jsonb_build_object('applied', v_applied, 'skipped', v_skipped, 'balances', public.imperium_wallet_balances(p_profile));
end $$;

-- Reconcile at login. Opens the wallet if needed, then looks at profiles.coins (and, optionally, the coins a device
-- still holds from before the wallet existed): a value above coins_seen can only be new earnings made by a client
-- that predates the wallet, so the difference is credited once. A value at or below coins_seen is a stale copy and
-- is ignored, so coins spent through the wallet stay spent. Afterwards profiles.coins mirrors the balance again.
create or replace function public.wallet_sync(p_profile uuid, p_local_coins integer default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_coins integer; v_seen integer; v_top integer; v_credit integer := 0; v_den integer;
begin
  select greatest(0, coalesce(p.coins, 0)) into v_coins from public.profiles p where p.id = p_profile for update;
  if not found then raise exception 'unknown profile' using errcode = 'P0002'; end if;
  perform public.imperium_wallet_open(p_profile);
  select w.coins_seen into v_seen from public.wallets w where w.profile_id = p_profile and w.currency = 'denarii' for update;
  v_top := greatest(v_coins, least(coalesce(p_local_coins, 0), v_seen + 100000));
  if v_top > v_seen then
    v_credit := v_top - v_seen;
    insert into public.ledger (profile_id, currency, delta, reason, ref, idem_key)
      values (p_profile, 'denarii', v_credit, 'earned before the wallet', null, 'old:' || p_profile::text || ':' || v_top::text)
      on conflict (idem_key) do nothing;
    if found then
      update public.wallets w set balance = w.balance + v_credit, coins_seen = v_top, updated_at = now() where w.profile_id = p_profile and w.currency = 'denarii';
    else v_credit := 0; end if;
  end if;
  select w.balance into v_den from public.wallets w where w.profile_id = p_profile and w.currency = 'denarii';
  update public.profiles p set coins = v_den where p.id = p_profile and p.coins is distinct from v_den;
  update public.wallets w set coins_seen = greatest(w.coins_seen, v_den) where w.profile_id = p_profile and w.currency = 'denarii';
  return jsonb_build_object('credited', v_credit, 'balances', public.imperium_wallet_balances(p_profile));
end $$;

grant execute on function public.wallet_apply(uuid, jsonb) to anon, authenticated;
grant execute on function public.wallet_sync(uuid, integer) to anon, authenticated;

-- Opening balances for every profile that exists today (the four real players and any test rows).
do $$ declare r record; begin for r in select id from public.profiles loop perform public.imperium_wallet_open(r.id); end loop; end $$;

-- Second migration (v3_phase3_wallet_privileges), applied straight after the first: the public key can read the two
-- tables and call the two public functions, and nothing else.
revoke insert, update, delete, truncate, references, trigger on public.ledger, public.wallets from anon, authenticated;
revoke execute on function public.imperium_wallet_open(uuid) from public, anon, authenticated;
revoke execute on function public.imperium_wallet_balances(uuid) from public, anon, authenticated;
revoke execute on function public.wallet_apply(uuid, jsonb) from public;
revoke execute on function public.wallet_sync(uuid, integer) from public;
