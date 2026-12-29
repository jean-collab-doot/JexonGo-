-- DUEL podium (lobby TOP 20, DUEL tab; it replaced the MULTIJOUEUR tab):
-- the number of duels won against a real player (not against the bot).
-- A player writes their own row from the game, so the database caps how fast
-- the count may grow:
--   * a new row starts with at most 1 win,
--   * then at most +1 win every 30 seconds (a duel lasts longer than that).
-- An honest player loses nothing: the game sends its full count again and
-- the rest is accepted, one win at a time. The count may go down (save reset).
-- The EXP rules of migration 006 (xp, multi_xp, xp_credit) are kept exactly
-- as they were. duel_win_at is managed here, never by the game.
-- Admins (SQL editor) are not limited.
alter table public.leaderboard
  add column if not exists duel_wins integer not null default 0;
alter table public.leaderboard
  add column if not exists duel_win_at timestamptz;

alter table public.leaderboard drop constraint if exists leaderboard_duel_wins_check;
alter table public.leaderboard
  add constraint leaderboard_duel_wins_check check (duel_wins >= 0);

create index if not exists leaderboard_duel_wins_idx on public.leaderboard (duel_wins desc);

create or replace function public.leaderboard_cap_growth()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  max_credit constant numeric := 3000;
  per_second constant numeric := 5;
  duel_gap constant interval := interval '30 seconds';
  credit numeric;
  gain bigint;
begin
  if current_user not in ('anon', 'authenticated') then
    new.updated_at := now();
    return new;
  end if;

  if tg_op = 'INSERT' then
    -- EXP (unchanged from migration 006)
    new.xp := least(new.xp, max_credit::bigint);
    new.multi_xp := least(new.multi_xp, new.xp);
    new.xp_credit := max_credit - new.xp;
    -- duels won
    new.duel_wins := least(greatest(coalesce(new.duel_wins, 0), 0), 1);
    new.duel_win_at := case when new.duel_wins > 0 then now() else null end;
  else
    new.user_id := old.user_id;
    -- EXP (unchanged from migration 006)
    credit := least(max_credit,
      old.xp_credit + per_second * greatest(0, extract(epoch from now() - old.updated_at)));
    gain := least(greatest(new.xp - old.xp, 0), floor(credit)::bigint);
    if new.xp > old.xp then
      new.xp := old.xp + gain;
    end if;
    new.multi_xp := least(new.multi_xp, old.multi_xp + gain, new.xp);
    new.xp_credit := credit - gain;
    -- duels won: +1 at most, and not twice within 30 seconds
    new.duel_wins := greatest(coalesce(new.duel_wins, old.duel_wins), 0);
    if new.duel_wins > old.duel_wins then
      if old.duel_win_at is null or now() - old.duel_win_at >= duel_gap then
        new.duel_wins := old.duel_wins + 1;
        new.duel_win_at := now();
      else
        new.duel_wins := old.duel_wins;
        new.duel_win_at := old.duel_win_at;
      end if;
    else
      new.duel_win_at := old.duel_win_at;
    end if;
  end if;

  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists leaderboard_cap_growth on public.leaderboard;
create trigger leaderboard_cap_growth
before insert or update on public.leaderboard
for each row execute function public.leaderboard_cap_growth();
