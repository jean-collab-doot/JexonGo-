// Keeps this player's row of the public TOP 20 table (Supabase
// "leaderboard", supabase/migrations/005) up to date: pilot name, total EXP
// earned since the start, EXP earned in the old co-op games and the duels won
// against a real player (DUEL podium, migration 014). Only signed-in players
// have a row; guests never appear.
import { G } from '../state.js';
import { getSupabaseClient, getSupabaseSession } from './supabase-client.js';
import { publicPilotName } from '../utils/pilot-name.js';
import { NO_ACCOUNT_WRITES } from '../utils/test-mode.js';
import { load } from '../utils/storage.js';

const MIN_GAP_MS = 5000;
let _lastPushAt = 0;
let _pending = null;
let _lastSent = '';
let _tableMissing = false;   // migration 005 not run yet: don't keep writing
let _noDuelColumn = false;   // migration 014 not run yet: the row without duel_wins
const isMissingColumn = error => error?.code === '42703' || error?.code === 'PGRST204';

async function push() {
  _pending = null;
  _lastPushAt = Date.now();
  // "test-debloque" deployment: its test EXP never goes on the public TOP 20.
  if (!G.playerRegistered || _tableMissing || NO_ACCOUNT_WRITES) return;
  try {
    const supabase = await getSupabaseClient();
    const session = await getSupabaseSession();
    const userId = session?.user?.id;
    if (!supabase || !userId) return;
    const row = {
      user_id: userId,
      name: publicPilotName(G.playerName, 20),
      xp: Math.max(0, Math.floor(G.lifetimeXpEarned || 0)),
      multi_xp: Math.max(0, Math.floor(G.multiXpEarned || 0)),
      updated_at: new Date().toISOString(),
    };
    if (!_noDuelColumn) row.duel_wins = Math.max(0, Math.floor(Number(G.duelWins ?? load('duelWins', 0)) || 0));
    const key = `${row.user_id}|${row.name}|${row.xp}|${row.multi_xp}|${row.duel_wins ?? ''}`;
    if (key === _lastSent) return;
    const send = r => supabase.from('leaderboard')
      .upsert(r, { onConflict: 'user_id' }).select(_noDuelColumn ? 'xp, multi_xp' : 'xp, multi_xp, duel_wins').maybeSingle();
    let { data, error } = await send(row);
    if (error && !_noDuelColumn && isMissingColumn(error)) {
      _noDuelColumn = true;
      delete row.duel_wins;
      ({ data, error } = await send(row));
    }
    if (!error) {
      // The server caps how fast a score grows (migrations 006 and 014): if
      // part of it was held back, send it again once its reserve has refilled.
      const held = data && (Number(data.xp) < row.xp || Number(data.multi_xp) < Math.min(row.multi_xp, row.xp)
        || (row.duel_wins != null && Number(data.duel_wins) < row.duel_wins));
      if (held) setTimeout(pushLeaderboardScore, 60000);
      else _lastSent = key;
    } else if (error.code === 'PGRST205' || error.code === '42P01' || error.status === 404) _tableMissing = true;
  } catch (_) { /* offline: the next EXP gain retries */ }
}

// Sends the score soon (at most one write every few seconds).
export function pushLeaderboardScore() {
  if (!G.playerRegistered || _pending) return;
  const wait = Math.max(0, MIN_GAP_MS - (Date.now() - _lastPushAt));
  _pending = setTimeout(push, wait);
}

// EXP gains (state.js addLifetimeXp), duel wins (game/duel.js) and sign-ins
// trigger an update.
window.addEventListener('jexongo:xp', pushLeaderboardScore);
window.addEventListener('jexongo:duel-win', pushLeaderboardScore);
