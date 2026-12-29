// Cloud progression sync — keyed by player email (server: server.js /api/save)
import { G, saveAll, clampCoins } from '../state.js';
import { save } from '../utils/storage.js';
import { getSupabaseAccessToken } from './supabase-client.js';
import { holdsSession } from './session-guard.js';
import { TEST_UNLOCK, NO_ACCOUNT_WRITES } from '../utils/test-mode.js';

export const API_URL =
  (location.hostname === 'localhost' || location.hostname === '127.0.0.1')
    ? `http://${location.hostname}:8080`
    : `${location.protocol}//${location.hostname}`;

// Also on the Vercel preview (owner's request): its test unlocks are kept
// out of the account by previewSafeSnapshot().
const CLOUD_SAVE_AVAILABLE = true;

// What the account really has, as last read from / written to the cloud.
let _cloudBase = { highestLevel: 0, unlockedAircraft: ['t6'] };
let _cloudBaseKnown = false;
export function _rememberCloudBase(data) {
  _cloudBaseKnown = true;
  if (!data) return;
  _cloudBase = {
    highestLevel: Math.max(0, data.highestLevel || 0),
    unlockedAircraft: Array.isArray(data.unlockedAircraft) && data.unlockedAircraft.length ? data.unlockedAircraft : ['t6'],
    activeAircraft: data.activeAircraft || 't6',
  };
}

// Preview / dev server: every level and plane is unlocked for testing
// (utils/test-mode.js). Never send those unlocks to the real account: the
// unlocked planes stay as the account has them, and the best level can only
// grow by one level at a time (the next level, as in the published game).
export function previewSafeSnapshot(snap) {
  if (!TEST_UNLOCK) return snap;
  // Best level: only levels finished one after another from the account's.
  let highestLevel = _cloudBase.highestLevel;
  while (highestLevel < (snap.highestLevel || 0) && snap.levelStars?.[highestLevel + 1]) highestLevel++;
  const levelStars = Object.fromEntries(Object.entries(snap.levelStars || {})
    .filter(([lvl]) => Number(lvl) <= highestLevel));
  const owned = new Set([..._cloudBase.unlockedAircraft, ...(snap.acquiredAircraft || []), 't6']);
  const bot = snap.botUpgrades || {};
  return {
    ...snap,
    highestLevel,
    levelStars,
    unlockedAircraft: _cloudBase.unlockedAircraft,
    activeAircraft: owned.has(snap.activeAircraft) ? snap.activeAircraft : (_cloudBase.activeAircraft || 't6'),
    botUpgrades: {
      ...bot,
      planes: (bot.planes || ['t6']).filter(id => owned.has(id)),
      aircraft: owned.has(bot.aircraft) ? bot.aircraft : 't6',
    },
  };
}

const PERSIST_KEYS = [
  'xp', 'totalXpEarned', 'coins', 'blueprints', 'chestsWithoutEpic', 'levelStars',
  'unlockedAircraft', 'activeAircraft', 'ownedSkins', 'aircraftSkins',
  'planeUpgrades',
  'sr71Earned', 'sr71MissionClaimed', 'sr71WrongAnswers', 'sr71MissileHits',
  'sr71CleanLevels', 'highestLevel', 'lifetimeXpEarned', 'multiXpEarned', 'dailyLastLogin', 'dailyStreak', 'dailyLastClaimAt', 'dailyStarterPlanComplete', 'dailyMissions',
  'dailyMissionDate', 'playMinutesByDay', 'monthlyChallenge', 'claimedRanks', 'rankedLP', 'rankedWins', 'rankedLosses',
  'rankedWinStreak', 'rankedGamesPlayed', 'rankedSeasonStart', 'rankedFirstWinToday',
  'playerName', 'pilotNameChosen', 'playerEmail', 'playerPhoto', 'playerAge', 'consentAge', 'parentConsentAt', 'playerGrade',
  'pilotEmblem', 'pilotMotto', 'profileTheme', 'practiceTimeLimit', 'decimalSettings', 'practiceOps', 'exerciseChoice',
  'hasSeenOnboarding', 'likesMath', 'onboardingAgeGroup', 'onboardingGrade',
  'focusOperation', 'focusOperations', 'focusTopics', 'schoolLevel', 'mathTrack', 'playerCountry', 'numberRangeMax', 'pendingPlacement', 'tutorialMode',
  'onboardingStartMode', 'onboardingLevelLength', 'dailyGoalMinutes',
  'tutorialPlan', 'tutorialProgress', 'tutorialCompleted', 'postTutorialConnectPrompt', 'currentLevel',
  // Bought / earned items, so another device gets them too.
  'acquiredAircraft', 'unlockedBadges', 'totalCorrectAnswers', 'bestAnswerStreak',
  'flawlessLevels', 'comboAcePermanent', 'secretAircraftUnlocked', 'ownedShootingPlans',
  'activeShootingPlan', 'ownedMissileTypes', 'activeMissileType', 'botUpgrades', 'hasSeenBriefing',
  // DUEL: duels won against a real player (game/duel.js, the DUEL podium).
  'duelWins',
];

let _pushTimer = null;
let _cloudSaveOffline = false;

export function exportSaveSnapshot() {
  const snap = {};
  for (const key of PERSIST_KEYS) snap[key] = G[key];
  return snap;
}

export function applySaveSnapshot(snap) {
  if (!snap) return;
  for (const key of PERSIST_KEYS) {
    if (snap[key] !== undefined) G[key] = snap[key];
  }
  for (const key of PERSIST_KEYS) {
    if (snap[key] !== undefined) save(key, snap[key]);
  }
}

function _union(a, b) {
  return [...new Set([...(Array.isArray(a) ? a : []), ...(Array.isArray(b) ? b : [])])];
}

// Hangar upgrades per aircraft: keep the higher level of each upgrade and
// every weapon bought on either device.
function _mergePlaneUpgrades(local, remote) {
  const out = {};
  const planes = new Set([...Object.keys(local || {}), ...Object.keys(remote || {})]);
  for (const id of planes) {
    const l = local?.[id] || {};
    const r = remote?.[id] || {};
    const rec = { ...r, ...l };
    for (const key of ['lives', 'shots', 'homing', 'xp', 'dropTime']) {
      rec[key] = Math.max(l[key] | 0, r[key] | 0);
    }
    rec.dropChance = { ...(r.dropChance || {}), ...(l.dropChance || {}) };
    for (const key of Object.keys(rec.dropChance)) {
      rec.dropChance[key] = Math.max(l.dropChance?.[key] | 0, r.dropChance?.[key] | 0);
    }
    rec.weapons = _union(l.weapons, r.weapons);
    rec.weapon = l.weapon || r.weapon;
    // Shot types bought per plane (data/upgrades.js): kept from both devices.
    rec.shotPlans = _union(l.shotPlans, r.shotPlans);
    rec.shotPlan = l.shotPlan || r.shotPlan || '';
    out[id] = rec;
  }
  return out;
}

function _hasPilotConfig(snap) {
  return !!(
    snap?.hasSeenOnboarding ||
    snap?.playerGrade ||
    snap?.onboardingGrade ||
    snap?.focusOperation ||
    snap?.focusOperations?.length
  );
}

function _applyPilotConfig(out, source) {
  const keys = [
    'hasSeenOnboarding', 'likesMath', 'onboardingAgeGroup', 'onboardingGrade',
    'focusOperation', 'focusOperations', 'focusTopics', 'schoolLevel', 'mathTrack', 'playerCountry', 'numberRangeMax', 'pendingPlacement', 'tutorialMode',
    'onboardingStartMode', 'onboardingLevelLength', 'dailyGoalMinutes',
    'tutorialPlan', 'tutorialProgress', 'tutorialCompleted', 'postTutorialConnectPrompt',
    'practiceTimeLimit', 'currentLevel',
    // The exercise choices go with the questionnaire answers (a guest who
    // creates an account keeps them).
    'decimalSettings', 'practiceOps', 'exerciseChoice',
  ];
  for (const key of keys) {
    if (source[key] !== undefined) out[key] = source[key];
  }
  if (!out.focusOperations?.length && out.focusOperation) {
    out.focusOperations = [out.focusOperation];
  }
}

export function mergeSaveSnapshots(local, remote) {
  if (!remote) return local || {};
  if (!local) return remote;
  const out = { ...local };

  out.xp            = Math.max(local.xp || 0, remote.xp || 0);
  out.totalXpEarned = Math.max(local.totalXpEarned || 0, remote.totalXpEarned || 0);
  out.lifetimeXpEarned = Math.max(local.lifetimeXpEarned || 0, remote.lifetimeXpEarned || 0);
  out.multiXpEarned = Math.max(local.multiXpEarned || 0, remote.multiXpEarned || 0);
  out.duelWins      = Math.max(Number(local.duelWins) || 0, Number(remote.duelWins) || 0);
  out.coins         = clampCoins(Math.max(local.coins || 0, remote.coins || 0));
  out.highestLevel  = Math.max(local.highestLevel || 0, remote.highestLevel || 0);
  out.chestsWithoutEpic = Math.max(local.chestsWithoutEpic || 0, remote.chestsWithoutEpic || 0);
  out.rankedLP      = Math.max(local.rankedLP || 0, remote.rankedLP || 0);

  out.levelStars = { ...(local.levelStars || {}) };
  for (const [k, v] of Object.entries(remote.levelStars || {})) {
    out.levelStars[k] = Math.max(out.levelStars[k] || 0, v);
  }

  out.blueprints = { ...(local.blueprints || {}) };
  for (const [k, v] of Object.entries(remote.blueprints || {})) {
    out.blueprints[k] = Math.max(out.blueprints[k] || 0, v);
  }

  out.unlockedAircraft = _union(local.unlockedAircraft, remote.unlockedAircraft);
  out.claimedRanks     = _union(local.claimedRanks, remote.claimedRanks);
  out.sr71CleanLevels  = _union(local.sr71CleanLevels, remote.sr71CleanLevels);

  out.sr71Earned         = !!(local.sr71Earned || remote.sr71Earned);
  out.sr71MissionClaimed = !!(local.sr71MissionClaimed || remote.sr71MissionClaimed);
  out.sr71WrongAnswers   = Math.min(local.sr71WrongAnswers ?? 999, remote.sr71WrongAnswers ?? 999);
  out.sr71MissileHits    = Math.min(local.sr71MissileHits ?? 999, remote.sr71MissileHits ?? 999);

  out.playMinutesByDay = { ...(local.playMinutesByDay || {}) };
  for (const [day, minutes] of Object.entries(remote.playMinutesByDay || {})) {
    out.playMinutesByDay[day] = Math.max(out.playMinutesByDay[day] || 0, minutes || 0);
  }
  out.monthlyChallenge = remote.monthlyChallenge || local.monthlyChallenge || null;

  const lGames = local.rankedGamesPlayed || 0;
  const rGames = remote.rankedGamesPlayed || 0;
  if (rGames > lGames) {
    out.rankedWins        = remote.rankedWins;
    out.rankedLosses      = remote.rankedLosses;
    out.rankedWinStreak   = remote.rankedWinStreak;
    out.rankedGamesPlayed = remote.rankedGamesPlayed;
    out.rankedSeasonStart = remote.rankedSeasonStart;
    out.rankedFirstWinToday = remote.rankedFirstWinToday;
  }

  // 7-day rewards: keep the side with the most recent claim.
  const lClaim = Number(local.dailyLastClaimAt) || 0;
  const rClaim = Number(remote.dailyLastClaimAt) || 0;
  if (rClaim > lClaim) {
    out.dailyLastClaimAt = rClaim;
    out.dailyStreak      = remote.dailyStreak;
    out.dailyLastLogin   = remote.dailyLastLogin;
  }
  const lDay = local.dailyMissionDate || '';
  const rDay = remote.dailyMissionDate || '';
  if (rDay > lDay) {
    out.dailyMissions    = remote.dailyMissions;
    out.dailyMissionDate = remote.dailyMissionDate;
  }
  out.dailyStarterPlanComplete = !!(local.dailyStarterPlanComplete || remote.dailyStarterPlanComplete);

  out.acquiredAircraft   = _union(local.acquiredAircraft, remote.acquiredAircraft);
  out.ownedSkins         = _union(local.ownedSkins, remote.ownedSkins);
  out.aircraftSkins      = { ...(remote.aircraftSkins || {}), ...(local.aircraftSkins || {}) };
  out.unlockedBadges     = _union(local.unlockedBadges, remote.unlockedBadges);
  out.ownedShootingPlans = _union(local.ownedShootingPlans, remote.ownedShootingPlans);
  out.ownedMissileTypes  = _union(local.ownedMissileTypes, remote.ownedMissileTypes);
  out.totalCorrectAnswers = Math.max(local.totalCorrectAnswers || 0, remote.totalCorrectAnswers || 0);
  out.bestAnswerStreak    = Math.max(local.bestAnswerStreak || 0, remote.bestAnswerStreak || 0);
  out.flawlessLevels      = Math.max(local.flawlessLevels || 0, remote.flawlessLevels || 0);
  out.comboAcePermanent      = !!(local.comboAcePermanent || remote.comboAcePermanent);
  out.secretAircraftUnlocked = !!(local.secretAircraftUnlocked || remote.secretAircraftUnlocked);
  out.hasSeenBriefing        = !!(local.hasSeenBriefing || remote.hasSeenBriefing);
  out.planeUpgrades = _mergePlaneUpgrades(local.planeUpgrades, remote.planeUpgrades);
  const lb = local.botUpgrades || {};
  const rb = remote.botUpgrades || {};
  out.botUpgrades = {
    ...rb, ...lb,
    planes: _union(lb.planes, rb.planes),
    fire: Math.max(lb.fire || 1, rb.fire || 1),
    hp: Math.max(lb.hp || 3, rb.hp || 3),
  };

  // Choices (plane, weapon, profile look) follow the device that is
  // further in the game: a brand-new device takes them from the account.
  if ((remote.highestLevel || 0) >= (local.highestLevel || 0)) {
    out.activeAircraft = remote.activeAircraft ?? local.activeAircraft;
    out.activeShootingPlan = remote.activeShootingPlan ?? local.activeShootingPlan;
    out.activeMissileType = remote.activeMissileType ?? local.activeMissileType;
    out.botUpgrades.aircraft = rb.aircraft ?? lb.aircraft;
    out.pilotEmblem = remote.pilotEmblem ?? local.pilotEmblem;
    out.pilotMotto = remote.pilotMotto ?? local.pilotMotto;
    out.profileTheme = remote.profileTheme ?? local.profileTheme;
  }

  // A nickname the player chose wins over a name taken from the Google
  // account (e.g. signing in on a new device).
  out.pilotNameChosen = !!(local.pilotNameChosen || remote.pilotNameChosen);
  out.playerName = (remote.pilotNameChosen && !local.pilotNameChosen)
    ? remote.playerName
    : (local.playerName || remote.playerName);
  out.playerPhoto = local.playerPhoto || remote.playerPhoto;
  out.playerGrade = Math.max(local.playerGrade || 0, remote.playerGrade || 0);
  out.playerAge   = Math.max(local.playerAge || 0, remote.playerAge || 0);
  out.consentAge  = local.consentAge || remote.consentAge || 0;
  out.parentConsentAt = local.parentConsentAt || remote.parentConsentAt || null;

  const pilotConfigSource = _hasPilotConfig(local) ? local : remote;
  if (_hasPilotConfig(pilotConfigSource)) _applyPilotConfig(out, pilotConfigSource);

  return out;
}

function _authBody({ authType } = {}) {
  const email = (G.playerEmail || '').toLowerCase().trim();
  const body = { email, authType: authType || G.playerAuthType || 'supabase' };
  return body;
}

/** @returns {{ data?, updatedAt?, notFound?, forbidden?, offline? }} */
export async function fetchCloudSave(email, _password, authType) {
  if (_cloudSaveOffline) return { offline: true };
  if (!CLOUD_SAVE_AVAILABLE) return { offline: true };
  try {
    const token = await getSupabaseAccessToken();
    if (!token) return { forbidden: true };
    const params = new URLSearchParams({
      email: email.toLowerCase().trim(),
      authType: authType || 'supabase',
    });
    const res = await fetch(`${API_URL}/api/save?${params}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.status === 404) { _rememberCloudBase(null); return { notFound: true }; }
    if (res.status === 401 || res.status === 403) return { forbidden: true };
    if (res.status === 503) {
      _cloudSaveOffline = true;
      return { offline: true };
    }
    if (!res.ok) return { error: true };
    const json = await res.json();
    if (json?.offline) {
      _cloudSaveOffline = true;
      return { offline: true };
    }
    _rememberCloudBase(json.data);
    return { data: json.data, updatedAt: json.updatedAt };
  } catch (_) {
    _cloudSaveOffline = true;
    return { offline: true };
  }
}

export async function pushCloudSave(opts = {}) {
  const email = (G.playerEmail || '').toLowerCase().trim();
  if (!G.playerRegistered || !email) return false;
  if (_cloudSaveOffline) return false;
  // Another device took the account over: never overwrite its save.
  if (!holdsSession()) return false;
  // "test-debloque" deployment: test values never reach the real account.
  if (NO_ACCOUNT_WRITES) return false;
  // Preview: the account must be read first (previewSafeSnapshot caps by it).
  if (TEST_UNLOCK && !_cloudBaseKnown) return false;
  if (!CLOUD_SAVE_AVAILABLE) return false;

  const authType = opts.authType || G.playerAuthType || 'supabase';

  try {
    const token = await getSupabaseAccessToken();
    if (!token) return false;
    const snapshot = previewSafeSnapshot(exportSaveSnapshot());
    const res = await fetch(`${API_URL}/api/save`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        ..._authBody({ authType }),
        data: snapshot,
        updatedAt: Date.now(),
      }),
    });
    if (res.status === 503) {
      _cloudSaveOffline = true;
      return false;
    }
    const json = await res.clone().json().catch(() => ({}));
    if (json?.offline) {
      _cloudSaveOffline = true;
      return false;
    }
    if (res.ok) _rememberCloudBase(snapshot);
    return res.ok;
  } catch (_) {
    _cloudSaveOffline = true;
    return false;
  }
}

export async function deleteCloudSave(reasonPayload = {}) {
  const email = (G.playerEmail || '').toLowerCase().trim();
  if (!G.playerRegistered || !email) return { ok: false, reason: 'not-connected' };
  if (!CLOUD_SAVE_AVAILABLE) return { ok: false, offline: true };

  try {
    const token = await getSupabaseAccessToken();
    if (!token) return { ok: false, forbidden: true };
    const res = await fetch(`${API_URL}/api/save`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        ..._authBody({ authType: 'supabase' }),
        deletionReason: reasonPayload,
        updatedAt: Date.now(),
      }),
    });
    const json = await res.clone().json().catch(() => ({}));
    if (res.status === 503 || json?.offline) {
      _cloudSaveOffline = true;
      return { ok: false, offline: true };
    }
    if (res.status === 401 || res.status === 403) return { ok: false, forbidden: true, error: json?.error || '' };
    return { ok: res.ok, status: res.status, error: json?.error || '', ...json };
  } catch (_) {
    return { ok: false, offline: true };
  }
}

export function scheduleCloudPush() {
  if (!G.playerRegistered || !G.playerEmail) return;
  clearTimeout(_pushTimer);
  _pushTimer = setTimeout(() => pushCloudSave(), 2500);
}

export async function flushCloudSave() {
  clearTimeout(_pushTimer);
  return pushCloudSave();
}

/** Pull cloud save, merge with local, apply, and push merged result. */
/** @returns {{ ok: boolean, merged?: boolean, offline?: boolean, forbidden?: boolean }} */
// opts.remote: a fetchCloudSave() already started (read while the session is
// claimed). opts.onApplied: called as soon as the account is merged in, so the
// lobby shows its coins / EXP without waiting for the upload.
export async function syncAccountFromCloud(opts = {}) {
  const email = (G.playerEmail || '').toLowerCase().trim();
  if (!G.playerRegistered || !email) return { ok: false };

  const authType = opts.authType || G.playerAuthType || 'supabase';
  let remote = opts.remote ? await opts.remote : null;
  // The early read failed (sign-in not restored yet...): read again now.
  if (!remote || remote.forbidden || remote.error) remote = await fetchCloudSave(email, '', authType);
  if (remote?.forbidden) return { ok: false, forbidden: true };
  if (remote?.offline) return { ok: false, offline: true };

  if (remote?.data) {
    applySaveSnapshot(mergeSaveSnapshots(exportSaveSnapshot(), remote.data));
  }

  saveAll();
  try { opts.onApplied?.(!!remote?.data); } catch (_) {}
  await pushCloudSave({ authType });
  return { ok: true, merged: !!remote?.data };
}
