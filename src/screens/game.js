import { G, resetLevel, clampCoins, addSessionCoins, addSessionXp, addLifetimeXp, MAX_COINS, MAX_GAME_COINS } from '../state.js';
import { gentleFx, drawGlitterBurst, schoolYear } from '../game/glitter.js';
import { chosenBasicOpsForLevel, extraTopicShare } from '../systems/question-topics.js';
import {
  applyGradeToQuestion, selectedExtraTopicOps, schoolYearOf, extraTopicCap, selectedFocusOperations,
  applyOnboardingFocus, PRACTICE_MATH_RANGE, applyOnboardingLevelLength, getOnboardingTimerBonus,
} from '../game/question-config.js';
import { TUTORIAL_COPY } from '../data/tutorial-copy.js';
import { START_BANNER_MS, BOSS_ALERT_INFO, showStartBanner, showBossAlert, showPracticeBanner, setBannerSounds } from './game-banners.js';
import { uiIcon } from '../utils/icons.js';
import { drawWorldDim, withPlaneShadow, withEnemyOutline } from '../game/readability.js';
import {
  resetFuel, fuelOn, fuelShare, fuelEmpty, burnFuel, hitFuel, refuelTo, drainForTest, leakForTest,
  enemyDestroyed, updateAndDrawCans, fuelLeaking, repairLeak, setFuelShare, fuelCans, drawCanIcon,
} from '../game/fuel.js';
import { RESPAWN_FUEL, CAN_REFILL } from '../data/fuel.js';
import { setFuelGauge, fuelPickupFx, resetFuelGauge } from './fuel-gauge.js';
import {
  resetTanker, rollTanker, callTankerNow, tankerPhase, tankerOnScreen, tankerWaitLeft, updateTanker,
  startRefuel, leaveTanker, holdPointFor, basketTouched, drawTanker, scheduleTanker, basketOffset,
  tankerCenter, drawTankerIcon,
} from '../game/tanker.js';
import { setTankerBanner } from './tanker-ui.js';
import {
  resetC17, scheduleC17, scheduleFirstC17, hurryC17, c17OnScreen, callC17Now, updateC17, drawC17,
  C17_NEXT_MIN_MS, C17_NEXT_MAX_MS,
  freeC17s, resetFreeC17, spawnFreeC17, updateFreeC17s, drawFreeC17s, drawC17Icon,
} from '../game/c17.js';
import { resetTrails, emitPts, updateTrails, drawTrails } from '../game/wing-trails.js';
import { coopRole } from '../online/coop-realtime.js';
import { $, showScreen } from '../utils/dom.js';
import { newQuestion, withChoices } from '../game/math-engine.js';
import { schoolQuestionPlan, questionFromPlan } from '../systems/school-questions.js';
import { fmt as fmtNumber } from '../game/negatives.js';
import { makeSchoolAlgebraQuestion } from '../game/algebra.js';
import { makeSchoolExponent } from '../game/arithmetic.js';
import { tipFor, tipLines } from '../game/tips.js';
import { makeFractionQuestion } from '../game/fractions.js';
import { makePercentQuestion } from '../game/percentages.js';
import { makeDecimalQuestion, sameDecimal } from '../game/decimals.js';
import { exerciseQuestion, getExerciseChoice, choiceLabel, resetExerciseSequence, mixChallengeQuestion, noteExerciseResult, typeName, challengeCategory } from '../systems/exercise-choice.js';
import { endlessHearts, endlessWave, ENDLESS_WAVE_ANSWERS, ENDLESS_STEP_COINS, ENDLESS_STEP_XP, ENDLESS_MIN_ANSWER_S } from '../data/endless.js';
import { showEndlessHud, updateEndlessHud, endlessStepFx, hideEndlessHud, endlessExercisesLabel } from './endless.js';
import { startSessionReport, recordAnswer, mistakesToReplay, markReplayed } from '../systems/session-report.js';
import { spawnEnemy, updateEnemies, hitEnemy, KAMIKAZE_LOCK_FRAMES, calmKamikazes } from '../game/enemies.js';
import {
  shotDelaySeconds, activeWeapon, homingUpgradeOwned, planeUpgrades, equippedShotPlan, FUEL_CAN_CHANCE_MULT,
  REFUEL_SECONDS, REFUEL_SHIELD_SECONDS, TANK_SIZE_MULT, LEAK_CHANCE,
} from '../data/upgrades.js';
import { createMissile, updateMissiles, drawMissiles } from '../game/missiles.js';
import { aircraftArt } from '../data/skins.js';
import { figureSvg, gridBase, lineThrough, GRID_N } from '../game/figures.js';
import { evalBlanks } from '../game/challenges.js';
import { spawnExplosion, spawnHitSpark, spawnMissileExplosion, updateParticles, drawParticles } from '../game/particles.js';
import {
  drawAircraftSprite,
  drawEnemySprite,
  getEnemyDrawSize,
  getPlayerSize,
  drawAircraftCrisp,
} from '../game/aircraft-draw.js';
import {
  FREE_QUESTION_SPEED, FREE_MAP_PARALLAX, FREE_ENEMY_MULT, FREE_SPAWN_MULT, bossChase, freeHeading, freeTurn, freeShift, freeVelocity, freeLag,
  resetFree, setFreeHeading, steerFree, cameraFree, flyOnlyFree, shiftAll, escortAngle, setEscortAngle, toScreen, toFrame,
  withFrame, onScreen, spawnAround, spawnAhead, moveLoot, placeFreeEnemies, updateFreeEnemies,
  freeCanFire, noseOf, freeTarget, leadAngle, drawEdgeArrow, baseSpeed, angDiff, dirOf,
  crossCourse, drawEdgeMarker, edgeDist,
} from '../game/free-flight.js';
import { AIRCRAFT } from '../data/aircraft.js';
import {
  DUEL, DUEL_ITEMS, startDuel, stopDuel, duelStartSpot, duelQuestionShown, duelQuestionDone, duelWrongAnswer, duelPlayerFire, duelBarrels,
  updateDuel, duelSteer, duelSpin, duelUseItem, duelItemFrames, duelFoeTarget, duelItemHit, drawDuelArena, drawDuel, duelFoeMarker, duelArenaSpot, duelHeal, duelLoot, drawDuelLoot,
  DUEL_ALLIES, duelCallAlly, duelAllyState, duelRounds,
} from '../game/duel.js';
import { loadMap25d } from '../game/map25d.js';
import { getLevel } from '../data/levels.js';
import { SFX as SOUND } from '../audio/sound.js';
import { preloadBiome, drawFrame, hasTurnArt, shipSpriteKey, SPRITE_DEFS, AIRCRAFT_SPRITE, preloadSprite, biomeBgKey, setPlaneDrawHook, setPlaneOwner } from '../game/sprites.js';
import { earnHalloweenSkin } from '../data/skins.js';
import { showYellowLoader } from './new-player-intro.js';
import { shouldShowIntroBriefing, showIntroBriefing } from './intro-briefing.js';
import { SHOOTING_PLANS } from './shop.js';
import { initBackground, updateBackground, drawBackground, setBackgroundFree, shiftBackground } from '../game/background.js';
import { initClouds, updateClouds, drawClouds, setCloudsFree, shiftClouds } from '../game/clouds.js';
import { initWeatherFx, drawWeatherFx, windForce, windForceY, windIntensity, shiftWeather } from '../game/weather-fx.js';
import { WEATHER_TYPES } from '../data/weather.js';
import {
  initAirdrop, updateAirdrop, drawAirdrop, drawAirdropCarrier, handleAirdropPointer,
  rollAirdropForLevel, airdropCanWait, airdropBusy, hitAirdrop, airdropOnScreen, airdropTarget, openAirdrop,
  airdropLootPos, airdropCarrierPos, drawCarrierIcon, drawCrateIcon,
} from '../game/airdrop.js';
import {
  resetMystery, setMysteryTestAllowed, mysteryForcedEveryQuestion, spawnMysteryBox, mysteryBusy,
  hitMysteryBox, rollItem, updateMystery, drawMystery, mysteryOnCorrect, mysteryWeaponOpenAll, mysteryShieldBlock, mysteryUseSecondChance,
  mysteryTakeDoubleXp, mysteryNoSpawn, mysteryJamActive, allyItem, TEAM_ITEMS, itemActive as mysteryItemActive,
  mysteryLootPos, mysteryLootKind, drawLootIcon, giveMysteryItem, drawMysteryItem,
} from '../game/mystery.js';
import { trackMission } from '../systems/daily.js';
import { getPilotGrade } from '../data/pilots.js';
import { accent, accentRgba } from '../utils/accent.js';
import { applyAgeModifiers } from '../systems/age-modifiers.js';
import { calcSpeedXP } from '../systems/xp.js';
import { resetShotCoins, countHit, shotProgress, liveShotCoins, shotCoinsResult } from '../systems/shot-coins.js';
import { setShotMeter, shotStepPop, resetShotMeter } from './shot-meter.js';
import { resetNukeReward, nukeReward, nukeRewardTotal } from '../systems/nuke-reward.js';
import { resetWingmen, startWingmenEntry, wingmenIn, updateWingmen, wingmanPos, drawWingmen } from '../game/wingmen.js';
import { resetCombo, comboCorrect, comboMistake, cashCombo, comboState, gameXpBreakdown, WAVE_SIZE, FAST_SECONDS } from '../systems/xp-combo.js';
import {
  setHudXp, setHudCoins, setComboBadge, hideComboBadge, comboBadgeDrop, comboStepReached, resetComboFx,
  calloutAnswer, calloutCash, calloutExpMax, calloutKill, calloutMistake, calloutHit, calloutNuke, calloutBoost, callout,
} from './combo-fx.js';
import { load, save } from '../utils/storage.js';
import { t, getLang } from '../i18n.js';
import {
  isTouchMobile, isTablet, isPhone, gameCanvasDpr,
} from '../utils/device.js';
import { setSpriteCanvasWidth } from '../game/aircraft-draw.js';
import { FULL_UNLOCK } from '../utils/test-mode.js';
import { coopOn as wsOn, coopSend as wsSend, coopDisconnect as wsDisconnect } from '../online/coop-realtime.js';
import { initMissilePowers, powerHit, powerHoldsFire, updateMissilePowers, drawPowerOnEnemy, drawMissilePowers,
  powerIconImg, powerReady, POWER_INFO, ENDLESS_NOTE, POWER_SETTINGS, powerCorrectStart, powerCorrectEnd, powerShotType, nukeCharge,
  powerBeaten, powerBeforeEnemyMove, powerAfterEnemyMove, drawFrozenPlane } from '../game/missile-powers.js';
import { hudUnder } from './combo-fx.js';

const ENEMY_MOVEMENT_SPEED_SCALE = 0.82;
// Phones and tablets: enemy planes fly 60% faster (they looked slow there).
const TOUCH_ENEMY_SPEED_MULT = 1.6;
const TOUCH_F5_EXTRA_SPEED = 1.35;   // F-5s: 35% more on top of that
// Every screen format (phone, tablet, computer): a taller screen took the
// planes longer to cross at the same speed, so they looked slow. Extra speed
// in proportion to the screen height (reference ~760px): phones up to +40%,
// tablets +20% to +60%, computers up to +50%; a screen up to ~760px tall
// stays as before.
const SCREEN_SPEED_REF_HEIGHT = 760;
function screenEnemySpeedMult() {
  const ratio = (window.innerHeight || SCREEN_SPEED_REF_HEIGHT) / SCREEN_SPEED_REF_HEIGHT;
  if (isPhone()) return Math.max(1, Math.min(1.4, ratio));
  if (isTablet()) return Math.max(1.2, Math.min(1.6, ratio));
  return Math.max(1, Math.min(1.5, ratio));
}
const ENEMY_SPAWN_INTERVAL_SCALE = 0.9;
// Frames between shots (60 fps): F-15 = 5 s, F-5 ('fast') = 5 s,
// Eurofighter ('turner') = 3 s.
const FIXED_ENEMY_FIRE_RATE = { basic: 300, fast: 300, turner: 180 };
const MISSILE_SPEED_SCALE = 0.8;
// Airdrop gadgets (X-ray / machine gun, protection field, air support) are
// switched off while a question waits for its answer and switched back on
// after it, with the time they had left. 0 = not paused.
let _gadgetPausedAt = 0;

function airdropWeaponActive(now = performance.now()) {
  return now < (G.airdropXrayUntil || 0) && !_gadgetPausedAt;
}

function playerShieldActive(now = performance.now()) {
  return now < (G.airdropShieldUntil || 0) && !_gadgetPausedAt;   // airdrop "champ de protection"
}

// ── AIRCRAFT ABILITIES ──────────────────────────────────────────────────────
// Activatable aircraft skills share one round button (#btn-aircraft-turbo),
// the recharge starts
// once the effect ends.
//   SR-71 TURBO   — speed boost
//   F-16 ESQUIVE  — enemy missiles swerve around the aircraft
//   B-2 FURTIF    — invisible: enemies stop firing and nothing can hit it
const AIRCRAFT_SKILLS = {
  turbo:   { durationMs: 10000, cooldownMs: 14000, icon: 'bolt', label: { fr: 'TURBO',   en: 'TURBO' } },
  evade:   { durationMs: 10000, cooldownMs: 30000, icon: 'rotate', label: { fr: 'ESQUIVE', en: 'EVADE' } },
  stealth: { durationMs: 10000, cooldownMs: 30000, icon: 'stealth', label: { fr: 'FURTIF',  en: 'STEALTH' } },
};
const SR71_TURBO_SPEED_MULT = 1.55;
const F16_EVADE_RADIUS = 90;
let _turboUntil = 0;
// ANSWER TURBO (user asked): every 3 correct answers in a row, 5 s of turbo,
// in free flight and straight mode: the map and the plane go faster, the
// plane's trail turns to flames, the screen goes a little red (burning more
// fuel), and the plane can ram the normal enemy planes: they explode, no life
// lost. Not the special planes (the An-225, the tanker, the C-17s, the A400M
// and the bosses: they are not rammed).
const BOOST_EVERY = 3;       // correct answers in a row
const BOOST_MS = 5000;       // game time (it runs slower while a question waits)
const BOOST_SPEED = 1.6;     // map and plane speed during the turbo
let _boostLeft = 0;          // ms of turbo left
let _boostK = 0;             // 0..1, eases in and out (speed, red screen, flames)
const boostOn = () => _boostLeft > 0;
const boostMult = () => 1 + (BOOST_SPEED - 1) * _boostK;
let _turboReadyAt = 0;
let _turboButtonHandler = null;
let _lastTurboHudSecond = -1;
// A running skill pauses while an equation waits for its answer (and during
// the correction): its effect stops and its seconds stop counting, then it
// picks up where it was. 0 = not paused.
let _skillPausedAt = 0;

function aircraftSkill() {
  const id = planeAbility()?.skill;
  return id && AIRCRAFT_SKILLS[id] ? { id, ...AIRCRAFT_SKILLS[id] } : null;
}

function aircraftSkillActive(skillId, now = performance.now()) {
  return aircraftSkill()?.id === skillId && now < _turboUntil && !_skillPausedAt;
}

// Called every frame: starts or ends the pause of the aircraft skill and of
// the airdrop gadgets. On resume each one's end (and its cooldown
// after it) moves later by the time spent on the equation.
function syncAbilityPause(paused, now = performance.now()) {
  if (paused) {
    if (!_skillPausedAt && now < _turboUntil) {
      _skillPausedAt = now;
      _lastTurboHudSecond = -1;
    }
    if (!_gadgetPausedAt && (now < (G.airdropXrayUntil || 0) || now < (G.airdropShieldUntil || 0)
      || (_airSupport && now < _airSupport.until))) {
      _gadgetPausedAt = now;
    }
    return;
  }
  if (_gadgetPausedAt) {
    const pausedMs = now - _gadgetPausedAt;
    const from = _gadgetPausedAt;
    if ((G.airdropXrayUntil || 0) > from) { G.airdropXrayUntil += pausedMs; G.airdropXrayShotReset = true; }
    if ((G.airdropShieldUntil || 0) > from) G.airdropShieldUntil += pausedMs;
    if (_airSupport && _airSupport.until > from) {
      _airSupport.until += pausedMs;
      _airSupport.nextShot += pausedMs;
    }
    _gadgetPausedAt = 0;
  }
  if (_skillPausedAt) {
    const pausedMs = now - _skillPausedAt;
    _turboUntil += pausedMs;
    _turboReadyAt += pausedMs;
    _skillPausedAt = 0;
    _lastTurboHudSecond = -1;
  }
}

function aircraftTurboActive(now = performance.now()) {
  return aircraftSkillActive('turbo', now);
}

function updateAircraftTurboButton(now = performance.now(), force = false) {
  const button = document.getElementById('btn-aircraft-turbo');
  const label = document.getElementById('aircraft-turbo-status');
  if (!button || !label) return;
  const skill = aircraftSkill();
  const available = Boolean(skill) && !isTutorialActive();
  button.classList.toggle('hidden', !available);
  if (!available) return;
  // Paused: the seconds shown stay where they were when the equation came up.
  const at = _skillPausedAt || now;
  const activeMs = Math.max(0, _turboUntil - at);
  const cooldownMs = Math.max(0, _turboReadyAt - at);
  const displaySecond = Math.ceil((activeMs || cooldownMs) / 1000);
  if (!force && displaySecond === _lastTurboHudSecond) return;
  _lastTurboHudSecond = displaySecond;
  const icon = button.querySelector('.aircraft-turbo-icon');
  if (icon) icon.innerHTML = uiIcon(skill.icon);
  button.classList.toggle('active', activeMs > 0);
  button.classList.toggle('paused', activeMs > 0 && Boolean(_skillPausedAt));
  button.classList.toggle('cooldown', activeMs <= 0 && cooldownMs > 0);
  button.disabled = cooldownMs > 0;
  label.textContent = activeMs > 0 ? `${Math.ceil(activeMs / 1000)}s`
    : cooldownMs > 0 ? `${Math.ceil(cooldownMs / 1000)}s`
    : skill.label[getLang() === 'fr' ? 'fr' : 'en'];
}

function activateAircraftTurbo() {
  const now = performance.now();
  const skill = aircraftSkill();
  if (!skill || now < _turboReadyAt) return;
  _skillPausedAt = 0;
  _turboUntil = now + skill.durationMs;
  _turboReadyAt = _turboUntil + skill.cooldownMs;
  if (skill.id === 'stealth') {
    // Reuse the game's stealth state; it ends when _turboUntil passes.
    _stealthActive = true;
  }
  _lastTurboHudSecond = -1;
  SFX.click?.();
  updateAircraftTurboButton(now, true);
}

// B-2 NUCLEAR BOMB: dropped automatically on every Nth correct answer.
function maybeLaunchB2Nuke() {
  const every = planeAbility()?.nukeEveryCorrect;
  if (!every || isTutorialActive() || !G.correctAnswers || G.correctAnswers % every !== 0) return;
  launchNuke({ spareBosses: true });
}

// SR-71 HACK: every 3 correct answers, the 3 enemy planes closest to the
// player (never a boss) switch sides. They turn around (same sprite and
// animation frames), fly into a V just ahead of the player, fire at their
// former teammates for 10 s, then explode. Like the other abilities, their
// 10 s and their fire stop while an equation waits for its answer.
const TURNCOAT_COUNT = 3;
const TURNCOAT_MS = 10000;
const TURNCOAT_TURN_MS = 700;

// Each switched plane keeps its own weapon, now aimed at the enemies:
//   F-15 / Eurofighter / others: red missiles     F-15 (homing): homing missile
//   F-5: blue laser dots     F-14: red laser volleys (3 s on / 3 s off)
//   Apache: machine-gun bursts     kamikaze F-5: rams the nearest enemy
// (Faster than when they were enemies, so they help in their 10 seconds.)
function turncoatWeapon(e) {
  if (e.turncoatKamikaze) return 'ram';
  if (e.type === 'interceptor') return 'laser';
  if (e.pathType === 'apache-ambush') return 'gun';
  if (e.homingShooter) return 'homing';
  if (e.type === 'fast') return 'dots';
  return 'missile';
}

function fireTurncoatWeapon(e, target) {
  const muzzleY = e.y - getEnemyDrawSize(e) * 0.3;
  const mobile = isTouchMobile();
  const push = (speed, type, color, { homing = false, spread = 0 } = {}) => {
    const shot = createMissile(e.x + spread * 0.3, muzzleY, target.x + spread, target.y, speed * MISSILE_SPEED_SCALE, null, color, 1, homing);
    shot.fromPlayer = true;
    shot.type = type;
    pilotShot(shot);   // the plane's power: counts for the shot coins
    if (homing) shot.allyHoming = true;
    G.missiles.push(shot);
    return shot;
  };
  switch (turncoatWeapon(e)) {
    case 'laser':
      e.turncoatCycle = ((e.turncoatCycle || 0) + 12) % 360;
      if (e.turncoatCycle >= 180) return 12;          // resting half of the cycle
      push(mobile ? 8.8 : 7.4, 'enemy-laser', '#ff2020');
      SFX.missile('laser');
      return 12;
    case 'gun':
      if (!e.turncoatBurst) e.turncoatBurst = 7;
      push(8.5, 'enemy-machine-gun', '#ffd34d', { spread: (Math.random() - 0.5) * 26 });
      SFX.missile('gun');
      e.turncoatBurst--;
      return e.turncoatBurst > 0 ? 5 : 60;
    case 'homing':
      push(mobile ? 6 : 5, 'enemy-homing', '#ff3b30', { homing: true });
      SFX.missile('missile');
      return 70;
    case 'dots':
      push((mobile ? 9.8 : 8.4) * 1.2, 'enemy-blue-dot', '#38bdf8');
      SFX.missile('laser');
      return 26;
    default: {
      const shot = push(mobile ? 9.8 : 8.4, 'ally-missile', '#ef4444');
      shot.enemyStyle = true;
      SFX.missile('missile');
      return 40;
    }
  }
}

// Kamikaze F-5 on our side: charges the nearest enemy and blows up with it.
function updateTurncoatRam(e) {
  const target = (e.ramTarget?.active && !e.ramTarget.turncoat) ? e.ramTarget : nearestEnemyTo(e.x, e.y);
  e.ramTarget = target;
  if (!target) return false;
  const dx = target.x - e.x, dy = target.y - e.y;
  const d = Math.hypot(dx, dy) || 1;
  e.ramSpeed = Math.min(canvas.height * 0.016, (e.ramSpeed || 2) + 0.25 * _frameStep);
  e.x += (dx / d) * e.ramSpeed * _frameStep;
  e.y += (dy / d) * e.ramSpeed * _frameStep;
  e.headingAngle = Math.atan2(dy, dx) - Math.PI / 2;
  const reach = (getEnemyDrawSize(e) + getEnemyDrawSize(target)) * 0.3;
  if (d < reach) {
    onMissileHit(target, { damage: 3, type: 'default', byPilot: true });
    spawnMissileExplosion(G.particles, e.x, e.y, 'default', 18);
    e.active = false;
  }
  return true;
}

function maybeTurnEnemies() {
  const every = planeAbility()?.turncoatEveryCorrect;
  if (!every || isTutorialActive() || !G.correctAnswers || G.correctAnswers % every !== 0) return;
  const candidates = G.enemies
    .filter(e => e.active && !e.turncoat && e.type !== 'boss' && e.type !== 'soldier' && !e.holdEntry
      && e.y > 0 && e.y < canvas.height && e.x > 0 && e.x < canvas.width)
    .sort((a, b) => ((a.x - G.player.x) ** 2 + (a.y - G.player.y) ** 2)
      - ((b.x - G.player.x) ** 2 + (b.y - G.player.y) ** 2))
    .slice(0, TURNCOAT_COUNT);
  if (!candidates.length) return;
  const taken = new Set(G.enemies.filter(e => e.active && e.turncoat).map(e => e.turncoatSlot));
  const freeSlots = [0, 1, 2, 3, 4].filter(slot => !taken.has(slot));
  candidates.forEach((e, i) => {
    e.turncoat = true;
    e.turncoatLeftMs = TURNCOAT_MS;
    e.turncoatAge = 0;
    e.turncoatShotCd = 20 + i * 10;
    e.turncoatSlot = freeSlots[i] ?? i;
    e.turncoatFromAngle = Number.isFinite(e.headingAngle) ? e.headingAngle : 0;
    e.homingLockT = null;
    e.turncoatKamikaze = !!e.kamikaze;   // its weapon is itself: it rams an enemy
    e.kamikaze = false;
    e.vx = 0;
    e.bankVis = 0;
    spawnHitSpark(G.particles, e.x, e.y);
  });
  // Their shots already in the air no longer threaten the player.
  const turned = new Set(candidates.map(e => e.id));
  G.enemyMissiles = G.enemyMissiles.filter(m => !turned.has(m.enemyId));
  SFX.turncoat?.();
}

// Slot in the V ahead of the player: 0 = tip, then left / right, wider.
function turncoatSlotPos(slot) {
  const size = getPlayerSize();
  const rank = Math.ceil(slot / 2);
  const side = slot === 0 ? 0 : (slot % 2 ? -1 : 1);
  const x = G.player.x + side * rank * size * 1.45;
  const y = G.player.y - size * 2.7 + rank * size * 0.55;
  // Free flight: the V is ahead of the plane's nose, wherever it points.
  if (_free) return toScreen(x, y, G.player.x, G.player.y, freeHeading());
  return {
    x: Math.max(size * 0.6, Math.min(canvas.width - size * 0.6, x)),
    y: Math.max(size * 0.8, y),
  };
}

function updateAndDrawTurncoat(e, frameMs) {
  const paused = isQuestionAwaitingAnswer() || _correctionWaiting || _cutsceneActive;
  e.turncoatAge += frameMs;
  if (!paused) e.turncoatLeftMs -= frameMs;
  if (e.turncoatLeftMs <= 0) {
    // Time is up: the plane blows up (no coin, it was on our side).
    spawnMissileExplosion(G.particles, e.x, e.y, 'default', 18);
    SFX.explode();
    e.active = false;
    return;
  }
  const turnT = Math.min(1, e.turncoatAge / TURNCOAT_TURN_MS);
  // Kamikaze: once turned, it charges instead of holding a slot in the V.
  if (e.turncoatKamikaze && turnT >= 1 && !paused && updateTurncoatRam(e)) {
    if (!e.active) return;
    drawTurncoat(e);
    return;
  }
  // Fly to its slot in the V (ease), turn around to face the enemies.
  const slot = turncoatSlotPos(e.turncoatSlot);
  const k = Math.min(1, 0.06 * _frameStep);
  const prevX = e.x;
  e.x += (slot.x - e.x) * k;
  e.y += (slot.y - e.y) * k;
  e.vx = 0;
  e.bankVis = 0;
  const eased = turnT * turnT * (3 - 2 * turnT);
  const bank = Math.max(-0.35, Math.min(0.35, (e.x - prevX) * 0.05));
  const facing = Math.PI + (_free ? freeHeading() : 0);
  e.headingAngle = e.turncoatFromAngle + angDiff(facing, e.turncoatFromAngle) * eased + bank;
  // Same animation frames as before (the path code no longer runs for it).
  if (e.pathType === 'interceptor' && !e.entryAnimationComplete) {
    e.entryAnimationComplete = true;
    e.animFrame = 0;
  }
  // Fire its own weapon at the nearest real enemy (after the turn, not
  // during equations).
  if (!paused && turnT >= 1 && !e.turncoatKamikaze) {
    e.turncoatShotCd -= _frameStep;
    if (e.turncoatShotCd <= 0) {
      const target = nearestEnemyTo(e.x, e.y);
      e.turncoatShotCd = target ? fireTurncoatWeapon(e, target) : 12;
    }
  }
  drawTurncoat(e);
}

function drawTurncoat(e) {
  if (e.animFrames) e.animFrame = ((e.animFrame || 0) + (e.animRate || 0) * _frameStep) % e.animFrames;
  if (e.shakeTick > 0) e.shakeTick -= _frameStep;
  // Green ring: this plane is on our side; the ring empties with its time.
  const size = getEnemyDrawSize(e);
  const left = Math.max(0, e.turncoatLeftMs / TURNCOAT_MS);
  ctx.save();
  ctx.strokeStyle = 'rgba(124,252,0,0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(e.x, e.y, size * 0.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#7CFC00';
  ctx.shadowColor = '#7CFC00';
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.arc(e.x, e.y, size * 0.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left);
  ctx.stroke();
  ctx.restore();
  drawEnemySprite(ctx, e, 0);
  if (e.turncoatAge < 1800) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, (1800 - e.turncoatAge) / 400);
    ctx.textAlign = 'center';
    ctx.font = `bold ${isTouchMobile() ? 8 : 10}px 'Press Start 2P', monospace`;
    ctx.fillStyle = '#7CFC00';
    ctx.shadowColor = '#000';
    ctx.shadowBlur = 5;
    ctx.fillText(getLang() === 'fr' ? 'ALLIÉ' : 'ALLY', e.x, e.y - size * 0.7);
    ctx.restore();
  }
}

// PC-21 REGEN: recovers one life every interval, up to the level's starting
// life count.
const PC21_REGEN_INTERVAL_MS = 18000;
let _nextRegenAt = 0;

function updateAircraftRegen(now = performance.now()) {
  if (!planeAbility()?.regen) return;
  if (isTutorialActive() || (G.practiceMode && !G.practiceHearts) || _godMode) return;
  if (G.lives <= 0 || G.lives >= _maxLives) { _nextRegenAt = now + PC21_REGEN_INTERVAL_MS; return; }
  if (now < _nextRegenAt) return;
  G.lives = Math.min(_maxLives, G.lives + 1);
  updateLivesHUD();
  SFX.coinClaim?.();
  _nextRegenAt = now + PC21_REGEN_INTERVAL_MS;
}

// F-117 JAMMING: slows enemies within range of the player.
const F117_JAM_RADIUS = 260;
const F117_JAM_FACTOR = 0.55;

function enemySpeedMultFor(enemy) {
  const dx = enemy.x - G.player.x, dy = enemy.y - G.player.y;
  if (dx * dx + dy * dy > F117_JAM_RADIUS * F117_JAM_RADIUS) return 1;
  return F117_JAM_FACTOR;
}

// C-130 MAGNET: pulls map coins and the revealed airdrop reward toward the
// player once they are within range.
const C130_MAGNET_RADIUS = 260;

// F/A-18 BURST: fires two shots instead of one for a few seconds every cycle.
const F18_BURST_CYCLE_MS = 6000;
const F18_BURST_ACTIVE_MS = 1500;

function burstActiveNow(now = performance.now()) {
  return (now % F18_BURST_CYCLE_MS) < F18_BURST_ACTIVE_MS;
}

// F-22 PRECISION: player missiles marked `homing` steer toward whichever
// active enemy is still ahead of them, so they cannot miss it.
function nearestEnemyAheadOf(missile) {
  let best = null, bestD = Infinity;
  if (_free) {   // in front of the missile's own flight
    for (const e of G.enemies) {
      if (!e.active || e.turncoat) continue;
      const dx = e.x - missile.x, dy = e.y - missile.y;
      if (dx * missile.vx + dy * missile.vy < 0) continue;
      const d = dx * dx + dy * dy;
      if (d < bestD) { bestD = d; best = e; }
    }
    return best ? { x: best.x, y: best.y } : null;
  }
  for (const e of G.enemies) {
    if (!e.active || e.turncoat || e.y > missile.y + 20) continue;
    const dx = e.x - missile.x, dy = e.y - missile.y;
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = e; }
  }
  return best ? { x: best.x, y: best.y } : null;
}
// Every regular aircraft has the same chance to be selected on every level.
// Its own movement behavior still controls whether it spawns alone or as a
// complete pair/formation.
// 'fast' (F-5) is listed three times so its crossing waves show up more often.
const RANDOM_ENEMY_TYPES = ['basic', 'fast', 'fast', 'fast', 'tank', 'turner', 'interceptor'];
// Apache helicopters: picked only this often when drawn, one at a time.
const APACHE_KEEP_CHANCE = 0.4;

// The school year sets how many planes fly at once: years 1-3 the fewest,
// 4-6 a few less, 7 and up the level's full count (the player's age no
// longer changes it then). Unknown year: the level's count with the age
// adjustment.
function schoolYearEnemyCap(levelCap, ageCap = levelCap) {
  const year = schoolYear();
  if (!year) return ageCap;
  if (year <= 3) return Math.max(2, levelCap - 4);
  if (year <= 6) return Math.max(3, levelCap - 2);
  return levelCap;
}

function recordGuestGamePlayed() {
  if (G.playerRegistered || G.practiceMode || isTutorialActive()) return;
}

function isTutorialActive() {
  return _tutorialActive && G.tutorialMode;
}

function shouldForceIntroBriefingBeforeFirstRound() {
  if (!isTutorialActive()) return false;
  // Already shown right after the questionnaire (main.js startNewPlayerAnimation).
  if (G.hasSeenBriefing) return false;
  const progress = G.tutorialProgress || load('tutorialProgress', null);
  const round = progress?.round || _tutorialRound || 1;
  const answered = progress?.questionsAnswered || G.questionsAnswered || 0;
  return round === 1 && answered === 0;
}

function introLang() {
  return getLang();
}

function tutorialCopy() {
  return TUTORIAL_COPY[introLang()] || TUTORIAL_COPY.en;
}

function emptyTutorialStats() {
  return { total: 0, correct: 0, timeouts: 0, ops: {} };
}

function getStoredTutorialProgress() {
  const progress = G.tutorialProgress || load('tutorialProgress', null);
  if (G.tutorialCompleted || load('tutorialCompleted', false)) return null;
  return progress?.active ? progress : null;
}

function saveTutorialProgress() {
  if (!isTutorialActive()) return;
  G.tutorialProgress = {
    active: true,
    round: _tutorialRound,
    questionsAnswered: G.questionsAnswered,
    correctAnswers: G.correctAnswers,
    stats: _tutorialStats || emptyTutorialStats(),
    currentLevel: G.currentLevel,
  };
  save('tutorialProgress', G.tutorialProgress);
  save('tutorialMode', true);
}

function clearTutorialProgress(completed = false) {
  G.tutorialProgress = null;
  if (completed) {
    G.tutorialCompleted = true;
    save('tutorialCompleted', true);
  }
  save('tutorialProgress', null);
}

function tutorialQuestionTarget() {
  return 10;
}

// New-player practice run (first game after the questionnaire + briefing):
// ONE part of 6 questions. Questions 1-3: no timer, infinite lives.
// Questions 4-6: timer and 3 lives; losing them ends the practice at once
// (same end as finishing it: lobby, rewards, sign-in invitation).
const GUIDED_QUESTIONS = 6;
const GUIDED_FREE_QUESTIONS = 3;
const GUIDED_LIVES = 3;
const GUIDED_TIME_S = 20;   // timer of questions 4-6 (generous for beginners)
let _guidedRun = false;
// Mistake review game (lobby ERREURS button): its questions, in order.
const MISTAKES_RUN_MAX = 10;
let _mistakesRun = false;
let _mistakesQueue = [];
let _guidedLives = GUIDED_LIVES;

// The 3-lives part of the new players' practice (questions 4-6) is a real
// game (user asked, 2026-12-24): fuel and the tanker, shot coins and EXP,
// the answer turbo, more enemies, the C-17 / An-225 and a coin crate. Its
// coins and EXP wait for an account (main.js claimGuestReward).
let _guidedReal = false;
function guidedOff() { return _guidedRun && !_guidedReal; }
function startGuidedRealPhase() {
  if (!_guidedRun || _guidedReal) return;
  _guidedReal = true;
  // Its counters start now: only this part's shot coins and EXP count.
  resetCombo();
  resetShotCoins();
  resetNukeReward();
  _shotCoinsShown = 0;
  const fuelUp = planeUpgrades(G.activeAircraft);
  resetFuel(G.activeAircraft, {
    on: true, gentle: gentleFx(),
    canChance: FUEL_CAN_CHANCE_MULT[fuelUp.fuelCan] || 1,
    tankMult: TANK_SIZE_MULT[fuelUp.tankBig] || 1,
    leakChance: LEAK_CHANCE[fuelUp.tankStrong] ?? 0.25,
  });
  resetTankerState();
  if (!tankerIsGuest()) rollTanker();
  setFuelGauge(fuelShare());
  // The coin crate comes in this short part: after 3-5 s of flight.
  initAirdrop(true, canvas.width, canvas.height, (3 + Math.random() * 2) * 60);
  setupC17(false);
  setupAn225(false);
  updateGameCurrencyHUD();
}

// True once the free questions are done (the next question uses the 3 lives).
function guidedLivesPhase() {
  return _guidedRun && G.questionsAnswered >= GUIDED_FREE_QUESTIONS;
}

function showTutorialNotice(text, good = false, durationMs = 2200) {
  const panel = $('tutorial-feedback');
  if (!panel) return;
  panel.innerHTML = `
    <div class="tutorial-feedback-card ${good ? 'tutorial-feedback-good' : 'tutorial-feedback-bad'}">
      <span class="tutorial-feedback-title">${tutorialCopy().captain}</span>
      <span>${text}</span>
    </div>`;
  panel.classList.remove('hidden');
  clearTimeout(panel._hideTimer);
  panel._hideTimer = setTimeout(() => panel.classList.add('hidden'), durationMs);
}

// After question 3: a 5 s break without questions. The game keeps running and
// enemies keep flying, but none of them fires; then questions 4-6 follow
// straight away (no countdown, which would freeze the game).
const GUIDED_BREAK_MS = 5000;
let _guidedBreakDone = false;
let _guidedBreakUntil = 0;

function guidedBreakActive(now = performance.now()) {
  return _guidedRun && now < _guidedBreakUntil;
}

// True when the answer just given was question 5: the break starts right away
// (no 10-second shooting window first).
function guidedBreakDue() {
  return _guidedRun && G.questionsAnswered === GUIDED_FREE_QUESTIONS && !_guidedBreakDone;
}

function startGuidedBreak() {
  const sid = _sessionId;
  _guidedBreakDone = true;
  _guidedBreakUntil = performance.now() + GUIDED_BREAK_MS;
  stopShootingWindow();
  clearTimeout(_revealTimer);
  _revealTimer = null;
  // No question during the break (hide any leftover one).
  G.answerLocked = true;
  if (G.timerInterval) { clearInterval(G.timerInterval); G.timerInterval = null; }
  const questionBox = document.getElementById('question-box');
  if (questionBox) {
    questionBox.classList.remove('fading', 'appearing', 'resume-appearing');
    questionBox.classList.add('question-inactive');
    questionBox.style.visibility = 'hidden';
  }
  G.enemyMissiles = [];   // shots already flying vanish; no new ones (see the enemy fire loop)
  showGuidedLivesBanner();
  setTimeout(() => {
    if (_sessionId !== sid) return;
    _guidedBreakUntil = 0;
    nextQuestion();
  }, GUIDED_BREAK_MS);
}

// Switch to timer + 3 lives, announced like the START banner (letters drop in,
// light sweep, speed streaks, zoom-out), held during the break.
const GUIDED_LIVES_BANNER_MS = 3800;
function showGuidedLivesBanner() {
  const host = $('tutorial-countdown')?.parentElement;
  if (!host) return;
  clearAnswerCelebration();
  host.querySelector('.guided-lives-banner')?.remove();
  const fr = getLang() === 'fr';
  const word = fr ? '3 VIES' : '3 LIVES';
  const letters = [...word]
    .map((ch, i) => `<span style="--i:${i}">${ch === ' ' ? '&nbsp;' : ch}</span>`).join('');
  const streaks = Array.from({ length: 8 }, (_, i) => `<i style="--s:${i}"></i>`).join('');
  const banner = document.createElement('div');
  banner.className = 'level-start-banner streak-banner guided-lives-banner';
  banner.setAttribute('aria-hidden', 'true');
  banner.innerHTML = `
    <div class="lsb-streaks">${streaks}</div>
    <div class="lsb-stack">
      <div class="lsb-sub glb-kicker">${fr ? 'BRAVO ! 5 QUESTIONS FAITES' : 'WELL DONE! 5 QUESTIONS DONE'}</div>
      <div class="lsb-word lsb-word-long" style="--n:${word.length}">${letters}</div>
      <div class="lsb-sub">${fr ? 'CHRONO ACTIVÉ · ATTENTION AUX ERREURS !' : 'TIMER ON · WATCH YOUR MISTAKES!'}</div>
    </div>`;
  host.appendChild(banner);
  SFX.startBanner(word.length);
  setTimeout(() => banner.remove(), GUIDED_LIVES_BANNER_MS + 500);
}

let _skipPracticeBannerOnce = false;

function tutorialAgeProfile() {
  const grade = Math.min(6, Math.max(1, Number(G.onboardingGrade || G.playerGrade || 1)));
  const profiles = {
    1: [
      { ops: ['+'], cap: 5, mCap: 0 },
      { ops: ['+'], cap: 8, mCap: 0 },
    ],
    2: [
      { ops: ['+'], cap: 8, mCap: 0 },
      { ops: ['+', '-'], cap: 12, mCap: 0 },
    ],
    3: [
      { ops: ['+', '-'], cap: 15, mCap: 0 },
      { ops: ['+', '-', '*'], cap: 20, mCap: 4 },
    ],
    4: [
      { ops: ['+', '-', '*'], cap: 25, mCap: 5 },
      { ops: ['+', '-', '*', '/'], cap: 35, mCap: 6 },
    ],
    5: [
      { ops: ['+', '-', '*', '/'], cap: 45, mCap: 7 },
      { ops: ['+', '-', '*', '/'], cap: 60, mCap: 8 },
    ],
    6: [
      { ops: ['+', '-', '*', '/'], cap: 60, mCap: 8 },
      { ops: ['+', '-', '*', '/'], cap: 80, mCap: 10 },
    ],
  };
  return profiles[grade][_tutorialRound === 1 ? 0 : 1];
}

function addReasonableFocusOp(ops) {
  const missingFocus = selectedFocusOperations().filter(op => !ops.includes(op));
  if (!missingFocus.length) return ops;
  return [...ops, ...missingFocus];
}

function focusWeightedOps(ops) {
  const withFocus = addReasonableFocusOp(ops);
  const focusOps = selectedFocusOperations().filter(op => withFocus.includes(op));
  if (!focusOps.length) return withFocus;
  return [...focusOps, ...focusOps, ...focusOps, ...focusOps];
}

function tutorialMathConfig(ops, cap, mCap) {
  if (!isTutorialActive()) return { ops: applyOnboardingFocus(ops), cap, mCap };
  const profile = tutorialAgeProfile();
  const selectedOps = selectedFocusOperations();
  const questionOps = selectedOps.length ? selectedOps : focusWeightedOps(profile.ops);
  const needsTables = questionOps.some(op => op === '*' || op === '/');
  return {
    ops: questionOps,
    cap: profile.cap,
    mCap: needsTables ? Math.max(2, profile.mCap || Math.min(4, profile.cap)) : profile.mCap,
  };
}

function updateTutorialHUD() {
  const hud = document.getElementById('tutorial-hud');
  if (!hud) return;
  // The training banner (round label, 0/10 bar, hint) is no longer shown.
  hud.classList.add('hidden');
  if (!isTutorialActive()) return;
  const copy = tutorialCopy();
  const target = tutorialQuestionTarget();
  const progress = Math.min(target, G.questionsAnswered);
  const pct = Math.min(100, (progress / target) * 100);
  $('tutorial-round-label').textContent = _tutorialRound === 1 ? copy.round1Label : copy.round2Label;
  $('tutorial-progress-label').textContent = `${progress}/${target}`;
  $('tutorial-progress-fill').style.width = `${pct}%`;
  $('tutorial-hint').textContent = _tutorialRound === 1 ? copy.round1Hint : copy.round2Hint;
}

function recordTutorialAnswer(op, correct, timedOut = false) {
  if (!isTutorialActive() || !_tutorialStats) return;
  _tutorialStats.total++;
  const bucket = _tutorialStats.ops[op] || { total: 0, correct: 0 };
  bucket.total++;
  if (correct) bucket.correct++;
  _tutorialStats.ops[op] = bucket;
  if (correct) _tutorialStats.correct++;
  if (timedOut) _tutorialStats.timeouts++;
  saveTutorialProgress();
}

function tutorialRoundProgress() {
  const target = tutorialQuestionTarget();
  const correct = Math.max(0, Math.min(target, G.correctAnswers));
  const answered = Math.max(0, Math.min(target, G.questionsAnswered));
  const pct = Math.round((correct / Math.max(1, answered || target)) * 100);
  return { target, correct, answered, pct };
}

function showTutorialFeedback(correct, timedOut = false) {
  if (!isTutorialActive()) return;
  const copy = tutorialCopy();
  const panel = $('tutorial-feedback');
  const messages = correct
    ? copy.good
    : timedOut
      ? copy.timeout
      : copy.bad;
  const msg = messages[Math.floor(Math.random() * messages.length)];
  panel.innerHTML = `
    <div class="tutorial-feedback-card ${correct ? 'tutorial-feedback-good' : 'tutorial-feedback-bad'}">
      <span class="tutorial-feedback-title">${copy.captain}</span>
      <span>${msg}</span>
    </div>
  `;
  panel.classList.remove('hidden');
  clearTimeout(panel._hideTimer);
  panel._hideTimer = setTimeout(() => panel.classList.add('hidden'), 1300);
}

// keepPlane: the aircraft stays where it is during the countdown instead of
// climbing in from the bottom (beginner practice, after the 5-second break).
function showStartCountdown(done, { keepPlane = false } = {}) {
  window.dispatchEvent(new Event('jexongo:countdown'));   // e.g. hides the briefing
  resetWingmen();   // the escort planes fly in again when it is over
  _cutsceneActive = true;
  _stopGameLoop();
  stopCountdownDraw();
  G.enemyMissiles = [];
  // `placePlayer()` has already calculated the normal gameplay spawn point.
  // End the entrance there instead of replacing it with the middle of the
  // canvas, otherwise the aircraft stays at the countdown position when play
  // begins.
  const targetX = G.player.x;
  const targetY = G.player.y;
  _planeWaitingOffscreen = false;
  _countdownPlaneAnim = {
    start: performance.now(),
    duration: 2600,
    fromX: targetX,
    fromY: keepPlane ? targetY : canvas.height + getPlayerSize() * 0.9,
    toX: targetX,
    toY: targetY,
  };
  startCountdownDraw(_sessionId);
  if (!keepPlane) SFX.engineStart(G.activeAircraft);   // the plane climbs in during the countdown
  const el = $('tutorial-countdown');
  const copy = isTutorialActive()
    ? tutorialCopy()
    : {
        starting: getLang() === 'fr' ? 'MISSION EN APPROCHE' : 'MISSION STARTING',
        captain: getLang() === 'fr' ? 'GO' : 'GO',
      };
  let count = 3;
  el.innerHTML = `<span class="tutorial-count-caption">${copy.starting}</span><strong>${count}</strong>`;
  SFX.countNumber(count);
  el.classList.remove('hidden');
  // Left for the lobby: the countdown stops. Paused with QUIT: it waits there
  // (silent) and goes on with CONTINUER.
  const countSid = _sessionId;
  const tickDown = () => {
    if (countSid !== _sessionId) return;
    if (_gamePausedFromQuit) { setTimeout(tickDown, 250); return; }
    count--;
    // The count reached 0: the escort planes fly in from both sides.
    if (count <= 0 && activeShootingPlan()?.wingmen && !wingmenIn()) startWingmenEntry();
    if (count <= 0) {
      // Countdown over: (boss levels) BOSS ALERT, then the START banner. The
      // aircraft stays locked (cutscene) until both have played.
      el.classList.add('hidden');
      const sid = _sessionId;
      const beginPlay = () => {
        if (sid !== _sessionId) return;
        if (_gamePausedFromQuit) { setTimeout(beginPlay, 250); return; }
        if (_countdownPlaneAnim) {
          G.player.x = _countdownPlaneAnim.toX;
          G.player.y = _countdownPlaneAnim.toY;
        }
        _countdownPlaneAnim = null;
        _cutsceneActive = false;
        stopCountdownDraw();
        _lastFrameTs = 0;
        _startGameLoop(_sessionId);
        done();
      };
      const playStart = () => {
        if (sid !== _sessionId) return;
        if (_gamePausedFromQuit) { setTimeout(playStart, 250); return; }
        showStartBanner(el.parentElement);
        setTimeout(beginPlay, START_BANNER_MS);
      };
      if (G.practiceMode && !_skipPracticeBannerOnce) showPracticeBanner(playStart, () => sid === _sessionId);
      else if (!isTutorialActive() && BOSS_ALERT_INFO[levelCfg?.num]) showBossAlert(levelCfg.num, playStart, () => sid === _sessionId);
      else playStart();
      _skipPracticeBannerOnce = false;
      return;
    }
    el.classList.remove('tutorial-count-pop');
    void el.offsetWidth;
    el.innerHTML = `<span class="tutorial-count-caption">${copy.starting}</span><strong>${count}</strong>`;
    el.classList.add('tutorial-count-pop');
    SFX.countNumber(count);
    setTimeout(tickDown, 760);
  };
  setTimeout(tickDown, 760);
}

// Shows frame 0 of a sprite sheet as a CSS background (boss dialogue portraits).
function setDialoguePortrait(el, spriteKey) {
  const def = SPRITE_DEFS[spriteKey];
  if (!el || !def) return;
  const cols = def.frameCols || def.frames || 1;
  const rows = def.frameRows || 1;
  el.style.backgroundImage = `url("${def.path}")`;
  el.style.backgroundSize = `${cols * 100}% ${rows * 100}%`;
  el.style.backgroundPosition = '0 0';
}

function startA330BossIntro(done) {
  const panel = document.getElementById('boss-dialogue');
  const speaker = document.getElementById('boss-dialogue-speaker');
  const text = document.getElementById('boss-dialogue-text');
  const continueButton = document.getElementById('boss-dialogue-continue');
  const boss = G.enemies.find(enemy => enemy.active && (enemy.a330Boss || enemy.b52Boss || enemy.kawasakiBoss || enemy.c5Boss || enemy.spaceShuttleBoss));
  if (boss) boss.holdEntry = false;
  if (!panel || !speaker || !text || !continueButton || !boss) {
    if (boss) {
      boss.combatActive = true;
      boss.firstShotAt = performance.now() + BOSS_FIRST_SHOT_DELAY_MS;
      boss.healthBarShown = true;
      updateBossHealthBar(boss);
    }
    SFX.playMusic(levelMusicKey(), { restart: true });
    done();
    return;
  }

  const fr = getLang() === 'fr';
  const lines = boss.spaceShuttleBoss
    ? (fr ? [
        ['NAVETTE STS', 'Dans l espace, ma tourelle ne te perdra pas de vue !', false],
        ['PILOTE', 'Je surveillerai son mouvement avant chaque tir !', true],
        ['NAVETTE STS', 'Alors essaie d echapper a mon verrouillage final.', false],
      ] : [
        ['SPACE SHUTTLE STS', 'In space, my turret will never lose sight of you!', false],
        ['PILOT', 'I will watch its movement before every shot!', true],
        ['SPACE SHUTTLE STS', 'Then try to escape my final targeting lock.', false],
      ])
    : boss.c5Boss
    ? (fr ? [
        ['C-5 GALAXY', 'Ma tourelle arriere te suivra jusque dans le blizzard !', false],
        ['PILOTE', 'Je vais changer de cap avant chacun de tes tirs !', true],
        ['C-5 GALAXY', 'Alors montre-moi si tu peux briser mon verrouillage.', false],
      ] : [
        ['C-5 GALAXY', 'My rear turret will track you through the blizzard!', false],
        ['PILOT', 'I will change course before every shot!', true],
        ['C-5 GALAXY', 'Then show me if you can break my targeting lock.', false],
      ])
    : boss.kawasakiBoss
    ? (fr ? [
        ['C-2', 'Mes tourelles jumelles suivront chacun de tes mouvements !', false],
        ['PILOTE', 'Alors je vais rester mobile et garder mon cap !', true],
        ['C-2', 'Voyons si tu peux echapper a mon verrouillage.', false],
      ] : [
        ['C-2', 'My twin turrets will track your every movement!', false],
        ['PILOT', 'Then I will keep moving and hold my course!', true],
        ['C-2', 'Let us see if you can escape my targeting lock.', false],
      ])
    : boss.b52Boss
    ? (fr ? [
        ['B-52', 'Bienvenue dans le d\u00e9sert, pilote ! Mes lasers vont tester tes r\u00e9flexes.', false],
        ['PILOTE', 'Je resterai calme et j\u2019utiliserai mes maths pour passer !', true],
        ['B-52', 'Bonne chance ! Observe bien mes pauses et reste prudent.', false],
      ] : [
        ['B-52', 'Welcome to the desert, pilot! My lasers will test your reflexes.', false],
        ['PILOT', 'I will stay calm and use my math skills to get through!', true],
        ['B-52', 'Good luck! Watch for my pauses and fly carefully.', false],
      ])
    : (fr ? [
        ['A330', 'Salut, petit pilote ! Je suis le rival farceur du ciel. Je vais essayer d\u2019arr\u00eater ta mission !', false],
        ['PILOTE', 'Je vais te d\u00e9passer avec mon courage et mes maths !', true],
        ['A330', 'Alors, montre-moi ce que tu sais faire. Pr\u00eat ?', false],
      ] : [
        ['A330', 'Hello, little pilot! I am the tricky sky rival. I will try to stop your mission!', false],
        ['PILOT', 'I will get past you with courage and math!', true],
        ['A330', 'Then show me what you can do. Ready?', false],
      ]);
  const sid = _sessionId;
  boss.combatActive = false;
  // Capture the exact position where the boss animation begins. Every
  // cutscene frame and the return to gameplay reuse this same anchor.
  _bossPlayerAnchor = { x: G.player.x, y: G.player.y };
  _bossDialogueActive = true;
  _cutsceneActive = true;
  _bossDialogueEntrance = {
    start: performance.now(),
    duration: 1650,
  };
  panel.classList.add('hidden');
  continueButton.textContent = fr ? 'CONTINUER' : 'CONTINUE';
  // Portraits: first frame of the boss sprite and of the player's aircraft.
  const bossSpriteKey = boss.spaceShuttleBoss ? 'boss-space-shuttle'
    : boss.c5Boss ? 'boss-c5-galaxy'
    : boss.kawasakiBoss ? 'boss-kawasaki-c2'
    : boss.b52Boss ? 'boss-b52'
    : 'boss-a330';
  setDialoguePortrait(document.getElementById('boss-dialogue-boss-img'), bossSpriteKey);
  setDialoguePortrait(document.getElementById('boss-dialogue-player-img'), AIRCRAFT_SPRITE[G.activeAircraft] || 'ship-t6');
  let index = 0;
  const showLine = () => {
    if (!_isActiveSid(sid)) return;
    if (!_bossDialogueSpeechStartedAt) _bossDialogueSpeechStartedAt = performance.now();
    if (!lines[index]) return;   // CONTINUE tapped before the first line showed
    const [name, message, playerSpeaking] = lines[index];
    _bossDialogueSpeakerIsPlayer = playerSpeaking;
    speaker.textContent = name;
    text.textContent = message;
    panel.classList.toggle('player-speaking', playerSpeaking);
    panel.classList.remove('hidden');
    // Replay the bubble's small pop for every new line.
    const bubble = panel.querySelector('.bd-bubble');
    if (bubble) { bubble.style.animation = 'none'; void bubble.offsetWidth; bubble.style.animation = ''; }
  };
  continueButton.onclick = () => {
    if (!_isActiveSid(sid)) return;
    index++;
    if (index < lines.length) {
      showLine();
      return;
    }
    panel.classList.add('hidden');
    panel.classList.remove('player-speaking');
    continueButton.onclick = null;
    _bossDialogueExit = { start: performance.now(), duration: 850 };
    // Fade the dialogue theme out while the panel exits, then fade the boss
    // fight theme of this world in (from its beginning) as combat begins.
    SFX.playMusic(levelMusicKey(), { restart: true });
    setTimeout(() => {
      if (!_isActiveSid(sid)) return;
      _bossDialogueActive = false;
      _bossDialogueEntrance = null;
      _bossDialogueExit = null;
      _bossDialogueSpeakerIsPlayer = false;
      _bossDialogueSpeechStartedAt = 0;
      if (_bossPlayerAnchor) {
        G.player.x = _bossPlayerAnchor.x;
        G.player.y = _bossPlayerAnchor.y;
      }
      // Bug fix: touch/mouse move events keep updating pointerTarget (and the
      // virtual joystick) even while the cutscene is active, since only the
      // per-frame movement update — not the raw input listeners — was frozen.
      // Left stale, that target could be far from the anchor (e.g. a kid's
      // finger drifted during the dialogue), so the very first movement frame
      // after combat resumed would yank the plane hard toward it. Clearing
      // the tracked input here means the plane simply waits for a fresh
      // touch/drag once gameplay resumes, instead of snapping to an old one.
      pointerTarget = null;
      _jsOrigin = _jsCurrent = null;
      _jsVelX = _jsVelY = 0;
      velX = velY = 0;
      _cutsceneActive = false;
      _lastFrameTs = 0;
      boss.entryActive = false;
      boss.entryProgress = 1;
      boss.spawnAlpha = 1;
      boss.x = canvas.width / 2;
      boss.y = bossRestY(boss);
      boss._targetX = boss.x;
      boss._targetY = boss.y;
      boss.combatActive = true;
      boss.healthBarShown = true;
      updateBossHealthBar(boss);
      // Give the player a real five-second grace period after the boss
      // animation finishes, independent of frame rate or question slow-motion.
      boss.firstShotAt = performance.now() + BOSS_FIRST_SHOT_DELAY_MS;
      if (boss.a330Boss) {
        boss.antiMissileCycle = 0;
        boss.antiMissileActive = true;
        boss.a330SalvoCooldown = 300;
      } else {
        boss.antiMissileActive = false;
        boss.b52LaserCycle = 0;
        boss.b52LaserCooldown = 18;
        boss.b52TurretAim = 0;
      }
      done();
    }, 880);
  };
  setTimeout(() => {
    if (!_isActiveSid(sid)) return;
    _bossDialogueEntrance = null;
    showLine();
  }, 1700);
}

const showTutorialCountdown = showStartCountdown;

function showRoundOneSummary(done) {
  if (!isTutorialActive()) {
    done();
    return;
  }
  _cutsceneActive = true;
  _stopGameLoop();
  if (G.timerInterval) {
    clearInterval(G.timerInterval);
    G.timerInterval = null;
  }
  saveTutorialProgress();
  const copy = tutorialCopy();
  const panel = $('tutorial-round-summary');
  const progress = tutorialRoundProgress();
  panel.innerHTML = `
    <div class="tutorial-summary-card">
      <div class="tutorial-captain-title">${copy.round1Complete}</div>
      <div class="tutorial-summary-score">${progress.correct}/${progress.target}</div>
      <div class="tutorial-summary-bar"><span style="width:${Math.min(100, progress.pct)}%"></span></div>
      <p>${copy.round2Harder}</p>
      <p>${copy.round2Detail}</p>
      <button id="tutorial-summary-continue" class="btn btn-primary" type="button">${copy.startRound2}</button>
    </div>
  `;
  panel.classList.remove('hidden');
  $('tutorial-summary-continue').onclick = () => {
    panel.classList.add('hidden');
    _cutsceneActive = false;
    _lastFrameTs = 0;
    _startGameLoop(_sessionId);
    done();
  };
}

function buildTutorialPlan() {
  const stats = _tutorialStats || { total: G.questionsAnswered, correct: G.correctAnswers, timeouts: 0, ops: {} };
  const copy = tutorialCopy();
  const total = Math.max(1, stats.total || G.questionsAnswered);
  const score = Math.round((stats.correct / total) * 100);
  const weak = Object.entries(stats.ops)
    .sort((a, b) => (a[1].correct / Math.max(1, a[1].total)) - (b[1].correct / Math.max(1, b[1].total)))[0]?.[0] || selectedFocusOperations()[0] || '+';
  const weakName = copy.ops[weak] || 'math';
  const grade = Math.min(6, Math.max(1, Number(G.onboardingGrade || G.playerGrade || 1)));
  const levelByGrade = {
    1: { low: 1,  mid: 3,  high: 5  },
    2: { low: 2,  mid: 5,  high: 8  },
    3: { low: 4,  mid: 8,  high: 12 },
    4: { low: 6,  mid: 11, high: 16 },
    5: { low: 8,  mid: 14, high: 20 },
    6: { low: 10, mid: 18, high: 26 },
  };
  const gradeLevels = levelByGrade[grade];
  const startLevel = score >= 80 ? gradeLevels.high : score >= 55 ? gradeLevels.mid : gradeLevels.low;
  return {
    score,
    focusOperation: weak,
    startLevel,
    message: copy.planMessage(startLevel, weakName),
    tips: stats.timeouts > 1 ? copy.tipSlow : copy.tipReady,
  };
}

function showTutorialAnalysis() {
  const plan = buildTutorialPlan();
  const originalFocusOps = selectedFocusOperations();
  const shouldConnectAfterTutorial = !G.playerRegistered && guestGamesPlayed() + 1 >= GUEST_FREE_GAMES;
  G.tutorialPlan = plan;
  G.focusOperation = plan.focusOperation;
  G.focusOperations = originalFocusOps.length ? originalFocusOps : [plan.focusOperation];
  G.currentLevel = plan.startLevel;
  G.pendingPlacement = false;
  G.tutorialMode = false;
  G.postTutorialConnectPrompt = shouldConnectAfterTutorial;
  clearTutorialProgress(true);
  earnHalloweenSkin();
  save('tutorialPlan', plan);
  save('focusOperation', G.focusOperation || '');
  save('focusOperations', G.focusOperations || []);
  save('currentLevel', G.currentLevel);
  save('pendingPlacement', false);
  save('tutorialMode', false);
  save('tutorialCompleted', true);
  save('postTutorialConnectPrompt', shouldConnectAfterTutorial);
  endLevel(true);
}

let canvas, ctx, levelCfg;
let _timerTotal = 10;
let _questionShownAt = 0;   // performance.now() when the question appeared

// Seconds the player took on this question (end-of-game report): from the
// timer, or from the clock when there is none (practice ∞, the first
// beginner questions). A paused game cannot make it longer than 60 s.
function answerSeconds() {
  if (_timerTotal < 9999) return Math.max(0, _timerTotal - G.timeLeft);
  return _questionShownAt ? Math.min(60, (performance.now() - _questionShownAt) / 1000) : 0;
}
let tick        = 0;
let shakeFrames = 0;
let _onComplete = null;
let spawnTimer  = 0;
let _cutsceneActive = false;
let _bossDialogueActive = false;
let _bossDialogueEntrance = null;
let _bossDialogueSpeakerIsPlayer = false;
let _bossDialogueDim = 0;
let _bossDialogueSpeechStartedAt = 0;
let _bossDialogueExit = null;
let _bossPlayerAnchor = null;
let _countdownPlaneAnim = null;
// True from the end of loading until the countdown starts: the aircraft waits
// below the bottom edge, so the yellow loading screen fades onto an empty sky
// and the plane then flies in, instead of sitting in the middle first.
let _planeWaitingOffscreen = false;
let _finishPlaneAnim = null;
let _levelEnding = false;
let _countdownRaf = null;
let _maxLives = 3;
let _lastHudLives = null;
let _fireTick    = 0;
let _bankTilt    = 0;   // current tilt in radians (smoothed)
let _resizeTimer = null;
let _topGrad     = null;
let _topGradH    = 0;
let spawnRate   = 150;
let maxEnemies  = 5;
let baseSpawnRate = 150;
let baseMaxEnemies = 5;
let _sessionId    = 0;
let _activeSessionId = 0;
let _gamePausedFromQuit = false;

// The game's sounds stop at QUIT: while the game is paused (PARTIE ARRÊTÉE),
// left for the lobby or its window hidden, the timers still running
// (countdown, banners, end animation...) stay silent. Stopping a sound,
// preloading and volumes always go through.
function gameSoundsAllowed() {
  return !!_activeSessionId && !_gamePausedFromQuit && !document.hidden;
}
const SFX = new Proxy(SOUND, {
  get(target, key) {
    const value = target[key];
    if (typeof value !== 'function') return value;
    if (/^(stop|preload|set|unlock)|Stop$/.test(String(key))) return value.bind(target);
    return (...args) => (gameSoundsAllowed() ? value.apply(target, args) : undefined);
  },
});
setBannerSounds(SFX);   // the countdown banners (game-banners.js) follow the same rules
let _tutorialActive = false;
let _tutorialRound = 1;
let _tutorialStats = null;
let _invincible   = 0;
let _stealthActive  = false;
let _stealthAnswers = 0;   // correct-answer counter for stealth trigger
let _nukeAnim       = 0;
let _nukeGlitter    = null;   // glitter.js burst of the current nuke (gentle mode)
let _nukeApplied    = false;
let _nukeSweepUntil = 0;
let _nukeReadyAt    = 0;
let _nukedBosses    = new Set();
let _nextPlayerShotAt = 0;
let _shootingWindowUntil = 0;
let _timedXpElapsedMs = 0;
let _mapCoins = [];
let _mapCoinsReleased = 0;

function awardGameplayCoins(amount) {
  const reward = Math.max(1, Math.floor(amount || 1));
  addSessionCoins(reward);
}

// Coins full: the game's limit (MAX_GAME_COINS) or the account's (MAX_COINS)
// is reached. Coins on the map then fade away and no new ones appear.
const MAP_COIN_FADE_FRAMES = 54;   // about 0.9 s
function mapCoinsFull() {
  const session = G.airdropSessionCoins || 0;
  return session >= MAX_GAME_COINS || (G.coins || 0) + session >= MAX_COINS;
}

function resetMapCoins() {
  _mapCoins = [];
  _mapCoinsReleased = 0;
}

function releaseCorrectAnswerCoins() {
  const total = Math.max(0, Math.floor(levelCfg?.mapCoinCount || 0));
  const remaining = total - _mapCoinsReleased;
  if (remaining <= 0) return;
  const rewardCount = Math.min(remaining, levelCfg?.isBossLevel ? 3 : 2);
  const laneCount = 5;
  const laneWidth = canvas.width / (laneCount + 1);
  for (let i = 0; i < rewardCount; i++) {
    const coinIndex = _mapCoinsReleased + i;
    const lane = (coinIndex * 2 + Math.floor(coinIndex / laneCount)) % laneCount;
    const x = laneWidth * (lane + 1);
    // Separate coins from the same answer so each one is clearly collectible.
    spawnMapCoin(canvas.width, -45 - i * 72, x, 1);
    // Free flight: just off the screen in front of the plane.
    if (_free && _mapCoins.length) {
      Object.assign(_mapCoins[_mapCoins.length - 1],
        spawnAhead(canvas.width, canvas.height, G.player.x, G.player.y, 45 + i * 72, (x - canvas.width / 2) * 0.6));
    }
  }
  _mapCoinsReleased += rewardCount;
}

function spawnMapCoin(cw, y = -35, x = null, value = null) {
  if (mapCoinsFull()) return;
  const margin = Math.min(70, cw * 0.14);
  _mapCoins.push({
    x: x == null
      ? margin + Math.random() * Math.max(1, cw - margin * 2)
      : Math.max(margin, Math.min(cw - margin, x)),
    y,
    phase: Math.random() * Math.PI * 2,
    spinOffset: Math.floor(Math.random() * MAP_COIN_SPIN.length),
    value: Math.max(1, Math.floor(value || 1)),
  });
}

const MAP_COIN_SPIN = [0, 1, 2, 3, 7, 6, 5, 4, 5, 6, 7, 8, 9, 10, 11];
const MAP_COIN_SIZE = 46;
const MAP_COIN_SIZE_PHONE = 30;
function updateAndDrawMapCoins(ctx, cw, ch, step, magnetRadius = 0) {
  const playerRadius = Math.max(24, getPlayerSize() * 0.38);
  const full = mapCoinsFull();
  for (let i = _mapCoins.length - 1; i >= 0; i--) {
    const coin = _mapCoins[i];
    if (full) coin.fade = (coin.fade || 0) + step;
    if (coin.fade >= MAP_COIN_FADE_FRAMES) { _mapCoins.splice(i, 1); continue; }
    coin.phase += 0.035 * step;
    if (_free) {
      freeLoot(coin, step, 30);
      if (coin.onT > 25 * 60) { _mapCoins.splice(i, 1); continue; }   // 25 s seen on the screen
    } else coin.y += 1.05 * step;
    if (magnetRadius > 0) {
      const mdx = G.player.x - coin.x, mdy = G.player.y - coin.y;
      const dist = Math.hypot(mdx, mdy) || 1;
      if (dist <= magnetRadius) {
        const pull = Math.min(1, (0.1 * step) + (1 - dist / magnetRadius) * 0.14 * step);
        coin.x += mdx * pull;
        coin.y += mdy * pull;
      }
    }
    const drawX = coin.x + Math.sin(coin.phase) * 6;
    // Smaller on phones (46 px was too big on a narrow screen).
    const size = isTouchMobile() ? MAP_COIN_SIZE_PHONE : MAP_COIN_SIZE;
    // 3D spin: front → edge → back → edge → front (aligned sheet frames).
    const spinFrame = MAP_COIN_SPIN[Math.floor(performance.now() / 70 + coin.spinOffset) % MAP_COIN_SPIN.length];
    if (coin.fade) {
      // Fading away: grows a little while it turns transparent, and can no
      // longer be picked up.
      const k = coin.fade / MAP_COIN_FADE_FRAMES;
      const s = size * (1 + k * 0.35);
      ctx.save();
      ctx.globalAlpha *= 1 - k * k * (3 - 2 * k);
      drawFrame(ctx, 'map-coin-spin', spinFrame, drawX, coin.y, s, s);
      ctx.restore();
      continue;
    }
    drawFrame(ctx, 'map-coin-spin', spinFrame, drawX, coin.y, size, size);

    const dx = drawX - G.player.x;
    const dy = coin.y - G.player.y;
    if (dx * dx + dy * dy <= (playerRadius + size * 0.34) ** 2 || coopMagnetCoin(coin, step, getPlayerSize())) {
      awardGameplayCoins(coin.value);
      SFX.coinClaim?.();
      _mapCoins.splice(i, 1);
    } else if (!_free && coin.y > ch + size) {
      _mapCoins.splice(i, 1);
    }
  }
}
let _revealTimer  = null;
let _answerCelebrationTimer = null;
let _skipHandler  = null;
let _correctionWaiting = false;
// Picture of the playfield taken when the correction opens. A resize clears
// the canvas while the loop is frozen, so it is redrawn from this copy
// instead of leaving a black screen behind the correction.
let _correctionSnapshot = null;

function takeCorrectionSnapshot() {
  if (!canvas || !canvas.width || !canvas.height) { _correctionSnapshot = null; return; }
  const copy = document.createElement('canvas');
  copy.width = canvas.width;
  copy.height = canvas.height;
  copy.getContext('2d').drawImage(canvas, 0, 0);
  _correctionSnapshot = copy;
}

function drawCorrectionSnapshot() {
  const snap = _correctionSnapshot;
  if (!snap || !ctx || !canvas.width || !canvas.height) return;
  // Cover the whole canvas, keeping the picture's proportions.
  const scale = Math.max(canvas.width / snap.width, canvas.height / snap.height);
  const w = snap.width * scale;
  const h = snap.height * scale;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.drawImage(snap, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
  ctx.restore();
}
let _smoothResumeAfterCorrection = false;
let _resumeSlowStart = 0;
let _resumeSlowDuration = 0;
let _resumePlaneStart = 0;
let _resumePlaneDuration = 0;
let _questionReturnAnim = null;
let _transitioning = false;
let _appearTimer = 0;   // the end of the question panel's reveal animation
let _playerDestroyed = false;
const SHIP_ANIM_FRAMES = 12;
const SHIP_ANIM_FPS = 12;
const BOSS_FIRST_SHOT_DELAY_MS = 5000;
// Laser bosses (B-52, C-2, C-5, STS): firing / resting phases, in 60 fps frames.
const BOSS_LASER_FIRE_FRAMES = 300;   // 5 s
const BOSS_LASER_REST_FRAMES = 600;   // 10 s
const NUKE_COOLDOWN_MS = 60_000;
// The nuke blows up the enemies inside one big circle, once (no more sweep
// that kept destroying every new plane for 10 s): this many player sizes,
// at least half the screen's short side. Far bigger than a missile's or an
// An-225 bomb's blast (1.35 player sizes).
const NUKE_RADIUS_PLAYER_SIZES = 5;
function nukeRadius() {
  return Math.max(getPlayerSize() * NUKE_RADIUS_PLAYER_SIZES, Math.min(canvas.width, canvas.height) * 0.5);
}
const GOOD_ANSWER_SHOOTING_WINDOW_MS = 10_000;
const CORRECT_ANSWER_SAFETY_RADIUS = 110;
const CORRECT_ANSWER_INVINCIBLE_FRAMES = 75;
let _shipFrame  = 0;   // player ship animation frame, cycled every tick
let _shipAnimLastTs = 0;
let _turnRightFrame = 0; // T-6 prototype: full-roll animation frame while turning right
let _turnLeftFrame  = 0; // T-6 prototype: full-roll animation frame while turning left
let _godMode    = false;
const _gameCT   = new Map(); // cheat key timestamps

function activeRegularEnemyCount() {
  let count = 0;
  for (const e of G.enemies) {
    if (e.active && !e.turncoat && e.type !== 'boss') count++;
  }
  return count;
}

// F-5 formation flying straight down the screen (its "forward").
// 'v': lead plane at the front tip, wings trailing behind on both sides.
// 'w': planes spread along a W, its two low points leading.
function spawnF5Formation(shape, count) {
  const planes = Array.from({ length: count }, () => spawnEnemy(canvas.width, 'fast'));
  const size = getEnemyDrawSize(planes[0]);
  const usable = Math.max(size, canvas.width - size * 1.4);

  // Each slot: x in formation units, back = rows behind the front line.
  let slots, xUnit, backUnit;
  if (shape === 'v') {
    const ranks = (count - 1) / 2;
    slots = [{ x: 0, back: 0 }];
    for (let r = 1; r <= ranks; r++) slots.push({ x: -r, back: r }, { x: r, back: r });
    xUnit = Math.min(size * 0.95, usable / (2 * ranks));
    backUnit = size * 0.9;
  } else {
    // Sample the W polyline: tops at 0, 2, 4 and leading points at 1, 3.
    slots = Array.from({ length: count }, (_, i) => {
      const s = (4 * i) / (count - 1);
      return { x: s - 2, back: Math.abs((s % 2) - 1) };
    });
    xUnit = Math.min(size * 0.9, usable / 4);
    backUnit = size * 1.4;
  }

  const halfWidth = Math.max(...slots.map(s => Math.abs(s.x))) * xUnit;
  const minX = size * 0.7 + halfWidth;
  const maxX = canvas.width - size * 0.7 - halfWidth;
  const cx = maxX > minX ? minX + Math.random() * (maxX - minX) : canvas.width / 2;
  const frontY = -size * 0.6;

  planes.forEach((e, i) => {
    e.x = cx + slots[i].x * xUnit;
    e.y = frontY - slots[i].back * backUnit;
    e.vx = 0;
    e.bankVis = 0;
  });
  return planes;
}

// F-14 formation: `count` interceptors flying side by side on one line.
// They share the same speed, so the line stays aligned down the screen.
function spawnF14Line(count) {
  const planes = Array.from({ length: count }, () => spawnEnemy(canvas.width, 'interceptor'));
  if (count === 1) return planes;
  const size = getEnemyDrawSize(planes[0]);
  const usable = Math.max(size, canvas.width - size * 1.4);
  const gap = Math.min(size * 1.35, usable / (count - 1));
  const halfWidth = gap * (count - 1) / 2;
  const minX = size * 0.7 + halfWidth;
  const maxX = canvas.width - size * 0.7 - halfWidth;
  const cx = maxX > minX ? minX + Math.random() * (maxX - minX) : canvas.width / 2;
  const startY = planes[0].y;
  planes.forEach((e, i) => {
    e.x = cx + (i - (count - 1) / 2) * gap;
    e.y = startY;
  });
  return planes;
}

// Blinking red target ring that tightens while an enemy locks on (kamikaze
// F-5 before its charge, homing F-15 before it fires).
function drawLockRing(e, timer, total) {
  const size = getEnemyDrawSize(e);
  const on = Math.floor(timer / 7) % 2 === 0;
  const r = size * (0.78 - 0.18 * Math.min(1, timer / total));
  ctx.save();
  ctx.strokeStyle = on ? 'rgba(255,48,48,0.95)' : 'rgba(255,48,48,0.4)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(e.x, e.y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  for (const a of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
    ctx.moveTo(e.x + Math.cos(a) * r * 0.75, e.y + Math.sin(a) * r * 0.75);
    ctx.lineTo(e.x + Math.cos(a) * r * 1.3, e.y + Math.sin(a) * r * 1.3);
  }
  ctx.stroke();
  ctx.restore();
}

// Kamikaze F-5 warning: a blinking red target ring while it locks on, then a
// red speed streak behind it during the charge. Plain strokes, no shadowBlur.
function drawKamikazeMark(e) {
  const size = getEnemyDrawSize(e);
  ctx.save();
  if (e.kamikazePhase === 'lock') {
    ctx.restore();
    drawLockRing(e, e.kamikazeTimer, KAMIKAZE_LOCK_FRAMES);
    return;
  } else {
    const len = size * 1.4;
    const bx = Math.sin(e.headingAngle) * len;
    const by = -Math.cos(e.headingAngle) * len;
    const grad = ctx.createLinearGradient(e.x, e.y, e.x + bx, e.y + by);
    grad.addColorStop(0, 'rgba(255,70,40,0.75)');
    grad.addColorStop(1, 'rgba(255,70,40,0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = size * 0.28;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(e.x, e.y);
    ctx.lineTo(e.x + bx, e.y + by);
    ctx.stroke();
  }
  ctx.restore();
}

// ── HOMING F-15 ──────────────────────────────────────────────────────────────
// Some F-15s lock on (red ring, ~0.8 s) then fire a missile that follows the
// player, like the kamikaze F-5: it turns slowly, stops steering over the
// last third of the screen (a sidestep makes it miss), and gives up after
// ~4 s or while the F-117 is stealthed.
const HOMING_F15_CHANCE = 0.35;
const HOMING_LOCK_FRAMES = 48;
const HOMING_TURN = 0.022;          // max heading change per frame (rad)
const HOMING_MAX_AGE = 240;         // frames of guidance (4 s)

function steerHomingMissile(m) {
  m.age = (m.age || 0) + _frameStep;
  if (_stealthActive || m.age > HOMING_MAX_AGE) return;
  const p = G.player;
  if (_free ? Math.hypot(p.x - m.x, p.y - m.y) < canvas.height * 0.3
    : m.y >= p.y - canvas.height * 0.32) return;   // committed to its line
  const heading = Math.atan2(m.vy, m.vx);
  let diff = Math.atan2(p.y - m.y, p.x - m.x) - heading;
  diff = Math.atan2(Math.sin(diff), Math.cos(diff));
  const turn = HOMING_TURN * _frameStep;
  const next = heading + Math.max(-turn, Math.min(turn, diff));
  const speed = Math.hypot(m.vx, m.vy);
  m.vx = Math.cos(next) * speed;
  m.vy = Math.sin(next) * speed;
}

function pruneEnemies(limitY = Infinity) {
  // Free flight: the planes leave by themselves (game/free-flight.js); the
  // paratroopers left far behind go away.
  const far = _free && canvas ? Math.hypot(canvas.width, canvas.height) * 3 : 0;
  for (let i = G.enemies.length - 1; i >= 0; i--) {
    const e = G.enemies[i];
    const gone = _free
      ? e.type === 'soldier' && Math.hypot(e.x - G.player.x, e.y - G.player.y) > far
      : e.type !== 'boss' && e.y >= limitY;
    if (!e.active || gone) G.enemies.splice(i, 1);
  }
}

function updateBossHealthBar(boss = G.enemies.find(e => e.type === 'boss' && e.active)) {
  const wrap = document.getElementById('boss-health-wrap');
  if (!wrap) return;
  const show = !!boss && [10, 20, 30, 40, 50].includes(G.currentLevel);
  wrap.classList.toggle('hidden', !show);
  if (!show) return;
  // Keeps its layout space (no canvas resize) but stays invisible until the
  // boss intro dialogue is over, then slides in.
  const pending = !boss.healthBarShown;
  if (!pending && wrap.classList.contains('bhw-pending')) {
    wrap.classList.remove('bhw-reveal');
    void wrap.offsetWidth;
    wrap.classList.add('bhw-reveal');
  }
  wrap.classList.toggle('bhw-pending', pending);
  const hp = Math.max(0, boss.currentHp || 0);
  const maxHp = Math.max(1, boss.maxHp || 1);
  const fill = document.getElementById('boss-health-fill');
  const value = document.getElementById('boss-health-value');
  const name = document.getElementById('boss-health-name');
  if (name) name.textContent = boss.spaceShuttleBoss ? 'SPACE SHUTTLE STS' : boss.c5Boss ? 'C-5 GALAXY' : boss.kawasakiBoss ? 'KAWASAKI C-2' : boss.b52Boss ? 'B-52' : 'A330 MRTT';
  if (fill) fill.style.width = `${Math.max(0, Math.min(100, hp / maxHp * 100))}%`;
  if (value) value.textContent = `${Math.ceil(hp)} / ${maxHp}`;
}

function clearAnswerCelebration() {
  clearTimeout(_answerCelebrationTimer);
  _answerCelebrationTimer = null;
  document.querySelectorAll('.streak-banner').forEach(el => el.remove());
}

function clearQuestionUI() {
  const qText = document.getElementById('question-text');
  const btns = document.getElementById('answer-buttons');
  const reveal = document.getElementById('correct-answer-reveal');
  const qbox = document.getElementById('question-box');
  const timerBar = document.getElementById('timer-bar');
  if (qText) qText.textContent = '';
  if (btns) btns.innerHTML = '';
  if (reveal) {
    reveal.classList.add('hidden');
    reveal.classList.remove('hiding');
    reveal.style.display = '';
    reveal.style.visibility = '';
    reveal.style.opacity = '';
    reveal.querySelectorAll('.car-step').forEach(step => {
      step.textContent = '';
      step.classList.remove('visible');
    });
    const continueBtn = reveal.querySelector('#btn-correction-continue');
    if (continueBtn) {
      continueBtn.disabled = false;
      continueBtn.onclick = null;
      continueBtn.style.display = '';
    }
  }
  if (qbox) {
    qbox.classList.remove('fading', 'appearing', 'resume-appearing', 'shooting-hidden', 'correction-active');
    qbox.classList.add('question-inactive');
    qbox.style.visibility = 'hidden';
  }
  if (timerBar) {
    timerBar.style.width = '100%';
    timerBar.style.background = 'var(--accent)';
  }
  document.getElementById('game-pause-overlay')?.classList.remove('dimmed', 'correction-dimmed');
}

function clearSmoothResumeState() {
  _smoothResumeAfterCorrection = false;
  _resumeSlowStart = 0;
  _resumeSlowDuration = 0;
  _resumePlaneStart = 0;
  _resumePlaneDuration = 0;
  _questionReturnAnim = null;
}

function stopShootingWindow() {
  _nextPlayerShotAt = 0;
  _shootingWindowUntil = 0;
}

function advanceAfterCorrectAnswer(sid) {
  if (_sessionId !== sid) return;
  // DUEL: the next question comes when the other pilot has answered too.
  if (_duel) { stopShootingWindow(); duelQuestionDone(); return; }
  // Tutorial aiming lessons: keep firing until the marked plane is down.
  if (aimLessonHolds()) {
    _shootingWindowUntil = performance.now() + 1500;
    _revealTimer = setTimeout(() => advanceAfterCorrectAnswer(sid), 500);
    return;
  }
  stopShootingWindow();
  if (isTutorialActive()) nextQuestion();
  else if (levelCfg.isBossLevel || G.questionsAnswered < levelCfg.questionCount) nextQuestion();
  else endLevel(true);
}

// Every question of the game is answered (levels, practice, beginner
// practice, mistake review; not the placement rounds, not a boss level).
function gameQuestionsDone() {
  if (isTutorialActive() || levelCfg.isBossLevel) return false;
  return G.questionsAnswered >= (_guidedRun ? GUIDED_QUESTIONS : levelCfg.questionCount);
}

// After an answer: the next question after `delayMs`, or, when it was the
// last one, the end of the game at once (endLevel: nobody fires any more).
function nextQuestionOrEnd(sid, delayMs) {
  if (gameQuestionsDone()) { endLevel(true); return; }
  setTimeout(() => { if (_sessionId === sid) nextQuestion(); }, delayMs);
}

// Every 5 good answers: same dynamic banner as the level START (letters drop
// in, light sweep, speed streaks, zoom-out) with the "5 / 10 / 15... GOOD
// ANSWERS" line. The answer that ends the level gets MISSION COMPLETE instead.
function showAnswerCelebration() {
  clearAnswerCelebration();
  const host = $('tutorial-countdown')?.parentElement;
  if (!host) return;
  const fr = getLang() === 'fr';
  const messages = fr
    ? ['EXCELLENT PILOTE !', 'SUPER TIR !', 'MISSION PARFAITE !', 'TU DOMINES LE CIEL !']
    : ['EXCELLENT PILOT!', 'GREAT SHOT!', 'PERFECT MISSION!', 'YOU OWN THE SKY!'];
  const message = messages[(G.correctAnswers / 5) % messages.length | 0];
  const letters = [...message]
    .map((ch, i) => `<span style="--i:${i}">${ch === ' ' ? '&nbsp;' : ch}</span>`).join('');
  const streaks = Array.from({ length: 8 }, (_, i) => `<i style="--s:${i}"></i>`).join('');
  const banner = document.createElement('div');
  banner.className = 'level-start-banner streak-banner';
  banner.setAttribute('aria-hidden', 'true');
  banner.innerHTML = `
    <div class="lsb-streaks">${streaks}</div>
    <div class="lsb-stack">
      <div class="lsb-word lsb-word-long" style="--n:${message.length}">${letters}</div>
      <div class="lsb-sub">${G.correctAnswers} ${fr ? 'BONNES RÉPONSES !' : 'GOOD ANSWERS!'}</div>
    </div>`;
  host.appendChild(banner);
  SFX.streakBanner(message.length);
  _answerCelebrationTimer = setTimeout(() => {
    banner.remove();
    _answerCelebrationTimer = null;
  }, 2000);
}

// ── INPUT ───────────────────────────────────────────────────────────────────
const keys = {
  ArrowLeft: false, ArrowRight: false, ArrowUp: false, ArrowDown: false,
  a: false, d: false, w: false, s: false,
};
// French keyboards (AZERTY): Z Q S D sit where W A S D are on the others.
const ZQSD = { z: 'w', q: 'a' };
let pointerTarget  = null;   // desktop mouse follow
let _jsOrigin      = null;   // virtual joystick: touch-start position
let _jsCurrent     = null;   // virtual joystick: current touch position
let _jsVelX        = 0;
let _jsVelY        = 0;
let _touchId       = null;
let _canvasRect    = null;
let velX = 0, velY = 0;
const MOVE_SPEED   = 3.5;
const ACCEL        = 0.4;
const FRICTION     = 0.80;
const LERP         = 0.12;
const JS_RADIUS    = 72;     // max joystick drag radius (px on screen)

function _moveSpeed() {
  const turboSpeed = aircraftTurboActive() ? SR71_TURBO_SPEED_MULT : 1;
  return (isTouchMobile() ? 4.4 : MOVE_SPEED) * (planeAbility()?.moveSpeed || 1) * turboSpeed
    * _moveSensitivity * boostMult();
}

// ── FREE FLIGHT (pilotage libre, game/free-flight.js) ──────────────────────
// The plane always flies forward and turns left / right (arrows, A / D or
// Q / D; on phones and tablets a finger slid on the screen: a stick, the
// plane turns to fly the way it points). The camera keeps it in the middle
// of the screen. Chosen with the lobby's LIBRE / DROIT button (and in the
// new-player intro); co-op always flies straight (shared screen positions).
let _free = false;          // this game is flown freely
// DUEL (lobby DUEL button, game/duel.js): two planes face to face in free
// flight, in a red dotted circle; no enemy, 3 hearts, only hits cost one.
let _duel = false;
// Free flight: where the screen's top-left corner is in the world, in player
// sizes (the same on a phone and a computer). Co-op sends the plane's world
// place with it, so the teammate shows at the right place on each screen.
let _freeCam = { x: 0, y: 0 };
const freeWorldOf = (x, y) => { const ps = getPlayerSize(); return { x: _freeCam.x + x / ps, y: _freeCam.y + y / ps }; };
const freeScreenOf = (wx, wy) => { const ps = getPlayerSize(); return { x: (wx - _freeCam.x) * ps, y: (wy - _freeCam.y) * ps }; };
let _freeWanted = true;     // the setting (read with the control sensitivity)
let _freeBase = 1;          // frame step before the slow motion
let _freeQ = 0;             // 0 -> 1 while a question waits (slow motion)
let _freeTipShown = false;
let _freeAim = 0;           // direction of the shots being fired
let _freeShotSpeed = 8;
let _freeAirA = 0;          // direction the airdrop plane crosses the screen
const FREE_STICK_DEAD = 14;  // px the finger must slide before the plane turns

function freeInput() {
  if (_tk.attached >= 0) return 0;   // held on the tanker's basket: straight on
  const left = keys.ArrowLeft || keys.a;
  const right = keys.ArrowRight || keys.d;
  const k = (right ? 1 : 0) - (left ? 1 : 0);
  if (k) return k;
  // Phones / tablets: the finger slid on the screen is a stick: the plane
  // turns (at its own turn speed) until it flies the way the finger points.
  if (_jsOrigin && _jsCurrent) {
    const dx = _jsCurrent.x - _jsOrigin.x, dy = _jsCurrent.y - _jsOrigin.y;
    if (Math.hypot(dx, dy) > FREE_STICK_DEAD) {
      return Math.max(-1, Math.min(1, angDiff(Math.atan2(dx, -dy), freeHeading()) / 0.35));
    }
  }
  return 0;
}

// Turn toward a point of the screen (-1..1).
function steerToward(x, y) {
  const dx = x - G.player.x, dy = y - G.player.y;
  if (Math.hypot(dx, dy) < getPlayerSize()) return 0;
  return Math.max(-1, Math.min(1, angDiff(Math.atan2(dx, -dy), freeHeading()) / 0.35));
}

// Where the plane rests on the screen: exactly the middle, always (the
// camera follows it there, game/free-flight.js cameraFree).
function freeRest() {
  return { x: canvas.width / 2, y: canvas.height / 2 };
}

function freeSteer(input) {
  const ability = activeAircraftAbility();
  steerFree({
    step: _frameStep, input,
    turnMult: _moveSensitivity * Math.min(1.4, _turnRate()),
    speedMult: (ability.moveSpeed || 1) * (aircraftTurboActive() ? SR71_TURBO_SPEED_MULT : 1) * boostMult(),
    playerSize: getPlayerSize(),
    // No wind push in free flight: a gust made the plane slide sideways
    // (longer during questions, which slow the game), away from where its
    // nose points. The plane always flies where it points; the gusts stay
    // visible (weather-fx.js).
  });
}

// One frame of free flight: steer, move the camera, move the world.
function freeFlightStep() {
  const busy = _cutsceneActive || _playerDestroyed || _fuelCrash || _correctionWaiting;
  // DUEL, BROUILLAGE from the other pilot: the plane spins on itself, no steering.
  const spin = _duel && !busy ? duelSpin() : 0;
  if (spin) setFreeHeading(freeHeading() + spin * _frameStep / 60);
  freeSteer(spin ? 0 : _spectating && _coop?.seen && !_cutsceneActive ? steerToward(_coop.x, _coop.y) : busy ? 0
    : _duel ? duelSteer(freeInput()) : freeInput());   // DUEL: back into the red circle
  if (_cutsceneActive) flyOnlyFree(_frameStep);
  else {
    const rest = freeRest();
    cameraFree({ player: G.player, step: _frameStep, restX: rest.x, restY: rest.y });
  }
  const s = freeShift();
  { const ps = getPlayerSize(); _freeCam.x -= s.x / ps; _freeCam.y -= s.y / ps; }
  shiftBackground(s.x * FREE_MAP_PARALLAX, s.y * FREE_MAP_PARALLAX);
  shiftClouds(s.x, s.y, canvas.width, canvas.height);
  if (_cutsceneActive) return;
  shiftWeather(s.x, s.y);
  shiftAll(G.particles);
  shiftAll(G.missiles);
  shiftAll(G.enemyMissiles);
  shiftAll(_leakDrops);
  if (_ctl?.zone) { _ctl.zone.x += s.x; _ctl.zone.y += s.y; }   // the lesson's circle stays in the sky
  // First games: how to turn (the first practice has its own lessons).
  if (!_freeTipShown && !_guidedRun && calloutsOn()) {
    _freeTipShown = true;
    const seen = Number(load('freeFlightTipGames', 0)) || 0;
    if (seen < 3) {
      save('freeFlightTipGames', seen + 1);
      const fr = getLang() === 'fr';
      callout({
        title: isTouchMobile() ? (fr ? 'GLISSE TON DOIGT VERS OÙ TU VEUX ALLER' : 'SLIDE YOUR FINGER THE WAY YOU WANT TO GO')
          : (fr ? 'TOURNE AVEC ← → OU A / D' : 'TURN WITH ← → OR A / D'),
        priority: 2,
      });
    }
  }
}

// The countdown and the end of the level: the map keeps going by.
function freeCountdownStep() {
  const v = baseSpeed(getPlayerSize());
  shiftBackground(0, v * FREE_MAP_PARALLAX);
  shiftClouds(0, v, canvas.width, canvas.height);
}

// Loot that stays at its place on the map (box, item, coin, can, crate).
function freeLoot(o, step, size = 32) {
  moveLoot(o, step, canvas.width, canvas.height, G.player, size);
}

// The shots go to the nearest enemy in front (60° cone), else the nearest,
// leading its motion. Returns the direction (0 = up) or the heading.
function freeAimFrom(x, y, speed, target = freeTarget(G.enemies, G.player)) {
  return target ? leadAngle(x, y, target, speed) : freeHeading();
}

// Wing-tip trails of every plane (game/wing-trails.js): little white pixel
// squares off both wing tips, all the time. Each plane is drawn with its
// owner set (setPlaneOwner): game/sprites.js then reports where the two tips
// of its picture land on the screen (measured on the picture itself).
// Owners: an object (the player, an enemy) or a name for a module that draws
// several planes ('c17', 'esc'...; told apart by their order this frame).
const TRAIL_DRIFT = 1.05;   // straight mode: px per 60 fps step, the scenery's speed
let _trailInv = null, _trailUnit = 1;
const _trailSeen = new Map();
function trailHook(owner, l, r) {
  if (_trailInv) { l = _trailInv.transformPoint(l); r = _trailInv.transformPoint(r); }
  let key = owner;
  const seen = _trailSeen.get(owner);
  if (typeof owner === 'string') {
    // the same plane drawn again (its shadow / outline): one emission
    if (seen?.some(q => Math.abs(q.x - l.x) < 3 && Math.abs(q.y - l.y) < 3)) return;
    const list = seen || [];
    list.push(l); _trailSeen.set(owner, list);
    key = `${owner}#${list.length - 1}`;
  } else {
    if (seen) return;
    _trailSeen.set(owner, [l]);
  }
  const turn = owner === G.player ? (_free ? Math.abs(freeTurn()) : 0)
    : Math.min(1, Math.abs(owner?.bankVis || owner?.bossBank || owner?.turnRate || 0));
  const vel = !_free && owner?.type === 'boss' ? { x: 0, y: -2 * TRAIL_DRIFT } : null;
  emitPts(key, l, r, turn, 4 * _trailUnit, vel, owner === G.player && _boostK > 0.3);
}
// At the start of the frame's planes: the air moves, then the squares are
// drawn under every plane.
function updateAndDrawWingTrails(frameMs) {
  const s = _free ? freeShift() : { x: 0, y: TRAIL_DRIFT * (_frameStep || 1) * boostMult() };
  updateTrails(frameMs, s.x, s.y, _frameStep || 1);
  _trailSeen.clear();
  _trailUnit = Math.max(1, canvas.width / (canvas.clientWidth || canvas.width));
  const m = ctx.getTransform();
  _trailInv = m.isIdentity ? null : m.inverse();
  setPlaneDrawHook(ctx, trailHook);
  drawTrails(ctx, _trailUnit);
}
// Draws one or more planes with their wing-tip trails.
function withTrail(owner, draw) {
  setPlaneOwner(owner);
  try { return draw(); } finally { setPlaneOwner(null); }
}

// Markers on the screen edge toward what is off the screen: an arrow and a
// circle of its own colour with its animated picture (game/free-flight.js
// drawEdgeMarker). Items: the box, the item out of a box, the cans, the
// airdrop crate. Big planes: the C-17s, the A400M, the tanker, the boss.
// The C-17's soldiers (the 4 nearest). No marker for the small enemy planes
// nor for the coins.
const MARK = {
  box: '#ffb13b', item: '#ff5fa2', can: '#5ee87a', crate: '#b98cff',
  c17: '#ffe14d', a400m: '#e8c07a', tanker: '#4cc9ff', mate: '#7dd3fc', boss: '#ff3b6b', soldier: '#ff7a3d', an225: '#ff4040',
  foe: '#ff2a2a',
};
const METERS_PER_PLANE = 15;
function drawFreeArrows(now) {
  const box = { left: 0, top: canvas.height * 0.08, right: canvas.width, bottom: canvas.height - (_canvasQboxH() || 0) };
  const p = G.player;
  // Under each marker: how far it is, in meters (a plane length = 15 m).
  const ps = getPlayerSize();
  const meters = o => `${Math.round(Math.hypot(o.x - p.x, o.y - p.y) / ps * METERS_PER_PLANE)} m`;
  const mark = (o, color, icon) => drawEdgeMarker(ctx, o, p, box, color, now, icon, meters(o));
  // The C-17's soldiers: the nearest ones only.
  const soldiers = G.enemies
    .filter(e => e.active && e.type === 'soldier' && !onScreen(e, canvas.width, canvas.height, -10))
    .sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))
    .slice(0, 4);
  for (const e of soldiers) mark(e, MARK.soldier, (c, x, y, s) => drawFrame(c, 'enemy-soldier', Math.floor(now / 120) % 6, x, y, s * 1.2, s * 1.2));
  for (const c17 of freeC17s()) mark(c17, MARK.c17, (c, x, y, s) => drawC17Icon(c, x, y, s, c17));
  for (const an of _anPlanes) mark(an, MARK.an225, (c, x, y, s) => drawFrame(c, 'enemy-an225', 20, x, y, s * 1.35, s * 1.35, { rotate: Math.PI + (an.headingAngle || 0) }));
  const boss = G.enemies.find(e => e.active && e.type === 'boss' && !e.holdEntry);
  if (boss) mark(boss, MARK.boss, (c, x, y, s) => drawFrame(c, boss.spriteKey || 'enemy-boss-new', 0, x, y, s * 1.3, s * 1.3));
  // The teammate (online co-op): never lost on the map.
  if (_coop && _coop.seen && !_coop.left) {
    mark({ x: _coop.x, y: _coop.y }, MARK.mate, (c, x, y, s) => drawAircraftCrisp(c, _coop.aircraft, x, y, s * 1.15, 0, 1, _coop.h || 0));
  }
  // DUEL: the other plane, never lost.
  const foe = _duel ? duelFoeMarker() : null;
  if (foe) mark({ x: foe.x, y: foe.y }, MARK.foe, (c, x, y, s) => {
    drawAircraftCrisp(c, foe.aircraft, x, y, s * 1.15, 0, 1, foe.h || 0);
    // Behind its shield (game/duel.js): a blue pixel ring on the marker too.
    if (foe.shield) {
      const px = Math.max(2, Math.round(s * 0.08)), r = s * 0.62;
      c.save();
      c.fillStyle = '#7fe0ff';
      for (let i = 0; i < 16; i++) {
        const a = i / 16 * Math.PI * 2;
        c.fillRect(Math.round(x + Math.cos(a) * r - px / 2), Math.round(y + Math.sin(a) * r - px / 2), px, px);
      }
      c.restore();
    }
  });
  // DUEL: the nearest box and the nearest crate of the red circle.
  if (_duel) {
    for (const kind of ['box', 'crate', 'barrel']) {
      let best = null, bestD = Infinity;
      for (const l of kind === 'barrel' ? duelBarrels() : duelLoot()) {
        if (kind !== 'barrel' && l.kind !== kind) continue;
        const q = freeScreenOf(l.x, l.y), d = Math.hypot(q.x - p.x, q.y - p.y);
        if (d < bestD) { bestD = d; best = { q, t: l.t }; }
      }
      if (!best) continue;
      if (kind === 'box') mark(best.q, MARK.box, (c, x, y, s) => drawMysteryItem(c, 'box', best.t / 5, x, y, s));
      else if (kind === 'barrel') mark(best.q, MARK.can, (c, x, y, s) => drawCanIcon(c, x, y, s, now));
      else mark(best.q, MARK.crate, (c, x, y, s) => drawDuelCrate(c, x, y, best.t, s * 1.1));
    }
  }
  if (fuelOn() && tankerOnScreen()) {
    const t = tankerCenter();
    mark(toScreen(t.x, t.y, p.x, p.y, _tkH), MARK.tanker, (c, x, y, s) => drawTankerIcon(c, x, y, s, now));
  }
  const carrier = airdropCarrierPos();
  const air = carrier && freeAirdropEnv();
  if (air) mark(air.toScreen(carrier.x, carrier.y), MARK.a400m, drawCarrierIcon);
  const crate = airdropLootPos();
  if (crate) mark(crate, MARK.crate, drawCrateIcon);
  if (fuelOn()) for (const can of fuelCans()) mark(can, MARK.can, (c, x, y, s) => drawCanIcon(c, x, y, s, now));
  const loot = _mysteryOn ? mysteryLootPos() : null;
  if (loot) mark(loot, mysteryLootKind() === 'item' ? MARK.item : MARK.box, drawLootIcon);
}

// ── CONTROL SENSITIVITY (settings.js: RÉGLAGE > CONTRÔLES, 1-10, 5 = normal)
// Read once per level from the saved settings.
let _moveSensitivity = 1;   // plane speed: x0.6 (1) → x1 (5) → x1.5 (10)
let _aimSensitivity  = 1;   // how fast the aim turns: x0.2 (1) → x1 (5) → x2 (10)
function loadControlSensitivity() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem('jexongo_settings') || '{}') || {}; } catch (_) {}
  const level = v => Math.max(1, Math.min(10, Number(v) || 5));
  _moveSensitivity = 0.5 + level(saved.moveSens) * 0.1;
  _freeWanted = saved.flightMode !== 'straight';   // PILOTAGE : LIBRE (default) / TOUT DROIT
  _aimSensitivity  = level(saved.aimSens) / 5;
  // Phones / tablets: the aim joystick on the right (default) or the left.
  document.getElementById('aim-pad')?.classList.toggle('aim-pad-left', saved.aimPadSide === 'left');
}

// ── MANUAL AIM ──────────────────────────────────────────────────────────────
// While the player's weapons fire (after a correct answer), the shots go
// where the player aims: the mouse cursor on a computer, the aim joystick
// (#aim-pad) on a phone or tablet. A dotted line shows the direction.
// Homing weapons (F-22 PRECISION, the hangar homing upgrade) aim by
// themselves: no manual aim, no line, no joystick.
const AIM_MAX_ANGLE = 1.35;   // rad either side of straight ahead
const AIM_FOLLOW    = 0.2;    // share of the gap closed each frame (x sensitivity)
let _aimAngle  = 0;           // current aim, 0 = straight up, + = to the right
let _aimTarget = 0;           // where the cursor / joystick points
let _aimCursor = null;        // computer: mouse position in canvas pixels (only x is used)
let _aimPadTouch = null;      // touch id dragging the aim joystick

function manualAimEnabled() {
  if (_free) return false;   // free flight: the shots aim by themselves
  return !(activeAircraftAbility().homing || homingUpgradeOwned());
}

function aimVisible(now = performance.now()) {
  if (mysteryAimItem()) return !_cutsceneActive && !_correctionWaiting;
  return manualAimEnabled() && !_cutsceneActive && !_correctionWaiting
    && (_shootingWindowUntil > now || airdropWeaponActive(now));
}
// Mystery box blowtorch / laser: they fire all the time where the player
// aims (mouse / aim joystick), even with homing weapons.
function mysteryAimItem() {
  return _mysteryOn && (mysteryItemActive('torch') || mysteryItemActive('laser'));
}

// ── TUTORIAL OPENING (beginner practice, _guidedRun) ─────────────────────────
// 1) FLY, without a question or enemy plane: right, left, up, down, one at
//    a time. A card shows the key (computer: arrow / W A S D / Z Q S D) or the finger
//    slide (phone, tablet) and an arrow points from the plane. Each direction
//    stays until the player has done it.
// 2) The first question shows its answer: tapping it fires a missile.
// 3) Shot 1, EXAMPLE: slow motion, no enemy fires; the game aims at one
//    enemy plane by itself and shoots it down, while a ghost mouse / a ghost
//    finger on the round aim joystick does the move.
// 4) Shot 2, YOUR TURN: slow motion, no enemy fires; a plane on the left or
//    the right is marked, the ghost shows the move and the player shoots it
//    down. Then the tutorial goes on normally.
const INTRO_FLY_DIRS = ['right', 'left', 'up', 'down'];
const INTRO_FLY_BRAVO_MS = 900;   // "BRAVO!" before the next direction
const INTRO_FLY_HOLD_MS = 450;    // or: the direction held this long (the plane may be at the edge)
// Speed factor during the aim lessons. It goes into the eased _frameStep
// (frame()), so the game ends up at about 30 % speed.
const INTRO_SLOW = 0.55;
let _introFly = null;             // { el, sid, step, x, y, held, lastTs, doneAt }
let _introFlyDone = false;
let _aimLesson = null;            // { mode, el, ghost, start, done, hideAt, target, side, lastX, lastY, vx, vy, plane, planeSpeed }
let _aimLessonShots = 0;
let _introSlowBlend = 1;

function _ctlFr() { return getLang() === 'fr'; }

function _ctlHintEl(className, html) {
  const host = document.getElementById('aim-pad')?.parentElement;
  if (!host) return null;
  const el = document.createElement('div');
  el.className = `ctl-hint ${className}`;
  el.innerHTML = html;
  host.appendChild(el);
  return el;
}

// No enemy plane during the 10 s flying lesson.
function introNoEnemies() {
  return _guidedRun && !_introFlyDone;
}

// ---- 1) Flying in the 4 directions ----
const INTRO_FLY_COPY = {
  right: { fr: 'TOURNE À DROITE', en: 'TURN RIGHT', key: '▶', letter: 'D', dx: 1, dy: 0 },
  left:  { fr: 'TOURNE À GAUCHE', en: 'TURN LEFT',  key: '◀', letter: 'A', dx: -1, dy: 0 },
  up:    { fr: 'MONTE',           en: 'GO UP',      key: '▲', letter: 'W', dx: 0, dy: -1 },
  down:  { fr: 'DESCENDS',        en: 'GO DOWN',    key: '▼', letter: 'S', dx: 0, dy: 1 },
};

function startIntroFly() {
  if (_introFly) return;
  G.enemies = [];
  G.enemyMissiles = [];
  _introFly = { el: _ctlHintEl('ctl-move ctl-fly', ''), sid: _sessionId, step: -1, x: 0, y: 0, held: 0, lastTs: 0, doneAt: 0 };
  nextIntroFlyStep();
}

// All 4 directions done: the first question.
function finishIntroFly() {
  const sid = _introFly?.sid;
  _introFly?.el?.remove();
  _introFly = null;
  _introFlyDone = true;
  setTimeout(() => { if (_sessionId === sid) nextQuestion(); }, 0);
}

function nextIntroFlyStep() {
  const fly = _introFly;
  if (!fly?.el || fly.step >= INTRO_FLY_DIRS.length - 1) return;
  fly.step++;
  fly.x = G.player.x; fly.y = G.player.y;
  fly.held = 0; fly.lastTs = 0; fly.doneAt = 0;
  const dir = INTRO_FLY_DIRS[fly.step];
  const c = INTRO_FLY_COPY[dir];
  const fr = _ctlFr();
  const how = isTouchMobile()
    ? `<div class="ctl-drag ctl-drag-${dir}" aria-hidden="true"><span class="ctl-drag-arrow">${c.key}</span><span class="ctl-touch-dot"></span></div>
       <p>${fr ? `Glisse ton doigt vers ${{ right: 'la droite', left: 'la gauche', up: 'le haut', down: 'le bas' }[dir]}` : `Slide your finger ${dir}`}</p>`
    : `<div class="ctl-keyrow" aria-hidden="true"><span class="ctl-key ctl-key-big">${c.key}</span><span class="ctl-or">${fr ? 'ou' : 'or'}</span><span class="ctl-key ctl-key-big">${c.letter}</span></div>
       <p>${fr ? `Appuie sur la flèche ${c.key} ou sur ${c.letter}` : `Press the ${c.key} arrow or ${c.letter}`}</p>`;
  fly.el.classList.remove('ctl-done');
  fly.el.innerHTML = `<p><b>${fly.step + 1}/${INTRO_FLY_DIRS.length}</b> <strong class="ctl-title">${fr ? c.fr : c.en}</strong></p>${how}`;
}

// True while the player pushes the plane that way (keys or finger).
function introFlyPushing(c) {
  const keyX = (keys.ArrowRight || keys.d ? 1 : 0) - (keys.ArrowLeft || keys.a ? 1 : 0);
  const keyY = (keys.ArrowDown || keys.s ? 1 : 0) - (keys.ArrowUp || keys.w ? 1 : 0);
  const x = keyX || Math.sign(Math.round(_jsVelX * 10));
  const y = keyY || Math.sign(Math.round(_jsVelY * 10));
  return c.dx ? x === c.dx : y === c.dy;
}

function updateIntroFly(now) {
  const fly = _introFly;
  if (!fly) return;
  if (fly.doneAt) {
    if (now - fly.doneAt < INTRO_FLY_BRAVO_MS) return;
    if (fly.step >= INTRO_FLY_DIRS.length - 1) finishIntroFly();
    else nextIntroFlyStep();
    return;
  }
  const c = INTRO_FLY_COPY[INTRO_FLY_DIRS[fly.step]];
  if (fly.lastTs && introFlyPushing(c)) fly.held += Math.min(100, now - fly.lastTs);
  fly.lastTs = now;
  const along = (G.player.x - fly.x) * c.dx + (G.player.y - fly.y) * c.dy;
  if (along > getPlayerSize() * 0.6 || fly.held > INTRO_FLY_HOLD_MS) {
    fly.doneAt = now;
    fly.el.classList.add('ctl-done');
    fly.el.innerHTML = `<p><strong class="ctl-title">${_ctlFr() ? 'BRAVO!' : 'GREAT!'}</strong></p>`;
  }
}

// Big pulsing arrow from the plane, in the direction being taught.
function drawIntroFlyArrow(fromX, fromY) {
  const fly = _introFly;
  if (!fly || fly.doneAt || fly.step < 0) return;
  const c = INTRO_FLY_COPY[INTRO_FLY_DIRS[fly.step]];
  const unit = Math.max(1, canvas.width / (canvas.clientWidth || canvas.width));
  const pulse = (performance.now() % 900) / 900;
  const start = getPlayerSize() * 0.75;
  const len = (46 + pulse * 22) * unit;
  const x0 = fromX + c.dx * start, y0 = fromY + c.dy * start;
  const x1 = x0 + c.dx * len, y1 = y0 + c.dy * len;
  const head = 18 * unit;
  ctx.save();
  ctx.globalAlpha = 1 - pulse * 0.35;
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(122,58,0,.7)';
  ctx.lineWidth = 12 * unit;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  ctx.strokeStyle = '#FFD84D';
  ctx.lineWidth = 7 * unit;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  const px = -c.dy, py = c.dx;   // perpendicular
  ctx.fillStyle = '#FFD84D';
  ctx.strokeStyle = 'rgba(122,58,0,.8)';
  ctx.lineWidth = 3 * unit;
  ctx.beginPath();
  ctx.moveTo(x1 + c.dx * head, y1 + c.dy * head);
  ctx.lineTo(x1 + px * head * 0.8, y1 + py * head * 0.8);
  ctx.lineTo(x1 - px * head * 0.8, y1 - py * head * 0.8);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}

// ---- 2) First question: its answer is shown ----
let _introAnswerEl = null;
function markIntroAnswer(btns) {
  if (!_guidedRun || G.questionsAnswered !== 0 || !G.question || G.question.typed) return;
  const answer = G.question.answer;
  const shown = fmtNumber(answer);
  // Compare the choices themselves (in button order), not the button text:
  // a negative number is shown with a real minus sign (−), not "-".
  btns.querySelectorAll('.answer-btn').forEach((btn, i) => {
    const right = G.question.choices[i] === answer;
    btn.classList.add(right ? 'intro-answer' : 'intro-answer-off');
    if (!right) btn.disabled = true;
  });
  _introAnswerEl?.remove();
  const fr = _ctlFr();
  _introAnswerEl = _ctlHintEl('ctl-move ctl-answer',
    `<p><strong class="ctl-title">${fr ? 'TIRE UN MISSILE!' : 'FIRE A MISSILE!'}</strong></p>
     <p>${fr ? `La bonne réponse est <b>${shown}</b>. ${isTouchMobile() ? 'Touche-la' : 'Clique dessus'} pour tirer!`
             : `The right answer is <b>${shown}</b>. ${isTouchMobile() ? 'Tap it' : 'Click it'} to fire!`}</p>${_free
      ? `<p>${fr ? 'Ton missile vise tout seul l’ennemi devant toi. Pendant la question, le jeu ralentit.'
                 : 'Your missile aims by itself at the enemy in front of you. During the question, the game slows down.'}</p>` : ''}`);
}

// ---- 3) and 4) Aiming lessons on the first two shots ----
// No enemy fires during them. EXAMPLE: the game aims at one enemy plane
// itself and shoots it down. YOUR TURN: a plane on the left or the right is
// marked; the player aims at it and shoots it down.
function startAimLesson(now) {
  _introAnswerEl?.remove(); _introAnswerEl = null;
  if (!_guidedRun || !manualAimEnabled() || _aimLessonShots >= 2) return;
  _aimLessonShots++;
  clearAimLesson();
  G.enemyMissiles = [];
  const example = _aimLessonShots === 1;
  // The player's turn starts aiming straight ahead (not where the example
  // left the line); on a computer the mouse takes over as soon as it moves.
  if (!example) { _aimTarget = 0; _aimAngle = 0; _aimCursor = null; }
  const el = _ctlHintEl('ctl-aim', '');
  const ghost = _ctlHintEl(isTouchMobile() ? 'ctl-ghost-touch' : 'ctl-ghost-mouse',
    isTouchMobile() ? '<span class="ctl-touch-dot"></span>' : '<span class="ctl-mouse"><i></i></span>');
  _aimLesson = {
    mode: example ? 'example' : 'try', el, ghost, start: now, done: false, hideAt: 0,
    target: null, side: '', lastX: 0, lastY: 0, vx: 0, vy: 0, plane: null, planeSpeed: 0,
  };
  // A plane to shoot right away: the example takes one already on screen if
  // there is one; the player's turn always gets its own, on the left or right.
  if (example) pickAimLessonTarget();
  if (!_aimLesson.target) spawnAimLessonPlane(example ? 'anywhere' : (Math.random() < 0.5 ? 'left' : 'right'));
  renderAimLessonCard();
}

// An F-15 that appears in view at once and waits there (speed 0) until the
// lesson is over, so there is always something to shoot. EXAMPLE
// ('anywhere'): a random place in front, never straight ahead, so the aim
// visibly turns; YOUR TURN: on the left or the right.
function spawnAimLessonPlane(where) {
  const lesson = _aimLesson;
  if (!lesson) return;
  const e = spawnEnemy(canvas.width, 'basic');
  const playerX = G.player.x / canvas.width;
  let x = where === 'left' ? 0.22 : 0.78;
  if (where === 'anywhere') {
    for (let i = 0; i < 20; i++) {
      x = 0.15 + Math.random() * 0.7;
      if (Math.abs(x - playerX) >= 0.12) break;
    }
  }
  const lowY = Math.min(canvas.height * 0.42, G.player.y - getPlayerSize() * 2.5);   // under the card
  const highY = Math.min(lowY, canvas.height * 0.3);
  e.x = canvas.width * x;
  e.y = where === 'anywhere' ? highY + Math.random() * (lowY - highY) : lowY;
  lesson.planeSpeed = e.speed;
  e.speed = 0;
  G.enemies.push(e);
  lesson.plane = e;
  lesson.target = e;
  lesson.side = where === 'anywhere' ? (x < playerX ? 'left' : 'right') : where;
  lesson.lastX = e.x; lesson.lastY = e.y;
  lesson.vx = 0; lesson.vy = 0;
}

// Lesson over: its waiting plane (if still up) flies on like the others.
function releaseAimLessonPlane(lesson) {
  if (lesson?.plane?.active && lesson.plane.speed === 0) lesson.plane.speed = lesson.planeSpeed;
}

// No enemy fires from the first lesson shot until the player's turn is over
// (between the two lessons too).
function aimLessonHoldsFire() {
  return !!_ctl || !!_aimLesson || (_guidedRun && _aimLessonShots === 1);
}

function aimLessonTargetValid(e) {
  return !!e && e.active && !e.turncoat && e.type !== 'boss'
    && e.y > canvas.height * 0.06 && e.y < G.player.y - getPlayerSize()
    && e.x > 0 && e.x < canvas.width;
}

// EXAMPLE: any plane on screen (not always the one straight ahead). YOUR
// TURN: the plane the most to one side, so the player has to turn the
// missiles to reach it.
function pickAimLessonTarget() {
  const lesson = _aimLesson;
  if (!lesson) return;
  const angleTo = e => Math.atan2(e.x - G.player.x, G.player.y - e.y);
  const ready = G.enemies.filter(aimLessonTargetValid);
  if (!ready.length) { lesson.target = null; lesson.side = ''; return; }
  if (lesson.mode === 'example') ready.sort(() => Math.random() - 0.5);
  else ready.sort((a, b) => Math.abs(angleTo(b)) - Math.abs(angleTo(a)));
  lesson.target = ready[0];
  lesson.side = angleTo(ready[0]) < 0 ? 'left' : 'right';
  lesson.lastX = ready[0].x; lesson.lastY = ready[0].y;
  lesson.vx = 0; lesson.vy = 0;
}

function renderAimLessonCard() {
  const lesson = _aimLesson;
  if (!lesson?.el || lesson.done) return;
  const fr = _ctlFr();
  const touch = isTouchMobile();
  const padLeft = document.getElementById('aim-pad')?.classList.contains('aim-pad-left');
  const padWhere = fr ? `en bas à ${padLeft ? 'gauche' : 'droite'}` : `bottom ${padLeft ? 'left' : 'right'}`;
  const sideFr = lesson.side === 'left' ? 'gauche' : 'droite';
  let title, text;
  if (lesson.mode === 'example') {
    title = fr ? 'EXEMPLE' : 'EXAMPLE';
    text = touch
      ? (fr ? `Regarde: je glisse le curseur rond (${padWhere}) vers l’avion marqué, et mes missiles le touchent!`
            : `Watch: I slide the round joystick (${padWhere}) toward the marked plane, and my missiles hit it!`)
      : (fr ? 'Regarde: je bouge la souris vers l’avion marqué, et mes missiles le touchent!'
            : 'Watch: I move the mouse toward the marked plane, and my missiles hit it!');
  } else {
    title = fr ? 'À TOI!' : 'YOUR TURN!';
    text = !lesson.target
      ? (fr ? 'Attends le prochain avion...' : 'Wait for the next plane...')
      : touch
        ? (fr ? `Vise l’avion de ${sideFr}: glisse le curseur rond (${padWhere}) vers la ${sideFr}.`
              : `Aim at the plane on the ${lesson.side}: slide the round joystick (${padWhere}) to the ${lesson.side}.`)
        : (fr ? `Vise l’avion de ${sideFr}: bouge la souris vers la ${sideFr}.`
              : `Aim at the plane on the ${lesson.side}: move the mouse to the ${lesson.side}.`);
  }
  lesson.el.innerHTML = `<p><strong class="ctl-title">${title}</strong></p><p>${text}</p>`;
}

function finishAimLesson(text) {
  const lesson = _aimLesson;
  if (!lesson || lesson.done) return;
  lesson.done = true;
  releaseAimLessonPlane(lesson);
  if (lesson.mode === 'example') _aimTarget = 0;   // the player's turn starts from the middle
  lesson.ghost?.remove(); lesson.ghost = null;
  if (lesson.el) {
    lesson.el.classList.add('ctl-done');
    lesson.el.innerHTML = `<p><strong class="ctl-title">${text}</strong></p>`;
  }
  lesson.hideAt = performance.now() + 1600;
}

// A player missile shot down this plane (onMissileHit).
function aimLessonTargetDown(enemy) {
  const lesson = _aimLesson;
  if (!lesson || lesson.done || enemy !== lesson.target) return;
  const fr = _ctlFr();
  finishAimLesson(lesson.mode === 'example'
    ? (fr ? 'TOUCHÉ! À TOI AU PROCHAIN TIR!' : 'HIT! YOUR TURN ON THE NEXT SHOT!')
    : (fr ? 'BRAVO, TOUCHÉ!' : 'GREAT, A HIT!'));
}

// Angle from the plane to where the target will be when a missile gets there.
function aimLessonAngle(e, lesson) {
  const dx = e.x - G.player.x, dy = e.y - G.player.y;
  const lead = Math.hypot(dx, dy) / 9;   // frames for a missile to get there (about)
  return aimAngleTo(dx + lesson.vx * lead, dy + lesson.vy * lead);
}

// The example's own aim, at its target (null when the player aims).
function aimLessonTarget(now) {
  const lesson = _aimLesson;
  if (!lesson || lesson.mode !== 'example' || lesson.done || !(_shootingWindowUntil > now)) return null;
  return lesson.target ? aimLessonAngle(lesson.target, lesson) : 0;
}

// The next question waits until the lesson's plane is shot down (or this long).
const AIM_LESSON_MAX_MS = { example: 14000, try: 25000 };
function aimLessonHolds(now = performance.now()) {
  const lesson = _aimLesson;
  return !!lesson && !lesson.done && now - lesson.start < AIM_LESSON_MAX_MS[lesson.mode];
}

// Marker on the lesson's plane: a pulsing red ring (+ "VISE!" on your turn).
function drawAimLessonTarget() {
  const lesson = _aimLesson;
  const e = lesson?.target;
  if (!e || lesson.done || !e.active) return;
  const unit = Math.max(1, canvas.width / (canvas.clientWidth || canvas.width));
  const pulse = (performance.now() % 800) / 800;
  const r = getEnemyDrawSize(e) * 0.62 + pulse * 6 * unit;
  ctx.save();
  ctx.lineWidth = 4 * unit;
  ctx.strokeStyle = `rgba(255,59,48,${0.95 - pulse * 0.4})`;
  ctx.beginPath(); ctx.arc(e.x, e.y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 3 * unit;
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(e.x + Math.cos(a) * (r - 8 * unit), e.y + Math.sin(a) * (r - 8 * unit));
    ctx.lineTo(e.x + Math.cos(a) * (r + 8 * unit), e.y + Math.sin(a) * (r + 8 * unit));
    ctx.stroke();
  }
  if (lesson.mode === 'try') {
    ctx.font = `${14 * unit}px 'Pixelify Sans', monospace`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 4 * unit;
    ctx.strokeStyle = '#5b0f0b';
    ctx.fillStyle = '#ffffff';
    const label = _ctlFr() ? 'VISE!' : 'AIM!';
    ctx.strokeText(label, e.x, e.y - r - 8 * unit);
    ctx.fillText(label, e.x, e.y - r - 8 * unit);
  }
  ctx.restore();
}

// Game speed during the lessons (eased, so the slow motion fades in and out).
function introSlowScale(frameMs) {
  const target = _aimLesson && !_aimLesson.done ? INTRO_SLOW : 1;
  _introSlowBlend += (target - _introSlowBlend) * (1 - Math.exp(-frameMs / 220));
  return _introSlowBlend;
}

function clearAimLesson() {
  releaseAimLessonPlane(_aimLesson);
  _aimLesson?.el?.remove(); _aimLesson?.ghost?.remove();
  if (_aimLesson && isTouchMobile() && _aimPadTouch == null) {
    const knob = document.querySelector('#aim-pad .aim-pad-knob');
    if (knob) knob.style.transform = '';
  }
  _aimLesson = null;
}

function clearControlHints() {
  clearCtlTutorial();
  _introFly?.el?.remove(); _introFly = null;
  _introAnswerEl?.remove(); _introAnswerEl = null;
  clearAimLesson();
  _introSlowBlend = 1;
}


// ── CONTROL TUTORIAL (beginner practice, _guidedRun) ─────────────────────────
// Replaces the 4 directions and the self-aiming EXAMPLE: it teaches to play
// with both hands (phone: left thumb moves, right thumb on the orange aim
// cursor; computer: keys move, the mouse aims) in 3 steps that one hand
// cannot finish:
//   0) a card "Joue avec tes 2 pouces !" (phone) / the two hands' controls
//      (computer), a few seconds or C'EST PARTI;
//   1) BOUGE: fly the plane into a glowing zone;
//   2) VISE: the game fires by itself, aim at a still plane with the cursor;
//   3) LES DEUX: aim at a plane while dodging harmless missiles; it only
//      counts if the plane moved and aimed at the same time for 1 s.
// "Bien joué !" after each step; stuck 6 s: the thumbs come back. PASSER skips.
// Then the first question (its answer shown) and the run goes on as before.
const CTL_HELP_MS = 6000;
const CTL_BRAVO_MS = 1000;
const CTL_BOTH_MS = 1000;
let _ctl = null;
let _lastAimInputAt = 0;

function ctlMoveInput() {
  return !!(keys.ArrowRight || keys.ArrowLeft || keys.ArrowUp || keys.ArrowDown || keys.d || keys.a || keys.w || keys.s)
    || Math.abs(_jsVelX) > 0.05 || Math.abs(_jsVelY) > 0.05;
}
function ctlAimInput(now = performance.now()) {
  return _aimPadTouch != null || now - _lastAimInputAt < 350;
}
function ctlPadLeft() {
  return !!document.getElementById('aim-pad')?.classList.contains('aim-pad-left');
}

// The two thumbs on a phone held in both hands (left: BOUGER, right on the
// orange cursor: VISER; swapped when the cursor is on the left), or the two
// hands' controls on a computer.
function ctlThumbsHtml(mini = false) {
  if (_free) return freeThumbsHtml(mini);
  const fr = _ctlFr();
  const kid = gentleFx();
  if (!isTouchMobile()) {
    return `<div class="ctl-desk${mini ? ' is-mini' : ''}" aria-hidden="true">
      <div class="ctl-desk-hand"><small>${fr ? 'MAIN GAUCHE' : 'LEFT HAND'}</small>
        <div class="ctl-desk-keys"><span class="ctl-key">▲</span><span class="ctl-key">◀</span><span class="ctl-key">▼</span><span class="ctl-key">▶</span></div>
        <em>${fr ? 'ou W A S D / Z Q S D' : 'or W A S D / Z Q S D'}</em><b class="ctl-tag ctl-tag-move">${fr ? 'BOUGER' : 'MOVE'}</b></div>
      <div class="ctl-desk-hand"><small>${fr ? 'MAIN DROITE' : 'RIGHT HAND'}</small>
        <span class="ctl-desk-mouse"><i></i></span>
        <em>${kid ? '&nbsp;' : (fr ? 'sans cliquer' : 'no click')}</em><b class="ctl-tag ctl-tag-aim">${fr ? 'VISER' : 'AIM'}</b></div>
    </div>`;
  }
  // A real JexonGo screen in the phone (ocean, the player's plane, an enemy,
  // the orange cursor) held by two pixel-art hands in the pilot's orange
  // sleeves: the left thumb slides the plane, the right thumb pushes the
  // cursor and the aiming line follows. Mirrored when the cursor is on the left.
  const swap = ctlPadLeft();
  const plane = aircraftArt(G.activeAircraft || 't6');
  return `<div class="ctl-phone2${mini ? ' is-mini' : ''}${swap ? ' is-swapped' : ''}" aria-hidden="true">
    <div class="ctl-ph-body">
      <div class="ctl-ph-screen">
        <span class="ctl-ph-enemy"></span>
        <span class="ctl-ph-player"><span class="ctl-ph-line"></span><img src="${plane}" alt=""></span>
        <span class="ctl-ph-pad"><i></i></span>
      </div>
    </div>
    <span class="ctl-ph-hand ctl-ph-hand-move">${CTL_HAND_SVG}</span>
    <span class="ctl-ph-hand ctl-ph-hand-aim">${CTL_HAND_SVG}</span>
    <b class="ctl-tag ctl-tag-move">${fr ? '◀ BOUGER ▶' : '◀ MOVE ▶'}</b><b class="ctl-tag ctl-tag-aim">${fr ? 'VISER' : 'AIM'}</b>
  </div>`;
}

// Pixel-art left hand (the right one is the same, mirrored), thumb up:
// o outline, h light, s skin, d shade, n nail, w cuff, c / C orange sleeve.
const CTL_HAND = [
  '......ooo.....',
  '.....ohnno....',
  '.....ohnno....',
  '.....ohsso....',
  '....ohssdo....',
  '....ohssdo....',
  '...ohssdo.....',
  '...ohssdo.....',
  '..ohsssdoooo..',
  '.ohssssssssdo.',
  'ohsssssssssdo.',
  'ohssssssssddo.',
  'ohsssssssssdo.',
  'ohssssssssddo.',
  '.ossssssssddo.',
  '.oossssssddoo.',
  '..owwwwwwwwo..',
  '..occcccccCo..',
  '..occcccccCo..',
  '..occcccccCo..',
];
const CTL_HAND_COLORS = { o: '#3a1d00', h: '#ffd9b0', s: '#f2bf8c', d: '#d4925e', n: '#ffe9da', w: '#fff3cf', c: '#F5931E', C: '#E67612' };
const CTL_HAND_SVG = (() => {
  let rects = '';
  CTL_HAND.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      let n = 1;
      while (row[x + n] === ch) n++;
      if (CTL_HAND_COLORS[ch]) rects += `<rect x="${x}" y="${y}" width="${n}" height="1" fill="${CTL_HAND_COLORS[ch]}"/>`;
      x += n;
    }
  });
  return `<svg viewBox="0 0 ${CTL_HAND[0].length} ${CTL_HAND.length}" shape-rendering="crispEdges">${rects}</svg>`;
})();

function ctlStepText(phase) {
  if (_free) return freeStepText(phase);
  const fr = _ctlFr();
  const kid = gentleFx();
  const touch = isTouchMobile();
  if (phase === 'move') {
    return kid ? { t: fr ? 'BOUGE !' : 'MOVE!', p: fr ? 'Va dans le cercle.' : 'Go to the circle.' }
      : { t: fr ? '1/3 · BOUGE' : '1/3 · MOVE', p: touch ? (fr ? 'Pouce gauche : glisse pour amener l’avion dans le cercle.' : 'Left thumb: slide to fly the plane into the circle.')
        : (fr ? 'Flèches, W A S D ou Z Q S D : amène l’avion dans le cercle.' : 'Arrows, W A S D or Z Q S D: fly the plane into the circle.') };
  }
  if (phase === 'aim') {
    return kid ? { t: fr ? 'VISE !' : 'AIM!', p: touch ? (fr ? 'Pousse VISER vers l’avion.' : 'Push AIM toward the plane.') : (fr ? 'La souris vers l’avion.' : 'Mouse toward the plane.') }
      : { t: fr ? '2/3 · VISE' : '2/3 · AIM', p: touch ? (fr ? 'Pouce droit : pousse le curseur VISER vers l’avion rouge.' : 'Right thumb: push the AIM cursor toward the red plane.')
        : (fr ? 'Souris : bouge-la vers l’avion rouge (sans cliquer).' : 'Mouse: move it toward the red plane (no click).') };
  }
  return kid ? { t: fr ? 'LES DEUX !' : 'BOTH!', p: fr ? 'Bouge ET vise.' : 'Move AND aim.' }
    : { t: fr ? '3/3 · LES DEUX' : '3/3 · BOTH', p: touch ? (fr ? 'Évite les missiles avec le pouce gauche ET vise avec le pouce droit.' : 'Dodge the missiles with your left thumb AND aim with your right thumb.')
      : (fr ? 'Évite les missiles avec le clavier ET vise avec la souris.' : 'Dodge the missiles with the keys AND aim with the mouse.') };
}

function ctlSkipButton() {
  return `<button class="ctl-skip" type="button" data-ctl-skip>${_ctlFr() ? 'PASSER' : 'SKIP'}</button>`;
}

function startCtlTutorial() {
  if (_ctl) return;
  G.enemies = [];
  G.enemyMissiles = [];
  const fr = _ctlFr();
  const card = _ctlHintEl('ctl-move ctl-thumbs-card', '');
  _ctl = { sid: _sessionId, phase: 'thumbs', el: card, help: null, helpUntil: 0, start: performance.now(),
    stepStart: 0, lastProgressAt: 0, bravoUntil: 0, next: '', zone: null, target: null, obstacles: [],
    nextObstacleAt: 0, bothMs: 0, lastTs: 0, flash: '' };
  const title = _free ? (fr ? 'TON AVION AVANCE TOUT SEUL !' : 'YOUR PLANE FLIES BY ITSELF!')
    : isTouchMobile() ? (fr ? 'JOUE AVEC TES 2 POUCES !' : 'PLAY WITH BOTH THUMBS!')
    : (fr ? 'JOUE AVEC TES 2 MAINS !' : 'PLAY WITH BOTH HANDS!');
  const sub = _free ? `<p>${fr ? 'Toi, tu le fais tourner.' : 'You steer it.'}</p>` : '';
  card.innerHTML = `<p><strong class="ctl-title">${title}</strong></p>${sub}${ctlThumbsHtml()}
    <div class="ctl-row"><button class="ctl-go" type="button" data-ctl-go>${fr ? 'C’EST PARTI !' : 'LET’S GO!'}</button>${ctlSkipButton()}</div>`;
  ctlBindButtons(card);
  if (_free) return;
  const pad = document.getElementById('aim-pad');
  if (pad) { pad.dataset.label = fr ? 'VISER' : 'AIM'; pad.classList.add('ctl-viser'); }
}

function ctlBindButtons(el) {
  el.querySelector('[data-ctl-go]')?.addEventListener('click', e => { e.stopPropagation(); if (_ctl?.phase === 'thumbs') ctlBeginStep(_free ? 'left' : 'move'); });
  el.querySelector('[data-ctl-skip]')?.addEventListener('click', e => { e.stopPropagation(); finishCtlTutorial(); });
  el.querySelectorAll('button').forEach(b => {
    b.addEventListener('touchstart', e => e.stopPropagation(), { passive: true });
    b.addEventListener('pointerdown', e => e.stopPropagation());
  });
}

function ctlRenderCard() {
  const c = _ctl;
  if (!c?.el) return;
  const s = ctlStepText(c.phase);
  c.el.classList.remove('ctl-done', 'ctl-thumbs-card');
  c.el.innerHTML = `<p><strong class="ctl-title">${s.t}</strong></p><p>${s.p}</p>${c.flash ? `<p class="ctl-flash">${c.flash}</p>` : ''}<div class="ctl-row">${ctlSkipButton()}</div>`;
  ctlBindButtons(c.el);
}

function ctlBeginStep(phase) {
  const c = _ctl;
  if (!c) return;
  const now = performance.now();
  c.phase = phase; c.stepStart = now; c.lastProgressAt = now; c.flash = ''; c.bothMs = 0;
  ctlRemoveTarget();
  c.obstacles = [];
  c.zone = null;
  _shootingWindowUntil = 0;
  if (_free) {
    c.turned = 0; c.lastH = freeHeading();
    if (phase === 'ring') {
      // Behind the plane, on one side: the player has to turn around.
      const a = freeHeading() + (Math.random() < 0.5 ? -1 : 1) * 2.2;
      const d = Math.min(canvas.width, canvas.height) * 0.42;
      c.zone = { x: G.player.x + Math.sin(a) * d, y: G.player.y - Math.cos(a) * d, r: getPlayerSize() * 0.95 };
    }
  } else if (phase === 'move') {
    const left = G.player.x > canvas.width / 2;
    c.zone = { x: canvas.width * (left ? 0.24 : 0.76), y: G.player.y, r: getPlayerSize() * 0.75 };
  } else if (phase === 'aim' || phase === 'both') {
    ctlSpawnTarget(G.player.x > canvas.width / 2 ? 'left' : 'right');
    c.nextObstacleAt = now + 900;
  }
  ctlRenderCard();
}

// A still enemy plane to shoot (speed 0), high on one side.
function ctlSpawnTarget(side) {
  const c = _ctl;
  if (!c) return;
  const e = spawnEnemy(canvas.width, 'basic');
  e.x = canvas.width * (side === 'left' ? 0.24 : 0.76);
  e.y = Math.min(canvas.height * 0.48, G.player.y - getPlayerSize() * 2.6);   // under the step card
  e.speed = 0;
  e.ctlTarget = true;
  G.enemies.push(e);
  c.target = e;
}
function ctlRemoveTarget() {
  const c = _ctl;
  if (c?.target) { c.target.active = false; c.target = null; }
}

// A player missile shot a plane down (onMissileHit).
function ctlTargetDown(enemy) {
  const c = _ctl;
  if (!c || enemy !== c.target || c.bravoUntil) return;
  c.target = null;
  if (c.phase === 'aim') { ctlBravo('both'); return; }
  if (c.phase === 'both') {
    if (c.bothMs >= CTL_BOTH_MS) { ctlBravo('done'); return; }
    // Hit with one hand only: again, both at once.
    c.flash = _ctlFr() ? 'Bouge ET vise en même temps !' : 'Move AND aim at the same time!';
    ctlRenderCard();
    ctlSpawnTarget(G.player.x > canvas.width / 2 ? 'left' : 'right');
  }
}

function ctlBravo(next) {
  const c = _ctl;
  if (!c) return;
  c.bravoUntil = performance.now() + CTL_BRAVO_MS;
  c.next = next;
  c.obstacles = [];
  c.zone = null;
  _shootingWindowUntil = 0;
  SFX.streak?.();
  c.el.classList.add('ctl-done');
  c.el.innerHTML = `<p><strong class="ctl-title ctl-bravo">${_ctlFr() ? 'BIEN JOUÉ !' : 'WELL DONE!'}</strong></p>`;
  ctlHideHelp();
}

function ctlShowHelp(now) {
  const c = _ctl;
  if (!c || c.help) return;
  c.help = _ctlHintEl('ctl-help', ctlThumbsHtml(true));
  c.helpUntil = now + 3500;
}
function ctlHideHelp() {
  _ctl?.help?.remove();
  if (_ctl) { _ctl.help = null; _ctl.helpUntil = 0; }
}

function finishCtlTutorial() {
  const c = _ctl;
  if (!c) return;
  const sid = c.sid;
  ctlRemoveTarget();
  c.el?.remove();
  c.help?.remove();
  _ctl = null;
  _shootingWindowUntil = 0;
  document.getElementById('aim-pad')?.classList.remove('ctl-viser');
  _introFlyDone = true;
  _aimLessonShots = 2;   // the old aiming lessons are not needed any more
  setTimeout(() => { if (_sessionId === sid) nextQuestion(); }, 0);
}

function clearCtlTutorial() {
  if (!_ctl) return;
  ctlRemoveTarget();
  _ctl.el?.remove();
  _ctl.help?.remove();
  _ctl = null;
  document.getElementById('aim-pad')?.classList.remove('ctl-viser');
}

function updateCtlTutorial(now) {
  const c = _ctl;
  if (!c) return;
  const ms = c.lastTs ? Math.min(100, now - c.lastTs) : 16;
  c.lastTs = now;
  if (c.help && now > c.helpUntil) ctlHideHelp();
  if (c.phase === 'thumbs') {
    if (now - c.start > 6000) ctlBeginStep(_free ? 'left' : 'move');
    return;
  }
  if (c.bravoUntil) {
    if (now < c.bravoUntil) return;
    c.bravoUntil = 0;
    if (c.next === 'done') { finishCtlTutorial(); return; }
    ctlBeginStep(c.next);
    return;
  }
  if (_free) { updateFreeLesson(c, now); return; }
  const move = ctlMoveInput();
  const aim = ctlAimInput(now);
  if (c.phase === 'move') {
    if (move) c.lastProgressAt = now;
    if (Math.hypot(G.player.x - c.zone.x, G.player.y - c.zone.y) < c.zone.r) { ctlBravo('aim'); return; }
  } else {
    // The game fires by itself during the aiming steps.
    _shootingWindowUntil = now + 1500;
    if (!c.target || !c.target.active) ctlSpawnTarget(G.player.x > canvas.width / 2 ? 'left' : 'right');
    if (c.phase === 'aim' && aim) c.lastProgressAt = now;
    if (c.phase === 'both') {
      if (move && aim) { c.bothMs += ms; c.lastProgressAt = now; }
      // Harmless missiles fall at the plane: dodge them.
      if (now >= c.nextObstacleAt) {
        c.nextObstacleAt = now + 1300;
        // The game's real enemy missile (animated sprite), pointing down.
        c.obstacles.push({ x: G.player.x, y: -30, vx: 0, vy: 1, boltFrame: 0 });
      }
      const speed = canvas.height / 2300;   // about 2.3 s to fall
      const hitR = getPlayerSize() * 0.38;
      for (const o of c.obstacles) {
        o.y += speed * ms;
        o.boltFrame = ((o.boltFrame || 0) + 0.38 * ms / 16.7) % 12;
        if (!o.hit && Math.abs(o.x - G.player.x) < hitR && Math.abs(o.y - G.player.y) < hitR) {
          o.hit = true;
          shakeFrames = 8;
          c.bothMs = 0;
          c.flash = _ctlFr() ? 'Touché ! Évite les missiles en bougeant.' : 'Hit! Dodge the missiles by moving.';
          ctlRenderCard();
        }
      }
      c.obstacles = c.obstacles.filter(o => !o.hit && o.y < canvas.height + 30);
    }
  }
  if (now - c.lastProgressAt > CTL_HELP_MS) { ctlShowHelp(now); c.lastProgressAt = now; }
}

// The zone to reach (with an arrow from the plane), the target's ring, the
// falling missiles.
function drawCtlTutorial(fromX, fromY) {
  const c = _ctl;
  if (!c || c.bravoUntil) return;
  const unit = Math.max(1, canvas.width / (canvas.clientWidth || canvas.width));
  const pulse = (performance.now() % 900) / 900;
  if (_free) { drawFreeLesson(c, fromX, fromY, unit, pulse); return; }
  ctx.save();
  if (c.zone) {
    const z = c.zone;
    ctx.lineWidth = 5 * unit;
    ctx.strokeStyle = `rgba(30,200,255,${0.95 - pulse * 0.45})`;
    ctx.fillStyle = 'rgba(30,200,255,.18)';
    ctx.beginPath(); ctx.arc(z.x, z.y, z.r * (1 + pulse * 0.08), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Arrow from the plane toward the zone.
    const dx = Math.sign(z.x - fromX) || 1;
    const x0 = fromX + dx * getPlayerSize() * 0.7, x1 = x0 + dx * (40 + pulse * 18) * unit;
    ctx.strokeStyle = '#1EC8FF'; ctx.lineWidth = 7 * unit; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x0, fromY); ctx.lineTo(x1, fromY); ctx.stroke();
    ctx.fillStyle = '#1EC8FF';
    ctx.beginPath(); ctx.moveTo(x1 + dx * 16 * unit, fromY); ctx.lineTo(x1, fromY - 12 * unit); ctx.lineTo(x1, fromY + 12 * unit); ctx.closePath(); ctx.fill();
  }
  const e = c.target;
  if (e?.active) {
    const r = getEnemyDrawSize(e) * 0.62 + pulse * 6 * unit;
    ctx.lineWidth = 4 * unit;
    ctx.strokeStyle = `rgba(255,59,48,${0.95 - pulse * 0.4})`;
    ctx.beginPath(); ctx.arc(e.x, e.y, r, 0, Math.PI * 2); ctx.stroke();
  }
  // Falling missiles: the real enemy missiles of the game (game/missiles.js).
  if (c.obstacles.length) drawMissiles(ctx, c.obstacles, true);
  ctx.restore();
}

// ── FREE-FLIGHT LESSONS (beginner practice in free flight) ──────────────────
// The plane flies forward by itself; the player only steers. After the card
// "TON AVION AVANCE TOUT SEUL !" (C'EST PARTI / PASSER):
//   1) TOURNE À GAUCHE: hold left until the plane has turned a quarter turn;
//   2) TOURNE À DROITE: the same to the right;
//   3) PASSE DANS LE CERCLE: a circle behind the plane, fly through it.
// Then the first question (its answer shown): the missile aims by itself.
const FREE_LESSON_TURN = Math.PI / 2;

// A thumb sliding on the screen (phone, tablet: the stick) or the keys
// (computer).
function freeThumbsHtml(mini = false) {
  const fr = _ctlFr();
  if (!isTouchMobile()) {
    return `<div class="ctl-desk ctl-desk-free${mini ? ' is-mini' : ''}" aria-hidden="true">
      <div class="ctl-desk-hand">
        <div class="ctl-free-keys"><span class="ctl-key">◀</span><span class="ctl-key">▶</span></div>
        <em>${fr ? 'ou A / D (Q / D sur clavier français)' : 'or A / D'}</em>
        <b class="ctl-tag ctl-tag-move">${fr ? 'TOURNER' : 'TURN'}</b></div>
    </div>`;
  }
  const plane = aircraftArt(G.activeAircraft || 't6');
  return `<div class="ctl-phone2 ctl-phone-free${mini ? ' is-mini' : ''}" aria-hidden="true">
    <div class="ctl-ph-body">
      <div class="ctl-ph-screen">
        <span class="ctl-ph-player"><img src="${plane}" alt=""></span>
        <span class="ctl-ph-stick"><i></i></span>
      </div>
    </div>
    <span class="ctl-ph-hand ctl-ph-hand-move">${CTL_HAND_SVG}</span>
    <b class="ctl-tag ctl-tag-move ctl-tag-stick">${fr ? '◀ GLISSE TON DOIGT ▶' : '◀ SLIDE YOUR FINGER ▶'}</b>
  </div>`;
}

function freeStepText(phase) {
  const fr = _ctlFr();
  const kid = gentleFx();
  const touch = isTouchMobile();
  if (phase === 'left' || phase === 'right') {
    const left = phase === 'left';
    const n = left ? '1/3' : '2/3';
    const t = fr ? `TOURNE À ${left ? 'GAUCHE' : 'DROITE'}` : `TURN ${left ? 'LEFT' : 'RIGHT'}`;
    const p = touch
      ? (fr ? `Pose ton doigt sur l’écran et glisse-le vers la ${left ? 'gauche ◀' : 'droite ▶'}. Garde-le là.`
            : `Put your finger on the screen and slide it to the ${left ? 'left ◀' : 'right ▶'}. Keep it there.`)
      : (fr ? `Garde la flèche ${left ? '◀ ou A' : '▶ ou D'} enfoncée.` : `Hold the ${left ? '◀ arrow or A' : '▶ arrow or D'}.`);
    return { t: kid ? `${t} !` : `${n} · ${t}`, p };
  }
  return kid ? { t: fr ? 'VA DANS LE CERCLE !' : 'FLY INTO THE CIRCLE!', p: touch ? (fr ? 'Glisse ton doigt vers la flèche.' : 'Slide your finger toward the arrow.') : (fr ? 'Tourne vers la flèche.' : 'Turn toward the arrow.') }
    : { t: fr ? '3/3 · PASSE DANS LE CERCLE' : '3/3 · FLY THROUGH THE CIRCLE',
      p: touch
        ? (fr ? 'Glisse ton doigt vers la flèche bleue et passe dans le cercle.' : 'Slide your finger toward the blue arrow and fly through the circle.')
        : (fr ? 'Tourne vers la flèche bleue et passe dans le cercle.' : 'Turn toward the blue arrow and fly through the circle.') };
}

function updateFreeLesson(c, now) {
  const input = freeInput();
  if (c.phase === 'left' || c.phase === 'right') {
    const want = c.phase === 'left' ? -1 : 1;
    const h = freeHeading();
    const d = angDiff(h, c.lastH ?? h) * want;
    c.lastH = h;
    if (d > 0) c.turned += d;
    if (input === want) c.lastProgressAt = now;
    if (c.turned >= FREE_LESSON_TURN) ctlBravo(c.phase === 'left' ? 'right' : 'ring');
  } else if (c.phase === 'ring' && c.zone) {
    if (input) c.lastProgressAt = now;
    if (Math.hypot(G.player.x - c.zone.x, G.player.y - c.zone.y) < c.zone.r + getPlayerSize() * 0.3) { ctlBravo('done'); return; }
    // Gone too far (missed it badly): a new circle.
    if (Math.hypot(G.player.x - c.zone.x, G.player.y - c.zone.y) > Math.max(canvas.width, canvas.height) * 1.6) ctlBeginStep('ring');
  }
  if (now - c.lastProgressAt > CTL_HELP_MS) { ctlShowHelp(now); c.lastProgressAt = now; }
}

// A curved arrow beside the plane showing the turn, or the circle and an
// arrow from the plane toward it.
function drawFreeLesson(c, fromX, fromY, unit, pulse) {
  ctx.save();
  ctx.lineCap = 'round';
  if (c.phase === 'left' || c.phase === 'right') {
    const want = c.phase === 'left' ? -1 : 1;
    const h = freeHeading();
    const r = getPlayerSize() * 1.05;
    const a0 = h - Math.PI / 2;               // canvas angle of the nose
    const a1 = a0 + want * (0.9 + pulse * 0.35);
    ctx.lineWidth = 10 * unit; ctx.strokeStyle = 'rgba(122,58,0,.6)';
    ctx.beginPath(); ctx.arc(fromX, fromY, r, a0, a1, want < 0); ctx.stroke();
    ctx.lineWidth = 6 * unit; ctx.strokeStyle = '#FFD84D';
    ctx.beginPath(); ctx.arc(fromX, fromY, r, a0, a1, want < 0); ctx.stroke();
    const hx = fromX + Math.cos(a1) * r, hy = fromY + Math.sin(a1) * r;
    const tx = -Math.sin(a1) * want, ty = Math.cos(a1) * want;   // along the turn
    const nx = Math.cos(a1), ny = Math.sin(a1);
    const s = 14 * unit;
    ctx.fillStyle = '#FFD84D'; ctx.strokeStyle = 'rgba(122,58,0,.8)'; ctx.lineWidth = 3 * unit;
    ctx.beginPath();
    ctx.moveTo(hx + tx * s * 1.3, hy + ty * s * 1.3);
    ctx.lineTo(hx + nx * s * 0.85, hy + ny * s * 0.85);
    ctx.lineTo(hx - nx * s * 0.85, hy - ny * s * 0.85);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (c.zone) {
    const z = c.zone;
    ctx.lineWidth = 5 * unit;
    ctx.strokeStyle = `rgba(30,200,255,${0.95 - pulse * 0.45})`;
    ctx.fillStyle = 'rgba(30,200,255,.18)';
    ctx.beginPath(); ctx.arc(z.x, z.y, z.r * (1 + pulse * 0.08), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    const dx = z.x - fromX, dy = z.y - fromY, len = Math.hypot(dx, dy) || 1;
    if (len > getPlayerSize() * 1.6) {
      const ux = dx / len, uy = dy / len;
      const x0 = fromX + ux * getPlayerSize() * 0.8, y0 = fromY + uy * getPlayerSize() * 0.8;
      const l = (34 + pulse * 16) * unit;
      const x1 = x0 + ux * l, y1 = y0 + uy * l;
      ctx.strokeStyle = '#1EC8FF'; ctx.lineWidth = 7 * unit;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      ctx.fillStyle = '#1EC8FF';
      ctx.beginPath();
      ctx.moveTo(x1 + ux * 16 * unit, y1 + uy * 16 * unit);
      ctx.lineTo(x1 - uy * 12 * unit, y1 + ux * 12 * unit);
      ctx.lineTo(x1 + uy * 12 * unit, y1 - ux * 12 * unit);
      ctx.closePath(); ctx.fill();
    }
    if (!onScreen(z, canvas.width, canvas.height, -10)) {
      drawEdgeArrow(ctx, z, G.player, { left: 0, top: canvas.height * 0.08, right: canvas.width, bottom: canvas.height - (_canvasQboxH() || 0) }, '#1EC8FF', performance.now());
    }
  }
  ctx.restore();
}

// ── TWO-HANDS HELP (first 3 games) ──────────────────────────────────────────
// A player who never aims (or never moves) for a while gets a small bubble:
// "Utilise ton pouce droit pour viser" / "... gauche pour bouger" (computer:
// the mouse / the keys). It goes away with the right move, and never comes
// back once the player has moved and aimed together (saved).
const HAND_HELP_GAMES = 3;
const HAND_AIM_IDLE_MS = 12000;
const HAND_MOVE_IDLE_MS = 15000;
let _hand = null;   // { aimIdle, moveIdle, lastMove, lastAim, kind, el, lastTs }

function startHandHelp() {
  _hand?.el?.remove();
  _hand = null;
  if (_guidedRun || _tutorialActive || load('twoHandsLearned', false)) return;
  const n = Number(load('twoHandsGames', 0)) || 0;
  if (n >= HAND_HELP_GAMES) return;
  save('twoHandsGames', n + 1);
  _hand = { aimIdle: 0, moveIdle: 0, lastMove: 0, lastAim: 0, kind: '', el: null, lastTs: 0 };
}

function handBubble(kind) {
  const fr = _ctlFr();
  const touch = isTouchMobile();
  const text = kind === 'aim'
    ? (touch ? (fr ? 'Utilise ton pouce droit pour viser' : 'Use your right thumb to aim') : (fr ? 'Bouge la souris pour viser' : 'Move the mouse to aim'))
    : (touch ? (fr ? 'Utilise ton pouce gauche pour bouger' : 'Use your left thumb to move') : (fr ? 'Flèches, W A S D ou Z Q S D pour bouger' : 'Arrows, W A S D or Z Q S D to move'));
  const icon = kind === 'aim' ? uiIcon('target') : uiIcon('plane');
  const side = kind === 'aim' ? (ctlPadLeft() ? 'is-left' : 'is-right') : (ctlPadLeft() ? 'is-right' : 'is-left');
  return _ctlHintEl(`ctl-bubble ctl-bubble-${kind} ${touch ? side : 'is-desk'}`, `${icon}<span>${text}</span>`);
}

function updateHandHelp(now) {
  const h = _hand;
  if (!h || _free) return;   // free flight: its own tip (freeFlightStep)
  const ms = h.lastTs ? Math.min(250, now - h.lastTs) : 16;
  h.lastTs = now;
  const move = ctlMoveInput();
  const aim = ctlAimInput(now);
  if (move) h.lastMove = now;
  if (aim) h.lastAim = now;
  // Moved and aimed together: learned for good.
  if (h.lastMove && h.lastAim && Math.abs(h.lastMove - h.lastAim) < 1500) {
    save('twoHandsLearned', true);
    h.el?.remove();
    _hand = null;
    return;
  }
  if (manualAimEnabled() && aimVisible(now) && !aim) h.aimIdle += ms;
  if (!move && planeFlying() && G.enemies.some(e => e.active)) h.moveIdle += ms;
  if (h.kind === 'aim' && aim) { h.el?.remove(); h.el = null; h.kind = ''; h.aimIdle = 0; }
  if (h.kind === 'move' && move) { h.el?.remove(); h.el = null; h.kind = ''; h.moveIdle = 0; }
  if (!h.kind) {
    if (manualAimEnabled() && h.aimIdle > HAND_AIM_IDLE_MS) { h.kind = 'aim'; h.el = handBubble('aim'); }
    else if (h.moveIdle > HAND_MOVE_IDLE_MS) { h.kind = 'move'; h.el = handBubble('move'); }
  }
}

function updateControlHints(now) {
  updateIntroFly(now);
  const lesson = _aimLesson;
  if (!lesson) return;
  if (lesson.hideAt && now > lesson.hideAt) { clearAimLesson(); return; }
  const fr = _ctlFr();
  if (!lesson.done) {
    // The marked plane flew away (or another shot got it): mark another one.
    // The lesson's own waiting plane stays the target while it is up.
    const keep = lesson.target && lesson.target === lesson.plane
      ? lesson.target.active : aimLessonTargetValid(lesson.target);
    if (!keep) {
      const had = lesson.target;
      pickAimLessonTarget();
      if (lesson.target !== had) renderAimLessonCard();
    } else {
      // Its speed, for aiming a little ahead of it.
      const step = _frameStep || 1;
      lesson.vx += ((lesson.target.x - lesson.lastX) / step - lesson.vx) * 0.3;
      lesson.vy += ((lesson.target.y - lesson.lastY) / step - lesson.vy) * 0.3;
      lesson.lastX = lesson.target.x; lesson.lastY = lesson.target.y;
    }
    if (!aimLessonHolds(now)) {
      finishAimLesson(lesson.mode === 'example'
        ? (fr ? 'À TOI AU PROCHAIN TIR!' : 'YOUR TURN ON THE NEXT SHOT!')
        : (fr ? 'ON CONTINUE!' : 'LET’S GO ON!'));
    }
  }
  if (lesson.done || !lesson.ghost) return;
  // Ghost gesture. Example: in step with the aim it steers. Your turn: the
  // move to make toward the marked plane, over and over (the aim stays the
  // player's).
  const t = ((now - lesson.start) % 1600) / 1600;
  const ease = t < 0.7 ? Math.sin((t / 0.7) * Math.PI / 2) : 1;
  const towards = lesson.target ? aimLessonAngle(lesson.target, lesson) : 0;
  const angle = lesson.mode === 'example' ? _aimAngle : towards * ease;
  if (isTouchMobile()) {
    const pad = document.getElementById('aim-pad');
    const host = pad?.parentElement;
    const visible = pad && !pad.classList.contains('hidden');
    lesson.ghost.style.display = visible && (lesson.mode === 'example' || lesson.target) ? '' : 'none';
    if (!visible || !host) return;
    const r = pad.getBoundingClientRect(), hr = host.getBoundingClientRect();
    const reach = r.width * 0.32;
    const dx = Math.sin(angle) * reach, dy = -Math.cos(angle) * reach;
    if (lesson.mode === 'example') {
      const knob = pad.querySelector('.aim-pad-knob');
      if (knob) knob.style.transform = `translate(${dx}px, ${dy}px)`;
    }
    lesson.ghost.style.left = `${r.left - hr.left + r.width / 2 + dx}px`;
    lesson.ghost.style.top = `${r.top - hr.top + r.height / 2 + dy}px`;
  } else {
    lesson.ghost.style.display = lesson.mode === 'example' || lesson.target ? '' : 'none';
    lesson.ghost.style.transform = `translateX(calc(-50% + ${(angle / AIM_MAX_ANGLE) * 32}vw))`;
  }
}

function aimAngleTo(dx, dy) {
  return Math.max(-AIM_MAX_ANGLE, Math.min(AIM_MAX_ANGLE, Math.atan2(dx, -dy)));
}

function updateAim() {
  // Free flight: no manual aim (the shots aim by themselves); the mystery
  // box blowtorch and laser shoot along the plane's nose.
  if (_free) {
    _aimAngle = _aimTarget = freeHeading();
    const pad = document.getElementById('aim-pad');
    if (pad && !pad.classList.contains('hidden')) pad.classList.add('hidden');
    if (canvas) canvas.classList.remove('aiming');
    if (_ctl) updateCtlTutorial(performance.now());   // the first practice's turning lessons
    return;
  }
  // Computer: only the mouse steers the shots. Its position across the
  // screen sets the angle (left edge = far left, middle = straight ahead,
  // right edge = far right), so moving the plane with the keys never
  // changes where the shots go.
  const now = performance.now();
  const demoAim = aimLessonTarget(now);   // tutorial example: the aim turns by itself
  if (demoAim !== null) _aimTarget = demoAim;
  else if (_aimCursor && canvas?.width) {
    const across = Math.max(0, Math.min(1, _aimCursor.x / canvas.width)) * 2 - 1;
    _aimTarget = across * AIM_MAX_ANGLE;
  }
  _aimAngle += (_aimTarget - _aimAngle) * Math.min(1, AIM_FOLLOW * _aimSensitivity * (_frameStep || 1));
  const show = aimVisible();
  // Phones / tablets: the aim joystick stays on screen for the whole flight
  // (pale between shots), so its corner never moves the plane by surprise.
  const pad = document.getElementById('aim-pad');
  if (pad && isTouchMobile()) {
    const onScreen = (manualAimEnabled() || mysteryAimItem()) && !_cutsceneActive && !_correctionWaiting && !_playerDestroyed
      && _canvasQboxH() === 0;   // never over the answers
    if (pad.classList.contains('hidden') === onScreen) pad.classList.toggle('hidden', !onScreen);
    if (pad.classList.contains('is-idle') === show) pad.classList.toggle('is-idle', !show);
  }
  if (canvas) canvas.classList.toggle('aiming', show && !isTouchMobile());
  // The cursor never hides the plane: it fades while the plane is behind it.
  if (pad && isTouchMobile() && (tick % 6 === 0) && canvas && G.player) {
    const pr = pad.getBoundingClientRect();
    const cr = _canvasRect || canvas.getBoundingClientRect();
    const k = cr.width / (canvas.width || 1);
    const px = cr.left + G.player.x * k, py = cr.top + G.player.y * k, half = getPlayerSize() * k * 0.45;
    const under = px + half > pr.left && px - half < pr.right && py + half > pr.top && py - half < pr.bottom;
    if (pad.classList.contains('is-under-plane') !== under) pad.classList.toggle('is-under-plane', under);
  }
  if (_introFly || _aimLesson) updateControlHints(now);
  if (_ctl) updateCtlTutorial(now);
  updateHandHelp(now);
}

// The extra angle every player shot gets (0 with homing weapons).
function aimOffset() {
  if (_free) return _freeAim;
  return manualAimEnabled() ? _aimAngle : 0;
}

function drawAimLine(fromX, fromY) {
  if (!aimVisible() || mysteryAimItem()) return;   // the flames / the beam show the aim
  const len = Math.min(canvas.height * 0.5, 460);
  const dx = Math.sin(_aimAngle), dy = -Math.cos(_aimAngle);
  const x0 = fromX + dx * getPlayerSize() * 0.55, y0 = fromY + dy * getPlayerSize() * 0.55;
  const x1 = x0 + dx * len, y1 = y0 + dy * len;
  const unit = Math.max(1, canvas.width / (canvas.clientWidth || canvas.width));
  ctx.save();
  ctx.lineCap = 'round';
  ctx.setLineDash([10 * unit, 9 * unit]);
  ctx.lineDashOffset = -(performance.now() / 30) % (19 * unit);   // dots run forward
  ctx.strokeStyle = 'rgba(122,58,0,.55)';
  ctx.lineWidth = 6 * unit;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3 * unit;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  // Arrow head at the end.
  ctx.setLineDash([]);
  const h = 12 * unit, back = Math.atan2(dy, dx) + Math.PI;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = 'rgba(122,58,0,.7)';
  ctx.lineWidth = 2 * unit;
  ctx.beginPath();
  ctx.moveTo(x1 + dx * h * 0.6, y1 + dy * h * 0.6);
  ctx.lineTo(x1 + Math.cos(back - 0.5) * h, y1 + Math.sin(back - 0.5) * h);
  ctx.lineTo(x1 + Math.cos(back + 0.5) * h, y1 + Math.sin(back + 0.5) * h);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}

function canvasAimMove(e) {
  if (isTouchMobile()) return;
  const r = _canvasRect || (_canvasRect = canvas.getBoundingClientRect());
  _aimCursor = _cssToCanvas(e.clientX - r.left, e.clientY - r.top);
  _lastAimInputAt = performance.now();
}
function canvasAimLeave() { _aimCursor = null; }

// Aim joystick (touch): the direction from the pad's centre to the finger.
function aimPadTouch(e) {
  const pad = e.currentTarget;
  if (e.cancelable) e.preventDefault();
  e.stopPropagation();
  let t = null;
  if (e.type === 'touchstart') { t = e.changedTouches[0]; _aimPadTouch = t.identifier; }
  else t = [...e.touches].find(x => x.identifier === _aimPadTouch);
  if (!t) return;
  const r = pad.getBoundingClientRect();
  const dx = t.clientX - (r.left + r.width / 2);
  const dy = t.clientY - (r.top + r.height / 2);
  const dist = Math.hypot(dx, dy);
  const knob = pad.querySelector('.aim-pad-knob');
  const max = r.width * 0.32;
  const k = Math.min(dist, max) / (dist || 1);
  if (knob) knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
  if (dist > 8) _aimTarget = aimAngleTo(dx, dy);
  _lastAimInputAt = performance.now();
}
function aimPadRelease(e) {
  if ([...(e.changedTouches || [])].some(t => t.identifier === _aimPadTouch)) {
    _aimPadTouch = null;
    const knob = e.currentTarget.querySelector('.aim-pad-knob');
    if (knob) knob.style.transform = '';   // the aim stays where it was
  }
}

function _turnRate() {
  return planeAbility()?.turnRate || 1;
}

function normaliseKey(k) {
  const key = String(k || '');
  return key.length === 1 ? key.toLowerCase() : key;
}

function _gameCheatHeld(keys) {
  const now = Date.now();
  return keys.every(k => _gameCT.has(k) && now - _gameCT.get(k) < 600);
}
function onKeyDown(e) {
  if (typedAnswerKey(e)) return;
  const k = normaliseKey(e.key);
  if (!k) return;
  // DUEL: J K L call the allies (the buttons on the right).
  if (_duel && !e.repeat) {
    const ally = Object.keys(ALLY_UI).find(id => ALLY_UI[id].key === k);
    if (ally) { callDuelAlly(ally); e.preventDefault(); return; }
  }
  const mk = ZQSD[k] || k;   // French keyboards (AZERTY): Z Q S D like W A S D
  if (mk in keys) { keys[mk] = true; pointerTarget = null; e.preventDefault(); }
  // Test shortcuts, local dev server only (never in the published game):
  // Y+U god mode · Q+W+E kill the boss · R+M+H+U / T win the level.
  if (!FULL_UNLOCK) return;
  _gameCT.set(k, Date.now());
  if (_gameCheatHeld(['y', 'u']))             _toggleGodMode();
  // Test version only (not jexongo.app): B brings a mystery box now.
  if (k === 'b' && !/(^|\.)jexongo\.app$/.test(location.hostname)) forceMysteryBox();
  // Test version only (not jexongo.app): R + V brings the tanker now.
  if (_gameCheatHeld(['r', 'v']) && !/(^|\.)jexongo\.app$/.test(location.hostname)) {
    _gameCT.delete('r'); _gameCT.delete('v');
    if (fuelOn() && !tankerOnScreen() && !tankerIsGuest()) tankerArrived(true);
  }
  // Test version only (not jexongo.app): C + X brings the C-17 now.
  if (_gameCheatHeld(['c', 'x']) && !/(^|\.)jexongo\.app$/.test(location.hostname)) {
    _gameCT.delete('c'); _gameCT.delete('x');
    if (_c17On && _free) spawnOneFreeC17();
    else if (_c17On && !c17OnScreen()) { callC17Now(c17Drops()); c17Arrived(); }
  }
  // Test version only (not jexongo.app): A + N brings an An-225 now.
  if (_gameCheatHeld(['a', 'n']) && !/(^|\.)jexongo\.app$/.test(location.hostname)) {
    _gameCT.delete('a'); _gameCT.delete('n');
    if (_anOn && !_anPlanes.length) spawnAn225();
  }
  // Test version only (not jexongo.app): E + S empties the fuel tank (3 %).
  if (_gameCheatHeld(['e', 's']) && !/(^|\.)jexongo\.app$/.test(location.hostname)) {
    _gameCT.delete('e'); _gameCT.delete('s');
    drainForTest(0.03);
    setFuelGauge(fuelOn() ? fuelShare() : null);
  }
  // Test version only (not jexongo.app): F + U pierces the tank (a fuel leak).
  if (_gameCheatHeld(['f', 'u']) && !/(^|\.)jexongo\.app$/.test(location.hostname)) {
    _gameCT.delete('f'); _gameCT.delete('u');
    if (leakForTest()) fuelAlerts(['leak']);
  }
  // Test version only (not jexongo.app): I + N in Endless mode jumps to the
  // next 10 correct answers (the next wave and its reward).
  if (_endless && _gameCheatHeld(['i', 'n']) && !/(^|\.)jexongo\.app$/.test(location.hostname)) {
    _gameCT.delete('i'); _gameCT.delete('n');
    G.correctAnswers += 10 - (G.correctAnswers % 10);
    endlessOnCorrect();
  }
  // Test version only (not jexongo.app): H + M starts the two-hands help
  // again, as for a new player (3 games, bubbles).
  if (_gameCheatHeld(['h', 'm']) && !/(^|\.)jexongo\.app$/.test(location.hostname)) {
    _gameCT.delete('h'); _gameCT.delete('m');
    save('twoHandsLearned', false); save('twoHandsGames', 0);
    window._showToast?.(getLang() === 'fr' ? 'Aide 2 mains remise à zéro' : 'Two-hands help reset');
  }
  if (_gameCheatHeld(['q', 'w', 'e']))        _killBoss();
  if (_gameCheatHeld(['r', 'm', 'h', 'u']))   _winLevel();
  if (k === 't' && !e.repeat && !_levelEnding
      && !e.target?.closest?.('input, textarea, select')) {
    endLevel(true);
  }
}
function onKeyUp(e) {
  const k = normaliseKey(e.key);
  if (!k) return;
  const mk = ZQSD[k] || k;
  if (mk in keys) keys[mk] = false;
}
function _toggleGodMode() {
  _gameCT.delete('y'); _gameCT.delete('u');
  _godMode = !_godMode;
  const badge = document.getElementById('hud-godmode');
  if (badge) badge.classList.toggle('hidden', !_godMode);
}
function _winLevel() {
  _gameCT.delete('r'); _gameCT.delete('m'); _gameCT.delete('h'); _gameCT.delete('u');
  endLevel(true);
}
function _killBoss() {
  _gameCT.delete('q'); _gameCT.delete('w'); _gameCT.delete('e');
  const boss = G.enemies.find(e => e.type === 'boss' && e.active);
  if (!boss) return;
  startBossDeath(boss);
  boss.active = false;
  G.enemies = G.enemies.filter(e => e.active);
  if (levelCfg.isBossLevel) setTimeout(() => endLevel(true), BOSS_DEATH_MS);
}

// True when a touch lands on the aim joystick (#aim-pad): that finger aims
// the shots and must never move the plane.
function touchOnAimPad(t) {
  const pad = document.getElementById('aim-pad');
  if (!pad || pad.classList.contains('hidden')) return false;
  if (pad.contains(t.target)) return true;
  const r = pad.getBoundingClientRect();
  return t.clientX >= r.left && t.clientX <= r.right && t.clientY >= r.top && t.clientY <= r.bottom;
}

function canvasPointer(e) {
  const r = _canvasRect || (_canvasRect = canvas.getBoundingClientRect());
  let src = e;
  if (e.touches) {
    // Only the finger that started on the map moves the plane: one finger at
    // a time, never the aim joystick's (its touches are not on the canvas,
    // and a touch on the canvas under the joystick is ignored too).
    const onCanvas = [...(e.targetTouches || e.touches)];
    if (e.type === 'touchstart') {
      if (_touchId != null && onCanvas.some(t => t.identifier === _touchId)) return;
      const fresh = [...e.changedTouches].find(t => !touchOnAimPad(t) && t.identifier !== _aimPadTouch);
      if (!fresh) return;
      _touchId = fresh.identifier;
    }
    src = onCanvas.find(t => t.identifier === _touchId);
    if (!src) return;
  }
  let x = src.clientX - r.left;
  let y = src.clientY - r.top;
  if (isTouchMobile()) ({ x, y } = _cssToCanvas(x, y));

  if ((e.type === 'touchstart' || !e.touches) && handleAirdropPointer(x, y)) {
    pointerTarget = null;
    _jsVelX = _jsVelY = 0;
    return;
  }

  // Free flight: the same stick turns the plane (freeInput).
  if (e.touches) {
    if (e.type === 'touchstart') {
      _jsOrigin  = { x, y };
      _jsCurrent = { x, y };
      _jsVelX = _jsVelY = 0;
      pointerTarget = null;
    } else if (_jsOrigin && (e.type === 'touchmove' || e.touches.length)) {
      _jsCurrent = { x, y };
      const dx   = x - _jsOrigin.x;
      const dy   = y - _jsOrigin.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 4) {
        const ratio = Math.min(dist, JS_RADIUS) / JS_RADIUS;
        const spd = _moveSpeed();
        _jsVelX = (dx / dist) * ratio * spd;
        _jsVelY = (dy / dist) * ratio * spd;
      } else {
        _jsVelX = _jsVelY = 0;
      }
    }
  } else {
    // Desktop mouse — direct follow (unchanged)
    pointerTarget = { x, y };
  }
}

function clearPointer(e) {
  // Another finger lifted (or the aim joystick's): keep moving with ours.
  if (e?.touches && [...(e.targetTouches || e.touches)].some(t => t.identifier === _touchId)) return;
  pointerTarget = null;
  _jsOrigin = _jsCurrent = null;
  _touchId  = null;
  _jsVelX = _jsVelY = 0;
}

function updatePlayerMovement() {
  const step = _frameStep || 1;
  const margin  = 16;
  const minY    = canvas.height * 0.08;
  const maxY    = _playerLowerLimitY();

  // If the plane already sits below the limit (e.g. the question panel just
  // appeared), keep it there instead of snapping it forward; it just can't
  // fly any lower.
  const lowerY  = Math.min(canvas.height - margin, Math.max(maxY, G.player.y));

  const turnRate = _turnRate();
  if (_jsOrigin) {
    // Joystick touch: apply velocity directly, no lerp lag
    G.player.x += _jsVelX * step;
    G.player.y += _jsVelY * step;
    velX = velY = 0;
  } else if (pointerTarget) {
    velX = 0; velY = 0;
    G.player.x += (pointerTarget.x - G.player.x) * Math.min(1, LERP * turnRate * step);
    G.player.y += (pointerTarget.y - G.player.y) * Math.min(1, LERP * turnRate * step);
  } else {
    const spd = _moveSpeed();
    const accel = ACCEL * turnRate;
    if (keys.ArrowLeft  || keys.a) velX = Math.max(velX - accel * step, -spd);
    else if (velX < 0)             velX *= Math.pow(FRICTION, step);
    if (keys.ArrowRight || keys.d) velX = Math.min(velX + accel * step,  spd);
    else if (velX > 0)             velX *= Math.pow(FRICTION, step);
    if (keys.ArrowUp    || keys.w) velY = Math.max(velY - accel * step, -spd);
    else if (velY < 0)             velY *= Math.pow(FRICTION, step);
    if (keys.ArrowDown  || keys.s) velY = Math.min(velY + accel * step,  spd);
    else if (velY > 0)             velY *= Math.pow(FRICTION, step);
    if (Math.abs(velX) < 0.05) velX = 0;
    if (Math.abs(velY) < 0.05) velY = 0;
    G.player.x += velX * step;
    G.player.y += velY * step;
  }
  // Extreme weather gusts push the aircraft sideways, or (storms) from behind
  // / head-on; the player can fly against the wind to hold position.
  if (!_cutsceneActive) {
    G.player.x += windForce() * step;
    if (!_questionReturnAnim) G.player.y += windForceY() * step;
  }
  G.player.x = Math.max(margin, Math.min(canvas.width  - margin, G.player.x));
  if (_questionReturnAnim) {
    const elapsed = performance.now() - _questionReturnAnim.start;
    const progress = Math.min(1, Math.max(0, elapsed / _questionReturnAnim.duration));
    const eased = easeOutCubic(progress);
    G.player.y = _questionReturnAnim.fromY
      + (_questionReturnAnim.toY - _questionReturnAnim.fromY) * eased;
    if (progress >= 1) _questionReturnAnim = null;
  } else {
    G.player.y = Math.max(minY, Math.min(lowerY, G.player.y));
  }
}

function canvasAirdropClick(e) {
  const r = _canvasRect || (_canvasRect = canvas.getBoundingClientRect());
  let x = e.clientX - r.left;
  let y = e.clientY - r.top;
  ({ x, y } = _cssToCanvas(x, y));
  if (handleAirdropPointer(x, y)) {
    pointerTarget = null;
    _jsVelX = _jsVelY = 0;
  }
}

function attachInputListeners() {
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup',   onKeyUp);
  canvas.addEventListener('touchstart',  canvasPointer, { passive: true });
  canvas.addEventListener('touchmove',   canvasPointer, { passive: true });
  canvas.addEventListener('touchend',    clearPointer,  { passive: true });
  canvas.addEventListener('touchcancel', clearPointer,  { passive: true });
  canvas.addEventListener('click', canvasAirdropClick);
  canvas.addEventListener('mousemove', canvasAimMove);
  canvas.addEventListener('mouseleave', canvasAimLeave);
  const pad = document.getElementById('aim-pad');
  if (pad) {
    pad.addEventListener('touchstart', aimPadTouch, { passive: false });
    pad.addEventListener('touchmove', aimPadTouch, { passive: false });
    pad.addEventListener('touchend', aimPadRelease);
    pad.addEventListener('touchcancel', aimPadRelease);
  }
}

function detachInputListeners() {
  window.removeEventListener('keydown', onKeyDown);
  window.removeEventListener('keyup',   onKeyUp);
  canvas.removeEventListener('touchstart', canvasPointer);
  canvas.removeEventListener('touchmove',  canvasPointer);
  canvas.removeEventListener('touchend',    clearPointer);
  canvas.removeEventListener('touchcancel', clearPointer);
  canvas.removeEventListener('click', canvasAirdropClick);
  canvas.removeEventListener('mousemove', canvasAimMove);
  canvas.removeEventListener('mouseleave', canvasAimLeave);
  canvas.classList.remove('aiming');
  const pad = document.getElementById('aim-pad');
  if (pad) {
    pad.removeEventListener('touchstart', aimPadTouch);
    pad.removeEventListener('touchmove', aimPadTouch);
    pad.removeEventListener('touchend', aimPadRelease);
    pad.removeEventListener('touchcancel', aimPadRelease);
    pad.classList.add('hidden');
  }
}

// ── MOBILE GAME LOOP (phone + tablet only) ────────────────────────────────────
function _setCanvasSize(w, h) {
  _canvasRect = null;
  const dpr = gameCanvasDpr();
  canvas.width  = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  if (isTouchMobile()) {
    canvas.style.width          = w + 'px';
    canvas.style.height         = h + 'px';
    canvas.style.imageRendering = 'auto';
  } else {
    canvas.style.width = canvas.style.height = canvas.style.imageRendering = '';
  }
}

// ── Boss always fully on screen ─────────────────────────────────────────────
// Space the boss box needs from the top: the floating health bar plus half
// its own height, in canvas pixels.
function bossTopInset() {
  const bar = document.getElementById('boss-health-wrap');
  const cssH = canvas?.clientHeight || 0;
  const barH = bar && !bar.classList.contains('hidden') && bar.offsetHeight ? bar.offsetHeight : 30;
  return cssH > 0 ? barH * (canvas.height / cssH) : barH;
}
function bossHalfExtents(e) {
  const size = getEnemyDrawSize(e);
  return { hw: (e.spaceShuttleBoss ? size * 0.53 : size) / 2, hh: size / 2 };
}
// The bosses' new sheets (aircraft-draw.js bossSheetFrame): its bank eases
// toward bossBankWant; the loop: the turret sweeps while it fires (B-52,
// C-2, C-5) and comes back to the middle, the A330's vortices and the
// shuttle's engine flames grow, then loop on their last two pictures.
function bossLook(e) {
  e.bossBank = (e.bossBank || 0) + ((e.bossBankWant || 0) - (e.bossBank || 0)) * Math.min(1, 0.08 * _frameStep);
  if (e.b52Boss || e.kawasakiBoss || e.c5Boss) {
    if (e.bossTurretOn || Math.floor(e.bossLoop || 0) !== 0) e.bossLoop = ((e.bossLoop || 0) + _frameStep / 6) % 10;
    else e.bossLoop = 0;
  } else {
    e.bossLoopT = (e.bossLoopT || 0) + _frameStep;
    const f = Math.floor(e.bossLoopT / 7);
    e.bossLoop = f < 10 ? f : 8 + f % 2;
  }
}
// Free flight: the boss fires only while it is on the screen.
function bossMayFire(e) {
  if (performance.now() < (e.firstShotAt || 0)) return false;
  return !_free || onScreen(e, canvas.width, canvas.height, -getEnemyDrawSize(e) * 0.15);
}
// One of its guns: (ox, oy) from its centre, nose down; turned with it.
function bossGun(e, ox, oy) {
  const a = Number.isFinite(e.headingAngle) ? e.headingAngle : 0;
  const c = Math.cos(a), sn = Math.sin(a);
  return { x: e.x + ox * c - oy * sn, y: e.y + ox * sn + oy * c };
}
// A little air under the bar so a flat wing edge never looks cut off.
function bossGap() { return Math.max(10, canvas.height * 0.03); }
function bossRestY(e) {
  return Math.max(canvas.height * 0.19, bossTopInset() + bossHalfExtents(e).hh + bossGap());
}
function clampBossOnScreen(e) {
  const { hw, hh } = bossHalfExtents(e);
  const top = bossTopInset() + hh + bossGap();
  const bottom = Math.max(top, canvas.height - hh);
  e.x = Math.max(hw, Math.min(canvas.width - hw, e.x));
  e.y = Math.max(top, Math.min(bottom, e.y));
}

/** Question-box height in canvas pixel space (matches reduced internal resolution). */
function _canvasQboxH() {
  const qbox = document.getElementById('question-box');
  if (!qbox
    || qbox.classList.contains('question-inactive')
    || qbox.classList.contains('shooting-hidden')
    || qbox.style.visibility === 'hidden') return 0;
  const cssH = canvas?.clientHeight || 640;
  const bh   = canvas?.height || cssH;
  if (!isTouchMobile() || cssH <= 0) return _qboxH || 180;
  return Math.round((_qboxH || 180) * (bh / cssH));
}

/** Map pointer/touch CSS coords → internal canvas coords. */
function _cssToCanvas(cssX, cssY) {
  const r = _canvasRect || (_canvasRect = canvas.getBoundingClientRect());
  if (!r.width || !r.height) return { x: cssX, y: cssY };
  return {
    x: cssX * (canvas.width / r.width),
    y: cssY * (canvas.height / r.height),
  };
}

function _stopGameLoop() {
  cancelAnimationFrame(G.animFrame);
  G.animFrame = null;
  stopCountdownDraw();
  if (G.mobileLoop) { clearInterval(G.mobileLoop); G.mobileLoop = null; }
}

/** Lowest allowed aircraft centre. The aircraft's bottom edge stops at the
 * actual top edge of the visible equation panel. */
function _playerLowerLimitY() {
  const qbox = document.getElementById('question-box');
  // The wrong-answer correction screen covers the whole page; it must not
  // count as a flight boundary or the plane would snap to the top.
  const panelVisible = qbox
    && !qbox.classList.contains('correction-active')
    && !qbox.classList.contains('question-inactive')
    && !qbox.classList.contains('shooting-hidden')
    && qbox.style.visibility !== 'hidden';
  if (!panelVisible) return canvas.height - Math.max(44, getPlayerSize() * 0.5);

  // Canvas position only changes on resize (which nulls _canvasRect via
  // _setCanvasSize) — reuse it instead of forcing a second layout reflow
  // here on every frame of gameplay.
  const canvasRect = _canvasRect || (_canvasRect = canvas.getBoundingClientRect());
  const qboxRect = qbox.getBoundingClientRect();
  if (!canvasRect.height) return canvas.height - _canvasQboxH() - getPlayerSize() * 0.52;
  const panelTop = (qboxRect.top - canvasRect.top) * (canvas.height / canvasRect.height);
  return Math.max(canvas.height * 0.08, panelTop - getPlayerSize() * 0.52);
}

function returnPlayerAboveQuestionBox() {
  const qbox = document.getElementById('question-box');
  if (!qbox) return 0;
  // Prepare the panel for its reveal, kept transparent until then.
  qbox.classList.remove(
    'question-inactive',
    'shooting-hidden',
    'fading',
    'appearing',
    'resume-appearing',
  );
  qbox.style.visibility = 'hidden';
  // The plane is never pushed forward automatically: it stays where the
  // player left it, even if the panel overlaps it.
  return 0;
}

function _isActiveSid(sid = _activeSessionId) {
  return !!sid && _sessionId === sid && _activeSessionId === sid;
}

function _canRunSid(sid = _activeSessionId) {
  return _isActiveSid(sid) && !_gamePausedFromQuit;
}

function _queueFrame(sid = _activeSessionId) {
  if (!_canRunSid(sid)) return;
  // Nothing runs under the loading screen (a resize or tab switch must not
  // start the game while it is still downloading).
  if (_levelLoading) return;
  // The game stays frozen while the wrong-answer correction is shown, even
  // if a resize or tab switch tries to restart the loop. nextQuestion()
  // restarts it once the player presses CONTINUE.
  if (_correctionWaiting) {
    cancelAnimationFrame(G.animFrame);
    G.animFrame = null;
    drawCorrectionSnapshot();
    return;
  }
  G.animFrame = requestAnimationFrame(ts => {
    if (!_canRunSid(sid)) {
      G.animFrame = null;
      return;
    }
    const queuedId = G.animFrame;
    try {
      frame(ts);
    } catch (err) {
      // One bad frame must never freeze the whole game: log it and keep the
      // loop running (frame() queues the next one only at its very end).
      console.error('[game] frame error', err);
      if (G.animFrame === queuedId && !_cutsceneActive) _queueFrame(sid);
    }
  });
}

function _startGameLoop(sid) {
  _stopGameLoop();
  if (!_canRunSid(sid)) return;
  _queueFrame(sid);
}

// ── RESIZE ─────────────────────────────────────────────────────────────────
function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  _canvasRect = null;
  if (G.animFrame) { cancelAnimationFrame(G.animFrame); G.animFrame = null; }
  _setCanvasSize(w, h);
  setSpriteCanvasWidth(canvas.width, canvas.height);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  _qboxH = $('question-box').offsetHeight || 180;
  const bw = canvas.width;
  const bh = canvas.height;
  G.player.x = Math.max(16, Math.min(bw - 16,  G.player.x || bw / 2));
  // Keep the plane on screen, but never push it up above the question panel.
  const lowerLimit = _playerLowerLimitY();
  const y = G.player.y || lowerLimit;
  G.player.y = Math.max(bh * 0.08, Math.min(bh - 16, y));
  // A resized canvas is blank (black): the MISSION COMPLETE animation keeps
  // drawing (the question box leaving resizes it at that moment).
  if (!_cutsceneActive || _levelEnding) _queueFrame();
}

function placePlayer() {
  G.player.x = canvas.width / 2;
  G.player.y = canvas.height - _canvasQboxH() - Math.round(canvas.height * 0.22);
}

// ── LOADING SCREEN ──────────────────────────────────────────────────────────
let _yellowLoader = null;
let _levelLoading = false;

// The level's map must be downloaded before the game starts: preloadBiome
// carries on even when an image failed, so try the map again a few times.
// Each attempt is capped (a request that never answers must not hold the
// player on the loading screen forever).
function withTimeout(promise, ms) {
  return Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms))]);
}
// Downloads what a game needs before it starts, in the background — e.g.
// while a new player watches the intro and answers the questions — so its
// yellow loading screen is short: the same map, planes, enemies and effects
// as the game's own loading (tryStart), and its sounds (sounds: true; the
// audio engine needs a first tap). Nothing is drawn or started.
export function warmUpGame(levelNum, { images = true, sounds = false } = {}) {
  const cfg = getLevel(levelNum);
  const jobs = [];
  if (images) {
    jobs.push(preloadBiome(cfg.biome, {
      aircraftId: G.activeAircraft,
      levelNum,
      enemyTypes: [...RANDOM_ENEMY_TYPES, ...(cfg.isBossLevel ? ['boss'] : [])],
    }).then(() => preloadSprite(biomeBgKey(cfg.biome, levelNum))).catch(() => {}));
  }
  // The sound effects first (the game waits for them), then the music.
  if (sounds) {
    jobs.push(Promise.resolve(SFX.preloadGame())
      .then(() => SFX.preloadGame(cfg.isBossLevel ? ['dialogue', 'game'] : ['game'])).catch(() => {}));
  }
  return Promise.all(jobs);
}

async function ensureMapLoaded(biome, levelNum) {
  const key = biomeBgKey(biome, levelNum);
  for (let attempt = 0; attempt < 4; attempt++) {
    try { await withTimeout(preloadSprite(key), 25000); return true; } catch (_) {
      await new Promise(r => setTimeout(r, 1200 * (attempt + 1)));
    }
  }
  return false;
}

function drawLoadingScreen() {
  const cw = canvas.width, ch = canvas.height;
  const sky = ctx.createLinearGradient(0, 0, 0, ch);
  sky.addColorStop(0, '#60bdf8');
  sky.addColorStop(0.55, '#1c8fea');
  sky.addColorStop(1, '#0755a8');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, cw, ch);
  const pulse = 0.6 + 0.4 * Math.sin(Date.now() * 0.004);
  ctx.save();
  ctx.globalAlpha  = pulse;
  ctx.fillStyle    = '#00d4ff';
  ctx.font         = 'bold 18px monospace';
  ctx.textAlign    = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(t('loading'), cw / 2, ch / 2);
  ctx.restore();
}

function drawCountdownSafeFrame() {
  ctx.globalAlpha = 1;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  updateBackground();
  if (_free) freeCountdownStep();
  drawBackground(ctx, canvas);
  updateClouds(1, canvas.width, canvas.height);
  drawClouds(ctx);
  if (_speedLines.length === 0) initSpeedLines(canvas.width, canvas.height);
  drawSpeedLines(ctx, canvas.width, canvas.height);
  drawWorldDim(ctx, canvas.width, canvas.height);   // game/readability.js
  const plane = countdownPlanePosition();
  // Escort planes flying in once the count reached 0 (game/wingmen.js).
  if (activeShootingPlan()?.wingmen && wingmenIn()) drawEscorts(performance.now(), plane.x, plane.y, 1, 1);
  withPlaneShadow(ctx, getPlayerSize(), () => (_free
    ? drawAircraftCrisp(ctx, G.activeAircraft, plane.x, plane.y, getPlayerSize(), _shipFrame, 1, freeHeading())
    : drawAircraftSprite(ctx, G.activeAircraft, plane.x, plane.y, _shipFrame, 1, 0)));
  // Weather is visible from the very start, during the countdown too.
  drawWeatherLayer(1, null);
}

// Draws the level's weather (tint + animated effects) and reacts to its
// events. `target` is the aircraft lightning may aim at (null during the
// countdown and cutscenes: bolts still shake the screen but cannot hit).
function drawWeatherLayer(step, target) {
  if (levelCfg.weather?.overlay) {
    ctx.fillStyle = levelCfg.weather.overlay;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  for (const event of drawWeatherFx(ctx, canvas.width, canvas.height, step, target)) {
    if (event.type === 'bolt') onLightningBolt(event.points);
  }
  SFX.weatherWind(windIntensity());
  ctx.globalAlpha = 1;
}

function stopCountdownDraw() {
  if (_countdownRaf) cancelAnimationFrame(_countdownRaf);
  _countdownRaf = null;
}

function advanceShipAnimation(ts = performance.now()) {
  if (!_shipAnimLastTs) {
    _shipAnimLastTs = ts;
    return;
  }
  const deltaMs = Math.max(0, Math.min(80, ts - _shipAnimLastTs));
  _shipAnimLastTs = ts;
  _shipFrame = (_shipFrame + (deltaMs / 1000) * SHIP_ANIM_FPS) % SHIP_ANIM_FRAMES;
}

function startCountdownDraw(sid) {
  stopCountdownDraw();
  _shipAnimLastTs = 0;
  const step = (ts) => {
    if (!_isActiveSid(sid) || !_cutsceneActive) {
      _countdownRaf = null;
      return;
    }
    tick++;
    advanceShipAnimation(ts);
    drawCountdownSafeFrame();
    _countdownRaf = requestAnimationFrame(step);
  };
  _countdownRaf = requestAnimationFrame(step);
}

function playerFloatOffset() {
  return {
    x: Math.sin(tick * 0.035) * 1.2,
    y: Math.sin(tick * 0.045) * 4,
  };
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutCubic(t) {
  return t < 0.5
    ? 4 * t * t * t
    : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function startSmoothGameResume() {
  const now = performance.now();
  _resumeSlowStart = now;
  _resumeSlowDuration = _free ? 450 : isTouchMobile() ? 520 : 1800;
  // No plane offset on resume: the aircraft stays exactly where it was.
  _resumePlaneStart = 0;
  _resumePlaneDuration = 0;
  _frameStep = Math.min(_frameStep || 1, 0.35);
}

function resumeSpeedScale(now = performance.now()) {
  if (!_resumeSlowStart || !_resumeSlowDuration) return 1;
  const t = Math.min(1, Math.max(0, (now - _resumeSlowStart) / _resumeSlowDuration));
  if (t >= 1) {
    _resumeSlowStart = 0;
    _resumeSlowDuration = 0;
    return 1;
  }
  return 0.28 + 0.72 * easeInOutCubic(t);
}

function resumePlaneOffset(now = performance.now()) {
  if (!_resumePlaneStart || !_resumePlaneDuration) return { x: 0, y: 0 };
  const t = Math.min(1, Math.max(0, (now - _resumePlaneStart) / _resumePlaneDuration));
  if (t >= 1) {
    _resumePlaneStart = 0;
    _resumePlaneDuration = 0;
    return { x: 0, y: 0 };
  }
  const eased = easeOutCubic(t);
  return {
    x: Math.sin(t * Math.PI) * (isTouchMobile() ? 3 : 5),
    y: (1 - eased) * (isTouchMobile() ? 34 : 44),
  };
}

// Watchdog (each frame): a question waiting for its answer is ALWAYS on the
// screen. If anything left the panel hidden (a late hide of the previous
// question, an interrupted animation), it is shown again at once.
function ensureQuestionVisible() {
  if (!G.question || G.answerLocked || _transitioning || _correctionWaiting || _spectating
    || _levelEnding || _bossDefeated || _cutsceneActive || _gamePausedFromQuit || !_questionShownAt) return;
  const qbox = document.getElementById('question-box');
  if (!qbox || qbox.classList.contains('tanker-hold') || qbox.classList.contains('correction-active')) return;
  const hidden = qbox.style.visibility === 'hidden'
    || qbox.classList.contains('question-inactive')
    || qbox.classList.contains('shooting-hidden')
    || qbox.classList.contains('fading');
  if (!hidden) return;
  qbox.classList.remove('question-inactive', 'shooting-hidden', 'fading');
  qbox.style.visibility = '';
}

function isQuestionAwaitingAnswer() {
  const qbox = document.getElementById('question-box');
  return Boolean(
    G.question
    && !G.answerLocked
    && qbox
    && !qbox.classList.contains('question-inactive')
    && !qbox.classList.contains('shooting-hidden')
    && qbox.style.visibility !== 'hidden'
  );
}

function countdownPlanePosition(now = performance.now()) {
  const pos = countdownPlanePositionUp(now);
  // Free flight: the end-of-level boost goes where the plane points.
  if (_free && _finishPlaneAnim) return toScreen(pos.x, pos.y, _finishPlaneAnim.fromX, _finishPlaneAnim.fromY, freeHeading());
  return pos;
}

function countdownPlanePositionUp(now) {
  const float = playerFloatOffset();
  if (_finishPlaneAnim) {
    const elapsed = Math.max(0, now - _finishPlaneAnim.start);
    if (elapsed < _finishPlaneAnim.retreatDuration) {
      const t = elapsed / _finishPlaneAnim.retreatDuration;
      return {
        x: _finishPlaneAnim.fromX + float.x,
        y: _finishPlaneAnim.fromY
          + (_finishPlaneAnim.retreatY - _finishPlaneAnim.fromY) * easeInOutCubic(t)
          + float.y,
      };
    }

    const boostElapsed = elapsed - _finishPlaneAnim.retreatDuration;
    const t = Math.min(1, boostElapsed / _finishPlaneAnim.boostDuration);
    const boost = t * t * t;
    return {
      x: _finishPlaneAnim.fromX + float.x,
      y: _finishPlaneAnim.retreatY
        + (_finishPlaneAnim.exitY - _finishPlaneAnim.retreatY) * boost
        + float.y,
    };
  }
  if (!_countdownPlaneAnim) {
    if (_planeWaitingOffscreen) {
      return { x: G.player.x, y: canvas.height + getPlayerSize() * 0.9 };
    }
    return { x: G.player.x + float.x, y: G.player.y + float.y };
  }
  const t = Math.min(1, Math.max(0, (now - _countdownPlaneAnim.start) / _countdownPlaneAnim.duration));
  const eased = easeOutCubic(t);
  return {
    x: _countdownPlaneAnim.fromX + (_countdownPlaneAnim.toX - _countdownPlaneAnim.fromX) * eased + float.x,
    y: _countdownPlaneAnim.fromY + (_countdownPlaneAnim.toY - _countdownPlaneAnim.fromY) * eased + float.y,
  };
}

// ── GAME LOOP ───────────────────────────────────────────────────────────────
const DESKTOP_GAME_SPEED = 1.7;
function frame(ts = 0) {
  if (!_canRunSid()) {
    G.animFrame = null;
    return;
  }
  const prevFrameTs = _lastFrameTs || ts;
  const frameMs = prevFrameTs ? Math.max(4, Math.min(42, ts - prevFrameTs)) : 16.7;
  // The game moves by the real time each frame took, on every device: a
  // 120-144 Hz screen takes smaller steps (it ran up to 2x too fast), a slow
  // computer takes bigger ones (up to 2x, i.e. full speed down to 30 fps; it
  // ran in slow motion on desktops, capped at 1.2x).
  // Computers (mouse) play faster: the pace players knew on 120-144 Hz
  // screens, now the same on every computer.
  const targetStep = Math.max(0.25, Math.min(2, frameMs / 16.7)) * (isTouchMobile() ? 1 : DESKTOP_GAME_SPEED);
  const questionFocusTarget = isQuestionAwaitingAnswer() ? 1 : 0;
  syncAbilityPause(Boolean(questionFocusTarget) || _correctionWaiting);
  const focusEaseMs = questionFocusTarget ? 420 : 520;
  const focusEase = 1 - Math.exp(-frameMs / focusEaseMs);
  _questionFocusBlend += (questionFocusTarget - _questionFocusBlend) * focusEase;
  if (Math.abs(_questionFocusBlend - questionFocusTarget) < 0.001) {
    _questionFocusBlend = questionFocusTarget;
  }
  const resumeScale = resumeSpeedScale(ts || performance.now());
  // Both flight modes: FREE_QUESTION_SPEED (30 %) while a question waits,
  // back to full speed quickly once it is answered. (Straight mode used to
  // slow to about 3 % on computers: the enemies looked frozen.)
  _freeBase = _freeBase * 0.65 + targetStep * 0.35;
  _freeQ += (questionFocusTarget - _freeQ) * (1 - Math.exp(-frameMs / (questionFocusTarget ? 380 : 150)));
  _frameStep = _freeBase * resumeScale * (1 - _freeQ * (1 - FREE_QUESTION_SPEED)) * introSlowScale(frameMs);
  _lastFrameTs = ts;
  ensureQuestionVisible();
  boostStep(frameMs);
  tuneAdaptivePerformance(ts);

  if (!_cutsceneActive && !_levelEnding && !_tutorialActive) {
    updateTimedPlayXp(frameMs);
  }

  tick += _frameStep;
  advanceShipAnimation(ts || performance.now());

  ctx.globalAlpha = 1;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const shaking = !_cutsceneActive && shakeFrames > 0;
  if (shaking) {
    ctx.save();
    const shakeAmp = performance.now() < _bigShakeUntil ? 22 : (_softShakeAmp || 7);
    ctx.translate((Math.random() - 0.5) * shakeAmp, (Math.random() - 0.5) * shakeAmp);
    shakeFrames--;
    if (shakeFrames <= 0) _softShakeAmp = 0;
  }

  // ── Free flight: steer, camera, the world moves ────────────────────────
  if (_free) freeFlightStep();

  // ── Background ─────────────────────────────────────────────────────────
  updateBackground(_frameStep * boostMult());
  drawBackground(ctx, canvas);

  // ── Weather overlay ────────────────────────────────────────────────────
  if (levelCfg.weather?.overlay) {
    ctx.fillStyle = levelCfg.weather.overlay;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  // The world gently dims only after the first dialogue line appears. The
  // pre-conversation aircraft entrance stays bright and fully visible.
  const dialogueDimTarget = _bossDialogueActive && !_bossDialogueEntrance && !_bossDialogueExit ? 1 : 0;
  const dialogueDimEase = 1 - Math.exp(-frameMs / 260);
  _bossDialogueDim += (dialogueDimTarget - _bossDialogueDim) * dialogueDimEase;
  if (_bossDialogueDim > 0.002) {
    ctx.fillStyle = `rgba(0,0,0,${(_bossDialogueDim * 0.58).toFixed(3)})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  // Smoothly darken only the world background while a question is waiting.
  // Aircraft and projectiles are drawn afterward and remain easy to see.
  if (_questionFocusBlend > 0.001) {
    ctx.fillStyle = `rgba(0,0,0,${(_questionFocusBlend * 0.30).toFixed(3)})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  // ── Speed lines ────────────────────────────────────────────────────────
  if (_speedLines.length === 0) initSpeedLines(canvas.width, canvas.height);
  drawSpeedLines(ctx, canvas.width, canvas.height);

  // Keep the cloud layer alive during cutscenes as well as active gameplay.
  // Boss entrance/dialogue frames return early below, so drawing clouds only
  // in the gameplay branch made them disappear for the whole boss animation.
  updateClouds(_frameStep * (_free ? 1 : boostMult()), canvas.width, canvas.height);
  drawClouds(ctx);
  // Readability (game/readability.js): the world a little darker and less
  // colourful, so the planes and shots drawn next stand out.
  drawWorldDim(ctx, canvas.width, canvas.height);
  if (_duel) { drawDuelArena(ctx, ts || performance.now()); drawDuelLoot(ctx); }   // DUEL: the red dotted circle, its boxes and crates

  if (_cutsceneActive) {
    if (_bossDialogueActive) {
      const dialogueBoss = G.enemies.find(enemy => enemy.active && (enemy.a330Boss || enemy.b52Boss || enemy.kawasakiBoss || enemy.c5Boss || enemy.spaceShuttleBoss));
      const entranceT = _bossDialogueEntrance
        ? Math.max(0, Math.min(1, ((ts || performance.now()) - _bossDialogueEntrance.start) / _bossDialogueEntrance.duration))
        : 1;
      const entranceEase = 1 - Math.pow(1 - entranceT, 3);
      if (dialogueBoss) {
        const savedX = dialogueBoss.x;
        const savedY = dialogueBoss.y;
        const savedAlpha = dialogueBoss.spawnAlpha;
        dialogueBoss.x = canvas.width / 2;
        const bossTargetY = bossRestY(dialogueBoss);
        dialogueBoss.y = -getEnemyDrawSize(dialogueBoss) * 0.56
          + (bossTargetY + getEnemyDrawSize(dialogueBoss) * 0.56) * entranceEase;
        dialogueBoss.spawnAlpha = Math.min(1, entranceT * 1.8);
        drawEnemySprite(ctx, dialogueBoss, 0);
        dialogueBoss.x = savedX;
        dialogueBoss.y = savedY;
        dialogueBoss.spawnAlpha = savedAlpha;
      }
      drawAircraftSprite(
        ctx,
        G.activeAircraft,
        _bossPlayerAnchor?.x ?? G.player.x,
        _bossPlayerAnchor?.y ?? G.player.y,
        _shipFrame,
        1,
        0,
      );
    } else {
      const plane = countdownPlanePosition(ts || performance.now());
      if (_free) drawAircraftCrisp(ctx, G.activeAircraft, plane.x, plane.y, getPlayerSize(), _shipFrame, 1, freeHeading());
      else drawAircraftSprite(ctx, G.activeAircraft, plane.x, plane.y, _shipFrame, 1, 0);
      // DUEL: the other plane flies in too (the countdown).
      if (_duel) { updateDuel(_frameStep / (isTouchMobile() ? 60 : 102), frameMs); drawDuel(ctx, ts || performance.now()); }
    }
    drawWeatherLayer(_frameStep, null);
    if (shaking) ctx.restore();
    _queueFrame();
    return;
  }

  // Clouds were drawn above so they remain below every aircraft and
  // projectile, including during boss cutscenes.
  updateAndDrawWingTrails(frameMs);
  updateAndDrawMapCoins(ctx, canvas.width, canvas.height, _frameStep,
    activeAircraftAbility().magnet ? C130_MAGNET_RADIUS : 0);
  updateAndDrawFuelCans(frameMs);
  withTrail('tanker', () => updateAndDrawTanker(frameMs, ts || performance.now()));
  syncQuestionTimer();   // cheap: writes only when the shown value changes

  // ── Enemy spawn ────────────────────────────────────────────────────────
  const bossFirstShotGraceActive = G.enemies.some(enemy =>
    enemy.active
    && enemy.type === 'boss'
    && enemy.firstShotAt
    && performance.now() < enemy.firstShotAt
  );
  // The first boss shot's grace: no new enemies.
  // Tutorial flying lesson: no enemy plane yet.
  // The C-17 in front of the player: it has the sky for itself.
  const spawnPaused = _duel || bossFirstShotGraceActive || introNoEnemies() || c17OnScreen() || mysteryNoSpawn();   // lightning: 5 s with no enemy
  if (!spawnPaused) {
    spawnTimer -= _frameStep;
    // Keep planes coming one after another: an empty sky brings the next wave
    // right away, and a single plane left shortens the wait.
    if (adaptiveMaxEnemies() > 0) {
      const left = activeRegularEnemyCount();
      if (left === 0) spawnTimer = Math.min(spawnTimer, 10);
      else if (left === 1) spawnTimer = Math.min(spawnTimer, 50);
    }
  }
  // A formation (W, V, X, F-14 line) flies alone: nothing else comes in
  // while one of its planes is still on screen.
  const waveOnScreen = G.enemies.some(e => e.wave && e.active && !e.turncoat);
  if (!spawnPaused && !waveOnScreen && spawnTimer <= 0) {
    const types = RANDOM_ENEMY_TYPES;
    let type = types[Math.floor(Math.random() * types.length)];
    if (type === 'tank' && (Math.random() > APACHE_KEEP_CHANCE
        || G.enemies.some(e => e.type === 'tank' && e.active && !e.turncoat))) {
      type = types.filter(t => t !== 'tank')[Math.floor(Math.random() * (types.length - 1))];
    }
    const activeCount = activeRegularEnemyCount();
    const normalCap = adaptiveMaxEnemies();
    const spawned = [];
    const skyEmpty = activeCount === 0;

    if (type === 'tank') {
      // Apaches now make individual, brief machine-gun ambushes.
      if (activeCount < normalCap) spawned.push(spawnEnemy(canvas.width, 'tank'));
    } else if (type === 'fast') {
      // F-5 waves: a lone F-5, kamikazes, or a crossing X, V or W formation.
      const shape = ['solo', 'kamikaze', 'x', 'v', 'w'][Math.floor(Math.random() * 5)];
      if (shape === 'kamikaze') {
        // 1 or 2 kamikaze F-5s (no guns, they charge the player), one after
        // another from different spots. A second one only from level 20.
        const most = G.currentLevel >= 20 ? 2 : 1;
        const count = Math.min(1 + Math.floor(Math.random() * most), Math.max(1, normalCap - activeCount));
        for (let i = 0; i < count; i++) {
          spawned.push(spawnEnemy(canvas.width, 'fast', { kamikaze: true, kamikazeDelay: i * 160 }));
        }
      } else if (shape === 'solo') {
        // A single F-5 flying straight down from a random position.
        if (activeCount < normalCap) spawned.push(spawnEnemy(canvas.width, 'fast'));
      } else if (shape === 'x') {
        // Crossing waves (only into an empty sky): two pairs, three from
        // level 25. Pairs always remain complete so their paths draw an X.
        const pairCount = G.currentLevel >= 25 ? 3 : 2;
        if (skyEmpty) {
          for (let lane = 0; lane < pairCount; lane++) {
            spawned.push(spawnEnemy(canvas.width, 'fast', { crossSide: -1, crossLane: lane }));
            spawned.push(spawnEnemy(canvas.width, 'fast', { crossSide: 1, crossLane: lane }));
          }
          spawned.forEach(e => { e.wave = true; });
        }
      } else {
        // One V (5 or 7 planes, odd so there is a lead plane at the tip) or
        // one W row (5 to 7 planes), only into an empty sky.
        const count = shape === 'v'
          ? [5, 7][Math.floor(Math.random() * 2)]
          : 5 + Math.floor(Math.random() * 3);
        if (skyEmpty) spawned.push(...spawnF5Formation(shape, count).map(e => Object.assign(e, { wave: true })));
      }
    } else if (type === 'interceptor') {
      // F-14s fly solo, or in a side-by-side line of 2 or 3 into an empty sky.
      const count = [1, 2, 3][Math.floor(Math.random() * 3)];
      if (count === 1 ? activeCount < normalCap : skyEmpty) {
        spawned.push(...spawnF14Line(count).map(e => Object.assign(e, { wave: count > 1 })));
      }
    } else if (activeCount < normalCap) {
      // Independent enemies: F-15 straight runs and randomly turning Mirages.
      // With 5 missiles or more at once (firepowerExtraEnemies), two come in
      // together while there is room: they are shot down faster.
      const together = firepowerExtraEnemies() >= 2 ? 2 : 1;
      for (let i = 0; i < together && activeCount + i < normalCap; i++) {
        // Half of the F-15s and Typhoons are the new models (banked turns and
        // afterburner, game/enemies.js).
        const model = Math.random() < 0.5 ? { basic: 'f15', turner: 'typhoon' }[type] : undefined;
        const e = spawnEnemy(canvas.width, type, { model });
        // Some F-15s carry a homing missile (see HOMING F-15 below).
        if (type === 'basic' && Math.random() < HOMING_F15_CHANCE) e.homingShooter = true;
        spawned.push(e);
      }
    }

    // Free flight: they come from off the screen all around the player.
    if (_free) placeFreeEnemies(spawned, {
      cw: canvas.width, ch: canvas.height, player: G.player, size: getEnemyDrawSize,
      speedK: 0.8 + 0.25 * Math.max(0.6, Math.min(1.8, levelCfg.enemySpeedMult ?? 1)),
    });
    for (const e of spawned) {
      e.speed       *= levelCfg.enemySpeedMult * ENEMY_MOVEMENT_SPEED_SCALE
        * (isTouchMobile() ? TOUCH_ENEMY_SPEED_MULT * (e.type === 'fast' ? TOUCH_F5_EXTRA_SPEED : 1) : 1)
        * screenEnemySpeedMult()
        * (_free ? 1 : STRAIGHT_ENEMY_SPEED * (e.model === 'f15' ? F15_STRAIGHT_SPEED : 1));
      // Same cadence on phone, tablet and computer.
      e.fireRate     = Math.max(30, Math.floor(e.fireRate * levelCfg.enemyFireRateMult));
      e.fireCooldown = 45 + Math.floor(Math.random() * 45);
      // Fixed cadence at 60 fps, independent of level: F-15 and F-5 every
      // 5 s, Eurofighter (the 'turner' sprite) every 3 s.
      const fixedFireRate = FIXED_ENEMY_FIRE_RATE[e.type];
      if (fixedFireRate) {
        e.fireRate = fixedFireRate;
        e.fireCooldown = Math.min(e.fireCooldown, fixedFireRate);
      }
      G.enemies.push(e);
    }
    // Retry sooner when a complete formation could not fit yet.
    spawnTimer = spawned.length ? adaptiveSpawnRate() : 45;
  }
  pruneEnemies(canvas.height + 80);
  withTrail('c17', () => updateAndDrawC17(frameMs));
  an225Step(frameMs);

  // Level-based missile guidance strength and homing probability
  // ── Enemies ────────────────────────────────────────────────────────────
  if (tankerHold() || mysteryJamActive()) calmKamikazes(G.enemies);   // refuelling / radar jamming: no kamikaze charges the player
  const movers = G.enemies.filter(e => !e.turncoat && !e.mysJam);   // jammed: moved by game/mystery.js
  const enemyTarget = _stealthActive || G.lives <= 0 || mysteryJamActive() ? null : G.player;
  const jamSlow = activeAircraftAbility().jam ? enemySpeedMultFor : null;
  powerBeforeEnemyMove();   // frozen planes stay put, a slowed boss is slower
  if (_free) {
    updateFreeEnemies(movers.filter(e => e.fly), {
      step: _frameStep, tick, cw: canvas.width, ch: canvas.height, player: G.player, playerSize: getPlayerSize(),
      speedMultFn: jamSlow, target: enemyTarget, lockFrames: KAMIKAZE_LOCK_FRAMES,
    });
    // The paratroopers keep their place in the sky: they move with the
    // world (they never follow the player), even while a question waits.
    const s = freeShift();
    for (const e of movers) {
      if (e.type !== 'soldier') continue;
      e.dropX += s.x; e.laneX += s.x; e.x += s.x; e.y += s.y;
    }
    updateEnemies(movers.filter(e => !e.fly), canvas.width, canvas.height, _frameStep, jamSlow, enemyTarget);
    powerAfterEnemyMove(freeShift());
  } else {
    updateEnemies(movers, canvas.width, canvas.height, _frameStep, jamSlow, enemyTarget);
    powerAfterEnemyMove();
  }
  // Draw regular enemies first and bosses last. Keep G.enemies untouched so
  // collision, targeting, and spawn logic retain their original data order.
  const layeredEnemies = [
    ...G.enemies.filter(enemy => enemy.type !== 'boss'),
    ...G.enemies.filter(enemy => enemy.type === 'boss'),
  ];
  for (const e of layeredEnemies) {
    setPlaneOwner(e);   // its wing-tip trails (withTrail)
    if (!e.active) continue;
    if (e.turncoat) { updateAndDrawTurncoat(e, frameMs); continue; }
    // Free flight: a plane far off the screen is neither drawn nor fires.
    if (_free && e.type !== 'boss' && !onScreen(e, canvas.width, canvas.height, getEnemyDrawSize(e) * 0.6)) continue;

    if (e.type === 'boss') {
      if (e.holdEntry) continue;   // not on screen yet (START / BOSS ALERT)
      if (e.a330Boss || e.b52Boss || e.kawasakiBoss || e.c5Boss || e.spaceShuttleBoss) {
        bossLook(e);
        if (e.entryActive) {
          e.entryProgress = Math.min(1, e.entryProgress + _frameStep / 150);
          const p = e.entryProgress;
          const eased = p * p * (3 - 2 * p);
          e.spawnAlpha = Math.min(1, p * 2.2);
          e.x = canvas.width / 2;
          e.entryTargetY = bossRestY(e);   // follows a resize / rotation mid-entry
          e.y = e.entryStartY + (e.entryTargetY - e.entryStartY) * eased;
          if (p >= 1) {
            e.entryActive = false;
            e.spawnAlpha = 1;
            e.y = e.entryTargetY;
            e._targetY = e.y;
          }
        }
        if (e.entryActive || !e.combatActive) {
          if (!e.entryActive) clampBossOnScreen(e);
          drawEnemySprite(ctx, e, 0);
          continue;
        }
        if (e.a330Boss) {
          // Ten-second A330 cycle: five seconds protected, five exposed.
          const wasDefenseActive = e.antiMissileActive;
          e.antiMissileCycle = (e.antiMissileCycle + _frameStep) % 600;
          e.antiMissileActive = e.antiMissileCycle < 300;
          if (wasDefenseActive && !e.antiMissileActive) e.a330SalvoCooldown = 0;

          if (!e.antiMissileActive) {
            e.a330SalvoCooldown -= _frameStep;
            if (e.a330SalvoCooldown <= 0 && bossMayFire(e)) {
              const missileSpeed = (isTouchMobile() ? 3.8 : 2.8) * MISSILE_SPEED_SCALE;
              const aim = enemyAimTarget(e);
              for (const spread of [-52, 0, 52]) {
                const gun = bossGun(e, spread * 0.65, 22);
                const targetX = aim.x + spread;
                const missile = createMissile(gun.x, gun.y, targetX, aim.y, missileSpeed, e.id, '#ef4444');
                G.enemyMissiles.push(missile);
              }
              SFX.missile();
              e.a330SalvoCooldown = 300;
            }
          }
        } else {
          // Gunship cycle: five seconds firing, then ten seconds resting.
          e.b52LaserCycle = (e.b52LaserCycle + _frameStep) % (BOSS_LASER_FIRE_FRAMES + BOSS_LASER_REST_FRAMES);
          const firing = e.b52LaserCycle < BOSS_LASER_FIRE_FRAMES;
          const previousAim = e.b52TurretAim || 0;
          const aimSpeed = (23 / 90) * _frameStep;
          if (firing) {
            // Track the player's horizontal position. Values from -23 to +23
            // map directly onto the supplied center-to-left/right frames.
            const trackingRange = Math.max(1, canvas.width * 0.34);
            const rawTargetAim = ((G.player.x - e.x) / trackingRange) * 23;
            const targetAim = Math.max(-23, Math.min(23, rawTargetAim));
            const delta = targetAim - previousAim;
            e.b52TurretAim = previousAim + Math.sign(delta) * Math.min(Math.abs(delta), aimSpeed);
            e.bossTurretOn = true;   // its sheet's turret sweeps (bossLook)
            e.b52LaserCooldown -= _frameStep;
            if (e.b52LaserCooldown <= 0 && bossMayFire(e)) {
              const gunOffsets = e.kawasakiBoss ? [-34, 34] : e.spaceShuttleBoss ? [-7, 7] : [0];
              const aim = enemyAimTarget(e);
              for (const gunOffset of gunOffsets) {
                const gun = bossGun(e, gunOffset, 22);
                const laser = createMissile(gun.x, gun.y, aim.x, aim.y, 7.6 * MISSILE_SPEED_SCALE, e.id, '#ff2020');
                laser.type = 'enemy-laser';
                G.enemyMissiles.push(laser);
              }
              SFX.missile('laser');
              e.b52LaserCooldown = 18;
            }
          } else {
            // Smoothly bring the gun back to the middle while the B-52 rests.
            e.b52TurretAim = previousAim - Math.sign(previousAim)
              * Math.min(Math.abs(previousAim), aimSpeed);
            e.bossTurretOn = false;
            e.b52LaserCooldown = Math.min(e.b52LaserCooldown, 18);
          }
        }
      // Other milestone bosses retain their existing burst pattern.
      } else if (e.bossPhase === 'pause') {
        e.bossPauseTimer -= _frameStep;
        if (e.bossPauseTimer <= 0) {
          e.bossPhase    = 'burst';
          e.bossBurstFired = 0;
          e.bossBurstTimer = 0;
        }
      } else {
        e.bossBurstTimer -= _frameStep;
        if (e.bossBurstTimer <= 0
          && e.bossBurstFired < e.bossBurstMax
          && bossMayFire(e)) {
          const ms = (e._missileSpd ?? 2.5) * (isTouchMobile() ? 1.45 : 1) * MISSILE_SPEED_SCALE;
          const mc = e._missileColor ?? '#ef4444';
          const gun = bossGun(e, 0, getEnemyDrawSize(e) * 0.30);
          const aim = enemyAimTarget(e);
          const em = createMissile(gun.x, gun.y, aim.x, aim.y, ms, e.id, mc);
          G.enemyMissiles.push(em);
          SFX.missile();
          e.bossBurstFired++;
          e.bossBurstTimer = e._burstInterval ?? 28;
        }
        if (e.bossBurstFired >= e.bossBurstMax) {
          e.bossPhase      = 'pause';
          e.bossPauseTimer = e._pauseFrames ?? 300;
        }
      }

      // ── Boss movement ──────────────────────────────────────────────────
      // Slowed by the ice rocket (game/missile-powers.js): a shorter step.
      const bossStep = _frameStep * (e.powerSlow ? POWER_SETTINGS.ice.bossSlowFactor : 1);
      if (_free) {
        // Free flight: it flies like a real plane and always chases the
        // player, trying to sit on its tail (game/free-flight.js bossChase).
        bossChase(e, { step: bossStep, player: G.player, playerSize: getPlayerSize(), size: getEnemyDrawSize(e) });
      } else {
      e._moveTimer -= _frameStep;
      if (e._moveTimer <= 0) {
        const m     = canvas.width * (1 - e._xRange) / 2;
        const randX = m + Math.random() * (canvas.width - m * 2);
        // Higher milestones blend target toward player X (more threatening)
        e._targetX  = randX + (G.player.x - randX) * (e._trackX ?? 0);
        const yLo   = canvas.height * (e._yMinF ?? 0.08);
        const yHi   = canvas.height * (e._yMaxF ?? 0.28);
        e._targetY  = yLo + Math.random() * (yHi - yLo);
        e._moveTimer = (e._moveInterval ?? 110) + Math.floor(Math.random() * 20) - 10;
      }
      // Velocity + damping — gradual acceleration and natural deceleration
      const spd = e._moveSpeed ?? 0.010;
      e._vx = (e._vx ?? 0) * 0.90 + (e._targetX - e.x) * spd;
      e._vy = (e._vy ?? 0) * 0.90 + (e._targetY - e.y) * spd;
      e.x += e._vx * bossStep;
      e.y += e._vy * bossStep;
      // Hard constraint: boss always stays in front of (above) the player
      const frontY = G.player.y - 110;
      if (e.y > frontY) {
        e.y = frontY;
        if (e._targetY > frontY) e._targetY = frontY * 0.8;
      }
      clampBossOnScreen(e);
      // It banks (its sheet) as it slides sideways.
      e.bossBankWant = Math.max(-1, Math.min(1, (e._vx || 0) * 0.55));
      }

    } else {
      const fireTop = canvas.height * 0.08;
      const fireBot = Math.min(canvas.height * 0.78, G.player.y - 80);
      const inFireZone = _free ? freeCanFire(e, canvas.width, canvas.height, G.player, getPlayerSize())
        : e.y > fireTop && e.y < fireBot;
      if (guidedBreakActive() || aimLessonHoldsFire() || _levelEnding || tankerHold() || powerHoldsFire(e)) {
        // Beginner practice break after question 5, the two aiming lessons
        // and the end of the game (MISSION COMPLETE): enemies fly, none fires.
      } else if (e.type === 'soldier') {
        fireSoldierGun(e);
      } else if (e.type === 'interceptor') {
        // F-14 exclusive weapon: one straight red laser every 0.2 seconds
        // (12 simulation frames), in 3 s volleys separated by 3 s pauses
        // (180 frames each; the cycle only runs while in the fire zone).
        // Question slow motion also slows this cadence.
        e.laserCooldown -= _frameStep;
        if (inFireZone) e.f14CycleT = ((e.f14CycleT || 0) + _frameStep) % 360;
        const f14Firing = (e.f14CycleT || 0) < 180;
        if (e.laserCooldown <= 0 && inFireZone && f14Firing && !_stealthActive) {
          const laserSpeed = (isTouchMobile() ? 8.8 : 7.4) * MISSILE_SPEED_SCALE;
          const g = enemyGun(e, 0.28), far = _free ? noseOf(e, getEnemyDrawSize(e), 20) : { x: e.x, y: canvas.height + 100 };
          const laser = createMissile(g.x, g.y, far.x, far.y, laserSpeed, e.id, '#ff2020');
          laser.type = 'enemy-laser';
          G.enemyMissiles.push(laser);
          e.laserCooldown += 12;
          SFX.missile('laser');
        } else if (e.laserCooldown <= 0) {
          e.laserCooldown = 1;
        }
      } else if (e.pathType === 'apache-ambush') {
        // Rapid short machine-gun bursts while the Apache is hovering.
        if (e.apachePhase === 'hover' && !_stealthActive) {
          e.apacheGunCooldown -= _frameStep;
          if (e.apacheGunCooldown <= 0) {
            if (e.apacheBurstRemaining <= 0) e.apacheBurstRemaining = 7;
            const gun = enemyGun(e, 0.24);
            const muzzleX = gun.x + (Math.random() - 0.5) * 10;
            const aim = enemyAimTarget(e);
            const targetX = aim.x + (Math.random() - 0.5) * 26;
            const bullet = createMissile(muzzleX, gun.y, targetX, aim.y, 8.5 * MISSILE_SPEED_SCALE, e.id, '#ffd34d');
            bullet.type = 'enemy-machine-gun';
            G.enemyMissiles.push(bullet);
            SFX.missile('gun');
            e.apacheBurstRemaining--;
            e.apacheGunCooldown = e.apacheBurstRemaining > 0 ? 5 : 72;
          }
        }
      } else if (e.kamikaze) {
        // Kamikaze F-5: no weapon, the plane itself is the threat.
      } else if (e.homingShooter) {
        // Homing F-15: locks on (red ring + beeps), then fires one missile
        // that follows the player - dodgeable, like the kamikaze F-5.
        e.fireCooldown -= _frameStep;
        if (e.homingLockT != null) {
          e.homingLockT += _frameStep;
          if (e.homingLockT >= HOMING_LOCK_FRAMES) {
            e.homingLockT = null;
            if (inFireZone && !_stealthActive) {
              const gun = enemyGun(e, 0.30);
              const aim = enemyAimTarget(e);
              const speed = (isTouchMobile() ? 3.2 : 2.3) * MISSILE_SPEED_SCALE;
              const em = createMissile(gun.x, gun.y, aim.x, aim.y, speed, e.id, '#ff3b30');
              em.type = 'enemy-homing';
              em.age = 0;
              G.enemyMissiles.push(em);
              SFX.missile('missile');
            }
          }
        } else if (e.fireCooldown <= 0 && inFireZone && !_stealthActive) {
          e.fireCooldown = e.fireRate;
          e.homingLockT = 0;
          SFX.kamikazeLock?.();
        } else if (e.fireCooldown <= 0) {
          e.fireCooldown = 18;
        }
      } else {
        e.fireCooldown -= _frameStep;
      if (e.fireCooldown <= 0 && inFireZone && !_stealthActive) {
        e.fireCooldown = e.fireRate;
        const burstCount = 1;
        // F-5s fire faster blue laser dots instead of red missiles.
        const isBlueDot = e.type === 'fast';
        const enemyMissileSpeed = (isTouchMobile() ? 3.8 : 2.5) * MISSILE_SPEED_SCALE * (isBlueDot ? 1.6 : 1);
        const gun = enemyGun(e, 0.30);
        const muzzleY = gun.y;
        const aim = enemyAimTarget(e);
        for (let i = 0; i < burstCount; i++) {
          const spread = (i - (burstCount - 1) / 2) * 28;
          const launchX = gun.x + spread * 0.22;
          const targetX = aim.x + spread;
          const em = createMissile(launchX, muzzleY, targetX, aim.y, enemyMissileSpeed, e.id, isBlueDot ? '#38bdf8' : '#ef4444');
          if (isBlueDot) em.type = 'enemy-blue-dot';
          G.enemyMissiles.push(em);
        }
        SFX.missile(isBlueDot ? 'laser' : 'missile');
      } else if (e.fireCooldown <= 0) {
        e.fireCooldown = 18;
      }
      }
    }

    const ox = e.shakeTick > 0 ? (Math.random() - 0.5) * 5 : 0;
    const origX = e.x;
    e.x += ox;
    const bankAngle = (e.vx || 0) * 0.13;
    if (e.kamikaze && e.kamikazePhase !== 'enter' && e.kamikazePhase !== 'pass') drawKamikazeMark(e);
    if (e.homingLockT != null) drawLockRing(e, e.homingLockT, HOMING_LOCK_FRAMES);
    // Its shadow (flying above the scenery) and, for a real enemy, a thin
    // dark outline so it stands out (game/readability.js).
    // Frozen by the ice rocket: the plane is tinted ice blue.
    const drawPlane = () => (e.powerFreeze
      ? drawFrozenPlane(ctx, e, getEnemyDrawSize(e), c => drawEnemySprite(c, e, bankAngle))
      : drawEnemySprite(ctx, e, bankAngle));
    if (e.turncoat) withPlaneShadow(ctx, getEnemyDrawSize(e), drawPlane);
    else withEnemyOutline(ctx, getEnemyDrawSize(e), drawPlane);
    drawPowerOnEnemy(ctx, e, getEnemyDrawSize(e));   // a burning plane's flames
    if (e.a330Boss && e.antiMissileActive) {
      const radius = e.antiMissileRadius || getEnemyDrawSize(e) * 0.78;
      const pulse = 0.5 + 0.5 * Math.sin((e.antiMissileCycle || 0) * 0.13);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = `rgba(56,189,248,${0.48 + pulse * 0.34})`;
      ctx.lineWidth = 3;
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(e.x, e.y, radius * (0.94 + pulse * 0.06), 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = '#38bdf8';
      ctx.fill();
      ctx.restore();
    }
    e.x = origX;

    // Physical aircraft collision. Use an ellipse that follows the visible
    // sprite sizes, rather than the much smaller logical enemy size.
    // (Free flight: the boss flies on the player's tail, above or below it.)
    if (_invincible <= 0 && !_stealthActive && e.active && !(_free && e.type === 'boss')) {
      const enemyDrawSize = getEnemyDrawSize(e);
      const playerDrawSize = getPlayerSize();
      const dx = e.x - G.player.x;
      const dy = e.y - G.player.y;
      const hitWidth = enemyDrawSize * 0.34 + playerDrawSize * 0.30;
      const hitHeight = enemyDrawSize * 0.38 + playerDrawSize * 0.34;
      const aircraftTouching =
        (dx * dx) / (hitWidth * hitWidth) +
        (dy * dy) / (hitHeight * hitHeight) <= 1;
      if (aircraftTouching) onEnemyAircraftCollision(e);
    }

    if (e.label) {
      ctx.fillStyle    = 'rgba(255,255,255,0.8)';
      ctx.font         = isTouchMobile() ? 'bold 8px monospace' : 'bold 9px monospace';
      ctx.textAlign    = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(e.label, e.x + ox, e.y - e.size - 6);
    }
  }
  setPlaneOwner(null);

  // ── Player missiles — fixed path after launch ─────────────────────────────
  // ── Enemy missiles (with level-based guidance) ─────────────────────────
  updatePlayerAutoFire(ts || performance.now());
  // Free flight: a new shot also has the plane's own speed (it flies on the
  // map; the map moves with the camera).
  if (_free) {
    const v = freeVelocity();
    for (const m of G.missiles) if (!m.onMap) { m.onMap = true; m.vx += v.x; m.vy += v.y; }
  }
  const freeReach = Math.hypot(canvas.width, canvas.height) * 0.9;
  updateMissiles(G.missiles, missile => {
    for (const enemy of G.enemies) {
      if (!enemy.active || enemy.turncoat) continue;
      const enemyDrawSize = getEnemyDrawSize(enemy);
      if (enemy.a330Boss && enemy.antiMissileActive) {
        const shieldRadius = enemy.antiMissileRadius || enemyDrawSize * 0.78;
        const shieldDx = missile.x - enemy.x;
        const shieldDy = missile.y - enemy.y;
        if ((missile.shieldBounceUntil || 0) <= tick &&
            shieldDx * shieldDx + shieldDy * shieldDy <= shieldRadius * shieldRadius) {
          const distance = Math.hypot(shieldDx, shieldDy) || 1;
          const normalX = shieldDx / distance;
          const normalY = shieldDy / distance;
          const velocityAlongNormal = missile.vx * normalX + missile.vy * normalY;
          missile.vx = (missile.vx - 2 * velocityAlongNormal * normalX) * 1.06;
          missile.vy = (missile.vy - 2 * velocityAlongNormal * normalY) * 1.06;
          // Place it just outside the energy field so it cannot become stuck
          // bouncing repeatedly on the same shield edge.
          missile.x = enemy.x + normalX * (shieldRadius + 5);
          missile.y = enemy.y + normalY * (shieldRadius + 5);
          missile.shieldBounceUntil = tick + 10;
          // A deflected homing missile would steer straight back into the
          // shield and bounce forever; it flies off in a straight line instead.
          missile.homing = false;
          spawnHitSpark(G.particles, missile.x, missile.y);
          return false;
        }
      }
      const hitHalfWidth = Math.max(28, enemyDrawSize * 0.48);
      const hitHalfHeight = Math.max(25, enemyDrawSize * 0.44);
      const dx = missile.x - enemy.x;
      const dy = missile.y - enemy.y;
      const insideAircraft =
        (dx * dx) / (hitHalfWidth * hitHalfWidth) +
        (dy * dy) / (hitHalfHeight * hitHalfHeight) <= 1;
      if (insideAircraft) {
        onMissileHit(enemy, missile);
        return true;
      }
    }
    if (hitMysteryBox(missile, mysteryRoll)) return true;
    return hitAirdrop(missile);
  }, _frameStep, (activeAircraftAbility().homing || homingUpgradeOwned() || coopBotAbility()?.homing)
    ? m => (m.allyHoming ? nearestEnemyTo(m.x, m.y) : nearestEnemyAheadOf(m))
    : m => (m.allyHoming ? nearestEnemyTo(m.x, m.y) : null),
  // A homing missile with no aircraft left to chase blows itself up.
  m => spawnMissileExplosion(G.particles, m.x, m.y, m.type || 'default', 10),
  _free ? m => Math.hypot(m.x - G.player.x, m.y - G.player.y) > freeReach : null);
  drawMissiles(ctx, G.missiles, false);

  for (let i = G.enemyMissiles.length - 1; i >= 0; i--) {
    const m  = G.enemyMissiles[i];
    const dx = m.x - G.player.x, dy = m.y - G.player.y;
    if (playerShieldActive(ts || performance.now())) {
      const shieldRadius = getPlayerSize() * 0.62;
      if ((m.playerShieldBounceUntil || 0) <= tick && dx * dx + dy * dy <= shieldRadius * shieldRadius) {
        const distance = Math.hypot(dx, dy) || 1;
        const normalX = dx / distance;
        const normalY = dy / distance;
        const velocityAlongNormal = m.vx * normalX + m.vy * normalY;
        m.vx = (m.vx - 2 * velocityAlongNormal * normalX) * 1.06;
        m.vy = (m.vy - 2 * velocityAlongNormal * normalY) * 1.06;
        m.x = G.player.x + normalX * (shieldRadius + 5);
        m.y = G.player.y + normalY * (shieldRadius + 5);
        m.playerShieldBounceUntil = tick + 10;
        spawnHitSpark(G.particles, m.x, m.y);
        continue;
      }
    }
    // F-16 ESQUIVE: enemy shots near the aircraft are pushed sideways so they
    // swerve around it, and cannot hit while the skill is active.
    const evading = aircraftSkillActive('evade', ts || performance.now())
      && dx * dx + dy * dy < F16_EVADE_RADIUS * F16_EVADE_RADIUS;
    if (evading) {
      const side = dx !== 0 ? Math.sign(dx) : (Math.random() < 0.5 ? -1 : 1);
      m.vx += side * 0.9 * _frameStep;
    }
    if (!_stealthActive && !evading && dx * dx + dy * dy < 22 * 22) {
      G.enemyMissiles.splice(i, 1);
      if (playerImmune()) {   // immune (question / 3 s after answering): the shot fizzles
        spawnHitSpark(G.particles, m.x, m.y);
        continue;
      }
      onEnemyMissileHit();
      break;
    }
    const out = _free ? 160 : 0;
    if (m.y > canvas.height + 40 + out || m.y < -80 - out || m.x < -60 - out || m.x > canvas.width + 60 + out) {
      G.enemyMissiles.splice(i, 1); continue;
    }
    // Mystery box flares: a shot close to the plane is caught by a decoy.
    if (mysteryFlaresActive() && dx * dx + dy * dy < (getPlayerSize() * 1.4) ** 2) {
      spawnExplosion(G.particles, m.x, m.y, '#ffb13b', 8);
      G.enemyMissiles.splice(i, 1);
      continue;
    }
    if (m.type === 'enemy-homing') steerHomingMissile(m);
    m.x += m.vx * _frameStep;
    m.y += m.vy * _frameStep;
    m.boltFrame = 0;

  }
  drawMissiles(ctx, G.enemyMissiles, true);

  // ── Machine gun (F/A-18) ───────────────────────────────────────────────
  // ── Particles ──────────────────────────────────────────────────────────
  updateParticles(G.particles);
  drawParticles(ctx, G.particles);
  updateMissilePowers(_frameStep);   // burning planes, fire jumping (game/missile-powers.js)
  drawMissilePowers(ctx);
  drawBossDeaths(ts || performance.now());

  const nowForNuke = ts || performance.now();
  if (_nukeSweepUntil > nowForNuke) applyNuke();
  updateNukeButton(nowForNuke);

  // ── Player ─────────────────────────────────────────────────────────────
  if (_invincible > 0) _invincible = Math.max(0, _invincible - _frameStep);   // in 60 fps frames
  // B-2 FURTIF ends with the button's real-time countdown, not a frame count
  // (frames run faster on 120 Hz screens and stop during questions).
  // It also switches off while the skill is paused and back on after.
  if (aircraftSkill()?.id === 'stealth') _stealthActive = aircraftSkillActive('stealth', ts || performance.now());
  const prevX = G.player.x;
  if (!_free) {
    updatePlayerMovement();
    holdPlayerOnTanker();   // connected to the tanker: held under the basket
  }
  // Free flight: the turn drives the roll pictures (and the lean).
  const _moveDelta = _free ? freeTurn() * 1.5 : G.player.x - prevX;
  SFX.engineThrottle(Math.abs(_moveDelta) / 5);   // revs up while moving (keys or touch)
  const _targetTilt = _moveDelta > 0.5 ? 0.349 : _moveDelta < -0.5 ? -0.349 : 0;
  _bankTilt += (_targetTilt - _bankTilt) * Math.min(1, 0.1 * _turnRate());
  if (Math.abs(_bankTilt) < 0.001) _bankTilt = 0;
  const bankAngle = _bankTilt;
  // Aircraft with hand-drawn turn art (see hasTurnArt()) play a full roll
  // while turning left/right, instead of the generic flat-sprite rotation
  // every other aircraft still uses. Each direction: hold frames 0-9 while
  // turning, then frames 10-19 unwind back to level once the player lets go.
  const isTurningRightWithRollArt = hasTurnArt(G.activeAircraft, 'right') && _moveDelta > 0.5;
  const isTurningLeftWithRollArt  = hasTurnArt(G.activeAircraft, 'left')  && _moveDelta < -0.5;
  if (isTurningRightWithRollArt) {
    _turnRightFrame = Math.min(9, _turnRightFrame + _frameStep * 0.4);
  } else if (_turnRightFrame > 0) {
    _turnRightFrame += _frameStep * 0.4;
    if (_turnRightFrame >= 20) _turnRightFrame = 0;
  }
  if (isTurningLeftWithRollArt) {
    _turnLeftFrame = Math.min(9, _turnLeftFrame + _frameStep * 0.4);
  } else if (_turnLeftFrame > 0) {
    _turnLeftFrame += _frameStep * 0.4;
    if (_turnLeftFrame >= 20) _turnLeftFrame = 0;
  }
  // True while either turning (0-9) or unwinding (10-19) — normal flat-sprite
  // rendering only resumes once the relevant frame counter is back to 0.
  const showTurnRightRollArt = _turnRightFrame > 0;
  const showTurnLeftRollArt  = _turnLeftFrame > 0;
  const flashAlpha = _invincible > 0
    ? (Math.floor(_invincible / 6) % 2 === 0 ? 1.0 : 0.25)
    : _stealthActive
      ? 0.28 + 0.12 * Math.sin(tick * 0.18)  // slow ghost pulse
      : 1.0;

  const playerFloat = playerFloatOffset();
  const resumeOffset = resumePlaneOffset(ts || performance.now());
  const playerDrawX = G.player.x + playerFloat.x + resumeOffset.x;
  const playerDrawY = G.player.y + playerFloat.y + resumeOffset.y;
  updateAircraftTurboButton(ts || performance.now());
  updateAircraftRegen(ts || performance.now());
  const shootingPlan = activeShootingPlan();

  // Render the parachute crate and its destruction effect behind the
  // player's aircraft (the A400M carrier is drawn last, above everything).
  // (the practice's short real part: the crate does not wait for the C-17)
  updateAirdrop(c17OnScreen() && airdropCanWait() && !_guidedReal ? 0 : _frameStep, canvas.width, canvas.height,
    activeAircraftAbility().magnet ? C130_MAGNET_RADIUS : 0, freeAirdropEnv());
  // Airdrop crate held the (extremely rare) nuke: launch the nuclear strike.
  if (G.airdropNukePending) {
    G.airdropNukePending = false;
    launchNuke({ spareBosses: true });
  }
  // Airdrop crate held air support: a B-2 joins for 10 s.
  if (G.airdropSupportPending) {
    G.airdropSupportPending = false;
    startAirSupport(ts || performance.now());
  }
  updateFuel(frameMs);   // game/fuel.js: burns while the plane flies
  updateGameCurrencyHUD();
  if (!isTutorialActive() && G.lives > _maxLives) {
    _maxLives = G.lives;
  }
  if (_lastHudLives !== G.lives) {
    _lastHudLives = G.lives;
    updateLivesHUD();
  }
  updateAndDrawAnBombs();
  withTrail('a400m', () => drawAirdrop(ctx, canvas.width, canvas.height));
  if (_mysteryOn) { const menv = mysteryEnv(); updateMystery(_frameStep, menv); drawMystery(ctx, menv); }
  withTrail('air', () => updateAndDrawAirSupport(ts || performance.now()));
  withTrail(_coop || 'coop', () => updateAndDrawCoop(ts || performance.now()));
  // DUEL: the other plane, the missiles, the hits, the boxes and crates of
  // the red circle (game/duel.js).
  if (_duel) {
    updateDuel(_frameStep / (isTouchMobile() ? 60 : 102), frameMs);
    withTrail('duel', () => drawDuel(ctx, ts || performance.now()));
    updateDuelAlliesHud();
  }

  // Escort planes of the wingmen shot types (game/wingmen.js): they fly in
  // from both sides once the countdown is over (the loop starts again when
  // the cutscene ends), then roam beside the player on their own.
  if (!_playerDestroyed && shootingPlan?.wingmen) {
    const now = ts || performance.now();
    if (!wingmenIn() && !_cutsceneActive) startWingmenEntry(now);   // a start without countdown
    withTrail('esc', () => drawEscorts(now, playerDrawX, playerDrawY, _frameStep, flashAlpha));
  }

  if (_fuelCrash) drawFuelCrash(ts || performance.now());
  if (!_playerDestroyed && !_fuelCrash) {
    // The plane with its shadow below it (game/readability.js).
    withTrail(G.player, () => withPlaneShadow(ctx, getPlayerSize(), () => {
      if (_free) {
        // Turned toward its heading, crisp; planes without roll pictures
        // lean a little (narrower) in the turns.
        const sz = getPlayerSize(), h = freeHeading();
        if (showTurnRightRollArt) drawAircraftCrisp(ctx, G.activeAircraft, playerDrawX, playerDrawY, sz, _turnRightFrame, flashAlpha, h, 1, 'right');
        else if (showTurnLeftRollArt) drawAircraftCrisp(ctx, G.activeAircraft, playerDrawX, playerDrawY, sz, _turnLeftFrame, flashAlpha, h, 1, 'left');
        else drawAircraftCrisp(ctx, G.activeAircraft, playerDrawX, playerDrawY, sz, _shipFrame, flashAlpha, h, 1 - Math.abs(freeTurn()) * 0.16);
        return;
      }
      if (showTurnRightRollArt) {
        const sz = getPlayerSize();
        drawFrame(ctx, shipSpriteKey(G.activeAircraft, 'right'), _turnRightFrame, playerDrawX, playerDrawY, sz, sz, { alpha: flashAlpha });
      } else if (showTurnLeftRollArt) {
        const sz = getPlayerSize();
        drawFrame(ctx, shipSpriteKey(G.activeAircraft, 'left'), _turnLeftFrame, playerDrawX, playerDrawY, sz, sz, { alpha: flashAlpha });
      } else {
        drawAircraftSprite(ctx, G.activeAircraft, playerDrawX, playerDrawY, _shipFrame, flashAlpha, bankAngle);
      }
    }));
    if (playerShieldActive(ts || performance.now())) {
      const radius = getPlayerSize() * 0.62;
      const pulse = 0.5 + 0.5 * Math.sin(tick * 0.13);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = accentRgba(0.55 + pulse * 0.35);   // accent cyan (utils/accent.js)
      ctx.lineWidth = 3;
      ctx.shadowColor = accent().main;
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(playerDrawX, playerDrawY, radius * (0.95 + pulse * 0.05), 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 0.2;
      ctx.fillStyle = accent().main;
      ctx.fill();
      ctx.restore();
    }
    // 3 s immunity after an answer: a soft golden ring, fading at the end.
    const immuneLeft = _duel ? 0 : _answerImmuneUntil - (ts || performance.now());   // DUEL: no answer immunity
    if (immuneLeft > 0) {
      const fade = Math.min(1, immuneLeft / 800);
      const pulse = 0.5 + 0.5 * Math.sin(tick * 0.2);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = fade * (0.45 + pulse * 0.3);
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 2.5;
      ctx.shadowColor = '#fbbf24';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(playerDrawX, playerDrawY, getPlayerSize() * (0.6 + pulse * 0.03), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    if (aircraftSkillActive('evade', ts || performance.now())) {
      // F-16 ESQUIVE: a spinning dashed green ring shows the dodge zone.
      ctx.save();
      ctx.strokeStyle = 'rgba(134,239,172,0.8)';
      ctx.lineWidth = 2;
      ctx.shadowColor = '#4ade80';
      ctx.shadowBlur = 10;
      ctx.setLineDash([10, 8]);
      ctx.lineDashOffset = -tick * 0.8;
      ctx.beginPath();
      ctx.arc(playerDrawX, playerDrawY, getPlayerSize() * 0.7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  ctx.globalAlpha = 1;

  // ── Manual aim: dotted line from the player's nose ─────────────────────
  updateAim();
  if (!_playerDestroyed) drawAimLine(playerDrawX, playerDrawY);
  if (!_playerDestroyed && _introFly) drawIntroFlyArrow(playerDrawX, playerDrawY);
  drawBoostScreen();
  if (_free && !_playerDestroyed) drawFreeArrows(ts || performance.now());
  if (!_playerDestroyed && _ctl) drawCtlTutorial(playerDrawX, playerDrawY);
  if (_aimLesson) drawAimLessonTarget();

  // ── Weather (rain, storm, fog, snow…) over the whole playfield ──────────
  const weatherTarget = !_cutsceneActive && !_playerDestroyed ? G.player : null;
  for (const event of drawWeatherFx(ctx, canvas.width, canvas.height, _frameStep, weatherTarget)) {
    if (event.type === 'bolt') onLightningBolt(event.points);
  }
  SFX.weatherWind(windIntensity());
  ctx.globalAlpha = 1;

  // ── Tanker and A400M airdrop carrier: above everything, every plane ────
  drawTankerLayer();
  if (_free) {
    // The carrier crosses the screen in its own direction (_freeAirA).
    const H = freeAirH();
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate(_freeAirA);
    ctx.translate(-canvas.width / 2, -H / 2);
    drawAirdropCarrier(ctx, canvas.width, H);
    ctx.restore();
  } else drawAirdropCarrier(ctx, canvas.width, canvas.height);

  if (shaking) ctx.restore();

  // ── Virtual joystick indicator (touch only) ────────────────────────────
  if (_jsOrigin && _jsCurrent) {
    const dx   = _jsCurrent.x - _jsOrigin.x;
    const dy   = _jsCurrent.y - _jsOrigin.y;
    const dist = Math.min(Math.hypot(dx, dy), JS_RADIUS);
    const knobX = _jsOrigin.x + (dist > 0 ? (dx / Math.hypot(dx, dy)) * dist : 0);
    const knobY = _jsOrigin.y + (dist > 0 ? (dy / Math.hypot(dx, dy)) * dist : 0);
    ctx.save();
    // Outer ring
    ctx.globalAlpha = 0.22;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth   = 2;
    ctx.beginPath(); ctx.arc(_jsOrigin.x, _jsOrigin.y, JS_RADIUS, 0, Math.PI * 2); ctx.stroke();
    // Knob
    ctx.globalAlpha = 0.38;
    ctx.fillStyle   = '#00d4ff';
    ctx.beginPath(); ctx.arc(knobX, knobY, 22, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // ── Nuke missile flight (before the blast) ─────────────────────────────
  if (_nukeMissileAnim > 0) {
    const p = 1 - _nukeMissileAnim / NUKE_MISSILE_FRAMES;          // 0 → 1
    SFX.nukeFlight(p);
    const ease = p * p * (3 - 2 * p);
    // Straight up from the aircraft, never sideways.
    const x = _nukeMissileFrom.x;
    const y = _nukeMissileFrom.y + (nukeBlastPoint().y - _nukeMissileFrom.y) * ease;
    // Grows as if it rises toward the screen, then shrinks back as if it
    // falls away again before hitting.
    const lift = Math.sin(p * Math.PI);
    const size = Math.min(canvas.width, canvas.height) * (0.12 + 0.3 * lift);
    // The 12-frame sheet is the missile spinning on itself; loop it quickly.
    const spinFrame = Math.floor(p * NUKE_MISSILE_FRAMES / 3) % 12;
    ctx.save();
    // Green radioactive glow: a cached halo, not shadowBlur (a blur this wide
    // on a sprite this big drops phones to a few frames per second).
    ctx.globalAlpha = 0.55 + 0.35 * lift;
    ctx.drawImage(nukeGlowSprite(), x - size * 0.75, y - size * 0.75, size * 1.5, size * 1.5);
    ctx.globalAlpha = 1;
    drawFrame(ctx, 'nuke-pivot', spinFrame, x, y, size, size);
    ctx.restore();
    _nukeMissileAnim--;
    if (_nukeMissileAnim <= 0) detonateNuke();
  }

  // ── Nuke animation overlay ─────────────────────────────────────────────
  if (_nukeAnim > 0) {
    if (_nukeAnim === 55 && !_nukeApplied) { _nukeApplied = true; applyNuke(); shakeGamePage(); onNukeExploded();
      // the blast also opens the airdrop crate and a mystery box on screen
      if (_mysteryOn) mysteryWeaponOpenAll(mysteryEnv()); else openAirdrop(); }
    const t  = 1 - _nukeAnim / 90;          // 0 → 1 over the animation
    // The blast (and its shockwave) starts where the nuke missile landed.
    const { x: cx, y: cy } = nukeBlastPoint();

    // Flash overlay
    const gentle = gentleFx();
    let fl = t < 0.33 ? t / 0.33 : t < 0.55 ? 1 : 1 - (t - 0.55) / 0.25;
    fl = Math.max(0, Math.min(1, fl)) * (gentle ? 0.5 : 0.85);
    ctx.fillStyle = gentle ? `rgba(255,236,250,${fl})` : `rgba(255,200,60,${fl})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Youngest players: a screen-wide glitter burst instead of the shockwave.
    if (gentle) {
      if (!_nukeGlitter) _nukeGlitter = {};
      drawGlitterBurst(ctx, cx, cy, nukeRadius() * 1.15, t, _nukeGlitter);
    }
    // Expanding shockwave ring
    if (!gentle && t > 0.1 && t < 0.95) {
      const rt  = (t - 0.1) / 0.85;
      // grows to the blast circle: what it touches is destroyed
      const r   = nukeRadius() * (0.1 + 0.95 * rt);
      const ra  = (1 - rt) * 0.9;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255,80,0,${ra})`;
      ctx.lineWidth = 20;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.82, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255,220,0,${ra * 0.55})`;
      ctx.lineWidth = 9;
      ctx.stroke();
    }

    // ☢ NUKE label
    if (t < 0.72) {
      const pass = Math.min(1, t / 0.72);
      const b2X = canvas.width / 2;
      const b2Y = canvas.height + 90 - pass * (canvas.height + 220);
      const b2Size = Math.min(canvas.width * 0.34, canvas.height * 0.24, 210);
      const tilt = Math.sin(pass * Math.PI) * 0.08;
      drawAircraftSprite(ctx, 'b2', b2X, b2Y, 0, 0.95, tilt);
      ctx.save();
      ctx.globalAlpha = 0.68 * (1 - Math.abs(pass - 0.45));
      ctx.fillStyle = '#ff9f1c';
      ctx.beginPath();
      ctx.ellipse(b2X - b2Size * 0.08, b2Y + b2Size * 0.34, b2Size * 0.05, b2Size * 0.18, 0, 0, Math.PI * 2);
      ctx.ellipse(b2X + b2Size * 0.08, b2Y + b2Size * 0.34, b2Size * 0.05, b2Size * 0.18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (t > 0.04 && t < 0.78) {
      const ta = t < 0.15 ? t / 0.15 : t > 0.62 ? (0.78 - t) / 0.16 : 1;
      ctx.save();
      ctx.globalAlpha = Math.max(0, ta);
      drawNukeBadge(t);
      ctx.restore();
    }

    ctx.globalAlpha = 1;
    _nukeAnim--;
    if (_nukeAnim <= 0) _nukeGlitter = null;
  }

  // Top-edge fade — drawn last so it overlays all game elements
  const fadeH = Math.round(canvas.height * 0.13);
  if (!_topGrad || _topGradH !== fadeH) {
    _topGrad  = ctx.createLinearGradient(0, 0, 0, fadeH);
    _topGrad.addColorStop(0, 'rgba(0,0,0,0.82)');
    _topGrad.addColorStop(1, 'rgba(0,0,0,0)');
    _topGradH = fadeH;
  }
  ctx.fillStyle = _topGrad;
  ctx.fillRect(0, 0, canvas.width, fadeH);

  if (!_cutsceneActive) _queueFrame();
}

// ── COMBAT ──────────────────────────────────────────────────────────────────
function nearestEnemy() {
  let best = null, bestDist = Infinity;
  for (const e of G.enemies) {
    if (!e.active || e.turncoat) continue;
    const dx = e.x - G.player.x, dy = e.y - G.player.y;
    const d  = dx * dx + dy * dy;
    if (d < bestDist) { bestDist = d; best = e; }
  }
  return best;
}

// The plane's own ability (data/aircraft.js). DUEL: "the base of the base",
// no ability whatever plane was chosen (game/duel.js).
function planeAbility() {
  return _duel ? {} : (AIRCRAFT[G.activeAircraft]?.ability || {});
}

function activeShootingPlan() {
  // The shot type equipped on the plane flown (bought per plane); DUEL: the base one.
  const id = _duel ? 'default' : equippedShotPlan(G.activeAircraft);
  return SHOOTING_PLANS.find(plan => plan.id === id)
    || SHOOTING_PLANS.find(plan => plan.id === 'default')
    || SHOOTING_PLANS[0];
}

function activeAircraftAbility() {
  return planeAbility();
}

function sourceForShot(shot) {
  const mobileScale = isTouchMobile() ? 0.72 : 1;
  const sideOffset = wingmanSideOffset();
  if (shot.source === 'leftWingman') {
    return escortPos(-1) || { x: G.player.x - sideOffset, y: wingmanY(G.player.y) };
  }
  if (shot.source === 'rightWingman') {
    return escortPos(1) || { x: G.player.x + sideOffset, y: wingmanY(G.player.y) };
  }
  // Free flight: the shot leaves the plane on the side of its target.
  if (_free) {
    return toScreen(G.player.x + (shot.x || 0) * mobileScale, G.player.y - 42 + (shot.y || 0) * mobileScale,
      G.player.x, G.player.y, _freeAim);
  }
  return {
    x: G.player.x + (shot.x || 0) * mobileScale,
    y: G.player.y - 42 + (shot.y || 0) * mobileScale,
  };
}

// Free flight: the airdrop carrier's frame (its height across the screen
// in its direction), and the crate coming toward the player.
function freeAirH() {
  return Math.abs(canvas.width * Math.sin(_freeAirA)) + Math.abs(canvas.height * Math.cos(_freeAirA));
}
function freeAirdropEnv() {
  if (!_free) return null;
  const H = freeAirH();
  return {
    H,
    toScreen: (x, y) => toScreen(x, y - H / 2 + canvas.height / 2, canvas.width / 2, canvas.height / 2, _freeAirA),
    move: (o, step) => freeLoot(o, step, 50),
  };
}

// Moves and draws the two escort planes beside the plane at (px, py).
// Free flight: they fly in the plane's turned frame (freeLag).
function drawEscorts(now, px, py, frameStep, alpha) {
  const size = Math.max(46, Math.round(getPlayerSize() * (isTouchMobile() ? 0.78 : 0.68)));
  updateWingmen({
    now, frameStep, size, width: canvas.width,
    slot: side => ({ x: px + side * wingmanSideOffset(), y: wingmanY(py) }),
  });
  const draw = () => drawWingmen(ctx, { aircraftId: G.activeAircraft, size, frame: _shipFrame, alpha: alpha * 0.94 });
  if (_free) withFrame(ctx, px, py, freeLag(), draw);
  else draw();
}
// Where an escort plane is on the screen.
function escortPos(side) {
  const w = wingmanPos(side);
  if (!w || !_free) return w;
  return toScreen(w.x, w.y, G.player.x, G.player.y, freeLag());
}

// An escort plane's own aim: the nearest enemy ahead of it, the shot going on
// past it. null when there is none (the shot then flies straight).
function wingmanAimPoint(source) {
  if (_free) {
    const t = nearestEnemyTo(source.x, source.y);
    if (!t) return null;
    const a = leadAngle(source.x, source.y, t, _freeShotSpeed), far = Math.max(canvas.height * 1.4, 900);
    return { x: source.x + Math.sin(a) * far, y: source.y - Math.cos(a) * far };
  }
  let target = null, best = Infinity;
  for (const e of G.enemies) {
    if (!e.active || e.holdEntry || e.turncoat || e.y >= source.y) continue;
    const d = (e.x - source.x) ** 2 + (e.y - source.y) ** 2;
    if (d < best) { best = d; target = e; }
  }
  if (!target) return null;
  const dx = target.x - source.x, dy = target.y - source.y;
  const len = Math.hypot(dx, dy) || 1;
  const far = Math.max(canvas.height * 1.4, 900);
  return { x: source.x + (dx / len) * far, y: source.y + (dy / len) * far };
}

function wingmanSideOffset() {
  const size = getPlayerSize();
  return Math.max(size * 0.82, Math.min(canvas.width * (isTouchMobile() ? 0.23 : 0.18), size * 1.28));
}

function wingmanY(playerY) {
  return playerY + getPlayerSize() * 0.34;
}

function targetPointForShot(source, shot) {
  const angle = shot.angle || 0;
  const distance = Math.max(canvas.height * 1.4, 900);
  return {
    x: source.x + Math.sin(angle) * distance,
    y: source.y - Math.cos(angle) * distance,
  };
}

function firePlayerShootingPlan() {
  if (_duel) return duelPlayerFire();   // DUEL: one missile at the other plane
  if (_fuelCrash || _tk.attached >= 0) return false;   // engine stopped / on the tanker: no shots
  if (mysteryAimItem()) return false;   // blowtorch / laser item: no missile
  const plan = activeShootingPlan();
  const shots = Array.isArray(plan?.missiles) && plan.missiles.length
    ? plan.missiles
    : [{ x: 0, y: 0, angle: 0 }];
  if (!G.enemies.some(e => e.active)) return false;
  if (_coop?.mode === 'online' && !_coop.left) wsSend({ type: 'coop_shot', n: shots.length });

  const ability = activeAircraftAbility();
  const speed = (isTouchMobile() ? 9.8 : 8.4) * MISSILE_SPEED_SCALE * (ability.missileSpeed || 1);
  const burst = ability.burst ? burstActiveNow() : Boolean(ability.bonusShots);
  const aircraftShots = burst
    ? shots.flatMap(shot => [shot, { ...shot, x: (shot.x || 0) + 18, angle: (shot.angle || 0) + 0.025 }])
    : shots;
  // Hangar UPGRADE weapon (an aircraft's own special weapon still wins).
  const weapon = ability.weapon ? null : activeWeapon();
  // F-22 PRECISION or the hangar UPGRADE "homing missile".
  const homing = Boolean(ability.homing) || homingUpgradeOwned();
  // Free flight: every shot aims at the nearest enemy in front (else the
  // nearest), ahead of its motion.
  if (_free) {
    _freeShotSpeed = weapon === 'laser' ? speed * 1.8 : ability.weapon === 'gau8' ? speed * 1.5 : weapon === 'machinegun' ? speed * 1.35 : speed;
    _freeAim = freeAimFrom(G.player.x, G.player.y, _freeShotSpeed);
  }
  for (const shot of aircraftShots) {
    const source = sourceForShot(shot);
    // Escort planes aim on their own, like small turrets (game/wingmen.js).
    const target = (shot.source && wingmanAimPoint(source))
      || targetPointForShot(source, { ...shot, angle: (shot.angle || 0) + aimOffset() });
    const damage = (shot.damage || 1) * (ability.damage || 1);
    if (ability.weapon === 'gau8') {
      // A-10 GAU-8: a burst of five heavy shells, each worth double damage.
      for (let b = 0; b < 5; b++) {
        const shell = createMissile(source.x, source.y + b * 20, target.x, target.y + b * 20, speed * 1.5, null, '#ffb347', damage * 2, homing);
        shell.fromPlayer = true;
        shell.type = 'player-gau8';
        pilotShot(shell);
        G.missiles.push(shell);
      }
      continue;
    }
    if (weapon === 'machinegun') {
      // A short burst of three fast bullets, one behind the other.
      for (let b = 0; b < 3; b++) {
        const bullet = createMissile(source.x, source.y + b * 22, target.x, target.y + b * 22, speed * 1.35, null, '#fff6a8', damage, homing);
        bullet.fromPlayer = true;
        bullet.type = 'player-machine-gun';
        pilotShot(bullet);
        G.missiles.push(bullet);
      }
      continue;
    }
    const missile = createMissile(source.x, source.y, target.x, target.y, weapon === 'laser' ? speed * 1.8 : speed, null, ability.weapon === 'xray' ? '#ff2020' : '#00d4ff', damage, homing);
    missile.fromPlayer = true;
    // powerShotType: the nuke only when reloaded (game/missile-powers.js).
    missile.type = ability.weapon || (weapon === 'laser' ? 'player-laser' : powerShotType(G.activeMissileType || 'default'));
    pilotShot(missile);
    G.missiles.push(missile);
  }
  if (G.missiles.length) {
    SFX.shot(ability.weapon === 'gau8' || weapon === 'machinegun' ? 'gun'
      : ability.weapon === 'xray' || weapon === 'laser' ? 'laser' : 'missile');
  }
  return true;
}

// ── AIR SUPPORT (airdrop reward) ─────────────────────────────────────────────
// A B-2 glides in from behind the player to a spot just ahead of it, follows
// it for 10 s firing an orange laser at the nearest enemy every 0.5 s, then
// flies off forward and fades out.
const AIR_SUPPORT_MS = 10000;
const AIR_SUPPORT_ENTER_MS = 1100;
const AIR_SUPPORT_EXIT_MS = 1000;
const AIR_SUPPORT_SHOT_MS = 500;
let _airSupport = null;

function startAirSupport(now) {
  const size = getPlayerSize() * 1.35;
  _airSupport = {
    start: now,
    until: now + AIR_SUPPORT_ENTER_MS + (G.airdropSupportMs || AIR_SUPPORT_MS),
    nextShot: now + AIR_SUPPORT_ENTER_MS,
    x: G.player.x,
    y: canvas.height + size,
    size,
  };
  SFX.airdropPlane?.();
}

function updateAndDrawAirSupport(now) {
  const s = _airSupport;
  if (!s || !canvas || !G.player) return;
  const exitT = (now - s.until) / AIR_SUPPORT_EXIT_MS;
  if (exitT >= 1) { _airSupport = null; return; }

  // Formation spot: just ahead of the player, following it smoothly.
  const targetX = G.player.x;
  const targetY = Math.max(s.size * 0.6, G.player.y - getPlayerSize() * 1.9);
  const enterT = Math.min(1, (now - s.start) / AIR_SUPPORT_ENTER_MS);
  const enterEase = 1 - Math.pow(1 - enterT, 3);
  let alpha = Math.min(1, enterT * 1.6);
  if (enterT < 1) {
    s.x += (targetX - s.x) * Math.min(1, 0.12 * _frameStep);
    s.y = (canvas.height + s.size) + (targetY - (canvas.height + s.size)) * enterEase;
  } else if (exitT < 0) {
    s.x += (targetX - s.x) * Math.min(1, 0.06 * _frameStep);
    s.y += (targetY - s.y) * Math.min(1, 0.06 * _frameStep);
  } else {
    const k = exitT * exitT;
    s.y += (-s.size * 1.4 - s.y) * Math.min(1, k * 0.35 + 0.04);
    alpha = 1 - exitT;
  }

  // Lasers every 0.5 s at the nearest active enemy.
  if (enterT >= 1 && exitT < 0 && now >= s.nextShot && !_cutsceneActive && !_gadgetPausedAt) {
    s.nextShot = now + AIR_SUPPORT_SHOT_MS;
    let target = null, best = Infinity;
    for (const e of G.enemies) {
      if (!e.active || e.turncoat) continue;
      const d = (e.x - s.x) ** 2 + (e.y - s.y) ** 2;
      if (d < best) { best = d; target = e; }
    }
    if (target) {
      const speed = (isTouchMobile() ? 9.8 : 8.4) * MISSILE_SPEED_SCALE * 1.8;
      const noseY = s.y - s.size * 0.25;
      // (free flight: it flies in the plane's turned frame)
      const from = _free ? toScreen(s.x, noseY, G.player.x, G.player.y, freeLag()) : { x: s.x, y: noseY };
      const laser = createMissile(from.x, from.y, target.x, target.y, speed, null, '#ff8a1f', 1, false);
      laser.fromPlayer = true;
      laser.type = 'player-laser';
      pilotShot(laser);   // airdrop air support: counts for the shot coins
      G.missiles.push(laser);
      SFX.shot('laser');
    }
  }

  ctx.save();
  if (_free) {
    ctx.translate(G.player.x, G.player.y);
    ctx.rotate(freeLag());
    ctx.translate(-G.player.x, -G.player.y);
  }
  ctx.globalAlpha = Math.max(0, alpha);
  const frame = Math.floor(now / 90) % 10;
  drawFrame(ctx, 'ship-b2', frame, s.x, s.y, s.size, s.size);
  // Short label while it arrives.
  if (now - s.start < 2200) {
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha, (2200 - (now - s.start)) / 500));
    ctx.textAlign = 'center';
    ctx.font = `bold ${isTouchMobile() ? 9 : 11}px 'Press Start 2P', monospace`;
    ctx.fillStyle = '#7fe8ff';
    ctx.shadowColor = '#000';
    ctx.shadowBlur = 6;
    ctx.fillText(getLang() === 'fr' ? 'SOUTIEN AÉRIEN' : 'AIR SUPPORT', s.x, s.y - s.size * 0.55);
  }
  ctx.restore();
}

// ── CO-OP TEAMMATE (MULTI screen, multiplayer.js) ───────────────────────────
// G.coopSession = { mode: 'bot' | 'online', partnerName, partnerAircraft }.
//  - bot: an allied plane flies in formation next to the player and fires at
//    the nearest enemy.
//  - online: the real teammate's plane follows the position they send (~15/s)
//    and each of their shots fires from their plane at our enemies, so both
//    players help each other in the same level.
// Teammate position over Supabase Realtime: 5 updates / s keeps a game near
// 10 messages / s (free-plan quota). The receiver predicts the motion in
// between (updateAndDrawCoop). A still plane only re-sends once a second.
const COOP_SEND_MS = 200;
const COOP_IDLE_SEND_MS = 1000;
const COOP_PREDICT_MAX_MS = 260;
// Bot teammate strength follows the level (1 -> 50): slower, less accurate
// and slower-moving at the start, sharper later — never stronger than the
// player's own help, never useless.
function coopBotSkill() {
  const f = Math.max(0, Math.min(1, ((levelCfg?.num || 1) - 1) / 49));
  return {
    shotMs: 1800 - 900 * f,          // 1.8 s -> 0.9 s between shots
    aimError: 60 - 45 * f,           // px of aim error at the target
    speed: 2.4 + 2.2 * f,            // px per frame
    thinkMs: 1500 - 600 * f,         // how often it picks a new plan
  };
}
// Teammate hearts: an enemy shot costs one heart; at 0 the teammate is down
// (faded, can't shoot or be hit). 3 correct answers from the player refill
// all its hearts (and bring it back).
const COOP_MAX_HP = 3;          // default hearts (real teammate, un-upgraded bot)
// Bot FIRE POWER upgrade (1-5): shots per volley and time between volleys.
const COOP_BOT_FIRE = [
  { shots: 1, rate: 1 }, { shots: 1, rate: 0.8 }, { shots: 2, rate: 0.8 },
  { shots: 2, rate: 0.65 }, { shots: 3, rate: 0.6 },
];
const COOP_HEAL_ANSWERS = 3;
const COOP_HIT_IMMUNE_MS = 1500;
let _coop = null;
let _coopHandlersReady = false;
let _coopLeaving = false;   // teammate gone: going back to the lobby
// Online co-op: out of lives while the teammate still flies = spectator
// until the teammate repairs us with COOP_HEAL_ANSWERS correct answers.
let _spectating = false;

function coopNotice(fr, en) {
  showTutorialNotice(getLang() === 'fr' ? fr : en, true, 2600);
}

function ensureCoopHandlers() {
  if (_coopHandlersReady) return;
  _coopHandlersReady = true;
  wsOn('coop_state', msg => {
    if (!_coop || _coop.mode !== 'online' || !canvas) return;
    const nx = Math.max(0, Math.min(1, Number(msg.x) || 0)) * canvas.width;
    const ny = Math.max(0, Math.min(1, Number(msg.y) || 0)) * canvas.height;
    // Speed between the last two updates, used to predict until the next one.
    const at = performance.now();
    const dt = at - (_coop.stateAt || 0);
    if (_coop.seen && dt > 30 && dt < 1500) {
      _coop.vx = (nx - _coop.tx) / dt;
      _coop.vy = (ny - _coop.ty) / dt;
    } else {
      _coop.vx = _coop.vy = 0;
    }
    // Free flight on both sides: the teammate's place in the world.
    const world = _free && Number.isFinite(msg.wx) && Number.isFinite(msg.wy);
    if (world) {
      if (_coop.world && _coop.seen && dt > 30 && dt < 1500) {
        _coop.wvx = (msg.wx - _coop.wtx) / dt;
        _coop.wvy = (msg.wy - _coop.wty) / dt;
      } else _coop.wvx = _coop.wvy = 0;
      if (!_coop.world || !_coop.seen) { _coop.wx = msg.wx; _coop.wy = msg.wy; }
      _coop.wtx = msg.wx; _coop.wty = msg.wy;
      _coop.hTarget = Number(msg.h) || 0;
    }
    _coop.world = world;
    _coop.stateAt = at;
    _coop.tx = nx;
    _coop.ty = ny;
    if (msg.aircraft && AIRCRAFT[msg.aircraft] && msg.aircraft !== _coop.aircraft) {
      _coop.aircraft = msg.aircraft;
      preloadCoopSprites(msg.aircraft);
    }
    _coop.lastSeen = performance.now();
    if (!_coop.seen) { _coop.seen = true; _coop.x = _coop.tx; _coop.y = _coop.ty; }
    // The teammate's own hearts and state (their game is the reference).
    if (Number.isFinite(msg.maxLives) && msg.maxLives > 0) _coop.maxHp = Math.min(9, msg.maxLives | 0);
    if (Number.isFinite(msg.lives)) {
      _coop.hp = Math.max(0, Math.min(9, msg.lives | 0));
      if (_coop.hp > _coop.maxHp) _coop.maxHp = _coop.hp;
    }
    // Tanker (co-op): connected teammate; the guest follows the host's tanker.
    _coop.tankerAttached = !!msg.ta;
    if (tankerIsGuest() && msg.tk && msg.tk !== _tk.seenId) {
      _tk.seenId = msg.tk;
      if (fuelOn() && !tankerOnScreen()) tankerArrived();
    }
    const nowDown = !!msg.down;
    if (nowDown && !_coop.down) {
      _coop.down = true;
      _coop.healCount = 0;
      _coop.targetEnemy = null;
      spawnExplosion(G.particles, _coop.x, _coop.y, '#ef4444', 24);
      if (_spectating) {
        // Both out of lives: the team lost.
        leaveSpectator();
        endLevel(false);
        return;
      }
      coopNotice(`${_coop.name} est tombé! 3 bonnes réponses pour le réparer`,
        `${_coop.name} is down! 3 correct answers to repair them`);
    } else if (!nowDown && _coop.down && !_coop.reviveSent) {
      _coop.down = false;
    }
    if (!nowDown) _coop.reviveSent = false;
    if (_spectating) updateSpectatorBanner(Math.max(0, Math.min(COOP_HEAL_ANSWERS, msg.heal | 0)));
  });
  // The teammate answered 3 times for us: back in the game.
  wsOn('coop_item', msg => {
    if (!_coop || _coop.mode !== 'online' || !canvas || !_mysteryOn) return;
    const sky = mysterySky();
    allyItem(String(msg.item || ''), canvas.width, sky.skyTop, sky.skyBottom);
  });
  wsOn('coop_revive', () => {
    if (_spectating) reviveFromSpectator();
  });
  wsOn('coop_shot', msg => {
    if (!_coop || _coop.mode !== 'online' || _coop.down) return;
    fireCoopShots(Math.max(1, Math.min(6, Number(msg.n) || 1)));
  });
  wsOn('coop_done', msg => {
    if (!_coop) return;
    if (msg.won === false) {
      // The teammate was shot down while we were watching: the team lost.
      if (!_spectating) return;
      coopNotice(`Mission échouée: ${_coop.name} ne vole plus.`, `Mission failed: ${_coop.name} is out.`);
      const sid = _sessionId;
      setTimeout(() => {
        if (_sessionId !== sid || !_spectating) return;
        leaveSpectator();
        endLevel(false);
      }, 1500);
      return;
    }
    coopNotice(`${_coop.name} a terminé le niveau!`, `${_coop.name} finished the level!`);
    // Watching when the teammate finished: the level is won together.
    if (_spectating) endLevel(true);
  });
  // Teammate disconnected: straight back to the lobby (not the level map and
  // its briefing), whether the level is still running or already over.
  wsOn('coop_partner_left', () => {
    const inCoopScreen = ['s-game', 's-result', 's-gameover']
      .some(id => !document.getElementById(id)?.classList.contains('hidden'));
    if (!G.coopLinkOpen || !inCoopScreen || _coopLeaving) return;
    _coopLeaving = true;
    const name = _coop?.name || G.lastCoopSession?.partnerName || 'PILOT';
    const fr = getLang() === 'fr';
    if (_coop) _coop.left = true;
    coopNotice(`${name} s'est déconnecté. Retour au lobby…`, `${name} disconnected. Back to the lobby…`);
    setTimeout(() => {
      _coopLeaving = false;
      window._nav?.toMenu?.();
      window._showToast?.(fr ? `${name} s'est déconnecté.` : `${name} disconnected.`);
    }, 2200);
  });
}

// ── DUEL (game/duel.js) ─────────────────────────────────────────────────────
// What the duel needs from the game: where the plane is in the world, how to
// draw, the hits, the next question, the end.
function startDuelGame() {
  const session = G.duelSession;
  if (!session || !canvas || !G.player) return;
  const spot = duelStartSpot(session);
  setFreeHeading(spot.h);
  const ps = getPlayerSize();
  _freeCam = { x: spot.x - G.player.x / ps, y: spot.y - G.player.y / ps };
  preloadCoopSprites(session.foeAircraft || 't6');
  for (const key of ['c17-fly', 'c17-drop', 'enemy-soldier', 'enemy-f15-v1', 'enemy-an225', 'nuke-pivot']) preloadSprite(key).catch(() => {});
  startDuel(session, duelEnv());
  showDuelAllies(true);
  if (session.mode === 'online') G.coopLinkOpen = true;   // main.js leaveCoopLink closes the room
}

// The other duel plane (bot or real player): rolling in its turns with its
// roll pictures, like the player's plane and the co-op teammate.
const _duelRoll = { turnRight: 0, turnLeft: 0 };
function drawDuelFoePlane(c, id, x, y, size, alpha, h, turnRate = 0) {
  const r = _duelRoll, step = _frameStep * 0.4;
  const dir = Math.abs(turnRate || 0) > 0.35 ? Math.sign(turnRate) : 0;
  if (hasTurnArt(id, 'right') && dir > 0 && !r.turnLeft) r.turnRight = Math.min(9, r.turnRight + step);
  else if (r.turnRight > 0) { r.turnRight += step; if (r.turnRight >= 20) r.turnRight = 0; }
  if (hasTurnArt(id, 'left') && dir < 0 && !r.turnRight) r.turnLeft = Math.min(9, r.turnLeft + step);
  else if (r.turnLeft > 0) { r.turnLeft += step; if (r.turnLeft >= 20) r.turnLeft = 0; }
  if (r.turnRight > 0) drawAircraftCrisp(c, id, x, y, size, Math.floor(r.turnRight), alpha, h, 1, 'right');
  else if (r.turnLeft > 0) drawAircraftCrisp(c, id, x, y, size, Math.floor(r.turnLeft), alpha, h, 1, 'left');
  else drawAircraftCrisp(c, id, x, y, size, _shipFrame, alpha, h, 1 - Math.abs(turnRate || 0) * 0.16);
}

function duelEnv() {
  return {
    sid: () => _sessionId,
    me: () => freeWorldOf(G.player.x, G.player.y),
    heading: () => freeHeading(),
    turn: () => freeTurn(),
    playing: () => !_cutsceneActive && !_levelEnding && !_playerDestroyed,
    answering: () => isQuestionAwaitingAnswer() || _correctionWaiting,
    step: () => _frameStep,
    screenOf: (x, y) => freeScreenOf(x, y),
    planeSize: () => getPlayerSize(),
    width: () => canvas.width,
    height: () => canvas.height,
    mobile: () => isTouchMobile(),
    nextQuestion: () => nextQuestion(),
    sound: () => SFX.missile('missile'),
    gun: () => SFX.missile('gun'),
    spark: p => spawnHitSpark(G.particles, p.x, p.y),
    boom: (p, big) => {
      spawnMissileExplosion(G.particles, p.x, p.y, 'default', big ? 30 : 16);
      SFX.explode?.();
      shakeFrames = Math.max(shakeFrames, big ? 12 : 5);
    },
    jammed: () => mysteryJamActive(),
    flares: () => mysteryFlaresActive(),
    blockHit: () => playerShieldActive() || mysteryShieldBlock(G.player.x, G.player.y, getPlayerSize()),
    openBox: p => duelOpenBox(p),
    openCrate: p => duelOpenCrate(p),
    drawBox: (c, x, y, t) => drawMysteryItem(c, 'box', t / 5, x, y, mysteryBoxSize()),
    drawCrate: (c, x, y, t) => drawDuelCrate(c, x, y, t, getPlayerSize()),
    onHit: hp => duelOnHit(hp),
    foeHit: () => { trackMission('duel_hits', 1); onPilotHit(); },   // the shot meter and its coins
    refuel: p => duelRefuel(p),
    barrelBoom: p => duelBarrelBoom(p),
    nudge: (dx, dy) => duelNudge(dx, dy),
    drawCan: (c, x, y, t) => drawCanIcon(c, x, y, mysteryBoxSize(), performance.now() + t * 16),
    notice: text => showTutorialNotice(text, true, 2600),
    finish: result => duelFinish(result),
    drawMissiles: (c, list, enemy) => drawMissiles(c, list, enemy),
    drawPlane: (c, id, x, y, size, alpha, h, turnRate) => drawDuelFoePlane(c, id, x, y, size, alpha, h, turnRate),
    allyCalled: (id, mine) => duelAllyCallout(id, mine),
    roundOver: r => duelRoundOver(r),
    roundStart: r => duelRoundStart(r),
    resetSpot: spot => duelResetSpot(spot),
    allyDrop: () => SFX.airdropRelease?.(),
    thunder: () => SFX.thunder?.(),
    jammedMe: () => { SFX.missile?.('laser'); shakeFrames = Math.max(shakeFrames, 8); },
  };
}

// DUEL, CONTINUE pressed after a correction: the correction froze the game
// (no frame any more); the next question comes from the duel's round
// (game/duel.js), so the game has to start again here.
function resumeAfterDuelCorrection() {
  _correctionWaiting = false;
  const overlay = $('game-pause-overlay');
  if (_smoothResumeAfterCorrection) overlay?.classList.remove('correction-dimmed');
  else overlay?.classList.remove('dimmed', 'correction-dimmed');
  _smoothResumeAfterCorrection = false;
  if (!G.animFrame && !_cutsceneActive) _queueFrame(_sessionId);
}

// ── DUEL: the allies' square buttons (game/duel.js DUEL_ALLIES) ────────────
// One button per ally on the right of the screen, like the lobby's square
// buttons: its picture, its name, the calls left, and its reload (a dark
// cover going down, with the seconds). Rarity: green common, blue rare,
// gold legendary. Computer: keys J, K, L too.
const ALLY_UI = {
  c17:    { fr: 'C-17', en: 'C-17', key: 'j' },
  escort: { fr: 'ESCORTE', en: 'ESCORT', key: 'k' },
  an225:  { fr: 'AN-225', en: 'AN-225', key: 'l' },
};
let _allyHudAt = 0;
function showDuelAllies(on) {
  let box = $('duel-allies');
  if (!on) { box?.remove(); return; }
  const wrap = $('game-canvas-wrap');
  if (!wrap) return;
  box?.remove();
  box = document.createElement('div');
  box.id = 'duel-allies';
  box.className = 'duel-allies';
  const fr = getLang() === 'fr';
  for (const a of DUEL_ALLIES) {
    const ui = ALLY_UI[a.id];
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `duel-ally is-${a.rarity}`;
    b.dataset.ally = a.id;
    b.setAttribute('aria-label', fr ? ui.fr : ui.en);
    b.innerHTML = `<i class="duel-ally-ico ico-${a.id}" aria-hidden="true"></i>`
      + `<span class="duel-ally-name">${fr ? ui.fr : ui.en}</span>`
      + `<b class="duel-ally-left">${a.uses}</b>`
      + `<span class="duel-ally-cd" aria-hidden="true"><em></em></span>`
      + (isTouchMobile() ? '' : `<kbd class="duel-ally-key">${ui.key.toUpperCase()}</kbd>`);
    // Not the stick of the phones (it starts on the canvas only).
    b.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); callDuelAlly(a.id); });
    box.appendChild(b);
  }
  wrap.appendChild(box);
  _allyHudAt = 0;
  updateDuelAlliesHud(true);
}
function callDuelAlly(id) {
  if (!_duel) return;
  if (!duelCallAlly(id)) { SFX.wrong?.(); return; }
  updateDuelAlliesHud(true);
}
// The buttons follow the duel (5 times a second is enough).
function updateDuelAlliesHud(force = false) {
  const box = $('duel-allies');
  if (!box) return;
  const now = performance.now();
  if (!force && now - _allyHudAt < 200) return;
  _allyHudAt = now;
  for (const st of duelAllyState()) {
    const b = box.querySelector(`[data-ally="${st.id}"]`);
    if (!b) continue;
    b.classList.toggle('is-ready', st.ready);
    b.classList.toggle('is-empty', st.left <= 0);
    b.classList.toggle('is-wait', st.left > 0 && !st.ready);
    b.querySelector('.duel-ally-left').textContent = String(st.left);
    b.style.setProperty('--wait', st.waitShare.toFixed(3));
    b.querySelector('.duel-ally-cd em').textContent = st.left > 0 && !st.ready ? String(Math.ceil(st.waitMs / 1000)) : '';
  }
}
// An ally called (by us, or by the other pilot against us): a callout.
function duelAllyCallout(id, mine) {
  const fr = getLang() === 'fr';
  const ui = ALLY_UI[id];
  if (!ui) return;
  if (mine) {
    const what = { c17: fr ? 'PARACHUTISTES EN ROUTE' : 'PARATROOPERS INBOUND', escort: fr ? 'EN ROUTE' : 'INBOUND', an225: fr ? 'EN ROUTE' : 'INBOUND' }[id];
    callout({ title: `${fr ? ui.fr : ui.en} : ${what}`, priority: 3, now: true });
  } else {
    const warn = id === 'an225' ? (fr ? 'AN-225 ENNEMI ! SORS DES CERCLES ROUGES' : 'ENEMY AN-225! LEAVE THE RED CIRCLES')
      : id === 'c17' ? (fr ? 'PARACHUTISTES ENNEMIS ! BOUGE' : 'ENEMY PARATROOPERS! KEEP MOVING')
      : (fr ? 'ESCORTE ENNEMIE ! ESQUIVE' : 'ENEMY ESCORT! DODGE');
    callout({ title: warn, priority: 3, now: true });
  }
  if (id === 'an225' || id === 'c17') SFX.tankerArrive?.();
}

// A missile of the other plane hit ours: one heart less.
function duelOnHit(hp) {
  G.lives = hp;
  updateLivesHUD();
  _invincible = Math.ceil(DUEL.hitImmuneMs / 16.7);   // the plane blinks
  shakeFrames = Math.max(shakeFrames, 14);
  spawnMissileExplosion(G.particles, G.player.x, G.player.y, 'default', hp > 0 ? 16 : 30);
  SFX.explode?.();
  if (hp <= 0) _playerDestroyed = true;
}

// A mystery box of the red circle: it bursts and its item's card shows
// (shield, flares, jamming or a heart, game/mystery.js).
function duelOpenBox(p) {
  spawnMissileExplosion(G.particles, p.x, p.y, 'default', 18);
  spawnExplosion(G.particles, p.x, p.y, '#ffb13b', 14);
  SFX.airdropBreak?.();
  giveMysteryItem(mysteryRoll());
}
// An airdrop crate of the red circle: a heart (hearts not full), the
// protection bubble (the next missiles fizzle), or a shower of coins.
function duelOpenCrate(p) {
  spawnExplosion(G.particles, p.x, p.y, '#b98cff', 18);
  SFX.airdropBreak?.();
  const roll = Math.random();
  if (roll < 0.25 && (G.lives || 0) < DUEL.lives) {
    G.lives = duelHeal();
    updateLivesHUD();
    SFX.bonusHeart?.();
  } else if (roll < 0.55) {
    G.airdropShieldUntil = Math.max(G.airdropShieldUntil || 0, performance.now() + DUEL.crateShieldMs);
    SFX.airdropPickup?.();
  } else {
    // 5 coins around the crate: fly through them
    const ps = getPlayerSize();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + Math.random() * 0.5;
      const x = p.x + Math.sin(a) * ps * 0.9, y = p.y - Math.cos(a) * ps * 0.9;
      const before = _mapCoins.length;
      spawnMapCoin(canvas.width, y, x, 1);
      if (_mapCoins.length > before) Object.assign(_mapCoins[_mapCoins.length - 1], { x, y });
    }
    SFX.airdropPickup?.();
  }
}
// The airdrop crate under its parachute, swinging a little.
function drawDuelCrate(c, x, y, t, ps) {
  const w = ps * 0.85;
  c.save();
  c.imageSmoothingEnabled = false;
  drawFrame(c, 'airdrop-parachute-final', 0, x, y, w * 0.89, w, { rotate: Math.sin(t * 0.05) * 0.12 });
  c.restore();
}

// Coins after a right answer: 2 of them somewhere in the red circle.
function duelCoins() {
  for (let i = 0; i < 2; i++) {
    const w = duelArenaSpot();
    const p = freeScreenOf(w.x, w.y);
    const before = _mapCoins.length;
    spawnMapCoin(canvas.width, p.y, p.x, 1);
    if (_mapCoins.length > before) Object.assign(_mapCoins[_mapCoins.length - 1], { x: p.x, y: p.y });
  }
}

// The end: VICTOIRE / DÉFAITE, then the result in the DUEL lobby (main.js).
const DUEL_END_MS = 2800;
function duelFinish(result) {
  G.duelResult = { ...result, level: G.currentLevel };
  G.answerLocked = true;
  clearInterval(G.timerInterval);
  G.timerInterval = null;
  clearTimeout(_revealTimer);
  _revealTimer = null;
  stopShootingWindow();
  _correctionWaiting = false;
  clearQuestionUI();
  $('game-pause-overlay')?.classList.remove('dimmed', 'correction-dimmed');
  $('timer-bar-wrap')?.classList.add('timer-finished');
  showDuelBanner(result.won);
  showDuelAllies(false);
  if (result.won) SFX.missionComplete?.(8); else SFX.gameOver?.();
  if (!G.animFrame) _queueFrame(_activeSessionId);
  const sid = _sessionId;
  setTimeout(() => { if (_sessionId === sid) finishLevel(!!result.won); }, DUEL_END_MS);
}

// End of a round (not the last one): the score, then the next round
// (game/duel.js startSet). The question on screen is put away.
function duelRoundOver(r) {
  G.answerLocked = true;
  clearInterval(G.timerInterval);
  G.timerInterval = null;
  clearTimeout(_revealTimer);
  _revealTimer = null;
  stopShootingWindow();
  _correctionWaiting = false;
  clearQuestionUI();
  $('game-pause-overlay')?.classList.remove('dimmed', 'correction-dimmed');
  const fr = getLang() === 'fr';
  const you = fr ? 'TOI' : 'YOU';
  showDuelBanner(r.won, {
    word: r.won ? (fr ? 'ROUND GAGNÉ' : 'ROUND WON') : (fr ? 'ROUND PERDU' : 'ROUND LOST'),
    sub: `${you} ${r.me} - ${r.foe} ${r.foeName}`,
    ms: DUEL.roundBreakMs - 300,
  });
  if (r.won) SFX.missionComplete?.(4); else SFX.gameOver?.();
  updateDuelAlliesHud(true);
  if (!G.animFrame) _queueFrame(_activeSessionId);
}
// The next round: full hearts, the plane back at its start place.
function duelRoundStart(r) {
  G.lives = DUEL.lives;
  _fuelCrash = null;
  setFuelShare(1);   // a full tank each round
  setFuelGauge(fuelShare());
  updateLivesHUD();
  _playerDestroyed = false;
  _invincible = 60;
  G.airdropShieldUntil = 0;
  G.particles = [];
  const fr = getLang() === 'fr';
  const last = r.n >= DUEL.roundsToWin * 2 - 1;
  callout({ title: last ? (fr ? 'ROUND FINAL !' : 'FINAL ROUND!') : `ROUND ${r.n}`, priority: 3, now: true });
  updateDuelAlliesHud(true);
}
// Back to the start place (the camera jumps there; the map and the clouds
// jump with it).
function duelResetSpot(spot) {
  const ps = getPlayerSize();
  const nx = spot.x - G.player.x / ps, ny = spot.y - G.player.y / ps;
  const sx = -(nx - _freeCam.x) * ps, sy = -(ny - _freeCam.y) * ps;
  _freeCam = { x: nx, y: ny };
  shiftBackground(sx * FREE_MAP_PARALLAX, sy * FREE_MAP_PARALLAX);
  shiftClouds(sx, sy, canvas.width, canvas.height);
  setFreeHeading(spot.h);
  _mapCoins = [];
}

// DUEL, a fuel barrel flown into: like a fuel can of the levels.
function duelRefuel(p) {
  setFuelShare(fuelShare() + CAN_REFILL);
  repairLeak();
  setFuelGauge(fuelShare());
  SFX.fuelPickup();
  const r = canvas.getBoundingClientRect();
  fuelPickupFx(r.left + p.x * r.width / canvas.width, r.top + p.y * r.height / canvas.height);
}
// DUEL, a fuel barrel hit by a missile: the JexonGo explosion, big, with fire.
function duelBarrelBoom(p) {
  spawnMissileExplosion(G.particles, p.x, p.y, 'default', 34);
  spawnExplosion(G.particles, p.x, p.y, '#ff9a3c', 22);
  spawnExplosion(G.particles, p.x, p.y, '#ffe14d', 12);
  SFX.explode?.();
  shakeFrames = Math.max(shakeFrames, 14);
}
// DUEL, pushed by a blast: our plane moves on the map (the camera follows it).
function duelNudge(dx, dy) {
  const ps = getPlayerSize();
  _freeCam = { x: _freeCam.x + dx, y: _freeCam.y + dy };
  shiftBackground(-dx * ps * FREE_MAP_PARALLAX, -dy * ps * FREE_MAP_PARALLAX);
  shiftClouds(-dx * ps, -dy * ps, canvas.width, canvas.height);
}

function showDuelBanner(won, { word: w = '', sub: sb = '', ms = DUEL_END_MS + 200 } = {}) {
  const host = $('tutorial-countdown')?.parentElement;
  if (!host) return;
  clearAnswerCelebration();
  const fr = getLang() === 'fr';
  const sc = G.duelResult?.rounds ? ` ${G.duelResult.rounds[0]} - ${G.duelResult.rounds[1]}` : '';
  const word = w || (won ? (fr ? 'VICTOIRE' : 'VICTORY') : (fr ? 'DÉFAITE' : 'DEFEAT'));
  const sub = sb || (G.duelResult?.forfeit
    ? (fr ? `${G.duelResult.foeName} A QUITTÉ` : `${G.duelResult.foeName} LEFT`)
    : won ? (fr ? `ROUNDS${sc} : TU GAGNES LE DUEL !` : `ROUNDS${sc}: YOU WIN THE DUEL!`)
      : (fr ? `ROUNDS${sc} : ${G.duelResult?.foeName || ''} GAGNE` : `ROUNDS${sc}: ${G.duelResult?.foeName || ''} WINS`));
  const letters = [...word].map((ch, i) => `<span style="--i:${i}">${ch}</span>`).join('');
  const streaks = Array.from({ length: 8 }, (_, i) => `<i style="--s:${i}"></i>`).join('');
  const banner = document.createElement('div');
  banner.className = `level-start-banner streak-banner mission-complete-banner duel-end-banner ${won ? 'is-win' : 'is-loss'}`;
  banner.setAttribute('aria-hidden', 'true');
  banner.innerHTML = `
    <div class="lsb-streaks">${streaks}</div>
    <div class="lsb-stack">
      <div class="lsb-word lsb-word-long" style="--n:${word.length}">${letters}</div>
      <div class="lsb-sub">${sub}</div>
    </div>`;
  host.appendChild(banner);
  setTimeout(() => banner.remove(), ms);
}

function startCoop() {
  const session = G.coopSession;
  if (!session || G.practiceMode || !canvas || !G.player) { _coop = null; return; }
  _coop = {
    mode: session.mode,
    name: String(session.partnerName || (session.mode === 'bot' ? 'BOT' : 'PILOT')).toUpperCase(),
    aircraft: AIRCRAFT[session.partnerAircraft] ? session.partnerAircraft : (session.mode === 'bot' ? 't6' : 'f18'),
    x: G.player.x - 90, y: G.player.y + getPlayerSize() * 1.5,
    nextThink: 0, targetEnemy: null,
    tx: G.player.x - 90, ty: G.player.y + 20,
    nextShot: 0, nextSend: 0, lastSeen: 0, seen: session.mode === 'bot', left: false,
    maxHp: session.mode === 'bot' ? Math.max(COOP_MAX_HP, Math.min(6, session.maxHp | 0))
      : Math.max(1, Math.min(9, session.partnerHearts | 0 || COOP_MAX_HP)),
    fire: COOP_BOT_FIRE[Math.max(1, Math.min(5, session.fireLevel | 0 || 1)) - 1],
    hp: 0, down: false, healCount: 0, hitUntil: 0,
    turnRight: 0, turnLeft: 0,
  };
  _coop.hp = _coop.maxHp;
  // Free flight: both planes start side by side in the world (host left).
  if (_free && _coop.mode === 'online') {
    const ps = getPlayerSize(), side = coopRole() === 'guest' ? 0.75 : -0.75;
    _freeCam = { x: side - G.player.x / ps, y: -G.player.y / ps };
  }
  // Bot: same ability as the plane in the hangar (see updateCoopBotAbility).
  _coop.ability = _coop.mode === 'bot' ? (AIRCRAFT[_coop.aircraft]?.ability || null) : null;
  _coop.nextRegen = performance.now() + PC21_REGEN_INTERVAL_MS;
  _coop.skillUntil = 0;
  _coop.skillReadyAt = performance.now() + COOP_BOT_SKILL_FIRST_MS;
  preloadCoopSprites(_coop.aircraft);
  if (_coop.mode === 'online') { ensureCoopHandlers(); G.coopLinkOpen = true; }
}

// -- BOT ABILITIES: the bot's plane works like the same plane in the hangar --
//  PC-21 REGEN: +1 heart every 18 s        C-130 MAGNET: catches nearby coins
//  A-10 GAU-8: extra heavy shell (x2 dmg)  F-16 EVASION: dodges shots 10 s / 30 s
//  F/A-18 BURST: one more shot per volley  F-22 PRECISION: shots never miss
//  F-35 GENIUS: +4 s to answer questions   B-2: stealth 10 s / 30 s + nuke
//  SR-71 TURBO: flies much faster
const COOP_BOT_SKILL_MS = 10000;
const COOP_BOT_SKILL_RECHARGE_MS = 30000;
const COOP_BOT_SKILL_FIRST_MS = 4000;
const COOP_BOT_MAGNET_RADIUS = 200;

function coopBotAbility() {
  return _coop && _coop.mode === 'bot' && !_coop.down ? _coop.ability : null;
}

// EVASION / STEALTH skill currently running?
function coopSkillActive(now = performance.now()) {
  const ab = coopBotAbility();
  return !!(ab && (ab.skill === 'evade' || ab.skill === 'stealth') && now < _coop.skillUntil);
}

function updateCoopBotAbility(now) {
  const ab = coopBotAbility();
  if (!ab || _cutsceneActive) return;
  if (ab.regen) {
    if (_coop.hp >= _coop.maxHp) _coop.nextRegen = now + PC21_REGEN_INTERVAL_MS;
    else if (now >= _coop.nextRegen) {
      _coop.hp++;
      _coop.nextRegen = now + PC21_REGEN_INTERVAL_MS;
      spawnHitSpark(G.particles, _coop.x, _coop.y);
    }
  }
  // The bot fires its skill on its own as soon as it is recharged.
  if ((ab.skill === 'evade' || ab.skill === 'stealth') && now >= _coop.skillReadyAt) {
    _coop.skillUntil = now + COOP_BOT_SKILL_MS;
    _coop.skillReadyAt = now + COOP_BOT_SKILL_MS + COOP_BOT_SKILL_RECHARGE_MS;
  }
}

// B-2 bot: nuclear bomb every Nth correct answer (skipped when the player's
// own B-2 already dropped one on that answer).
function coopMaybeNuke() {
  const every = coopBotAbility()?.nukeEveryCorrect;
  if (!every || !G.correctAnswers || G.correctAnswers % every !== 0) return;
  const own = planeAbility()?.nukeEveryCorrect;
  if (own && G.correctAnswers % own === 0) return;
  launchNuke({ spareBosses: true });
}

// C-130 bot: coins near the bot are pulled in and collected for the player.
function coopMagnetCoin(coin, step, size) {
  const ab = coopBotAbility();
  if (!ab?.magnet) return false;
  const dx = _coop.x - coin.x, dy = _coop.y - coin.y;
  const dist = Math.hypot(dx, dy) || 1;
  if (dist > COOP_BOT_MAGNET_RADIUS) return false;
  const pull = Math.min(1, (0.1 * step) + (1 - dist / COOP_BOT_MAGNET_RADIUS) * 0.14 * step);
  coin.x += dx * pull;
  coin.y += dy * pull;
  return Math.hypot(_coop.x - coin.x, _coop.y - coin.y) <= size * 0.6;
}

// Who an enemy shoots at: the player, or the co-op teammate while it is still
// flying (more often when the teammate is the closer one in x).
// Where an enemy's guns are: under its nose (free flight: turned with it).
function enemyGun(e, k) {
  if (_free) return noseOf(e, getEnemyDrawSize(e), k);
  return { x: e.x, y: e.y + getEnemyDrawSize(e) * k };
}

function enemyAimTarget(e) {
  // Free flight: the shot flies on the map, the player flies on; the enemy
  // aims ahead of the plane, sometimes not enough (then it misses behind).
  if (_free) {
    const v = freeVelocity(), p = G.player;
    const t = Math.hypot(p.x - e.x, p.y - e.y) / (3.2 * MISSILE_SPEED_SCALE * (isTouchMobile() ? 1.2 : 1));
    const lead = Math.min(t, 200) * (0.35 + Math.random() * 0.65);
    return { x: p.x + v.x * lead, y: p.y + v.y * lead };
  }
  const mate = _coop && _coop.seen && !_coop.down && !(_coop.mode === 'online' && _coop.left)
    && !(coopBotAbility()?.skill === 'stealth' && coopSkillActive()) ? _coop : null;
  if (!mate) return G.player;
  const mateCloser = Math.abs(mate.x - e.x) < Math.abs(G.player.x - e.x);
  return Math.random() < (mateCloser ? 0.6 : 0.3) ? mate : G.player;
}

function preloadCoopSprites(aircraft) {
  preloadSprite(AIRCRAFT_SPRITE[aircraft] || 'ship-f18').catch(() => {});
  for (const dir of ['left', 'right']) {
    if (hasTurnArt(aircraft, dir)) preloadSprite(`ship-${aircraft}-turn-${dir}`).catch(() => {});
  }
}

// Enemy shots hitting the teammate's plane.
function coopCheckHits(now, size) {
  // Online: the teammate's hits happen in their own game (lives come in
  // coop_state); only the bot is hit here.
  if (_coop.down || _coop.mode === 'online') return;
  const r = size * 0.3;
  for (let i = G.enemyMissiles.length - 1; i >= 0; i--) {
    const m = G.enemyMissiles[i];
    const dx = m.x - _coop.x, dy = m.y - _coop.y;
    if (coopSkillActive(now)) {
      // F-16 EVASION pushes nearby shots aside; B-2 STEALTH lets them pass.
      if (coopBotAbility().skill === 'evade' && dx * dx + dy * dy < F16_EVADE_RADIUS * F16_EVADE_RADIUS) {
        m.vx += (dx !== 0 ? Math.sign(dx) : 1) * 0.9 * _frameStep;
      }
      continue;
    }
    if (dx * dx + dy * dy > r * r) continue;
    G.enemyMissiles.splice(i, 1);
    if (now < _coop.hitUntil) { spawnHitSpark(G.particles, m.x, m.y); continue; }
    _coop.hp--;
    _coop.hitUntil = now + COOP_HIT_IMMUNE_MS;
    spawnExplosion(G.particles, _coop.x, _coop.y, '#7dd3fc', 10);
    if (_coop.hp <= 0) {
      _coop.hp = 0;
      _coop.down = true;
      _coop.targetEnemy = null;
      spawnExplosion(G.particles, _coop.x, _coop.y, '#ef4444', 24);
      coopNotice(`${_coop.name} est touché! 3 bonnes réponses pour le réparer`,
        `${_coop.name} is down! 3 correct answers to repair it`);
    }
    break;
  }
}

// Called on each correct answer: after 3, the teammate gets all hearts back.
function coopOnCorrectAnswer() {
  if (!_coop) return;
  if (_coop.mode === 'online') {
    // Online: only a teammate who is down (spectating) can be repaired.
    if (!_coop.down || _coop.left) return;
    _coop.healCount++;
    if (_coop.healCount < COOP_HEAL_ANSWERS) { sendCoopStateNow(); return; }   // progress, shown to them
    _coop.down = false;
    _coop.reviveSent = true;
    _coop.healCount = 0;
    wsSend({ type: 'coop_revive' });
    trackMission('coop_heals', 1);
    spawnHitSpark(G.particles, _coop.x, _coop.y);
    coopNotice(`${_coop.name} est de retour!`, `${_coop.name} is back!`);
    return;
  }
  if (_coop.hp >= _coop.maxHp) return;
  _coop.healCount++;
  if (_coop.healCount < COOP_HEAL_ANSWERS) return;
  const wasDown = _coop.down;
  _coop.hp = _coop.maxHp;
  _coop.down = false;
  _coop.healCount = 0;
  _coop.hitUntil = performance.now() + COOP_HIT_IMMUNE_MS;
  trackMission('coop_heals', 1);
  spawnHitSpark(G.particles, _coop.x, _coop.y);
  coopNotice(wasDown ? `${_coop.name} est de retour!` : `${_coop.name} a toutes ses vies!`,
    wasDown ? `${_coop.name} is back!` : `${_coop.name} is fully repaired!`);
}

function drawCoopHearts(x, y, size) {
  const s = Math.max(5, size * 0.07);
  const gap = s * 2.6;
  for (let i = 0; i < _coop.maxHp; i++) {
    const hx = x + (i - (_coop.maxHp - 1) / 2) * gap;
    ctx.beginPath();
    ctx.moveTo(hx, y + s * 0.9);
    ctx.bezierCurveTo(hx - s * 1.3, y - s * 0.1, hx - s * 0.7, y - s * 1.1, hx, y - s * 0.35);
    ctx.bezierCurveTo(hx + s * 0.7, y - s * 1.1, hx + s * 1.3, y - s * 0.1, hx, y + s * 0.9);
    ctx.fillStyle = i < _coop.hp ? '#ef4444' : 'rgba(255,255,255,0.18)';
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.stroke();
  }
  // Repair progress while damaged: small dots under the hearts.
  if (_coop.hp < _coop.maxHp) {
    for (let i = 0; i < COOP_HEAL_ANSWERS; i++) {
      ctx.beginPath();
      ctx.arc(x + (i - 1) * s * 1.6, y + s * 2, s * 0.35, 0, Math.PI * 2);
      ctx.fillStyle = i < _coop.healCount ? '#4ade80' : 'rgba(255,255,255,0.25)';
      ctx.fill();
    }
  }
}

// Same roll animation as the player's plane: frames 0-9 while turning,
// 10-19 to unwind back to level.
function updateCoopTurn(moveDelta) {
  const step = _frameStep * 0.4;
  if (hasTurnArt(_coop.aircraft, 'right') && moveDelta > 0.5 && !_coop.turnLeft) {
    _coop.turnRight = Math.min(9, _coop.turnRight + step);
  } else if (_coop.turnRight > 0) {
    _coop.turnRight += step;
    if (_coop.turnRight >= 20) _coop.turnRight = 0;
  }
  if (hasTurnArt(_coop.aircraft, 'left') && moveDelta < -0.5 && !_coop.turnRight) {
    _coop.turnLeft = Math.min(9, _coop.turnLeft + step);
  } else if (_coop.turnLeft > 0) {
    _coop.turnLeft += step;
    if (_coop.turnLeft >= 20) _coop.turnLeft = 0;
  }
}

// The link to a real teammate stays open after the level ends, so RETRY
// (game over / pause screen) replays with the same teammate. It is closed by
// leaveCoopLink() when the player goes back to the lobby or starts another game.
function stopCoop(levelWon = false) {
  if (!_coop) return;
  if (_coop.mode === 'online' && levelWon) wsSend({ type: 'coop_done', won: true });
  _coop = null;
}

export function leaveCoopLink() {
  if (!G.coopLinkOpen) return;
  G.coopLinkOpen = false;
  wsSend({ type: 'coop_leave' });
  wsDisconnect();
}

function nearestEnemyTo(x, y) {
  let target = null, best = Infinity;
  for (const e of G.enemies) {
    if (!e.active || e.holdEntry || e.turncoat) continue;
    const d = (e.x - x) ** 2 + (e.y - y) ** 2;
    if (d < best) { best = d; target = e; }
  }
  return target;
}

// Shots fired from the teammate's plane at the nearest enemy.
function fireCoopShots(count = 1, forcedTarget = null, aimError = 0) {
  if (!_coop || !canvas || _cutsceneActive) return;
  const target = forcedTarget || nearestEnemyTo(_coop.x, _coop.y);
  if (!target) return;
  const miss = aimError ? (Math.random() - 0.5) * 2 * aimError : 0;
  const speed = (isTouchMobile() ? 9.8 : 8.4) * MISSILE_SPEED_SCALE;
  const noseY = _coop.y - getPlayerSize() * 0.4;
  for (let i = 0; i < count; i++) {
    const spread = (i - (count - 1) / 2) * 14;
    const ab = coopBotAbility();
    const gau8 = ab?.weapon === 'gau8';
    const shot = createMissile(_coop.x + spread, noseY, target.x + spread + miss, target.y, speed, null,
      gau8 ? '#ffd34d' : '#7dd3fc', gau8 ? 2 : 1, !!ab?.homing);
    shot.fromPlayer = true;
    G.missiles.push(shot);
  }
  SFX.shot(coopBotAbility()?.weapon === 'gau8' ? 'gun' : 'missile');
}

// Bot teammate "brain": it flies on its own (never just follows the player).
// Every so often it picks an enemy to hunt and slides under it, keeps its
// distance from the player, sidesteps enemy shots coming at it, and fires
// with a level-based rate and accuracy (coopBotSkill).
function updateCoopBot(now, size) {
  if (_coop.down) {
    // Down: drifts gently, but still never hides under the question panel.
    const lowY = Math.max(canvas.height * 0.3, _playerLowerLimitY());
    if (_coop.y > lowY) _coop.y = Math.max(lowY, _coop.y - 6 * _frameStep);
    return;
  }
  const skill = coopBotSkill();
  // Same vertical zone as the player: never under the question panel.
  const maxY = Math.max(canvas.height * 0.3, _playerLowerLimitY());
  const minY = Math.min(canvas.height * 0.45, maxY - size);

  if (now >= _coop.nextThink || (_coop.targetEnemy && !_coop.targetEnemy.active)) {
    _coop.nextThink = now + skill.thinkMs * (0.8 + Math.random() * 0.4);
    // Hunt one of the 3 closest enemies (not always the same as the player).
    const enemies = G.enemies.filter(e => e.active && !e.holdEntry && !e.turncoat)
      .sort((a, b) => Math.abs(a.x - _coop.x) - Math.abs(b.x - _coop.x));
    _coop.targetEnemy = enemies.length ? enemies[Math.floor(Math.random() * Math.min(3, enemies.length))] : null;
    _coop.tx = _coop.targetEnemy
      ? _coop.targetEnemy.x + (Math.random() - 0.5) * skill.aimError
      : size + Math.random() * (canvas.width - size * 2);
    _coop.ty = minY + Math.random() * (maxY - minY);
  } else if (_coop.targetEnemy) {
    // Keep sliding under the hunted enemy as it moves.
    _coop.tx += (_coop.targetEnemy.x - _coop.tx) * 0.02 * _frameStep;
  }

  // Stay out of the player's way.
  const gap = size * 1.25;
  if (Math.abs(_coop.tx - G.player.x) < gap && Math.abs(_coop.ty - G.player.y) < gap) {
    _coop.tx = G.player.x + (_coop.tx >= G.player.x ? gap : -gap);
    if (_coop.tx < size * 0.6 || _coop.tx > canvas.width - size * 0.6) _coop.tx = G.player.x - (_coop.tx - G.player.x);
  }
  // Sidestep an enemy shot heading at it.
  for (const m of G.enemyMissiles) {
    const dx = m.x - _coop.x, dy = _coop.y - m.y;
    if (dy > 0 && dy < 160 && Math.abs(dx) < size * 0.5) {
      _coop.tx = _coop.x + (dx > 0 ? -1 : 1) * size;
      break;
    }
  }
  _coop.tx = Math.max(size * 0.6, Math.min(canvas.width - size * 0.6, _coop.tx));
  _coop.ty = Math.max(minY, Math.min(maxY, _coop.ty));

  // Move at a limited speed (level-based) instead of snapping.
  const dx = _coop.tx - _coop.x, dy = _coop.ty - _coop.y;
  const dist = Math.hypot(dx, dy);
  const stepLen = skill.speed * (_coop.ability?.turbo ? 1.8 : 1) * _frameStep;
  if (dist > stepLen) { _coop.x += dx / dist * stepLen; _coop.y += dy / dist * stepLen; }
  else { _coop.x = _coop.tx; _coop.y = _coop.ty; }
  // The question panel just appeared over it: climb out from under it fast.
  if (_coop.y > maxY) _coop.y = Math.max(maxY, _coop.y - stepLen * 3);

  // Fire at its target (or the closest enemy) with level-based accuracy.
  if (!_cutsceneActive && now >= _coop.nextShot) {
    const target = (_coop.targetEnemy?.active && _coop.targetEnemy) || nearestEnemyTo(_coop.x, _coop.y);
    if (target) {
      _coop.nextShot = now + skill.shotMs * _coop.fire.rate * (0.85 + Math.random() * 0.3);
      const ab = _coop.ability || {};
      const shots = _coop.fire.shots + (ab.burst ? 1 : 0) + (ab.weapon === 'gau8' ? 1 : 0);
      fireCoopShots(shots, target, ab.homing ? 0 : skill.aimError);
    }
  }
}

// Free flight: the bot is a real plane in the world. It flies forward at
// the player's speed (faster to catch up), turns like a plane (roll
// frames), hunts an enemy or comes back beside the player. It is never
// pinned to the screen: it can be off the screen (a marker shows where).
const COOP_BOT_TURN = 1.9;   // rad / s at full turn
function updateCoopBotFree(now, size) {
  const c = _coop, p = G.player, sh = freeShift();
  c.x += sh.x; c.y += sh.y;   // the world moves under the player
  if (c.h == null) c.h = freeHeading();
  const v = Math.hypot(sh.x, sh.y);
  const dt = (_frameStep || 1) / (isTouchMobile() ? 60 : 102);
  const diag = Math.hypot(canvas.width, canvas.height);
  const dp = Math.hypot(c.x - p.x, c.y - p.y);
  const skill = coopBotSkill();
  if (!c.side) c.side = Math.random() < 0.5 ? -1 : 1;
  if (!c.down && (now >= c.nextThink || (c.targetEnemy && !c.targetEnemy.active))) {
    c.nextThink = now + skill.thinkMs * (0.8 + Math.random() * 0.4);
    const list = G.enemies.filter(e => e.active && !e.holdEntry && !e.turncoat && Math.hypot(e.x - p.x, e.y - p.y) < diag * 0.75)
      .sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y));
    c.targetEnemy = list.length && Math.random() < 0.8 ? list[Math.floor(Math.random() * Math.min(3, list.length))] : null;
  }
  const hunt = !c.down && c.targetEnemy?.active && dp < diag * 0.9 ? c.targetEnemy : null;
  let gx, gy;
  if (hunt) { gx = hunt.x; gy = hunt.y; }
  else {
    // beside the player, a little behind
    const d = dirOf(freeHeading());
    gx = p.x - d.y * c.side * size * 1.6 - d.x * size * 0.6;
    gy = p.y + d.x * c.side * size * 1.6 - d.y * size * 0.6;
  }
  const gd = Math.hypot(gx - c.x, gy - c.y);
  const want = gd > size * 0.3 ? Math.atan2(gx - c.x, -(gy - c.y)) : freeHeading();
  const maxT = COOP_BOT_TURN * dt;
  const turn = Math.max(-maxT, Math.min(maxT, angDiff(want, c.h)));
  c.h += turn;
  c.turnRate = maxT > 0 ? turn / maxT : 0;
  // speed: the player's, more to catch up, a bit less when in place
  let k = hunt ? 1.15 : gd > size * 3 ? 1.4 : gd > size ? 1.12 : 0.97;
  if (c.down) k = 0.9;
  if (c.ability?.turbo) k *= 1.2;
  const d = dirOf(c.h);
  c.x += d.x * v * k;
  c.y += d.y * v * k;
  // never on top of the player
  if (dp < size * 0.9 && dp > 0.01) {
    c.x += (c.x - p.x) / dp * size * 0.04 * (_frameStep || 1);
    c.y += (c.y - p.y) / dp * size * 0.04 * (_frameStep || 1);
  }
  // fire at its target when it is on the screen, in front of its nose
  if (!c.down && !_cutsceneActive && now >= c.nextShot && onScreen(c, canvas.width, canvas.height, -size * 0.3)) {
    const target = (hunt && onScreen(hunt, canvas.width, canvas.height)) ? hunt : null;
    if (target && Math.abs(angDiff(Math.atan2(target.x - c.x, -(target.y - c.y)), c.h)) < 0.7) {
      c.nextShot = now + skill.shotMs * c.fire.rate * (0.85 + Math.random() * 0.3);
      const ab = c.ability || {};
      const shots = c.fire.shots + (ab.burst ? 1 : 0) + (ab.weapon === 'gau8' ? 1 : 0);
      fireCoopShots(shots, target, ab.homing ? 0 : skill.aimError);
    }
  }
}

function updateAndDrawCoop(now) {
  if (!_coop || !canvas || !G.player) return;
  const size = getPlayerSize();
  const prevX = _coop.x;
  if (_coop.mode === 'bot') {
    if (_free) updateCoopBotFree(now, size); else updateCoopBot(now, size);
  } else if (!_coop.left && now >= _coop.nextSend) {
    const x = +(G.player.x / canvas.width).toFixed(4);
    const y = +(G.player.y / canvas.height).toFixed(4);
    const moved = _free || x !== _coop.sentX || y !== _coop.sentY;   // free: always moving
    if (moved || coopStatusKey() !== _coop.sentStatus || now - (_coop.sentAt || 0) >= COOP_IDLE_SEND_MS) {
      sendCoopStateNow(now);
    }
    _coop.nextSend = now + COOP_SEND_MS;
  }
  if (!_coop.seen) return;
  if (_coop.mode !== 'bot' && _coop.world) {
    // Free flight: follow its predicted place in the world, then put it on
    // this screen (it can be off the screen: a marker shows where).
    const ahead = Math.min(COOP_PREDICT_MAX_MS * 2, now - (_coop.stateAt || now));
    const k = Math.min(1, 0.25 * _frameStep);
    _coop.wx += (_coop.wtx + (_coop.wvx || 0) * ahead - _coop.wx) * k;
    _coop.wy += (_coop.wty + (_coop.wvy || 0) * ahead - _coop.wy) * k;
    const sp = freeScreenOf(_coop.wx, _coop.wy);
    _coop.x = sp.x; _coop.y = sp.y;
    const want = _coop.hTarget ?? _coop.h ?? 0;
    if (_coop.h == null) _coop.h = want;
    const dh = angDiff(want, _coop.h) * Math.min(1, 0.2 * _frameStep);
    _coop.h += dh;
    _coop.turnRate = Math.max(-1, Math.min(1, dh / Math.max(1e-4, 0.03 * _frameStep)));
  } else if (_coop.mode !== 'bot') {
    // Follow the predicted position (last update + speed x time since it).
    const ahead = Math.min(COOP_PREDICT_MAX_MS, now - (_coop.stateAt || now));
    const px = Math.max(0, Math.min(canvas.width, _coop.tx + (_coop.vx || 0) * ahead));
    const py = Math.max(0, Math.min(canvas.height, _coop.ty + (_coop.vy || 0) * ahead));
    const k = Math.min(1, 0.25 * _frameStep);
    _coop.x += (px - _coop.x) * k;
    _coop.y += (py - _coop.y) * k;
  }

  // free flight (teammate on its own course): the roll frames follow its turn
  if (_free && (_coop.world || _coop.mode === 'bot')) updateCoopTurn(Math.abs(_coop.turnRate || 0) > 0.35 ? Math.sign(_coop.turnRate) : 0);
  else updateCoopTurn(_coop.x - prevX);
  updateCoopBotAbility(now);
  coopCheckHits(now, size);

  // Online: fade the teammate out if nothing arrived for a while; down
  // teammates are faded too, and blink right after a hit.
  const stale = _coop.mode === 'online' && (_coop.left || now - _coop.lastSeen > 3000);
  const blink = !_coop.down && now < _coop.hitUntil && Math.floor(now / 100) % 2 === 0;
  ctx.save();
  const skillOn = coopSkillActive(now);
  const ghost = skillOn && _coop.ability?.skill === 'stealth';
  ctx.globalAlpha = stale || _coop.down ? 0.3 : blink ? 0.35 : ghost ? 0.3 + 0.12 * Math.sin(now / 90) : 1;
  if (_free && (_coop.world || _coop.mode === 'bot')) {
    // turned toward its heading, rolling in its turns (like the player's plane)
    const a = ctx.globalAlpha, h = _coop.h || 0;
    if (_coop.turnRight > 0) drawAircraftCrisp(ctx, _coop.aircraft, _coop.x, _coop.y, size, Math.floor(_coop.turnRight), a, h, 1, 'right');
    else if (_coop.turnLeft > 0) drawAircraftCrisp(ctx, _coop.aircraft, _coop.x, _coop.y, size, Math.floor(_coop.turnLeft), a, h, 1, 'left');
    else drawAircraftCrisp(ctx, _coop.aircraft, _coop.x, _coop.y, size, _shipFrame, a, h, 1 - Math.abs(_coop.turnRate || 0) * 0.16);
  } else if (_coop.turnRight > 0) {
    drawFrame(ctx, `ship-${_coop.aircraft}-turn-right`, _coop.turnRight, _coop.x, _coop.y, size, size);
  } else if (_coop.turnLeft > 0) {
    drawFrame(ctx, `ship-${_coop.aircraft}-turn-left`, _coop.turnLeft, _coop.x, _coop.y, size, size);
  } else {
    drawAircraftSprite(ctx, _coop.aircraft, _coop.x, _coop.y, _shipFrame, 1, 0, '', 'default');
  }
  ctx.globalAlpha = 1;
  if (skillOn && _coop.ability?.skill === 'evade') {
    ctx.strokeStyle = accentRgba(0.45 + 0.3 * Math.sin(now / 120));
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(_coop.x, _coop.y, size * 0.6, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Hearts just above the plane, the name above them (under the plane they
  // would hide behind the answer panel).
  const heartsY = _coop.y - size * 0.58;
  drawCoopHearts(_coop.x, heartsY, size);
  ctx.textAlign = 'center';
  ctx.font = `bold ${isTouchMobile() ? 8 : 10}px 'Press Start 2P', monospace`;
  ctx.fillStyle = accent().main;   // the teammate's name: accent cyan
  ctx.shadowColor = '#000';
  ctx.shadowBlur = 5;
  ctx.fillText(_coop.name, _coop.x, heartsY - Math.max(5, size * 0.07) * 2.2);
  ctx.restore();
}

function fireAirdropXray() {
  if (!G.enemies.some(e => e.active)) return false;
  if (_free) _freeAim = freeAimFrom(G.player.x, G.player.y, (isTouchMobile() ? 11.2 : 9.6) * MISSILE_SPEED_SCALE);
  const src = _free ? toScreen(G.player.x, G.player.y - 42, G.player.x, G.player.y, _freeAim) : null;
  const sourceX = src ? src.x : G.player.x;
  const sourceY = src ? src.y : G.player.y - 42;
  const reach = Math.max(canvas.height * 1.4, 900), aim = aimOffset();
  const missile = createMissile(
    sourceX, sourceY, sourceX + Math.sin(aim) * reach, sourceY - Math.cos(aim) * reach,
    (isTouchMobile() ? 11.2 : 9.6) * MISSILE_SPEED_SCALE,
    null, '#ff2020', 1,
  );
  missile.fromPlayer = true;
  missile.type = 'xray';
  pilotShot(missile);
  G.missiles.push(missile);
  SFX.shot('laser');
  return true;
}

// Airdrop machine gun: a burst of 3 round bullets at the nearest enemy.
function fireAirdropMachineGun() {
  let target = null, best = Infinity;
  for (const e of G.enemies) {
    if (!e.active || e.turncoat) continue;
    const d = (e.x - G.player.x) ** 2 + (e.y - G.player.y) ** 2;
    if (d < best) { best = d; target = e; }
  }
  if (!target) return false;
  const speedMg = (isTouchMobile() ? 9.8 : 8.4) * MISSILE_SPEED_SCALE * 1.35;
  if (_free) {
    target = freeTarget(G.enemies, G.player);
    if (!target) return false;
    const a = leadAngle(G.player.x, G.player.y, target, speedMg), reach = Math.max(canvas.height * 1.4, 900);
    target = { x: G.player.x + Math.sin(a) * reach, y: G.player.y - Math.cos(a) * reach };
  }
  // Manual aim: along the dotted line instead of at the nearest enemy.
  if (manualAimEnabled()) {
    const reach = Math.max(canvas.height * 1.4, 900);
    target = { x: G.player.x + Math.sin(_aimAngle) * reach, y: G.player.y - Math.cos(_aimAngle) * reach };
  }
  const speed = (isTouchMobile() ? 9.8 : 8.4) * MISSILE_SPEED_SCALE * 1.35;
  const sourceY = G.player.y - getPlayerSize() * 0.4;
  for (let b = -1; b <= 1; b++) {
    const bullet = createMissile(G.player.x + b * 12, sourceY + Math.abs(b) * 10, target.x + b * 12, target.y, speed, null, '#fff6a8', 1);
    bullet.fromPlayer = true;
    bullet.type = 'player-machine-gun';
    pilotShot(bullet);
    G.missiles.push(bullet);
  }
  SFX.shot('gun');
  return true;
}

function updatePlayerAutoFire(now = performance.now()) {
  const plan = activeShootingPlan();
  const xrayActive = airdropWeaponActive(now);
  const machineGunActive = xrayActive && G.airdropWeapon === 'machinegun';
  const cadenceMs = machineGunActive ? 300 : xrayActive ? 500
    : _ctl ? 650   // control tutorial: quick shots while the player aims
    : Math.max(0.35, shotDelaySeconds(Number(plan?.cadence || 5) * (activeAircraftAbility().fireRate || 1))) * 1000;
  const inShootingWindow = xrayActive || _shootingWindowUntil > now;

  if (G.airdropXrayShotReset) {
    G.airdropXrayShotReset = false;
    _nextPlayerShotAt = now;
  }

  // Weapons are a reward for a correct answer. Never carry a queued shot
  // into the question phase or into the next shooting window.
  if (!inShootingWindow) {
    _nextPlayerShotAt = 0;
    return;
  }
  if (_cutsceneActive || _transitioning || _correctionWaiting || !G.enemies.some(e => e.active)) {
    return;
  }
  if (mysteryAimItem()) return;   // blowtorch / laser item: it does the work, no missile
  if (!_nextPlayerShotAt) _nextPlayerShotAt = now + cadenceMs;
  if (now < _nextPlayerShotAt) return;
  const fired = machineGunActive ? fireAirdropMachineGun()
    : xrayActive ? fireAirdropXray()
    : firePlayerShootingPlan();
  _nextPlayerShotAt = now + (fired ? cadenceMs : 500);
}

function hasNukePlanEquipped() {
  return activeShootingPlan()?.id === 'blackbird_overload';
}

function updateNukeButton(now = performance.now()) {
  const btn = $('btn-nuke-strike');
  if (!btn) return;
  const enabled = hasNukePlanEquipped() && !isTutorialActive();
  btn.classList.toggle('hidden', !enabled);
  if (!enabled) return;

  const remaining = Math.max(0, _nukeReadyAt - now);
  if (remaining > 0) {
    btn.disabled = true;
    btn.textContent = `B-2 ${Math.ceil(remaining / 1000)}s`;
  } else if (_nukeSweepUntil > now) {
    btn.disabled = true;
    btn.textContent = 'NUKE';
  } else {
    btn.disabled = false;
    btn.textContent = getLang() === 'fr' ? 'B-2 PRÊT' : 'B-2 READY';
  }
}

function triggerNukeStrike() {
  const now = performance.now();
  if (!hasNukePlanEquipped() || isTutorialActive() || now < _nukeReadyAt) return;
  launchNuke();
  _nukeReadyAt = now + NUKE_COOLDOWN_MS;
  updateNukeButton(now);
}

// Plays the nuke flash and blows up the enemies within nukeRadius() of the
// blast, once. spareBosses keeps bosses alive (the B-2 drops one every 5
// correct answers, so it must not one-shot them).
// Before the blast, the spinning nuke missile flies from the player's
// aircraft to the centre of the screen; the explosion starts on arrival.
const NUKE_MISSILE_FRAMES = 300;  // 5 s at 60 fps
let _nukeSparesBosses = false;
let _nukeMissileAnim = 0;
let _nukeMissileFrom = { x: 0, y: 0 };
let _nukePendingSweepMs = 0;
// ── MYSTERY BOXES (game/mystery.js) ──────────────────────────────────────────
// Boxes per level: 6 in the ocean, 5 in the desert, 4-5 in the city, 4 in the
// arctic, 3 in space (+1 on boss levels), never fewer than 3. They come on
// planned questions; one that cannot come (airdrop or tanker on screen, a box
// already there) comes at the next question. Endless: per wave of 10
// answers, 3, 3, 2, 2, then 2 / 1 in turn until wave 9, then 1, at the same
// questions for everyone (fair leaderboard). Free practice: like the ocean.
// Never in the tutorials.
let _mysteryOn = false;
let _mysteryPlan = new Set();
let _mysteryOwed = 0;
let _mysteryBlock = 0;
const MYSTERY_BLOCK = 10;

function mysteryCountFor(block) {
  if (_endless) { const w = block + 1; return w <= 2 ? 3 : w <= 4 ? 2 : w <= 9 ? (w % 2 ? 2 : 1) : 1; }
  if (G.practiceMode) return 6;
  const n = G.currentLevel || 1, biome = Math.min(4, Math.floor((n - 1) / 10));
  const c = [6, 5, n % 2 ? 5 : 4, 4, 3][biome] + (levelCfg?.isBossLevel ? 1 : 0);
  return Math.max(3, c);
}
// Questions (counted from 0) where a box comes, in one block of 10.
function mysteryPlanFor(block) {
  const c = mysteryCountFor(block), set = new Set(), last = MYSTERY_BLOCK - 2;
  for (let k = 0; k < c; k++) {
    let i = Math.floor((k + 0.5) * MYSTERY_BLOCK / c);
    if (!_endless) i += Math.floor(Math.random() * 3) - 1;   // a little chance (not in Endless)
    i = Math.max(0, Math.min(last, i));
    while (set.has(block * MYSTERY_BLOCK + i) && i < last) i++;
    set.add(block * MYSTERY_BLOCK + i);
  }
  return set;
}
function setupMystery() {
  setMysteryTestAllowed(FULL_UNLOCK);
  resetMystery({ gentle: gentleFx(), lang: getLang(), duel: _duel });
  // also in the new players' first practice game (user's choice), once its
  // flying and aiming lessons are over (maybeSpawnMystery)
  _mysteryOn = !isTutorialActive();
  _mysteryBlock = 0;
  _mysteryPlan = _mysteryOn ? mysteryPlanFor(0) : new Set();
  _mysteryOwed = 0;
}
function mysterySky() {
  const ps = getPlayerSize();
  return { skyTop: canvas.height * 0.14, skyBottom: Math.max(canvas.height * 0.32, _playerLowerLimitY() - ps * 0.75) };
}
function mysteryEnv() {
  const ps = getPlayerSize(), sky = mysterySky();
  const k = canvas.height / Math.max(1, canvas.clientHeight || canvas.height);
  return {
    width: canvas.width, height: canvas.height, ...sky, player: G.player, playerSize: ps,
    aimAngle: _free ? freeHeading() : _aimAngle,
    // free flight: the box and its item come toward the player
    free: _free, move: (o, step) => freeLoot(o, step, o.size || 32), shiftList: list => shiftAll(list),
    // DUEL too (the user's rule): the weapon items stop while the pilot
    // answers a question, and go on once it has answered
    paused: answeringQuestion() || _correctionWaiting,
    hudX: 34 * k, hudY: 150 * k,
    kill: (e, damage, type) => { if (e.active) onMissileHit(e, { damage, type }); },
    enemySize: getEnemyDrawSize,
    roll: mysteryRoll, crateTarget: airdropTarget, openCrate: openAirdrop,
    addLife: () => { G.lives = _duel ? duelHeal() : Math.min(_maxLives, (G.lives || 0) + 1); updateLivesHUD(); SFX.bonusHeart?.(); },
    nuke: () => launchNuke(),
    // DUEL: the attack items work on the other pilot (game/duel.js)
    duelItem: key => _duel && duelUseItem(key),
    itemFrames: key => (_duel ? duelItemFrames(key) : 0),
    foeTarget: () => (_duel ? duelFoeTarget() : null),
    hitFoe: kind => _duel && duelItemHit(kind),
    onActivate: (key, ally) => {
      // online co-op: an item of the whole screen reaches the teammate too
      if (!ally && TEAM_ITEMS.includes(key) && _coop?.mode === 'online' && !_coop.left) wsSend({ type: 'coop_item', item: key });
    },
  };
}
const mysteryFlaresActive = () => _mysteryOn && mysteryItemActive('flares') && (_duel || (!answeringQuestion() && !_correctionWaiting));
function mysteryRoll() {
  return rollItem({
    only: _duel ? DUEL_ITEMS : null,   // DUEL: shield, flares, heart + jamming, blowtorch, laser, lightning on the other pilot
    livesFull: (G.lives || 0) >= _maxLives || _godMode || (G.practiceMode && !G.practiceHearts),
    nukeBusy: _nukeMissileAnim > 0 || _nukeAnim > 0,
  });
}
function maybeSpawnMystery() {
  if (!_mysteryOn || _spectating || _duel) return;   // DUEL: its own boxes in the red circle (game/duel.js)
  const idx = G.questionsAnswered || 0;
  const block = Math.floor(idx / MYSTERY_BLOCK);
  // Boss levels, Endless and practice go on past 10 questions: next block.
  if (block > _mysteryBlock) { _mysteryBlock = block; for (const i of mysteryPlanFor(block)) _mysteryPlan.add(i); }
  if (_mysteryPlan.has(idx)) { _mysteryPlan.delete(idx); _mysteryOwed++; }
  if (mysteryForcedEveryQuestion()) _mysteryOwed = Math.max(_mysteryOwed, 1);
  const lastQuestion = !levelCfg?.isBossLevel && !_endless && !G.practiceMode && idx >= (levelCfg?.questionCount || 10) - 1;
  const lesson = _introFly || _aimLesson || _ctl || (_guidedRun && _aimLessonShots < 2 && manualAimEnabled());
  if (_mysteryOwed <= 0 || lastQuestion || lesson || mysteryBusy() || tankerOnScreen() || c17OnScreen() || airdropOnScreen()) return;
  const sky = mysterySky();
  if (spawnMysteryBox(canvas.width, sky.skyTop, sky.skyBottom, mysteryBoxSize(), freeLootSpot())) _mysteryOwed--;
}
// Test version only: key B.
function forceMysteryBox() {
  if (!_mysteryOn || mysteryBusy()) return;
  const sky = mysterySky();
  spawnMysteryBox(canvas.width, sky.skyTop, sky.skyBottom, mysteryBoxSize(), freeLootSpot());
}
// Free flight: a new box appears off the screen, most often ahead.
function freeLootSpot() {
  if (_duel) { const w = duelArenaSpot(); return freeScreenOf(w.x, w.y); }   // inside the red circle
  return _free ? spawnAround(canvas.width, canvas.height, G.player.x, G.player.y, mysteryBoxSize() * 1.5, 0.9) : null;
}
// The size of a map coin (32 / 48: whole pixel steps of the 32 px picture).
function mysteryBoxSize() {
  return isTouchMobile() ? 32 : 48;
}

function launchNuke({ spareBosses = false } = {}) {
  if (_nukeMissileAnim > 0 || _nukeAnim > 0) return;   // one bomb at a time
  _nukeSparesBosses = spareBosses;
  _nukePendingSweepMs = 0;   // one blast, no sweep afterwards
  _nukeMissileFrom = { x: G.player.x, y: G.player.y - getPlayerSize() * 0.4 };
  _nukeMissileAnim = NUKE_MISSILE_FRAMES;
  SFX.nukeLaunch();
}

// The nuke's sign during the blast (instead of a plain word): a pixel
// warning plate with yellow and black stripes, the radiation sign turning on
// the left and the name in the game's pixel font, blinking yellow / red.
// t: 0..1 of the blast.
function drawNukeBadge(t) {
  const W = canvas.width, H = canvas.height, fr = getLang() === 'fr';
  const label = gentleFx() ? (fr ? 'MÉGA-BOMBE !' : 'MEGA BOMB!') : (fr ? 'BOMBE NUCLÉAIRE' : 'NUCLEAR STRIKE');
  const fs = Math.round(Math.max(10, Math.min(W * 0.05, H * 0.055, 30)));
  ctx.font = `${fs}px 'Press Start 2P', monospace`;
  const tw = ctx.measureText(label).width;
  const icon = fs * 2.4, pad = fs * 0.75, edge = Math.max(5, Math.round(fs * 0.45));
  const bw = icon + tw + pad * 3 + edge * 2, bh = icon + pad * 2 + edge * 2;
  const k = Math.min(1, (W * 0.94) / bw);
  const p = Math.min(1, (t - 0.04) / 0.08);
  const pop = p < 1 ? 0.5 + 0.5 * (1 + 2.2 * Math.pow(p - 1, 3) + 1.2 * Math.pow(p - 1, 2)) : 1;
  ctx.translate(Math.round(W / 2), Math.round(H * 0.53));
  ctx.scale(k * pop, k * pop);
  ctx.imageSmoothingEnabled = false;
  const x0 = -bw / 2, y0 = -bh / 2;
  // shadow, then the striped frame
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x0 + edge * 0.6, y0 + edge * 0.6, bw, bh);
  ctx.save();
  ctx.beginPath(); ctx.rect(x0, y0, bw, bh); ctx.clip();
  ctx.fillStyle = '#ffd23f'; ctx.fillRect(x0, y0, bw, bh);
  ctx.fillStyle = '#141414';
  const st = edge * 1.6, slide = (performance.now() / 40) % (st * 2);
  for (let x = x0 - bh - st * 2 + slide; x < x0 + bw + st; x += st * 2) {
    ctx.beginPath();
    ctx.moveTo(x, y0 + bh); ctx.lineTo(x + st, y0 + bh); ctx.lineTo(x + st + bh, y0); ctx.lineTo(x + bh, y0);
    ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = '#120d06';
  ctx.fillRect(x0 + edge, y0 + edge, bw - edge * 2, bh - edge * 2);
  ctx.strokeStyle = '#ff5a1f'; ctx.lineWidth = Math.max(2, edge * 0.35);
  ctx.strokeRect(x0 + edge * 1.5, y0 + edge * 1.5, bw - edge * 3, bh - edge * 3);
  // the radiation sign
  const r = icon / 2, ix = x0 + edge + pad + r, iy = 0;
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath(); ctx.arc(ix, iy, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#141414';
  const spin = performance.now() / 700;
  for (let b = 0; b < 3; b++) {
    const a = spin + b * (Math.PI * 2 / 3) - Math.PI / 2;
    ctx.beginPath();
    ctx.arc(ix, iy, r * 0.86, a - Math.PI / 6, a + Math.PI / 6);
    ctx.arc(ix, iy, r * 0.27, a + Math.PI / 6, a - Math.PI / 6, true);
    ctx.closePath(); ctx.fill();
  }
  ctx.beginPath(); ctx.arc(ix, iy, r * 0.17, 0, Math.PI * 2); ctx.fill();
  // the name, blinking yellow / red, with a hard pixel shadow
  const tx = ix + r + pad, blink = Math.floor(performance.now() / 160) % 2 === 0;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const o = Math.max(2, Math.round(fs / 7));
  ctx.fillStyle = '#3a0a00';
  ctx.fillText(label, tx + o, iy + o);
  ctx.fillStyle = blink ? '#ffd23f' : '#ff4d1f';
  ctx.fillText(label, tx, iy);
}

// Shakes the whole game page (canvas, HUD and question panel) a little right
// after the nuke blast. Restarting the class replays the CSS animation.
// Music during play: the world's boss theme on boss levels, else the level theme.
function levelMusicKey() {
  return levelCfg?.isBossLevel ? `boss-${levelCfg.biome}` : 'game';
}

function shakeGamePage() {
  const page = document.getElementById('s-game');
  if (!page) return;
  page.classList.remove('nuke-shake');
  void page.offsetWidth;
  page.classList.add('nuke-shake');
  setTimeout(() => page.classList.remove('nuke-shake'), 700);
}

// ── BOSS DEATH ───────────────────────────────────────────────────────────────
// Every destroyed boss gets a big finale instead of a normal explosion:
//   0 – 1.1 s  the wreck shudders, flashes red and sinks while explosions
//              chain across its hull (the screen rumbles);
//   1.1 s      final blast: white flash, huge fireball, two shockwaves,
//              burning debris flying out, strong screen shake;
//   → 2.4 s    the smoke and debris fade out. Boss levels end after that.
// Kept in its own list: G.particles only keeps the last 24 effects.
const BOSS_BOOM_MS  = 1100;
const BOSS_DEATH_MS = 2400;
const BOSS_DEBRIS_COLORS = ['#fff3b0', '#ffd166', '#ff9f1c', '#ff5400', '#c1121f', '#3d3d3d'];
let _bossDeaths = [];
let _bigShakeUntil = 0;
let _softShakeAmp = 0;   // EXP combo: a light shake (comboShake), 0 = normal

// Boss level won: no new question may come up while the boss explodes and
// the level ends (the level's question count no longer matters), and the one
// on screen goes away.
let _bossDefeated = false;
function stopQuestionsAfterBoss() {
  _bossDefeated = true;
  G.answerLocked = true;
  if (G.timerInterval) { clearInterval(G.timerInterval); G.timerInterval = null; }
  clearTimeout(_revealTimer);
  _revealTimer = null;
  const qbox = document.getElementById('question-box');
  if (qbox) {
    qbox.classList.remove('appearing', 'resume-appearing');
    qbox.classList.add('question-inactive');
    qbox.style.visibility = 'hidden';
  }
  $('timer-bar-wrap')?.classList.add('timer-finished');
}

function startBossDeath(boss) {
  if (levelCfg?.isBossLevel) stopQuestionsAfterBoss();
  const now = performance.now();
  const size = getEnemyDrawSize(boss) || boss.size || 160;
  const blasts = [];
  for (let i = 0; i < 11; i++) {
    const fire = i % 3 !== 0;
    blasts.push({
      at: i * 95 + Math.random() * 50,
      dx: (Math.random() - 0.5) * size * 0.85,
      dy: (Math.random() - 0.5) * size * 0.6,
      key: fire ? 'explosion-fire' : 'enemy-death',
      first: fire ? 4 : 0,
      frames: fire ? 12 : 7,
      size: size * (0.35 + Math.random() * 0.35),
    });
  }
  const debris = [];
  for (let i = 0; i < 34; i++) {
    const a = Math.random() * Math.PI * 2;
    const speed = (3 + Math.random() * 10) * (size / 160);
    debris.push({
      x: 0, y: 0,
      vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - 2,
      r: 2 + Math.random() * 6 * (size / 160),
      rot: Math.random() * Math.PI, spin: (Math.random() - 0.5) * 0.4,
      color: BOSS_DEBRIS_COLORS[i % BOSS_DEBRIS_COLORS.length],
    });
  }
  _bossDeaths.push({
    boss: { ...boss, active: true, spawnAlpha: 1 },
    x: boss.x, y: boss.y, size, start: now, blasts, debris, boomed: false,
  });
  shakeFrames = Math.max(shakeFrames, 70);
  SFX.explode();
}

function drawBossDeaths(now) {
  if (!_bossDeaths.length) return;
  const step = _frameStep || 1;
  for (let i = _bossDeaths.length - 1; i >= 0; i--) {
    const d = _bossDeaths[i];
    const t = now - d.start;
    if (t > BOSS_DEATH_MS) { _bossDeaths.splice(i, 1); continue; }

    // 1) The wreck: shudders, blinks red/white and sinks, until the blast.
    if (t < BOSS_BOOM_MS) {
      const k = t / BOSS_BOOM_MS;
      d.boss.x = d.x + (Math.random() - 0.5) * 10 * (0.4 + k);
      d.boss.y = d.y + k * k * d.size * 0.12 + (Math.random() - 0.5) * 6;
      // Blinks between its normal colours and red-hot, faster near the end.
      const blinkMs = 110 - 70 * k;
      d.boss.spriteFilter = Math.floor(t / blinkMs) % 2
        ? 'sepia(1) saturate(7) hue-rotate(-35deg) brightness(1.15)'
        : `brightness(${1 - 0.35 * k})`;
      drawEnemySprite(ctx, d.boss, Math.sin(t / 90) * 0.06 * k);
    }

    // 2) Chain of explosions across the hull (glitter for the youngest).
    const gentle = gentleFx();
    for (const b of d.blasts) {
      const bt = t - b.at;
      if (bt < 0) continue;
      const frame = b.first + bt / 1000 * 60 * 0.4;
      if (frame >= b.frames) continue;
      if (gentle) drawGlitterBurst(ctx, d.x + b.dx, d.y + b.dy, b.size * 1.2, (frame - b.first) / (b.frames - b.first), b);
      else drawFrame(ctx, b.key, frame, d.x + b.dx, d.y + b.dy, b.size, b.size);
    }

    // 3) Final blast.
    if (t >= BOSS_BOOM_MS) {
      if (!d.boomed) {
        d.boomed = true;
        _bigShakeUntil = now + 650;
        shakeFrames = Math.max(shakeFrames, 40);
        shakeGamePage();
        SFX.explode();
      }
      const bt = t - BOSS_BOOM_MS;
      const k = bt / (BOSS_DEATH_MS - BOSS_BOOM_MS);   // 0 → 1

      // Youngest players: one huge glitter burst and a soft flash instead of
      // the fireball, shockwaves, burning debris and smoke.
      if (gentle) {
        const flash = Math.max(0, 1 - bt / 380);
        if (flash > 0) {
          ctx.save();
          ctx.fillStyle = `rgba(255,240,250,${0.6 * flash})`;
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.restore();
        }
        drawGlitterBurst(ctx, d.x, d.y, d.size * 2.6, k, d);
        if (!d.glitterRing) d.glitterRing = {};
        drawGlitterBurst(ctx, d.x, d.y, d.size * 1.4, Math.min(1, k * 1.4), d.glitterRing);
        continue;
      }

      // White flash over the whole screen.
      const flash = Math.max(0, 1 - bt / 380);
      if (flash > 0) {
        ctx.save();
        ctx.fillStyle = `rgba(255,250,235,${0.9 * flash})`;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.restore();
      }

      // Hot core glow.
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.max(0, 1 - k * 1.3);
      const coreR = d.size * (0.6 + k * 1.4);
      const core = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, coreR);
      core.addColorStop(0, '#ffffff');
      core.addColorStop(0.25, '#ffe066');
      core.addColorStop(0.6, '#ff5400');
      core.addColorStop(1, 'rgba(120,0,0,0)');
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(d.x, d.y, coreR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Huge fireball sprite.
      // (Frames 0-1 of the sheet are the nuke missile itself: skipped.)
      const fbFrame = 2 + bt / 1000 * 60 * 0.3;
      if (fbFrame < 12) {
        const fb = d.size * 2.3;
        drawFrame(ctx, 'explosion-nuke', fbFrame, d.x, d.y, fb, fb);
      }

      // Two shockwave rings.
      const maxR = Math.hypot(canvas.width, canvas.height) * 0.75;
      for (const [delay, color, width] of [[0, '255,230,120', 16], [140, '255,90,0', 9]]) {
        const rt = (bt - delay) / 900;
        if (rt <= 0 || rt >= 1) continue;
        ctx.save();
        ctx.globalAlpha = 1 - rt;
        ctx.strokeStyle = `rgb(${color})`;
        ctx.lineWidth = width * (1 - rt * 0.6);
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.size * 0.3 + maxR * (1 - Math.pow(1 - rt, 3)), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Burning debris.
      ctx.save();
      for (const p of d.debris) {
        p.x += p.vx * step;
        p.y += p.vy * step;
        p.vy += 0.18 * step;
        p.vx *= Math.pow(0.985, step);
        p.rot += p.spin * step;
        ctx.globalAlpha = Math.max(0, 1 - k);
        ctx.fillStyle = p.color;
        ctx.save();
        ctx.translate(d.x + p.x, d.y + p.y);
        ctx.rotate(p.rot);
        ctx.fillRect(-p.r, -p.r * 0.6, p.r * 2, p.r * 1.2);
        ctx.restore();
      }
      ctx.restore();

      // Rising smoke: soft dark puffs that spread out and fade.
      if (bt > 250) {
        ctx.save();
        const sk = (bt - 250) / (BOSS_DEATH_MS - BOSS_BOOM_MS - 250);
        for (let s = 0; s < 7; s++) {
          const a = (s / 7) * Math.PI * 2 + 0.4;
          const r = d.size * (0.2 + sk * 0.6);
          const px = d.x + Math.cos(a) * r;
          const py = d.y + Math.sin(a) * r * 0.55 - sk * d.size * 0.35;
          const pr = d.size * (0.22 + sk * 0.3);
          const puff = ctx.createRadialGradient(px, py, 0, px, py, pr);
          puff.addColorStop(0, 'rgba(40,36,34,0.55)');
          puff.addColorStop(1, 'rgba(40,36,34,0)');
          ctx.globalAlpha = Math.max(0, 1 - sk) * Math.min(1, (bt - 250) / 200);
          ctx.fillStyle = puff;
          ctx.beginPath();
          ctx.arc(px, py, pr, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }
  }
}

// Storm lightning: every bolt shakes the screen; a bolt that touches the
// aircraft costs a heart, exactly like an enemy missile hit.
function distanceToPolyline(px, py, points) {
  let best = Infinity;
  for (let i = 1; i < points.length; i++) {
    const [x1, y1] = points[i - 1];
    const [x2, y2] = points[i];
    const dx = x2 - x1, dy = y2 - y1;
    const len2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
    best = Math.min(best, Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy)));
  }
  return best;
}

function onLightningBolt(points) {
  shakeGamePage();
  SFX.thunder();
  if (_cutsceneActive || _playerDestroyed || _invincible > 0 || _stealthActive) return;
  if (playerShieldActive()) return;
  if (distanceToPolyline(G.player.x, G.player.y, points) <= getPlayerSize() * 0.35) {
    onEnemyMissileHit();
  }
}

// Where the nuke lands: straight above the launch point, in the upper part
// of the screen.
let _nukeGlow = null;
function nukeGlowSprite() {
  if (_nukeGlow) return _nukeGlow;
  _nukeGlow = document.createElement('canvas');
  _nukeGlow.width = _nukeGlow.height = 128;
  const g = _nukeGlow.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 8, 64, 64, 64);
  grad.addColorStop(0, 'rgba(182,255,59,0.9)');
  grad.addColorStop(0.45, 'rgba(182,255,59,0.35)');
  grad.addColorStop(1, 'rgba(182,255,59,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return _nukeGlow;
}

function nukeBlastPoint() {
  return { x: _nukeMissileFrom.x, y: canvas.height * 0.32 };
}

function detonateNuke() {
  _nukeAnim = 90;
  _nukeApplied = false;
  _nukeSweepUntil = performance.now() + _nukePendingSweepMs;
  _nukedBosses = new Set();
  G.enemyMissiles = [];
  SFX.nukeBlast();
}

// After the blast: +100 EXP and +50 coins (systems/nuke-reward.js), with a
// big side callout and the cash-in sound.
function onNukeExploded() {
  const reward = comboOn() ? nukeReward() : { xp: 0, coins: 0 };
  if (calloutsOn()) calloutNuke(reward);
  if (reward.xp || reward.coins) {
    SFX.comboCash();
    updateGameCurrencyHUD();
  }
}

function applyNuke() {
  const toRemove = [];
  const { x: cx, y: cy } = nukeBlastPoint();
  const R = nukeRadius();
  for (const e of G.enemies) {
    if (!e.active) continue;
    // Only inside the blast circle (a plane touching its edge counts).
    if (Math.hypot(e.x - cx, e.y - cy) - (e.size || 0) > R) continue;
    if (e.type === 'boss' && _nukeSparesBosses) continue;
    if (e.type === 'boss' && _nukedBosses.has(e)) continue;
    if (e.type === 'boss') {
      _nukedBosses.add(e);
      startBossDeath(e);
      if (levelCfg.isBossLevel) setTimeout(() => endLevel(true), BOSS_DEATH_MS);
    }
    else spawnExplosion(G.particles, e.x, e.y, e.color, 22);
    SFX.explode();
    toRemove.push(e);
  }
  toRemove.forEach(e => { e.active = false; });
  G.enemies = G.enemies.filter(e => e.active);
}

const MISSILE_HIT_RECOVERY_MS = 3000;
const MISSILE_HIT_FEEDBACK_MS = 450;

function airdropShieldActive() {
  return performance.now() < (G.airdropShieldUntil || 0) && !_gadgetPausedAt;
}

// The player cannot be hurt (enemy shots fizzle, enemy planes pass through):
//  - while a question is waiting for an answer, so a hit can never skip or
//    change the current question;
//  - for 3 s after answering it (right, wrong or time out);
//  - while the wrong-answer correction is shown, then 3 s more from the tap
//    on CONTINUE (the 3 s start when the game starts moving again).
const ANSWER_IMMUNE_MS = 3000;
let _answerImmuneUntil = 0;

function answeringQuestion() {
  return !!G.question && !G.answerLocked;
}

function playerImmune(now = performance.now()) {
  // Nothing can hurt the player while the wrong-answer correction is shown.
  return _correctionWaiting || answeringQuestion() || now < _answerImmuneUntil || tankerHold();
}

// ── Answer turbo (see BOOST_EVERY) ──────────────────────────────────────────
function startBoost() {
  _boostLeft = BOOST_MS;
  SFX.boostFlame?.();
  // Just after the answer's own callout ("BRAVO !"), which would hide it.
  setTimeout(() => { if (boostOn() && calloutsOn()) calloutBoost(); }, 700);
}
function boostStep(frameMs) {
  // Game time: slower while a question waits, stopped in cutscenes.
  if (_boostLeft > 0 && !_cutsceneActive && !_playerDestroyed) {
    _boostLeft = Math.max(0, _boostLeft - frameMs * (1 - _freeQ * (1 - FREE_QUESTION_SPEED)));
  }
  if (_playerDestroyed || _levelEnding) _boostLeft = 0;
  _boostK += ((boostOn() ? 1 : 0) - _boostK) * (1 - Math.exp(-frameMs / (boostOn() ? 180 : 450)));
  if (_boostK < 0.002) _boostK = 0;
}
// The screen goes a little red, redder on the edges (the engine burns hard).
let _boostGrad = null, _boostGradKey = '';
function drawBoostScreen() {
  if (_boostK <= 0) return;
  const w = canvas.width, h = canvas.height, key = `${w}x${h}`;
  if (_boostGradKey !== key) {
    _boostGradKey = key;
    _boostGrad = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.hypot(w, h) * 0.55);
    _boostGrad.addColorStop(0, 'rgba(255,70,20,0.13)');
    _boostGrad.addColorStop(0.6, 'rgba(255,55,15,0.3)');
    _boostGrad.addColorStop(1, 'rgba(255,30,0,0.6)');
  }
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = _boostK * (0.85 + 0.15 * Math.sin(performance.now() / 90));
  ctx.fillStyle = _boostGrad;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

function onEnemyMissileHit() {
  if (G.lives <= 0 || _invincible > 0) return;
  if (playerImmune()) return;
  if (airdropShieldActive()) return;
  // Mystery box shield: blocks this one shot.
  if (mysteryShieldBlock(G.player.x, G.player.y, getPlayerSize())) { _invincible = Math.max(_invincible, 60); return; }
  G.missileHitsReceived = (G.missileHitsReceived || 0) + 1;
  fuelAlerts(hitFuel());   // a hit also costs fuel (game/fuel.js)
  // A hit that empties the tank: that heart is the engine failure too (no
  // second heart lost by a crash right after): back with half a tank.
  if (fuelEmpty()) refuelTo(RESPAWN_FUEL);
  setFuelGauge(fuelOn() ? fuelShare() : null);
  if (calloutsOn()) calloutHit();
  if (!G.practiceMode && G.currentLevel <= 30) {
    G.sr71MissileHits = (G.sr71MissileHits || 0) + 1;
    save('sr71MissileHits', G.sr71MissileHits);
  }
  spawnExplosion(G.particles, G.player.x, G.player.y, '#ef4444', 14);
  SFX.explode();
  shakeFrames = 14;

  // Remove the current equation immediately. The next one is created and
  // revealed only after the missile-hit recovery period has finished.
  const questionBox = document.getElementById('question-box');
  if (questionBox) {
    questionBox.classList.remove('fading', 'appearing', 'resume-appearing');
    questionBox.classList.add('question-inactive');
    questionBox.style.visibility = 'hidden';
  }

  if (!G.answerLocked && G.question) {
    G.answerLocked = true;
    G.questionsAnswered++;
    recordAnswer(G.question, 'hit', 0);   // counted, but not a math mistake
    recordTutorialAnswer(G.question.op, false);
    showTutorialFeedback(false);
    G.streak = 0;
    updateStreakHUD();
    clearInterval(G.timerInterval);
    G.timerInterval = null;
    document.querySelectorAll('.answer-btn').forEach(b => {
      b.classList.add('wrong');
      b.disabled = true;
    });
    const sid = _sessionId;
    _revealTimer = setTimeout(() => {
      if (_sessionId === sid) {
        loseLife({ resumeDelayMs: MISSILE_HIT_RECOVERY_MS - MISSILE_HIT_FEEDBACK_MS, fromEnemyHit: true });
      }
    }, MISSILE_HIT_FEEDBACK_MS);
    return;
  }
  loseLife({ resumeDelayMs: MISSILE_HIT_RECOVERY_MS, fromEnemyHit: true });
}

function onEnemyAircraftCollision(enemy) {
  if (!enemy?.active || G.lives <= 0) return;
  // Answer turbo: the plane rams a normal enemy plane, which explodes; no
  // life lost. Bosses are not rammed.
  if (boostOn() && enemy.type !== 'boss' && !enemy.turncoat && !_playerDestroyed) {
    onMissileHit(enemy, { damage: 999, type: 'default' });
    spawnExplosion(G.particles, enemy.x, enemy.y, '#ff8a1f', 22);
    shakeFrames = Math.max(shakeFrames, 10);
    return;
  }
  // A plane burning (flame rocket) or frozen (ice rocket) is already beaten:
  // it explodes on contact (normal rewards), no life lost.
  if (powerBeaten(enemy)) {
    const fx = enemy.powerFreeze ? 'ice' : 'fire';
    enemy.powerBurn = enemy.powerFreeze = null;
    SFX.explode();
    destroyEnemyByPlayer(enemy, fx);
    return;
  }
  if (_invincible > 0) return;
  if (playerImmune()) return;   // immune (question / 3 s after answering)
  // Mystery box shield: blocks this collision, the attacker is destroyed.
  if (mysteryShieldBlock(G.player.x, G.player.y, getPlayerSize())) {
    if (enemy.type !== 'boss') { enemy.active = false; spawnExplosion(G.particles, enemy.x, enemy.y, enemy.color || '#38bdf8', 20); SFX.explode(); }
    _invincible = Math.max(_invincible, 60);
    return;
  }
  // Airdrop protective bubble: the attacker is destroyed, the player is safe.
  if (airdropShieldActive()) {
    if (enemy.type !== 'boss') {
      enemy.active = false;
      spawnExplosion(G.particles, enemy.x, enemy.y, enemy.color || '#38bdf8', 20);
      SFX.explode();
    }
    return;
  }

  // A regular aircraft is destroyed by the impact. Bosses remain active but
  // the player's invincibility window prevents repeated collision damage.
  if (enemy.type !== 'boss') enemy.active = false;
  spawnMissileExplosion(G.particles, enemy.x, enemy.y, 'default', 34);
  spawnExplosion(G.particles, enemy.x, enemy.y, enemy.color || '#ef4444', 20);
  spawnMissileExplosion(G.particles, G.player.x, G.player.y, 'default', 26);
  spawnExplosion(G.particles, G.player.x, G.player.y, '#ef4444', 18);
  SFX.explode();
  shakeFrames = 16;
  pruneEnemies(canvas.height + 80);

  // Stop the current equation cleanly. A collision costs a life, but it does
  // not count as a wrong mathematical answer.
  if (!G.answerLocked) {
    G.answerLocked = true;
    clearInterval(G.timerInterval);
    G.timerInterval = null;
    document.querySelectorAll('.answer-btn').forEach(button => {
      button.disabled = true;
      button.style.pointerEvents = 'none';
    });
  }

  loseLife({ fromEnemyHit: true });
}

const A10_BOSS_SHELL_DAMAGE = 0.4;
function onMissileHit(enemy, missile) {
  SFX.explode();
  // Shot coins (systems/shot-coins.js): the player's own shot hit a plane.
  if (missile?.byPilot && comboOn()) onPilotHit();
  // Shop missile powers (game/missile-powers.js): the flame sets the plane on
  // fire instead (it explodes when it has burnt).
  if (powerHit(enemy, missile)) { spawnHitSpark(G.particles, enemy.x, enemy.y); return; }
  let damage = missile?.damage ?? 1;
  // A-10 GAU-8 on a boss: each shell is weak, so a 5-shell burst does about
  // two normal missiles' worth instead of ten (it melted bosses in 2 bursts).
  if (enemy.type === 'boss' && missile?.type === 'player-gau8') damage = A10_BOSS_SHELL_DAMAGE;
  const destroyed = hitEnemy(enemy, damage);
  if (destroyed) aimLessonTargetDown(enemy);   // tutorial: the marked plane
  if (destroyed) ctlTargetDown(enemy);         // control tutorial: its target
  if (enemy.type === 'boss') updateBossHealthBar(enemy);
  if (destroyed) {
    destroyEnemyByPlayer(enemy, missile?.type || 'default');
  } else {
    spawnHitSpark(G.particles, enemy.x, enemy.y);
  }
}

// The equipped missile's power: its small icon next to the shot meter. In
// Endless the powers are off, so a short note says it instead.
const POWER_MISSILES = ['fire', 'ice', 'ray', 'nuke'];
function updatePowerCharge() {
  const el = document.getElementById('hud-power');
  if (!el?.classList.contains('has-charge')) return;
  const { ready, charge } = nukeCharge();
  el.classList.toggle('is-ready', ready);
  el.querySelectorAll('.hud-power-charge i').forEach((box, i) => box.classList.toggle('is-full', i < charge));
}
function showPowerHud() {
  const id = G.activeMissileType;
  const owned = POWER_MISSILES.includes(id) && !planeAbility()?.weapon;
  let el = document.getElementById('hud-power');
  const on = owned && !_endless && !_duel && powerReady(id);
  if (on && !el) {
    const row = hudUnder();
    if (row) {
      el = document.createElement('div');
      el.id = 'hud-power';
      el.className = 'hud-power';
      const shots = document.getElementById('hud-shots');
      shots ? shots.after(el) : row.prepend(el);
    }
  }
  if (el) {
    el.classList.toggle('is-on', !!on);
    if (on) {
      const info = POWER_INFO[id];
      const fr = getLang() === 'fr';
      // The nuke: 2 small boxes, filled by the right answers that reload it.
      el.innerHTML = powerIconImg(id, 22, 'hud-power-icon')
        + (id === 'nuke' ? '<span class="hud-power-charge"><i></i><i></i></span>' : '');
      el.classList.toggle('has-charge', id === 'nuke');
      el.setAttribute('aria-label', fr ? info.title.fr : info.title.en);
      el.title = fr ? info.line.fr : info.line.en;
    }
  }
  updatePowerCharge();
  if (owned && _endless) {
    setTimeout(() => window._showToast?.(ENDLESS_NOTE[getLang() === 'fr' ? 'fr' : 'en']), 1200);
  }
}

// A plane destroyed by the player (a missile, or a missile power later on):
// its explosion and its normal rewards (coin, fuel can, callout...).
function destroyEnemyByPlayer(enemy, fxType = 'default') {
  if (enemy.type === 'boss') startBossDeath(enemy);
  else spawnMissileExplosion(G.particles, enemy.x, enemy.y, fxType, 18);
  enemy.active = false;
  if (calloutsOn() && !_cutsceneActive) calloutKill({ boss: enemy.type === 'boss' });
  if (enemyDestroyed(enemy.x, enemy.y, { boss: enemy.type === 'boss' })) fuelCanTip();
  // Every aircraft destroyed by the player leaves a collectible coin at
  // its last position. The coin is awarded only if the player picks it up.
  const coinsBefore = _mapCoins.length;
  spawnMapCoin(canvas.width, enemy.y, enemy.x, 1);
  if (_free && _mapCoins.length > coinsBefore) Object.assign(_mapCoins[_mapCoins.length - 1], { x: enemy.x, y: enemy.y });
  shakeFrames  = 6;
  pruneEnemies(canvas.height + 80);
  // Boss killed → win the boss level immediately
  if (enemy.type === 'boss' && levelCfg.isBossLevel) {
    setTimeout(() => endLevel(true), BOSS_DEATH_MS);
  }
}

// ── QUESTION CYCLE ───────────────────────────────────────────────────────────
function nextQuestion() {
  // Spectator (online co-op, out of lives): no questions until repaired.
  if (_transitioning || _bossDefeated || _spectating) return;
  // A question is already on screen and not answered yet: keep it. Two
  // timers can both ask for the next one (e.g. a missile hit near the end of
  // the shooting window: the window's end, then the hit's recovery), and the
  // second one used to swap the equation for another out of nowhere.
  if (G.question && !G.answerLocked) return;
  stopShootingWindow();
  // Tutorial: 10 s of flying lessons before the first question.
  if (_guidedRun && !_introFlyDone && G.questionsAnswered === 0) { startCtlTutorial(); return; }
  const questionTarget = isTutorialActive() ? tutorialQuestionTarget()
    : _guidedRun ? GUIDED_QUESTIONS : levelCfg.questionCount;
  if (!levelCfg.isBossLevel && G.questionsAnswered >= questionTarget) {
    if (isTutorialActive() && _tutorialRound === 1) {
      showRoundOneSummary(() => {
        _tutorialRound = 2;
        G.questionsAnswered = 0;
        G.correctAnswers = 0;
        saveTutorialProgress();
        updateTutorialHUD();
        showTutorialCountdown(nextQuestion);
      });
      return;
    }
    if (isTutorialActive()) { showTutorialAnalysis(); return; }
    if (_guidedRun) { endLevel(true); return; }
    endLevel(true);
    return;
  }
  if (guidedBreakDue()) {
    startGuidedBreak();
    return;
  }
  // (The switch was announced by the 3 LIVES banner during the break.)
  if (_guidedRun && G.questionsAnswered === GUIDED_FREE_QUESTIONS) {
    _guidedLives = GUIDED_LIVES;
    updateLivesHUD();
    startGuidedRealPhase();
  }
  // Tanker on screen (from its arrival until it has left, and the shield
  // after a refuel): no new question; it comes once the tanker is gone.
  if (tankerBlocksQuestions()) {
    _tkQuestionWaiting = true;
    _correctionWaiting = false;
    const overlay = $('game-pause-overlay');
    if (_smoothResumeAfterCorrection) overlay.classList.remove('correction-dimmed');
    else overlay.classList.remove('dimmed', 'correction-dimmed');
    _smoothResumeAfterCorrection = false;
    if (!G.animFrame && !_cutsceneActive) _queueFrame(_sessionId);
    return;
  }
  _transitioning = true;
  G.answerLocked = false;
  const _nqSid = _sessionId; // capture session at start of transition
  if (_duel) duelQuestionShown();   // the bot starts thinking too

  // Remove any pending skip listener
  if (_skipHandler) {
    document.removeEventListener('pointerdown', _skipHandler, true);
    _skipHandler = null;
  }
  _correctionWaiting = false;
  clearTimeout(_revealTimer);
  _revealTimer = null;

  const resumeFromCorrection = _smoothResumeAfterCorrection;
  _smoothResumeAfterCorrection = false;

  // Undim and resume game loop
  const overlay = $('game-pause-overlay');
  if (resumeFromCorrection) overlay.classList.remove('correction-dimmed');
  else overlay.classList.remove('dimmed', 'correction-dimmed');
  if (!G.animFrame && !_cutsceneActive) _queueFrame(_nqSid);

  const reveal = $('correct-answer-reveal');
  const qbox   = $('question-box');
  const qboxWasHidden = qbox.style.visibility === 'hidden'
    || qbox.classList.contains('shooting-hidden')
    || qbox.classList.contains('question-inactive');
  qbox.classList.remove('correction-active');

  if (!qboxWasHidden) {
    qbox.style.visibility = '';
    qbox.classList.add('fading');
  } else {
    qbox.classList.add('fading');
  }

  setTimeout(() => {
    // If the level ended while we were transitioning, abort
    if (_sessionId !== _nqSid || _spectating) { _transitioning = false; return; }

    // Hide reveal banner
    reveal.classList.add('hidden');
    reveal.classList.remove('hiding');

    // Normal levels, the new-player practice run and practice (Entraînement,
    // with its own operations and range): questions of the player's school
    // year (systems/school-questions.js). The rest below is for the placement
    // rounds and players without a school year.
    const practiceRun = G.practiceMode && !_guidedRun;
    const schoolPlan = !isTutorialActive()
      ? schoolQuestionPlan(practiceRun ? practiceQuestionState() : G, _guidedRun ? 1 : levelCfg.num) : null;
    // "Mes exercices" (systems/exercise-choice.js): the category and kinds
    // the player picked; "Tout mélanger" gives null (the level's own mix).
    let choiceQ = !_mistakesRun && !isTutorialActive() ? exerciseQuestion() : null;
    // "Tout mélanger": now and then one of the new challenge kinds of the
    // player's year (not in the beginner's first game).
    if (!choiceQ && !_mistakesRun && !isTutorialActive() && !_guidedRun && getExerciseChoice().cat === 'mix') choiceQ = mixChallengeQuestion();
    syncExerciseLabel(!!choiceQ, choiceQ);
    if (_mistakesRun) {
      // Old mistake, with its choices in a new order.
      const old = _mistakesQueue[Math.min(G.questionsAnswered, _mistakesQueue.length - 1)];
      G.question = { ...old, choices: [...(old.choices || [old.answer])].sort(() => Math.random() - 0.5) };
    } else if (choiceQ) {
      G.question = choiceQ;
    } else if (schoolPlan) {
      G.question = questionFromPlan(schoolPlan);
    } else {
      const rawOps  = G.practiceMode ? G.practiceOps : levelCfg.ops;
      const practiceMath = PRACTICE_MATH_RANGE[G.practiceDifficulty] || PRACTICE_MATH_RANGE.normal;
      const rawCap  = G.practiceMode ? practiceMath.cap : levelCfg.mathCap;
      const rawMCap = G.practiceMode ? practiceMath.mCap : levelCfg.mathMultCap;
      const { ops, cap, mCap } = applyGradeToQuestion(rawOps, rawCap, rawMCap, G.playerGrade);
      const mathCfg = tutorialMathConfig(ops, cap, mCap);
      // Onboarding "which numbers" choice: numbers up to that max in + and -,
      // x / ÷ tables up to min(max, 12). Practice keeps its own difficulty.
      // Practice: the number typed in its setup ("de 0 à N") does the same;
      // with a number limit, + and − start at 0.
      const numberMax = G.practiceMode ? G.practiceNumberMax : G.numberRangeMax;
      if (numberMax > 0) {
        mathCfg.cap = numberMax;
        mathCfg.mCap = Math.max(2, Math.min(12, numberMax));
      }
      // Extra topics: practice with only exponent/algebra selected asks only
      // those; otherwise they replace part of the usual questions.
      const extraOps = selectedExtraTopicOps({ tutorial: isTutorialActive() });
      // Only the chosen equations: no chosen + - x / means only exponent /
      // algebra; otherwise each chosen equation comes up about as often.
      const basicCount = G.practiceMode
        ? (G.practiceOps || []).filter(op => ['+', '-', '*', '/'].includes(op)).length
        : chosenBasicOpsForLevel(levelCfg.ops).length;
      const extraShare = extraTopicShare(extraOps.length, basicCount);
      // Exponent / algebra in practice: the questions of the player's school
      // year (game/algebra.js, game/arithmetic.js) inside the practice range.
      const year = schoolYearOf();
      const extraCap = G.practiceMode ? (G.practiceNumberMax || rawCap) : extraTopicCap(rawCap);
      const extraOp = extraOps[Math.floor(Math.random() * extraOps.length)];
      const ensureChoices = (q, max) => (q.choices ? q : withChoices(q, max));
      G.question = Math.random() >= extraShare
        ? newQuestion(mathCfg.ops, mathCfg.cap, mathCfg.mCap, undefined, numberMax > 0 ? { add: 0 } : undefined)
        : year && extraOp === 'alg' ? ensureChoices(makeSchoolAlgebraQuestion(year, extraCap), extraCap)
        : year && extraOp === '^' ? makeSchoolExponent(year, extraCap)
        // Fractions / percentages: at the school year's level (6e if unknown).
        : extraOp === 'frac' ? makeFractionQuestion(year || 6, extraCap)
        : extraOp === 'pct' ? makePercentQuestion(year || 6, extraCap)
        // Decimals: the player's own settings (practice drawer).
        : extraOp === 'dec' ? makeDecimalQuestion(G.decimalSettings)
        : newQuestion(extraOps, extraCap, rawMCap);
    }
    $('question-text').textContent = localDecimals(questionText(G.question));
    $('question-text').classList.toggle('is-long', questionText(G.question).length > 22);
    // very long text: the figure gets a little smaller so the answers stay on screen
    $('question-text').classList.toggle('is-xlong', questionText(G.question).length > 46);
    // Figure of a challenge question (number line, shape...), game/figures.js.
    const figEl = $('question-figure');
    if (figEl) {
      figEl.innerHTML = G.question.figure ? figureSvg(G.question.figure, getLang() === 'fr') : '';
      figEl.classList.toggle('hidden', !G.question.figure);
      // a question with a figure: the box grows so the figure can be big
      document.getElementById('question-box')?.classList.toggle('has-figure', !!G.question.figure);
      maybeSpawnMystery();
    }
    // Negative answers can be typed too (minus key). Decimal answers are
    // choices, except the decimal-number topic (game/decimals.js): its
    // keypad has a comma key instead of the minus.
    // A question with a figure always has its choices (the keypad would push
    // the panel off a phone screen).
    G.question.typed = G.question.form !== 'blanks' && !G.question.figure && typedQuestionAllowed() && (Number.isInteger(G.question.answer) || G.question.op === 'dec')
      && Math.random() < TYPED_QUESTION_SHARE;
    const btns = $('answer-buttons');
    btns.innerHTML = '';
    btns.classList.toggle('typed-answer', G.question.typed);
    btns.classList.toggle('blanks-answer', G.question.form === 'blanks');
    btns.classList.toggle('place-answer', G.question.form === 'place');
    if (G.question.form === 'blanks') {
      renderBlanksAnswer(btns);
    } else if (G.question.form === 'place') {
      renderPlaceLineAnswer(btns);
    } else if (G.question.typed) {
      renderTypedAnswer(btns);
    } else {
      G.question.choices.forEach(c => {
        const btn = document.createElement('button');
        btn.className = 'answer-btn';
        btn.textContent = showNum(c);   // real minus sign (−15), decimal comma (2,5)
        btn.addEventListener('click', () => handleAnswer(c, btn));
        btns.appendChild(btn);
      });
      btns.classList.toggle('has-long', G.question.choices.some(c => String(c).length > 8));
      markIntroAnswer(btns);   // tutorial: the first answer is shown
    }

    // If the aircraft used the panel's space, fly it clear before revealing
    // the equation. This prevents any part of the plane entering the panel.
    const returnDuration = returnPlayerAboveQuestionBox();
    const revealQuestionPanel = () => {
      if (_sessionId !== _nqSid) return;
      if (_spectating) { _transitioning = false; return; }
      // One smooth rise, once: the panel's own transition is off while the
      // reveal animation plays (both at once made it rise, drop a little and
      // rise again on some phones), and an older reveal's timer cannot end
      // this one early.
      clearTimeout(_appearTimer);
      qbox.style.transition = 'none';
      qbox.classList.remove('question-inactive');
      qbox.style.visibility = '';
      qbox.classList.remove('fading', 'shooting-hidden', 'resume-appearing', 'appearing');
      void qbox.offsetWidth;
      qbox.classList.add(resumeFromCorrection ? 'resume-appearing' : 'appearing');
      if (resumeFromCorrection) {
        startSmoothGameResume();
        requestAnimationFrame(() => overlay.classList.remove('dimmed', 'correction-dimmed'));
      }
      const appearClass = resumeFromCorrection ? 'resume-appearing' : 'appearing';
      const appearMs = resumeFromCorrection ? 920 : 730;
      _appearTimer = setTimeout(() => {
        qbox.classList.remove(appearClass);
        void qbox.offsetWidth;
        qbox.style.transition = '';
        _transitioning = false;
      }, appearMs);
      updateTutorialHUD();
      _questionShownAt = performance.now();
      startTimer();
    };
    if (returnDuration) setTimeout(revealQuestionPanel, returnDuration + 40);
    else revealQuestionPanel();
  }, qboxWasHidden ? 0 : 620);
}

function startTimer(resetTime = true) {
  if (G.timerInterval) clearInterval(G.timerInterval);
  G.timerInterval = null;
  const timerWrap = $('timer-bar-wrap');
  if (_spectating) { timerWrap.style.visibility = 'hidden'; return; }
  if (_levelEnding) {
    timerWrap.classList.add('timer-finished');
    return;
  }
  timerWrap.classList.remove('timer-finished');
  timerWrap.style.visibility = '';

  // Practice unlimited mode — freeze timer bar, no countdown
  if (G.practiceMode && G.practiceTimeLimit === null && !_guidedRun) {
    if (resetTime) {
      G.timeLeft  = 9999;
      _timerTotal = 9999;
    }
    $('timer-bar').style.width      = '100%';
    $('timer-bar').style.background = 'var(--dim, #334155)';
    return;
  }
  // Training round 1 and new-player practice questions 1-5: no timer.
  if ((isTutorialActive() && _tutorialRound === 1) || (_guidedRun && !guidedLivesPhase())) {
    if (resetTime) {
      G.timeLeft  = 9999;
      _timerTotal = 9999;
    }
    $('timer-bar-wrap').classList.add('tutorial-no-timer');
    $('timer-bar').style.width      = '100%';
    $('timer-bar').style.background = 'var(--dim, #334155)';
    return;
  }
  $('timer-bar-wrap').classList.remove('tutorial-no-timer');

  const baseTime   = _guidedRun ? GUIDED_TIME_S
    : G.practiceMode
    ? (G.practiceTimeLimit || GUIDED_TIME_S)
    : levelCfg.timeLimit + (levelCfg.weather?.timeMod || 0);
  const adjustedBaseTime = isTutorialActive()
    ? Math.max(9, baseTime + 4)
    : G.practiceMode ? baseTime : baseTime + getOnboardingTimerBonus()
      + (planeAbility()?.extraAnswerTime || 0)
      + (coopBotAbility()?.extraAnswerTime || 0);
  const typedBonus = G.question?.typed ? TYPED_QUESTION_EXTRA_S : 0;
  if (resetTime) {
    G.timeLeft  = Math.max(3, adjustedBaseTime + typedBonus);
    // Endless: a little less time each wave, never under 5 s.
    if (_endless) G.timeLeft = Math.max(ENDLESS_MIN_ANSWER_S, Math.round(G.timeLeft * endlessWave(_endless.wave, gentleFx()).time * 10) / 10);
    // Questions that take longer to read or do (word problems, figures to
    // move): their own extra time (G.question.timeFactor, e.g. 1.5).
    if (G.question?.timeFactor && G.timeLeft < 9999) G.timeLeft = Math.round(G.timeLeft * G.question.timeFactor);
    _timerTotal = G.timeLeft;
  }
  const currentPct = resetTime ? 100 : Math.max(0, G.timeLeft / _timerTotal) * 100;
  $('timer-bar').style.width      = currentPct + '%';
  $('timer-bar').style.background = currentPct < 25 ? 'var(--red)' : currentPct < 55 ? 'var(--yellow)' : 'var(--accent)';
  _runTimer();
}

// The time left, also shown inside the question box (a bar and the seconds):
// the thin strip under the top bar is easy to miss. Hidden when there is no
// countdown (training round 1, unlimited practice, spectating, level over).
let _qTimerKey = '';
function syncQuestionTimer() {
  const el = document.getElementById('q-timer');
  if (!el) return;
  const wrap = document.getElementById('timer-bar-wrap');
  const off = !wrap || wrap.classList.contains('timer-finished') || wrap.classList.contains('tutorial-no-timer')
    || wrap.style.visibility === 'hidden' || !(_timerTotal > 0) || _timerTotal >= 9000 || G.timeLeft >= 9000;
  const pct = off ? 100 : Math.max(0, Math.min(100, G.timeLeft / _timerTotal * 100));
  const sec = off ? 0 : Math.max(0, Math.ceil(G.timeLeft));
  const tone = pct < 25 ? 'low' : pct < 55 ? 'mid' : 'ok';
  const key = `${off}|${pct.toFixed(1)}|${sec}|${tone}`;
  if (key === _qTimerKey) return;
  _qTimerKey = key;
  el.classList.toggle('is-off', off);
  if (off) return;
  el.dataset.tone = tone;
  document.getElementById('q-timer-fill').style.width = pct + '%';
  document.getElementById('q-timer-sec').textContent = `${sec}s`;
}

function _runTimer() {
  if (G.timerInterval) clearInterval(G.timerInterval);
  syncQuestionTimer();
  const bar      = $('timer-bar');
  const timerSid = _sessionId;
  const timerStep  = isTouchMobile() ? 0.25 : 0.1;
  const timerDelay = isTouchMobile() ? 250 : 100;
  G.timerInterval = setInterval(() => {
    if (!_isActiveSid(timerSid) || _gamePausedFromQuit) {
      clearInterval(G.timerInterval);
      G.timerInterval = null;
      return;
    }
    if (G.answerLocked) return;
    if (tankerHold()) return;   // the game's timer waits: refuel, then the shield
    // The question must be on the screen for its time to run (the watchdog,
    // ensureQuestionVisible, shows it again right away).
    if (!isQuestionAwaitingAnswer()) return;
    G.timeLeft -= timerStep;
    const pct = Math.max(0, G.timeLeft / _timerTotal) * 100;
    bar.style.width = pct + '%';
    if (pct < 25)      bar.style.background = 'var(--red)';
    else if (pct < 55) bar.style.background = 'var(--yellow)';
    syncQuestionTimer();
    if (pct < 25 && Math.floor(G.timeLeft * 10) % 5 === 0) SFX.timerWarn();
    if (G.timeLeft <= 0) { clearInterval(G.timerInterval); handleTimeout(); }
  }, timerDelay);
}

// ── TYPED ANSWERS ────────────────────────────────────────────────────────────
// Some questions are answered by writing the number instead of picking one of
// four buttons: a display plus a compact keypad (1-9, 0, erase, OK) under the
// question, and the computer keyboard (digits, Backspace, Enter) works too.
// They get a few more seconds. Not in the beginner practice or the training.
const TYPED_QUESTION_SHARE = 0.3;
const TYPED_QUESTION_EXTRA_S = 4;
let _typedValue = '';

function typedQuestionAllowed() {
  return !_guidedRun && !isTutorialActive();
}

// Numbers as the player reads them: real minus sign (−15) and, in French,
// a decimal comma (2,5).
// Small line above the equation: what the player works on ("Table de 7",
// "Mélange : 6, 7, 8", "Virgules : multiplication").
function syncExerciseLabel(on, q = null) {
  const el = $('exercise-label');
  if (!el) return;
  const fr = getLang() === 'fr';
  const mixKind = q?.exerciseType?.startsWith('mix:') ? q.exerciseType.slice(4) : '';
  const text = !on ? '' : mixKind ? typeName(challengeCategory(mixKind), mixKind, fr) : choiceLabel(getExerciseChoice(), fr);
  el.textContent = text;
  el.classList.toggle('hidden', !text);
}

function localDecimals(text) {
  return getLang() === 'fr' ? String(text).replace(/(\d)\.(\d)/g, '$1,$2') : String(text);
}
function showNum(n) {
  return localDecimals(fmtNumber(n));
}
// Fractions / percentages have words ("3/4 de 20", "3/4 of 20"): the
// player's language. Other questions are the same in both.
function questionText(q) {
  return getLang() === 'fr' ? q.text : (q.textEn || q.text);
}
function questionCheck(q) {
  return getLang() === 'fr' ? q.check : (q.checkEn || q.check);
}

// Practice (Entraînement) asks the school-year questions of its own choices:
// the operations ticked in its setup (G.practiceOps) and its "de 0 à N".
const PRACTICE_TOPIC_OF_OP = { '^': 'exponent', alg: 'algebra', frac: 'fractions', pct: 'percentages', dec: 'decimals' };
function practiceQuestionState() {
  return {
    schoolLevel: G.schoolLevel,
    playerGrade: G.playerGrade,
    focusTopics: (G.practiceOps || []).map(op => PRACTICE_TOPIC_OF_OP[op] || op),
    numberRangeMax: G.practiceNumberMax || 0,
    decimalSettings: G.decimalSettings,
  };
}

function renderTypedAnswer(btns) {
  _typedValue = '';
  const fr = getLang() === 'fr';
  const display = document.createElement('div');
  display.className = 'typed-display';
  display.setAttribute('aria-live', 'polite');
  btns.appendChild(display);
  const keypad = document.createElement('div');
  // The minus key is always there (every class, levels and practice), so
  // its presence never gives the answer's sign away.
  keypad.className = 'typed-keypad has-minus';
  // Decimal numbers (never negative here): a comma / point key in its place.
  const dec = G.question?.op === 'dec';
  ['1', '2', '3', '4', '5', dec ? 'dot' : 'neg', 'del', '6', '7', '8', '9', '0', 'ok'].forEach(key => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `answer-btn typed-key${key === 'ok' ? ' typed-ok' : key === 'del' ? ' typed-del' : key === 'neg' ? ' typed-neg' : ''}`;
    btn.dataset.key = key;
    btn.textContent = key === 'ok' ? 'OK' : key === 'del' ? '⌫' : key === 'neg' ? '−' : key === 'dot' ? (fr ? ',' : '.') : key;
    if (key === 'dot') { btn.classList.add('typed-neg', 'typed-dot'); btn.setAttribute('aria-label', fr ? 'Virgule' : 'Decimal point'); }
    if (key === 'del') btn.setAttribute('aria-label', fr ? 'Effacer' : 'Erase');
    if (key === 'neg') btn.setAttribute('aria-label', fr ? 'Signe moins' : 'Minus sign');
    btn.addEventListener('click', () => typedPress(key));
    keypad.appendChild(btn);
  });
  btns.appendChild(keypad);
  updateTypedDisplay();
}

// ── Equations with boxes to fill (challenge type 5, game/challenges.js) ────
// The equation with its boxes, a row of numbers to drag into them (or tap a
// number: it goes into the chosen box, or the first empty one; tap a filled
// box to take its number back), then VALIDER. Any combination that makes the
// equation true is right.
let _blankFill = [];
function renderBlanksAnswer(btns) {
  const spec = G.question.blanks;
  const fr = getLang() === 'fr';
  const nSlots = spec.tokens.filter(t => t && typeof t === 'object').length;
  _blankFill = Array(nSlots).fill(null);
  let selected = null;
  const wrap = document.createElement('div');
  wrap.className = 'blanks';
  const eq = document.createElement('div');
  eq.className = 'blanks-eq';
  spec.tokens.forEach(t => {
    if (t && typeof t === 'object') {
      const slot = document.createElement('button');
      slot.type = 'button';
      slot.className = 'blank-slot';
      slot.dataset.slot = t.slot;
      slot.setAttribute('aria-label', fr ? `Case ${t.slot + 1}` : `Box ${t.slot + 1}`);
      eq.appendChild(slot);
    } else {
      const s = document.createElement('span');
      s.className = 'blank-op';
      s.textContent = t;
      eq.appendChild(s);
    }
  });
  const eqEnd = document.createElement('span');
  eqEnd.className = 'blank-op blank-target';
  eqEnd.textContent = `= ${showNum(spec.target)}`;
  eq.appendChild(eqEnd);
  const pool = document.createElement('div');
  pool.className = 'blanks-pool';
  spec.pool.forEach((v, idx) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'blank-chip';
    chip.dataset.idx = idx;
    chip.textContent = showNum(v);
    pool.appendChild(chip);
  });
  const ok = document.createElement('button');
  ok.type = 'button';
  ok.className = 'answer-btn blank-ok';
  ok.textContent = fr ? 'VALIDER' : 'CONFIRM';
  wrap.append(eq, pool, ok);
  btns.appendChild(wrap);

  const slots = [...eq.querySelectorAll('.blank-slot')];
  const chips = [...pool.querySelectorAll('.blank-chip')];
  const sync = () => {
    slots.forEach((s, i) => {
      const idx = _blankFill[i];
      s.textContent = idx === null ? '' : showNum(spec.pool[idx]);
      s.classList.toggle('is-full', idx !== null);
      s.classList.toggle('is-selected', selected === i && idx === null);
    });
    chips.forEach((c, idx) => c.classList.toggle('is-used', _blankFill.includes(idx)));
    ok.disabled = _blankFill.includes(null) || G.answerLocked;
  };
  const place = (idx, slotIdx) => {
    if (G.answerLocked || tankerHold() || _blankFill.includes(idx)) return;
    const target = slotIdx ?? (selected !== null && _blankFill[selected] === null ? selected : _blankFill.indexOf(null));
    if (target < 0) return;
    _blankFill[target] = idx;
    selected = null;
    const s = slots[target];
    s.classList.remove('is-snap'); void s.offsetWidth; s.classList.add('is-snap');   // the number "snaps" in
    sync();
  };
  slots.forEach((s, i) => s.addEventListener('click', () => {
    if (G.answerLocked) return;
    if (_blankFill[i] !== null) { _blankFill[i] = null; selected = i; }
    else selected = selected === i ? null : i;
    sync();
  }));
  // Drag a number (finger, mouse, trackpad) onto a box; a short tap places it.
  chips.forEach(chip => chip.addEventListener('pointerdown', e => {
    const idx = Number(chip.dataset.idx);
    if (_blankFill.includes(idx) || G.answerLocked) return;
    e.preventDefault();
    const start = { x: e.clientX, y: e.clientY };
    let ghost = null, moved = false;
    const move = ev => {
      if (!moved && Math.hypot(ev.clientX - start.x, ev.clientY - start.y) < 8) return;
      moved = true;
      if (!ghost) {
        ghost = chip.cloneNode(true);
        ghost.classList.add('blank-ghost');
        document.body.appendChild(ghost);
      }
      ghost.style.left = `${ev.clientX}px`;
      ghost.style.top = `${ev.clientY}px`;
      const over = document.elementFromPoint(ev.clientX, ev.clientY)?.closest?.('.blank-slot');
      slots.forEach(s => s.classList.toggle('is-over', s === over));
    };
    const up = ev => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      ghost?.remove();
      slots.forEach(s => s.classList.remove('is-over'));
      if (!moved) { place(idx); return; }
      const over = document.elementFromPoint(ev.clientX, ev.clientY)?.closest?.('.blank-slot');
      if (over) {
        const si = Number(over.dataset.slot);
        _blankFill[si] = null;
        place(idx, si);
      }
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  }));
  ok.addEventListener('click', () => {
    if (G.answerLocked || _blankFill.includes(null)) return;
    const values = _blankFill.map(idx => spec.pool[idx]);
    const right = evalBlanks(spec.tokens, values) === spec.target;
    const said = spec.tokens.map(t => (t && typeof t === 'object' ? showNum(values[t.slot]) : t)).join(' ');
    handleAnswer(right ? G.question.answer : `${said} = ${showNum(spec.target)}`, ok);
  });
  sync();
}

// ── Place the line (challenge type 16) ──────────────────────────────────────
// A coordinate plane with two cyan points to drag; they snap to whole
// numbers and the line through them is drawn live. VALIDER: right when both
// points are on y = ax + b (and not the same point). The line glows then.
function renderPlaceLineAnswer(btns) {
  const { a, b } = G.question.place;
  const fr = getLang() === 'fr';
  const size = 200, { out, c, u } = gridBase(size);
  // starting points: off the line
  let P = [[-3, 3], [3, -2]];
  if (P.every(([x, y]) => a * x + b === y)) P = [[-3, -3], [2, 4]];
  const wrap = document.createElement('div');
  wrap.className = 'place-line';
  wrap.innerHTML = `<svg class="place-svg" viewBox="0 0 ${size} ${size}" role="img" aria-label="${fr ? 'Plan cartésien : glisse les deux points' : 'Coordinate plane: drag the two points'}">${out}<g class="place-line-g"></g><g class="place-pts"></g></svg>`;
  const ok = document.createElement('button');
  ok.type = 'button';
  ok.className = 'answer-btn blank-ok';
  ok.textContent = fr ? 'VALIDER' : 'CONFIRM';
  wrap.appendChild(ok);
  btns.appendChild(wrap);
  const svg = wrap.querySelector('svg'), lineG = wrap.querySelector('.place-line-g'), ptsG = wrap.querySelector('.place-pts');
  const draw = () => {
    const [[x1, y1], [x2, y2]] = P;
    if (x1 === x2 && y1 === y2) lineG.innerHTML = '';
    else if (x1 === x2) lineG.innerHTML = `<line x1="${c + x1 * u}" y1="${c - GRID_N * u}" x2="${c + x1 * u}" y2="${c + GRID_N * u}" stroke="#1EC8FF" stroke-width="4"/>`;
    else { const m = (y2 - y1) / (x2 - x1); lineG.innerHTML = lineThrough(m, y1 - m * x1, c, u, '#1EC8FF'); }
    ptsG.innerHTML = P.map(([x, y], i) => `<circle class="place-pt" data-i="${i}" cx="${c + x * u}" cy="${c - y * u}" r="11" fill="#1EC8FF" stroke="#0B5E80" stroke-width="3"/>`).join('');
  };
  const toGrid = ev => {
    const r = svg.getBoundingClientRect();
    const sx = ((ev.clientX - r.left) / r.width) * size, sy = ((ev.clientY - r.top) / r.height) * size;
    const clamp = v => Math.max(-GRID_N, Math.min(GRID_N, Math.round(v)));
    return [clamp((sx - c) / u), clamp((c - sy) / u)];
  };
  svg.addEventListener('pointerdown', e => {
    if (G.answerLocked || tankerHold()) return;
    // the nearest point (generous on phones)
    const g = toGrid(e);
    const d = P.map(([x, y]) => Math.hypot(x - g[0], y - g[1]));
    const i = d[0] <= d[1] ? 0 : 1;
    if (d[i] > 2.2) return;
    e.preventDefault();
    const move = ev => { P[i] = toGrid(ev); draw(); };
    const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    move(e);
  });
  ok.addEventListener('click', () => {
    if (G.answerLocked) return;
    const distinct = P[0][0] !== P[1][0] || P[0][1] !== P[1][1];
    const right = distinct && P.every(([x, y]) => a * x + b === y);
    if (right) lineG.querySelector('line')?.classList.add('place-good');
    handleAnswer(right ? G.question.answer : `(${P[0].join(', ')}) (${P[1].join(', ')})`, ok);
  });
  draw();
}

function updateTypedDisplay() {
  const display = document.querySelector('#answer-buttons .typed-display');
  if (display) {
    display.textContent = localDecimals(_typedValue.replace('-', '−')).replace(/\.$/, getLang() === 'fr' ? ',' : '.') || (getLang() === 'fr' ? 'ÉCRIS TA RÉPONSE' : 'TYPE YOUR ANSWER');
    display.classList.toggle('is-empty', !_typedValue);
  }
  const ok = document.querySelector('#answer-buttons .typed-ok');
  if (ok && !G.answerLocked) ok.disabled = !_typedValue || _typedValue === '-' || _typedValue === '.';
}

function typedPress(key) {
  if (tankerHold()) return;   // the question waits during the refuel
  if (G.answerLocked || !G.question?.typed) return;
  if (key === 'ok') {
    if (!_typedValue || _typedValue === '-' || _typedValue === '.') return;
    handleAnswer(Number(_typedValue), document.querySelector('#answer-buttons .typed-ok'));
    return;
  }
  // Decimal point (kept as "." inside, shown as a comma in French): once,
  // and at most 2 digits after it.
  if (key === 'dot') {
    if (!_typedValue.includes('.') && _typedValue.length < 6) _typedValue = `${_typedValue || '0'}.`;
    SFX.click?.();
    updateTypedDisplay();
    return;
  }
  if (_typedValue.includes('.') && /^\d$/.test(key) && _typedValue.split('.')[1].length >= 2) return;
  // Minus key: puts the sign in front of the number, or takes it away.
  if (key === 'neg') _typedValue = _typedValue.startsWith('-') ? _typedValue.slice(1) : `-${_typedValue}`;
  else if (key === 'del') _typedValue = _typedValue.slice(0, -1);
  else if (_typedValue.replace('-', '').length < String(Math.abs(G.question.answer)).length + 2) {
    _typedValue = (_typedValue + key).replace(/^(-?)0+(?=\d)/, '$1');
  }
  SFX.click?.();
  updateTypedDisplay();
}

// Computer keyboard on a typed question. Returns true when the key was used.
function typedAnswerKey(e) {
  if (!G.question?.typed || G.answerLocked || e.target?.closest?.('input, textarea, select')) return false;
  const key = /^[0-9]$/.test(e.key) ? e.key
    : e.key === 'Backspace' ? 'del'
    : e.key === 'Enter' ? 'ok'
    : e.key === '-' || e.key === 'Subtract' ? 'neg'
    // Decimal questions: the comma and the point both put the decimal point.
    : (e.key === ',' || e.key === '.' || e.key === 'Decimal') && G.question?.op === 'dec' ? 'dot'
    : null;
  if (!key) return false;
  e.preventDefault();
  typedPress(key);
  return true;
}

// ── ANSWER HANDLING ──────────────────────────────────────────────────────────
function handleAnswer(choice, btn) {
  if (tankerHold()) return;   // the question waits during the refuel
  if (G.answerLocked || _spectating) return;
  G.answerLocked = true;
  _answerImmuneUntil = performance.now() + ANSWER_IMMUNE_MS;
  clearInterval(G.timerInterval);
  G.timerInterval = null;
  $('timer-bar-wrap').classList.add('timer-finished');
  document.querySelectorAll('.answer-btn').forEach(b => {
    b.disabled = true;
    b.style.pointerEvents = 'none';
  });

  // Decimal numbers: 3.5, 3,5 and 3.50 are the same answer.
  const correct = G.question.op === 'dec' ? sameDecimal(choice, G.question.answer) : choice === G.question.answer;
  recordAnswer(G.question, correct ? 'correct' : 'wrong', answerSeconds());
  if (G.question.exerciseType) noteExerciseResult(correct, answerSeconds());   // difficulty inside the year
  if (_mistakesRun && correct) markReplayed(G.question, true);   // it leaves the notebook
  G.sessionResponseTimeTotal = (G.sessionResponseTimeTotal || 0) + Math.max(0, _timerTotal - G.timeLeft);
  G.sessionResponseCount = (G.sessionResponseCount || 0) + 1;
  btn.classList.add(correct ? 'correct' : 'wrong');
  document.querySelector('#answer-buttons .typed-display')?.classList.add(correct ? 'correct' : 'wrong');

  if (correct) {
    SFX.correct();
    const now = performance.now();
    // A correct answer must not be punished by a missile that was already
    // touching the player while their attention was on the equation.
    const safetyRadiusSq = CORRECT_ANSWER_SAFETY_RADIUS * CORRECT_ANSWER_SAFETY_RADIUS;
    G.enemyMissiles = G.enemyMissiles.filter(missile => {
      const dx = missile.x - G.player.x;
      const dy = missile.y - G.player.y;
      return dx * dx + dy * dy > safetyRadiusSq;
    });
    _invincible = Math.max(_invincible, CORRECT_ANSWER_INVINCIBLE_FRAMES);
    const cadenceMs = Math.max(0.35, shotDelaySeconds(Number(activeShootingPlan()?.cadence || 5) * (activeAircraftAbility().fireRate || 1))) * 1000;
    // The last question of the game: the end starts at once, no more shots.
    const lastQuestion = !isTutorialActive() && !levelCfg.isBossLevel
      && G.questionsAnswered + 1 >= (_guidedRun ? GUIDED_QUESTIONS : levelCfg.questionCount);
    powerCorrectStart();   // nuke reload (game/missile-powers.js)
    if (!lastQuestion) {
      _shootingWindowUntil = now + GOOD_ANSWER_SHOOTING_WINDOW_MS;
      startAimLesson(now);   // tutorial: first 2 shots teach how to aim
      firePlayerShootingPlan();
      if (_mysteryOn) mysteryOnCorrect(mysteryEnv());   // laser item
      _nextPlayerShotAt = now + cadenceMs;
    }
    powerCorrectEnd();
    G.correctAnswers++;
    coopOnCorrectAnswer();
    if (_endless) endlessOnCorrect();
    // Coins are earned only by answering correctly. A missed, timed-out, or
    // incorrect question never releases a collectible coin.
    if (_duel) duelCoins(); else releaseCorrectAnswerCoins();
    const startsGuidedBreak = _guidedRun && G.questionsAnswered + 1 === GUIDED_FREE_QUESTIONS && !_guidedBreakDone;
    if (G.correctAnswers > 0 && G.correctAnswers % 5 === 0 && !lastQuestion && !startsGuidedBreak) showAnswerCelebration();
    if (!lastQuestion) {
      maybeLaunchB2Nuke();
      maybeTurnEnemies();
      coopMaybeNuke();
    }
    G.questionsAnswered++;
    recordTutorialAnswer(G.question.op, true);
    showTutorialFeedback(true);
    let answerXp = calcSpeedXP(G.timeLeft, _timerTotal) + (G.likesMath ? 1 : 0);
    if (mysteryTakeDoubleXp()) answerXp *= 2;   // mystery box: XP ×2
    const xpBefore = gameXpBreakdown().total;   // for the callout's "+N EXP"
    G.sessionXP += answerXp;
    G.streak++;
    if (G.streak % BOOST_EVERY === 0 && !lastQuestion && !isTutorialActive() && !guidedOff()) startBoost();
    if (_endless) _endless.best = Math.max(_endless.best, G.streak);
    G.bestAnswerStreak = Math.max(G.bestAnswerStreak || 0, G.streak);
    save('bestAnswerStreak', G.bestAnswerStreak);
    updateStreakHUD();
    if (comboOn()) comboAfterCorrect(answerXp, lastQuestion, xpBefore);
    else {
      if (G.streak === 3 || G.streak === 5) SFX.streak();
      if (calloutsOn()) calloutAnswer({ fast: answerSeconds() < FAST_SECONDS });
    }
    trackMission('correct_answers', 1);
    trackMission('max_streak', G.streak);
    if (_coop) trackMission('coop_correct', 1);
    if (_duel) trackMission('duel_correct', 1);
    if (G.practiceMode) {
      trackMission('practice_correct', 1);
      trackMission('practice_streak', G.streak);
    }

  } else {
    SFX.wrong();
    G.questionsAnswered++;
    if (_endless) { _endless.errors++; updateEndlessHud({ correct: G.correctAnswers, errors: _endless.errors, wave: _endless.wave }); }
    recordTutorialAnswer(G.question.op, false);
    showTutorialFeedback(false);
    G.streak = 0;
    updateStreakHUD();
    comboAfterMistake({ seconds: answerSeconds(), questionXp: calcSpeedXP(G.timeLeft, _timerTotal) });
    // Wrong answer breaks the SR-71 run — reset all cube progress
    if (!_duel) revealCorrectAnswer(choice);   // DUEL: no correction sheet
    if (!G.practiceMode && !_endless && !_duel && G.currentLevel <= 30) {
      G.sr71WrongAnswers = (G.sr71WrongAnswers || 0) + 1;
      G.sr71CleanLevels  = [];
      save('sr71WrongAnswers', G.sr71WrongAnswers);
      save('sr71CleanLevels',  []);
    }
  }

  const sid = _sessionId;
  if (correct) {
    const qbox = document.getElementById('question-box');
    if (qbox) {
      qbox.classList.add('fading', 'shooting-hidden');
      // Only if no new question came meanwhile (it would hide the new one:
      // its timer ran out unseen and the player lost a life).
      setTimeout(() => {
        if (_sessionId === sid && G.answerLocked && qbox.classList.contains('shooting-hidden')) qbox.style.visibility = 'hidden';
      }, 620);
    }
    // Last question: MISSION COMPLETE right away. Beginner practice,
    // question 5: the break starts at once.
    if (gameQuestionsDone()) endLevel(true);
    else if (guidedBreakDue()) startGuidedBreak();
    else if (_duel) duelQuestionDone();   // DUEL: the missile waits for FEU! (game/duel.js)
    else _revealTimer = setTimeout(() => advanceAfterCorrectAnswer(sid), GOOD_ANSWER_SHOOTING_WINDOW_MS);
  }

  if (!correct) {
    if (_duel) duelWrongNoCorrection(sid);
    else waitForCorrectionContinue(() => loseLife(), sid);
  }
}

// DUEL (the user's choice): no correction sheet and no CONTINUE. The wrong
// answer shows red a moment, the question goes away and a heart is lost; the
// next question comes with the duel's round (game/duel.js).
function duelWrongNoCorrection(sid) {
  stopShootingWindow();
  setTimeout(() => {
    if (_sessionId !== sid || !_duel) return;
    const qbox = document.getElementById('question-box');
    if (qbox && G.answerLocked) {
      qbox.classList.add('fading', 'shooting-hidden');
      setTimeout(() => {
        if (_sessionId === sid && G.answerLocked && qbox.classList.contains('shooting-hidden')) qbox.style.visibility = 'hidden';
      }, 620);
    }
    loseLife();
  }, 550);
}

function listCountingSteps(start, count, direction = 1) {
  const values = [];
  for (let i = 1; i <= Math.min(count, 12); i++) values.push(start + i * direction);
  const suffix = count > 12 ? ', ...' : '';
  return values.join(', ') + suffix;
}

function buildExplanation(q, picked = null) {
  return buildMentalMathExplanationV2(q, picked);
}

function isCloseMathSlip(q, picked) {
  if (picked == null || !Number.isFinite(Number(picked))) return false;
  const diff = Math.abs(Number(picked) - Number(q.answer));
  if (diff === 0) return false;
  const scale = Math.max(3, Math.round(Math.abs(Number(q.answer)) * 0.08));
  return diff <= scale || diff <= 2;
}

function buildCorrectionIntro(q, picked = null) {
  const isFr = getLang() === 'fr';
  if (isCloseMathSlip(q, picked)) {
    return isFr
      ? 'Presque ! Petit glissement de calcul.'
      : 'Almost! Just a small calculation slip.';
  }
  return isFr
    ? 'Pas grave ! Regardons la stratégie.'
    : "No worries! Let's use a strategy.";
}

function buildMentalMathExplanationV2(q, picked = null) {
  const { a, b, op, answer } = q;
  const isFr = getLang() === 'fr';
  const sym = op === '*' ? 'x' : op === '/' ? '/' : op;
  const eq = `${a} ${sym} ${b} = ${answer}`;

  if (op === '+') {
    const rounded = Math.ceil(b / 10) * 10;
    if (b >= 8 && rounded !== b && rounded - b <= 5) {
      return isFr
        ? `Arrondis ${b} à ${rounded}. ${a} + ${rounded} = ${a + rounded}. Puis retire ${rounded - b} : ${answer}.`
        : `Round ${b} to ${rounded}. ${a} + ${rounded} = ${a + rounded}. Then take away ${rounded - b}: ${answer}.`;
    }
    const tens = Math.floor(b / 10) * 10;
    const ones = b - tens;
    if (tens > 0 && ones > 0) {
      return isFr
        ? `Coupe ${b} en ${tens} et ${ones}. ${a} + ${tens} = ${a + tens}. Puis + ${ones} = ${answer}.`
        : `Split ${b} into ${tens} and ${ones}. ${a} + ${tens} = ${a + tens}. Then + ${ones} = ${answer}.`;
    }
    const steps = listCountingSteps(a, b, 1);
    return isFr
      ? `Avance de ${b} pas après ${a} : ${steps}. Donc ${eq}.`
      : `Count ${b} steps after ${a}: ${steps}. So ${eq}.`;
  }

  if (op === '-') {
    const rounded = Math.ceil(b / 10) * 10;
    if (b >= 8 && rounded !== b && rounded - b <= 5) {
      return isFr
        ? `Arrondis ${b} à ${rounded}. ${a} - ${rounded} = ${a - rounded}. Puis rajoute ${rounded - b} : ${answer}.`
        : `Round ${b} to ${rounded}. ${a} - ${rounded} = ${a - rounded}. Then add back ${rounded - b}: ${answer}.`;
    }
    const tens = Math.floor(b / 10) * 10;
    const ones = b - tens;
    if (tens > 0 && ones > 0) {
      return isFr
        ? `Enlève d'abord ${tens} : ${a} - ${tens} = ${a - tens}. Puis enlève ${ones} : ${answer}.`
        : `Take away ${tens} first: ${a} - ${tens} = ${a - tens}. Then take away ${ones}: ${answer}.`;
    }
    const steps = listCountingSteps(a, b, -1);
    return isFr
      ? `Recule de ${b} pas depuis ${a} : ${steps}. Donc ${eq}.`
      : `Count back ${b} steps from ${a}: ${steps}. So ${eq}.`;
  }

  if (op === '*') {
    if (b === 5 || a === 5) {
      const other = a === 5 ? b : a;
      return isFr
        ? `Pour x5, fais x10 puis coupe en deux. ${other} x 10 = ${other * 10}. La moitié = ${answer}.`
        : `For x5, do x10 then cut it in half. ${other} x 10 = ${other * 10}. Half is ${answer}.`;
    }
    if (b === 9 || a === 9) {
      const other = a === 9 ? b : a;
      return isFr
        ? `Pour x9, fais x10 puis enlève une fois le nombre. ${other} x 10 = ${other * 10}. ${other * 10} - ${other} = ${answer}.`
        : `For x9, do x10 then take away the number once. ${other} x 10 = ${other * 10}. ${other * 10} - ${other} = ${answer}.`;
    }
    if ((b === 11 && a >= 10 && a < 100) || (a === 11 && b >= 10 && b < 100)) {
      const other = a === 11 ? b : a;
      const digits = String(other).split('').map(Number);
      const middle = digits[0] + digits[1];
      return isFr
        ? `Pour x11, additionne les deux chiffres de ${other} : ${digits[0]} + ${digits[1]} = ${middle}. Mets le total au milieu : ${answer}.`
        : `For x11, add the two digits of ${other}: ${digits[0]} + ${digits[1]} = ${middle}. Put it in the middle: ${answer}.`;
    }
    if (a % 2 === 0 && b * 2 <= 100) {
      return isFr
        ? `Simplifie : coupe ${a} en deux et double ${b}. ${a} x ${b} devient ${a / 2} x ${b * 2}. Résultat : ${answer}.`
        : `Make it simpler: halve ${a} and double ${b}. ${a} x ${b} becomes ${a / 2} x ${b * 2}. Result: ${answer}.`;
    }
    if (a <= 6 && b <= 12) {
      const groups = Array.from({ length: a }, () => b).join(' + ');
      return isFr
        ? `${a} groupes de ${b} : ${groups} = ${answer}.`
        : `${a} groups of ${b}: ${groups} = ${answer}.`;
    }
    return isFr
      ? `Pense en groupes : ${a} groupes de ${b}. Compte par bonds jusqu'à ${answer}.`
      : `Think in groups: ${a} groups of ${b}. Count by jumps up to ${answer}.`;
  }

  if (op === '/') {
    if (b === 5) {
      return isFr
        ? `Pour diviser par 5, double puis divise par 10. ${a} x 2 = ${a * 2}. Puis /10 = ${answer}.`
        : `To divide by 5, double then divide by 10. ${a} x 2 = ${a * 2}. Then /10 = ${answer}.`;
    }
    if (b === 4) {
      return isFr
        ? `Pour diviser par 4, coupe en deux deux fois. ${a} / 2 = ${a / 2}. Puis /2 = ${answer}.`
        : `To divide by 4, halve it twice. ${a} / 2 = ${a / 2}. Then /2 = ${answer}.`;
    }
    return isFr
      ? `Demande-toi : combien de groupes de ${b} font ${a} ? ${answer} groupes, car ${answer} x ${b} = ${a}.`
      : `Ask: how many groups of ${b} make ${a}? ${answer} groups, because ${answer} x ${b} = ${a}.`;
  }

  return eq;
}

function ensureCorrectionRevealMarkup() {
  const banner = $('correct-answer-reveal');
  if (!banner) return null;
  if (!$('car-step1') || !$('car-step2') || !$('car-step3') || !$('car-step4') || !$('car-step5') || !$('btn-correction-continue')) {
    banner.innerHTML = `
      <div id="car-step1" class="car-step car-step-wrong"></div>
      <div id="car-step2" class="car-step car-step-how"></div>
      <div id="car-step3" class="car-step car-step-how"></div>
      <div id="car-step4" class="car-step car-step-check"></div>
      <div id="car-step5" class="car-step car-step-answer"></div>
      <button id="btn-correction-continue" class="correction-continue-btn" type="button"></button>
    `;
  }
  return banner;
}

function buildClearCorrectionSteps(q, picked = null) {
  const { a, b, op, answer } = q;
  const isFr = getLang() === 'fr';
  const symbol = op === '*' ? '×' : op === '/' ? '÷' : op === '-' ? '−' : op;
  const explanation = buildExplanation(q, picked)
    .replace(/^.*?(?:Your answer was|Ta r[eé]ponse [eé]tait).*?\.\s*/i, '')
    .trim();
  const sentences = explanation.split(/\.\s+/).map(s => s.replace(/\.$/, '').trim()).filter(Boolean);
  const method1 = sentences[0] || `${a} ${symbol} ${b}`;
  const method2 = sentences.slice(1).join('. ') || (isFr ? 'Vérifie chaque valeur de position.' : 'Check each place value.');

  let setup = `${a} ${symbol} ${b}`;
  // Keep the complete calculation on one line for fast, unambiguous reading.
  setup = `${a} ${symbol} ${b} = ?`;
  // One-line method tip after a mistake (game/tips.js: "× 5, c'est la
  // moitié de × 10"), first line of step 2.
  const tipText = tipFor(q);
  const tip = tipText ? `${isFr ? tipText.fr : tipText.en}\n` : '';
  // + − × ÷: the tip's calculation, one step per line (12 × 10 = 120 /
  // 120 ÷ 2 = 60), instead of the long sentence.
  const methodLines = tipLines(q);
  // Algebra (game/algebra.js), negative numbers (game/negatives.js), decimals
  // and exponent (game/arithmetic.js): the question, the tip and solving
  // steps, then the check.
  if (q.steps?.length) {
    // (substitute / expand: a calculation, no x to get alone)
    const alg = q.op === 'alg' && q.form !== 'substitute' && q.form !== 'expand';
    const steps = isFr ? q.steps : (q.stepsEn || q.steps);   // steps with words have an English copy
    return [
      buildCorrectionIntro(q, picked),
      alg ? `${isFr ? "ÉTAPE 1 — L'ÉQUATION" : 'STEP 1 — THE EQUATION'}\n${questionText(q)}`
        : `${isFr ? 'ÉTAPE 1 — LE CALCUL' : 'STEP 1 — THE CALCULATION'}\n${q.shown || questionText(q)}`,
      alg ? `${isFr ? 'ÉTAPE 2 — ISOLE x' : 'STEP 2 — GET x ALONE'}\n${tip}${steps.join('\n')}`
        : `${isFr ? 'ÉTAPE 2 — ASTUCE' : 'STEP 2 — TIP'}\n${tip}${steps.join('\n')}`,
      `${isFr ? 'ÉTAPE 3 — VÉRIFIE' : 'STEP 3 — CHECK'}\n${questionCheck(q) || questionText(q)}`,
      isFr ? `BONNE RÉPONSE : ${fmtNumber(answer)}` : `CORRECT ANSWER: ${fmtNumber(answer)}`,
    ].map(localDecimals);
  }

  let check;
  if (op === '+') check = `${answer} − ${b} = ${a}`;
  else if (op === '-') check = `${answer} + ${b} = ${a}`;
  else if (op === '*') check = `${answer} ÷ ${b} = ${a}`;
  else if (op === '/') check = `${answer} × ${b} = ${a}`;
  else check = `${a} ${symbol} ${b} = ${answer}`;

  return [
    buildCorrectionIntro(q, picked),
    `${isFr ? 'ÉTAPE 1 — PLACE LES NOMBRES' : 'STEP 1 — SET UP THE NUMBERS'}\n${setup}`,
    `${isFr ? 'ÉTAPE 2 — CALCULE' : 'STEP 2 — CALCULATE'}\n${tip}${methodLines?.length ? methodLines.join('\n') : `${method1}${method2 ? `. ${method2}` : ''}`}`,
    `${isFr ? 'ÉTAPE 3 — VÉRIFIE' : 'STEP 3 — CHECK'}\n${check}`,
    isFr ? `BONNE RÉPONSE : ${answer}` : `CORRECT ANSWER: ${answer}`,
  ];
}

function revealCorrectAnswer(picked = null) {
  stopShootingWindow();
  const qbox = document.getElementById('question-box');
  if (qbox) {
    qbox.classList.remove('fading', 'appearing', 'shooting-hidden');
    qbox.classList.add('correction-active');
    qbox.style.visibility = '';
  }
  const correct = showNum(G.question.answer).trim();
  // Typed question: the display shows the right number (not a keypad digit).
  if (G.question.typed) {
    const display = document.querySelector('#answer-buttons .typed-display');
    if (display) {
      display.textContent = correct;
      display.classList.remove('is-empty', 'wrong');
      display.classList.add('correct');
    }
  }
  document.querySelectorAll(G.question.typed ? '.typed-ok' : '.answer-btn').forEach(b => {
    b.disabled = false;
    if (!G.question.typed && b.textContent.trim() === correct) {
      b.classList.remove('wrong');
      b.classList.add('correct');
    }
    b.disabled = true;
  });

  const banner = ensureCorrectionRevealMarkup();
  if (!banner) return;
  banner.classList.remove('hidden', 'hiding');
  banner.style.display = 'flex';
  banner.style.visibility = 'visible';
  banner.style.opacity = '1';
  const continueBtn = $('btn-correction-continue');
  if (continueBtn) {
    continueBtn.textContent = getLang() === 'fr' ? 'CONTINUER' : 'CONTINUE';
    continueBtn.disabled = false;
    continueBtn.style.display = 'block';
    continueBtn.onclick = null;
  }

  const s1 = $('car-step1'), s2 = $('car-step2'), s3 = $('car-step3');
  const s4 = $('car-step4'), s5 = $('car-step5');
  s1.className = 'car-step car-step-wrong';
  s2.className = 'car-step car-step-how';
  s3.className = 'car-step car-step-how';
  s4.className = 'car-step car-step-check';
  s5.className = 'car-step car-step-answer';

  const correctionSteps = buildClearCorrectionSteps(G.question, picked);
  [s1, s2, s3, s4, s5].forEach((s, index) => {
    s.textContent = correctionSteps[index];
    s.classList.remove('visible');
    setTimeout(() => s.classList.add('visible'), 80 + index * 180);
  });

  // Dim and freeze the game while the player reads the correction.
  const overlay = $('game-pause-overlay');
  overlay.classList.add('dimmed', 'correction-dimmed');
  cancelAnimationFrame(G.animFrame);
  G.animFrame = null;
  takeCorrectionSnapshot();
}

const CORRECTION_FADE_MS = 260;

function waitForCorrectionContinue(onContinue, sid) {
  const btn = $('btn-correction-continue');
  if (!btn) return;
  _correctionWaiting = true;
  btn.disabled = false;
  btn.style.display = 'block';
  btn.onclick = e => {
    e.stopPropagation();
    if (!_correctionWaiting || _sessionId !== sid) return;
    _correctionWaiting = false;
    // Immune for the fade below, then the full 3 s once the game resumes.
    _answerImmuneUntil = performance.now() + CORRECTION_FADE_MS + ANSWER_IMMUNE_MS;
    _correctionSnapshot = null;
    _smoothResumeAfterCorrection = true;
    btn.disabled = true;
    btn.onclick = null;
    $('correct-answer-reveal')?.classList.add('hiding');
    const qbox = document.getElementById('question-box');
    if (qbox) {
      qbox.classList.add('fading', 'shooting-hidden');
      qbox.style.visibility = 'hidden';
    }
    const qText = document.getElementById('question-text');
    const answerBtns = document.getElementById('answer-buttons');
    if (qText) qText.textContent = '';
    if (answerBtns) answerBtns.innerHTML = '';
    clearTimeout(_revealTimer);
    _revealTimer = setTimeout(() => {
      if (_sessionId !== sid) return;
      $('game-pause-overlay')?.classList.remove('correction-dimmed');
      const qbox = document.getElementById('question-box');
      qbox?.classList.remove('correction-active', 'fading');
      const reveal = $('correct-answer-reveal');
      if (reveal) {
        reveal.classList.add('hidden');
        reveal.classList.remove('hiding');
        reveal.style.display = '';
        reveal.style.visibility = '';
        reveal.style.opacity = '';
      }
      _revealTimer = null;
      onContinue();
    }, CORRECTION_FADE_MS);
  };
}

function handleTimeout() {
  if (G.answerLocked) return;
  G.answerLocked = true;
  _answerImmuneUntil = performance.now() + ANSWER_IMMUNE_MS;
  G.questionsAnswered++;
  if (_endless) { _endless.errors++; updateEndlessHud({ correct: G.correctAnswers, errors: _endless.errors, wave: _endless.wave }); }
  recordAnswer(G.question, 'timeout', answerSeconds());
  if (G.question?.exerciseType) noteExerciseResult(false, 99);
  recordTutorialAnswer(G.question?.op || '+', false, true);
  showTutorialFeedback(false, true);
  G.streak = 0;
  updateStreakHUD();
  comboAfterMistake({ timeout: true, questionXp: calcSpeedXP(0, _timerTotal) });
  SFX.wrong();
  document.querySelectorAll('.answer-btn').forEach(b => {
    if (!G.question?.typed) b.classList.add('wrong');
    b.disabled = true;
  });
  document.querySelector('#answer-buttons .typed-display')?.classList.add('wrong');
  const sid = _sessionId;
  if (_duel) { duelWrongNoCorrection(sid); return; }
  revealCorrectAnswer(null);
  waitForCorrectionContinue(() => loseLife(), sid);
}

// ── LIVES ────────────────────────────────────────────────────────────────────
// ── DEATH CUTSCENE ────────────────────────────────────────────────────────────
function _loadFrames(base, count) {
  return Array.from({ length: count }, (_, i) => {
    const img = new Image();
    img.src = base + (i + 1) + '.png';
    return img;
  });
}

// Our plane, hearts and spectator state for the teammate's game. Also sent
// right away when the state changes (down, repair progress, back), without
// waiting for the next frame.
// The host's tanker id while it is on screen (0 otherwise): the guest's game
// brings the same tanker when it sees a new id.
function tankerSyncId() { return tankerIsOnlineHost() && tankerOnScreen() ? _tk.id : 0; }

function coopStatusKey() {
  const heal = _coop?.down ? _coop.healCount : 0;
  return `${G.lives}/${_maxLives}/${_spectating ? 1 : 0}/${heal}/${tankerSyncId()}/${_tk.attached >= 0 ? 1 : 0}`;
}
function sendCoopStateNow(now = performance.now()) {
  if (!_coop || _coop.mode !== 'online' || _coop.left || !canvas || !G.player) return;
  const x = +(G.player.x / canvas.width).toFixed(4);
  const y = +(G.player.y / canvas.height).toFixed(4);
  const w = _free ? freeWorldOf(G.player.x, G.player.y) : null;
  wsSend({ type: 'coop_state', x, y, aircraft: G.activeAircraft,
    ...(w ? { wx: +w.x.toFixed(3), wy: +w.y.toFixed(3), h: +freeHeading().toFixed(2) } : {}),
    lives: Math.max(0, G.lives), maxLives: _maxLives, down: _spectating,
    heal: _coop.down ? _coop.healCount : 0,
    tk: tankerSyncId(), ta: _tk.attached >= 0 ? 1 : 0 });
  _coop.sentX = x; _coop.sentY = y; _coop.sentAt = now; _coop.sentStatus = coopStatusKey();
}

// ── Online co-op spectator ─────────────────────────────────────────────────
function canSpectateCoop() {
  return _coop?.mode === 'online' && _coop.seen && !_coop.left && !_coop.down
    && !G.practiceMode && !_levelEnding;
}

function enterSpectator() {
  _spectating = true;
  _playerDestroyed = true;
  G.answerLocked = true;
  stopShootingWindow();
  clearTimeout(_revealTimer);
  _revealTimer = null;
  if (G.timerInterval) { clearInterval(G.timerInterval); G.timerInterval = null; }
  _transitioning = false;
  const timerWrap = document.getElementById('timer-bar-wrap');
  if (timerWrap) timerWrap.style.visibility = 'hidden';
  document.getElementById('correct-answer-reveal')?.classList.add('hidden');
  const qbox = document.getElementById('question-box');
  if (qbox) {
    qbox.classList.remove('fading', 'appearing', 'resume-appearing', 'correction-active');
    qbox.classList.add('question-inactive');
    qbox.style.visibility = 'hidden';
  }
  document.getElementById('game-pause-overlay')?.classList.remove('dimmed', 'correction-dimmed');
  // Out of lives after a wrong answer: the correction froze the game loop and
  // only the next question restarts it. No question while watching, so
  // restart it here (otherwise the spectator's screen stays frozen).
  _correctionWaiting = false;
  _correctionSnapshot = null;
  _smoothResumeAfterCorrection = false;
  if (!G.animFrame && !_cutsceneActive) _queueFrame(_activeSessionId);
  spawnMissileExplosion(G.particles, G.player.x, G.player.y, 'default', 24);
  SFX.explode?.();
  shakeFrames = 10;
  sendCoopStateNow();                 // tell the teammate now
  updateSpectatorBanner(0);
}

function updateSpectatorBanner(heal) {
  if (!_spectating) return;
  const fr = getLang() === 'fr';
  const name = _coop?.name || 'PILOT';
  let el = document.getElementById('coop-spectator');
  if (!el) {
    el = document.createElement('div');
    el.id = 'coop-spectator';
    el.className = 'coop-spectator';
    (document.getElementById('game-canvas-wrap') || document.body).appendChild(el);
  }
  const dots = Array.from({ length: COOP_HEAL_ANSWERS }, (_, i) =>
    `<i class="${i < heal ? 'on' : ''}"></i>`).join('');
  el.innerHTML = `<b>${fr ? 'MODE SPECTATEUR' : 'SPECTATOR MODE'}</b>
    <span>${fr ? `Tu es tombé. ${name} doit avoir 3 bonnes réponses pour te réparer.`
      : `You're down. ${name} needs 3 correct answers to repair you.`}</span>
    <span class="coop-spectator-dots">${dots}</span>`;
}

function leaveSpectator() {
  _spectating = false;
  document.getElementById('coop-spectator')?.remove();
}

function reviveFromSpectator() {
  leaveSpectator();
  _playerDestroyed = false;
  refuelTo(RESPAWN_FUEL);   // back with half a tank (game/fuel.js)
  G.lives = _maxLives;
  updateLivesHUD();
  _invincible = 180;
  spawnHitSpark(G.particles, G.player.x, G.player.y);
  coopNotice(`${_coop?.name || 'PILOT'} t'a réparé! De retour au combat!`,
    `${_coop?.name || 'PILOT'} repaired you! Back in the fight!`);
  sendCoopStateNow();
  const sid = _sessionId;
  setTimeout(() => {
    if (_sessionId !== sid || _levelEnding) return;
    if (levelCfg.isBossLevel || G.questionsAnswered < levelCfg.questionCount) nextQuestion();
    else endLevel(true);
  }, 1200);
}

function loseLife({ resumeDelayMs = 900, fromEnemyHit = false } = {}) {
  // A wrong answer is charged once CONTINUE is pressed: the equation is over,
  // so a shield paused by it counts again.
  if (!fromEnemyHit) syncAbilityPause(false);
  // DUEL: a wrong answer (or no answer) costs a heart and fires no missile
  // (game/duel.js); the other plane's missiles take hearts there too.
  if (_duel) {
    if (!fromEnemyHit) { duelWrongAnswer(); duelQuestionDone(); resumeAfterDuelCorrection(); }
    return;
  }
  if (_guidedRun) {
    if (_levelEnding) return;
    // questionsAnswered already counts this question: > 3 = questions 4-6.
    if (G.questionsAnswered > GUIDED_FREE_QUESTIONS) {
      _guidedLives = Math.max(0, _guidedLives - 1);
      updateLivesHUD();
      if (_guidedLives <= 0) {
        // 3 lives lost: no restart, the practice ends and the player goes
        // straight on (main.js: lobby + sign-in invitation).
        shakeFrames = 14;
        showTutorialNotice(tutorialCopy().restart);
        stopShootingWindow();
        G.answerLocked = true;
        if (G.timerInterval) { clearInterval(G.timerInterval); G.timerInterval = null; }
        endLevel(true);
        return;
      }
    }
    shakeFrames = 6;
    G.streak = 0;
    updateStreakHUD();
    // Question 3 wrong: the break starts as soon as CONTINUE is pressed.
    if (guidedBreakDue()) { startGuidedBreak(); return; }
    nextQuestionOrEnd(_sessionId, 650);   // last question: the end at once
    return;
  }
  if (isTutorialActive()) {
    shakeFrames = 6;
    G.streak = 0;
    updateStreakHUD();
    updateTutorialHUD();
    const sid = _sessionId;
    setTimeout(() => { if (_sessionId === sid) nextQuestion(); }, 650);
    return;
  }
  if (_godMode) {
    shakeFrames = 8;
    _invincible = 120;
    nextQuestionOrEnd(_sessionId, 900);
    return;
  }
  // Practice without hearts — just shake, next question
  if (G.practiceMode && !G.practiceHearts) {
    shakeFrames = 8;
    G.streak = 0;
    updateStreakHUD();
    nextQuestionOrEnd(_sessionId, 900);
    return;
  }
  // Mystery box second chance: this mistake costs no heart (the correction was shown).
  if (!fromEnemyHit && mysteryUseSecondChance()) {
    showTutorialNotice(getLang() === 'fr' ? 'SECONDE CHANCE : aucune vie perdue !' : 'SECOND CHANCE: no life lost!', true, 2000);
    nextQuestionOrEnd(_sessionId, Math.min(resumeDelayMs, 900));
    return;
  }
  if (G.lives <= 0) return;
  if (playerShieldActive()) {
    _invincible = 180;
    updateLivesHUD();
    nextQuestionOrEnd(_sessionId, Math.min(resumeDelayMs, 900));
    return;
  }
  G.lives--;
  // Do NOT clear G.enemyMissiles — each missile is independent (invincibility frames protect the player)
  updateLivesHUD();
  shakeFrames = 12;
  const sid = _sessionId;
  if (G.lives <= 0 && canSpectateCoop()) {
    enterSpectator();
    return;
  }
  if (G.lives <= 0) {
    G.continueState = {
      lives:             1,
      correctAnswers:    G.correctAnswers,
      questionsAnswered: G.questionsAnswered,
      streak:            G.streak,
    };
    _playerDestroyed = true;
    G.answerLocked = true;
    G.enemyMissiles = [];
    stopShootingWindow();
    spawnMissileExplosion(G.particles, G.player.x, G.player.y, 'default', 24);
    SFX.explode?.();
    shakeFrames = 10;
    const gameOverSid = _sessionId;
    setTimeout(() => {
      if (_sessionId === gameOverSid) endLevel(false);
    }, 520);
    return;
  }
  // That was the last question: the end at once, no recovery wait.
  if (gameQuestionsDone()) { endLevel(true); return; }
  // Keep the aircraft protected throughout longer recovery sequences, such as
  // the three-second regeneration period after an enemy missile hit.
  _invincible = Math.max(120, Math.ceil(resumeDelayMs / (1000 / 60)));
  spawnTimer  = adaptiveSpawnRate();
  setTimeout(() => {
    if (_sessionId !== sid) return;
    if (levelCfg.isBossLevel || G.questionsAnswered < levelCfg.questionCount) nextQuestion();
    else endLevel(true);
  }, resumeDelayMs);
}

// ── HUD ──────────────────────────────────────────────────────────────────────
function updateLivesHUD() {
  if (isTutorialActive()) {
    const copy = tutorialCopy();
    $('hud-lives').innerHTML = `<span class="tutorial-safe-life">${copy.training}</span>`;
    return;
  }
  // New-player practice: "∞ VIES" for questions 1-5, then 3 hearts.
  if (_guidedRun) {
    $('hud-lives').innerHTML = guidedLivesPhase()
      ? Array.from({ length: GUIDED_LIVES }, (_, i) =>
        `<img src="/assets/fx/Iteam/heart-full.png" style="width:28px;height:28px;image-rendering:pixelated;opacity:${i < _guidedLives ? '1' : '0.3'}">`).join('')
      : `<span class="tutorial-safe-life">∞ ${tutorialCopy().infinite}</span>`;
    return;
  }
  // Practice with lives turned off: the infinity sign instead of hearts.
  if (G.practiceMode && !G.practiceHearts) {
    $('hud-lives').innerHTML = `<span class="hud-infinite-lives" role="img" aria-label="${getLang() === 'fr' ? 'Vies infinies' : 'Infinite lives'}">∞</span>`;
    return;
  }
  $('hud-lives').innerHTML = Array.from({ length: _maxLives }, (_, i) =>
    `<img src="/assets/fx/Iteam/heart-full.png" style="width:28px;height:28px;image-rendering:pixelated;opacity:${i < G.lives ? '1' : '0.3'}">`
  ).join('');
}

function updateStreakHUD() {
  $('hud-streak').textContent = '';
}

// ── ENDLESS MODE ─────────────────────────────────────────────────────────────
let _endless = null;   // { wave, errors, best, base } during an Endless game

// The wave's enemies: more of them, sooner, faster (data/endless.js).
function applyEndlessWave() {
  if (!_endless) return;
  const w = endlessWave(_endless.wave, gentleFx());
  baseSpawnRate = Math.max(20, Math.round(_endless.base.spawnRate / w.count));
  baseMaxEnemies = _endless.base.maxEnemies > 0 ? Math.round(_endless.base.maxEnemies * w.count) : _endless.base.maxEnemies;
  spawnRate = adaptiveSpawnRate();
  maxEnemies = adaptiveMaxEnemies();
  levelCfg = { ...levelCfg, enemySpeedMult: _endless.base.speed * w.speed };
}

// Every 10 correct answers: a reward step (+10 !, coins, EXP) and the next
// wave; the tanker every 2 waves.
function endlessOnCorrect() {
  const n = G.correctAnswers;
  if (n > 0 && n % ENDLESS_WAVE_ANSWERS === 0) {
    G.coins = clampCoins((G.coins || 0) + ENDLESS_STEP_COINS);
    G.xp = (G.xp || 0) + ENDLESS_STEP_XP;
    G.totalXpEarned = (G.totalXpEarned || 0) + ENDLESS_STEP_XP;
    addLifetimeXp(ENDLESS_STEP_XP);
    save('coins', G.coins);
    save('xp', G.xp);
    save('totalXpEarned', G.totalXpEarned);
    _endless.wave += 1;
    applyEndlessWave();
    endlessStepFx({ coins: ENDLESS_STEP_COINS, xp: ENDLESS_STEP_XP, wave: _endless.wave, gentle: gentleFx() });
    if (fuelOn() && _endless.wave % 2 === 0 && tankerPhase() === 'idle' && !tankerIsGuest()) {
      scheduleTanker(8000 + Math.random() * 8000);
    }
  }
  updateEndlessHud({ correct: n, errors: _endless.errors, wave: _endless.wave });
}

// ── LEVEL END ────────────────────────────────────────────────────────────────
function finishLevel(won) {
  if (_coop?.mode === 'online' && !_coop.left) wsSend({ type: 'coop_done', won: !!won });
  // DUEL: the coins picked up are kept (won or lost), + the winner's bonus;
  // no EXP, no level progress. main.js shows the result in the DUEL lobby.
  if (_duel && G.duelResult) {
    const coins = Math.max(0, G.airdropSessionCoins || 0) + shotCoinsResult().total + (G.duelResult.bonusCoins || 0);
    G.duelResult.coins = coins;
    G.coins = clampCoins((G.coins || 0) + coins);
    save('coins', G.coins);
    if (G.duelResult.won) trackMission('duel_wins', 1);
    if (G.duelResult.won && G.duelResult.real) trackMission('duel_real_wins', 1);
  }
  // Beginner practice won (last question or T key): main.js shows the Google
  // sign-in invitation to guests.
  G.beginnerPracticeDone = !!(won && _guidedRun);
  // Halloween 2026 livery: a new pilot who finishes the full tutorial earns it.
  if (G.beginnerPracticeDone) earnHalloweenSkin();
  // Won with a real teammate (even if they left before the end): this game's
  // EXP also counts for the MULTIJOUEUR TOP 20 (state.js addLifetimeXp).
  G.coopWinXp = !!(won && !G.practiceMode && G.coopSession?.mode === 'online');
  // Endless: the game always ends on 0 hearts, so what was picked up is kept;
  // its result is left for screens/endless.js (main.js shows it).
  if (_endless) {
    G.endlessResult = {
      correct: G.correctAnswers || 0, errors: _endless.errors, bestStreak: _endless.best,
      wave: _endless.wave, aircraft: G.activeAircraft, exercises: endlessExercisesLabel(),
    };
    G.continueState = null;   // no "continue" in Endless mode
  }
  // Coins and EXP earned in gameplay are temporary until victory. Losing or
  // leaving the level discards the session counters without changing the
  // player's saved account balance.
  if (won && _guidedReal) {
    // New players' practice: what its real part earned (what the HUD showed).
    // A guest gets it only by creating an account (main.js); else it is lost.
    const nuke = nukeRewardTotal();
    const coins = Math.max(0, G.airdropSessionCoins || 0) + shotCoinsResult().total + nuke.coins;
    const xp = Math.max(0, gameXpBreakdown().total) + nuke.xp;
    if (!G.playerRegistered) {
      G.pendingGuestReward = { coins, xp };
      save('pendingGuestReward', G.pendingGuestReward);
    } else {
      G.coins = clampCoins((G.coins || 0) + coins);
      G.xp = (G.xp || 0) + xp;
      G.totalXpEarned = (G.totalXpEarned || 0) + xp;
      addLifetimeXp(xp);
      save('coins', G.coins);
      save('xp', G.xp);
      save('totalXpEarned', G.totalXpEarned);
    }
  } else if ((won || _endless) && !_duel) {
    // Coins picked up during play + the shot coins (steps of hits).
    // + the nuke rewards (systems/nuke-reward.js).
    const nuke = comboOn() ? nukeRewardTotal() : { xp: 0, coins: 0 };
    const earnedCoins = Math.max(0, G.airdropSessionCoins || 0) + (comboOn() ? shotCoinsResult().total : 0) + nuke.coins;
    const earnedXp = Math.max(0, G.airdropSessionXP || 0) + nuke.xp;
    G.coins = clampCoins((G.coins || 0) + earnedCoins);
    G.xp = (G.xp || 0) + earnedXp;
    G.totalXpEarned = (G.totalXpEarned || 0) + earnedXp;
    addLifetimeXp(earnedXp);
    save('coins', G.coins);
    save('xp', G.xp);
    save('totalXpEarned', G.totalXpEarned);
  }
  _cutsceneActive = false;
  _bossDialogueActive = false;
  _bossDialogueEntrance = null;
  _bossDialogueSpeakerIsPlayer = false;
  _bossDialogueDim = 0;
  _bossDialogueSpeechStartedAt = 0;
  _bossPlayerAnchor = null;
  _finishPlaneAnim = null;
  _levelEnding = false;
  _playerDestroyed = false;
  if (_spectating) leaveSpectator();
  _sessionId++;
  _activeSessionId = 0;
  _gamePausedFromQuit = false;
  G.pausedGameResume = null;
  stopShootingWindow();
  clearInterval(G.timerInterval);
  _stopGameLoop();
  G.timerInterval = null;
  G.answerLocked  = true;
  if (ctx) { ctx.setTransform(1,0,0,1,0,0); ctx.globalAlpha = 1; }
  recordGuestGamePlayed();
  if (won && !_duel) {
    trackMission('levels_won', 1);
    if (G.coopSession) trackMission('coop_wins', 1);
    if (G.coopSession?.mode === 'online') trackMission('coop_real_wins', 1);
    if (G.practiceMode) trackMission('practice_wins', 1);
  }
  if (_onComplete) _onComplete(won);
}

function updateGameCurrencyHUD() {
  // Coins picked up + the shot coins steps already landed in the counter,
  // counting up live.
  setHudCoins((G.airdropSessionCoins || 0) + (shotCoinsOn() ? _shotCoinsShown : 0) + (comboOn() ? nukeRewardTotal().coins : 0));
  // EXP of the game so far, counting up live (answers + combo + pick-ups,
  // with the per-game caps); practice only shows what was picked up.
  setHudXp(comboOn() ? gameXpBreakdown().total + nukeRewardTotal().xp : (G.airdropSessionXP || 0));
}

// ── EXP COMBO (rules: systems/xp-combo.js, visuals: screens/combo-fx.js) ──
// Real games only: no EXP in practice, the beginner practice, the mistake
// review or the tutorial.
function comboOn() {
  return (!G.practiceMode || _guidedReal) && !isTutorialActive() && !_duel;   // DUEL: no EXP
}

// A shot of any of the player's weapons (own shots, airdrop weapons and air
// support, planes turned by the plane's power), marked so its hit counts for
// the shot coins. Only the teammate's shots (co-op, bot) do not count.
function pilotShot(missile) {
  missile.byPilot = true;
}

// ── FUEL (rules: game/fuel.js + data/fuel.js, gauge: screens/fuel-gauge.js) ──
// The tank burns only while the plane really flies: not while a question or
// the correction is on screen, in pause (the loop is stopped), in cutscenes,
// at the end of the level, while the player is down in co-op.
const FUEL_CRASH_MS = 1300;
let _fuelCrash = null;          // { start, x, y, booms } while the plane falls
let _fuelTipsShown = false;

// Fuel: in the levels; in practice only when its PLEIN D'ESSENCE setting is
// NON (training.js); never in the mistakes review, the tutorial or the
// beginner run.
function practiceFullFuel() {
  if (G.practiceFullFuel === undefined) G.practiceFullFuel = load('practiceFullFuel', true) !== false;
  return G.practiceFullFuel;
}
function fuelModeOn() {
  if (_duel) return true;    // DUEL: fuel and barrels, no tanker (a plane's base tank)
  if (_guidedRun) return _guidedReal;
  return (!G.practiceMode || !practiceFullFuel()) && !G.mistakesReview && !isTutorialActive();
}

function planeFlying() {
  return !_cutsceneActive && !_levelEnding && !_playerDestroyed && !_spectating
    && !answeringQuestion() && !_correctionWaiting && !_bossDialogueActive;
}

function updateFuel(frameMs) {
  if (!fuelOn()) return;
  if (!_fuelCrash && planeFlying() && _tk.attached < 0) {
    fuelAlerts(burnFuel(frameMs));
    if (fuelEmpty()) startFuelCrash();
    // A leak: brown fuel droplets run from under the plane.
    if (fuelLeaking()) {
      _leakDropMs -= frameMs;
      while (_leakDropMs <= 0) { _leakDropMs += 28; spawnLeakDrop(); }
    }
  }
  updateAndDrawLeakDrops(frameMs);
  setFuelGauge(fuelShare(), { leak: fuelLeaking() });
}
let _leakDropMs = 0;

// Fuel leak droplets: like rain, small brown streaks that come out from under
// the wings near the fuselage, stretch as they speed up and fall behind the
// plane, then fade. Drawn just before the plane (they start under it).
// Plain pixel rectangles, no smoothing, no blur.
let _leakDrops = [];
const LEAK_DROP_LIFE_MS = 650;
function spawnLeakDrop() {
  if (_leakDrops.length > 80) return;
  const ps = getPlayerSize();
  const k = ps / 64;
  const side = Math.random() < 0.5 ? -1 : 1;
  const drop = {
    x: G.player.x + side * ps * (0.06 + Math.random() * 0.14),
    y: G.player.y + ps * (0.02 + Math.random() * 0.12),
    vx: side * (0.004 + Math.random() * 0.018) * k,
    vy: (0.05 + Math.random() * 0.05) * k,
    k, age: 0, big: Math.random() < 0.3, a: 0,
  };
  // Free flight: they leave from behind the turned plane.
  if (_free) Object.assign(drop, toScreen(drop.x, drop.y, G.player.x, G.player.y, freeHeading()), { a: freeHeading() });
  _leakDrops.push(drop);
}
function updateAndDrawLeakDrops(frameMs) {
  if (!_leakDrops.length) return;
  const ms = Math.min(50, frameMs);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  _leakDrops = _leakDrops.filter(d => {
    d.age += ms;
    if (d.age >= LEAK_DROP_LIFE_MS || d.y > canvas.height + 20) return false;
    d.vy += 0.0011 * d.k * ms;          // gravity: it speeds up and stretches
    d.lx = (d.lx || 0) + d.vx * ms;
    d.ly = (d.ly || 0) + d.vy * ms;
    const t = d.age / LEAK_DROP_LIFE_MS;
    const w = Math.max(2, Math.round((d.big ? 3 : 2) * d.k));
    const len = Math.max(w + 2, Math.round(Math.min(9, 3 + d.vy * 10 / d.k) * d.k));
    // (free flight: the drop's own fall is turned with the plane)
    const fall = d.a ? toScreen(d.x + d.lx, d.y + d.ly, d.x, d.y, d.a) : { x: d.x + d.lx, y: d.y + d.ly };
    const x = Math.round(fall.x - w / 2), y = Math.round(fall.y);
    ctx.globalAlpha = t < 0.12 ? t / 0.12 : 1 - Math.max(0, (t - 0.55) / 0.45);
    ctx.fillStyle = '#5a3210';                       // the streak
    ctx.fillRect(x, y - len, w, len);
    ctx.fillStyle = '#3a1f08';                       // a darker drop at its tip
    ctx.fillRect(x, y - w, w, w + 1);
    ctx.fillStyle = '#a8692a';                       // a glint
    ctx.fillRect(x, y - len, Math.max(1, Math.round(w / 2)), Math.max(1, Math.round(len * 0.4)));
    return true;
  });
  ctx.restore();
}

// Alerts from game/fuel.js: the sound, and a side callout (soft colour).
function fuelAlerts(list) {
  const fr = getLang() === 'fr';
  for (const level of list || []) {
    if (level === 'leak') {
      SFX.fuelLeak();
      if (calloutsOn()) callout({ title: fr ? 'FUITE !' : 'LEAK!', tone: 'soft',
        subs: [{ text: fr ? 'UN BIDON LA RÉPARE' : 'A FUEL CAN FIXES IT' }], priority: 3 });
      continue;
    }
    SFX.fuelLow(level);
    if (!calloutsOn()) continue;
    if (level === 'half') {
      callout({ title: fr ? 'ESSENCE À 50 %' : 'FUEL AT 50%', tone: 'soft',
        subs: [{ text: fr ? 'PENSE AUX BIDONS' : 'WATCH FOR FUEL CANS' }], priority: 2 });
      continue;
    }
    callout({
      title: level === 'critical' ? (fr ? 'RÉSERVE !' : 'RESERVE!') : (fr ? 'ESSENCE BASSE !' : 'LOW FUEL!'),
      tone: 'soft', subs: [{ text: fr ? 'ATTRAPE UN BIDON' : 'GRAB A FUEL CAN' }], priority: 3,
    });
  }
}

// First games only: a tip the first time a can drops.
function fuelCanTip() {
  if (_fuelTipsShown || !calloutsOn()) return;
  const seen = Number(load('fuelTipGames', 0)) || 0;
  if (seen >= 3) return;
  _fuelTipsShown = true;
  save('fuelTipGames', seen + 1);
  callout({ title: getLang() === 'fr' ? 'RAMASSE LE BIDON !' : 'GRAB THE FUEL CAN!', priority: 2 });
}

function updateAndDrawFuelCans(frameMs) {
  if (!fuelOn()) return;
  const picked = updateAndDrawCans(ctx, {
    now: performance.now(), ms: frameMs, step: _frameStep, height: canvas.height,
    player: G.player, playerRadius: Math.max(24, getPlayerSize() * 0.38), size: mysteryBoxSize(),
    frozen: !planeFlying(), noPickup: !!_fuelCrash || _playerDestroyed,
    move: _free ? (c, step) => freeLoot(c, step, mysteryBoxSize()) : null,
  });
  if (!picked) return;
  SFX.fuelPickup();
  const r = canvas.getBoundingClientRect();
  fuelPickupFx(r.left + picked.x * r.width / canvas.width, r.top + picked.y * r.height / canvas.height);
}

// Empty tank: the engine stops, the plane blows up and falls, then a heart is
// lost exactly like an enemy hit during the flight (same recovery), and the
// plane comes back with half a tank.
function startFuelCrash() {
  _fuelCrash = { start: performance.now(), x: G.player.x, y: G.player.y, booms: 0 };
  _invincible = Math.max(_invincible, Math.ceil(FUEL_CRASH_MS / (1000 / 60)) + 30);
  stopShootingWindow();
  SFX.engineCut();
  spawnMissileExplosion(G.particles, G.player.x, G.player.y, 'default', 26);
  spawnExplosion(G.particles, G.player.x, G.player.y, '#ff9a3c', 20);
  shakeFrames = 16;
  const sid = _sessionId;
  setTimeout(() => {
    if (_sessionId !== sid || !_fuelCrash) return;
    _fuelCrash = null;
    refuelTo(RESPAWN_FUEL);
    setFuelGauge(fuelShare());
    if (_duel) duelWrongAnswer();   // DUEL: an empty tank costs a heart (game/duel.js)
    else loseLife({ resumeDelayMs: MISSILE_HIT_RECOVERY_MS, fromEnemyHit: true });
  }, FUEL_CRASH_MS);
}

// ── C-17 AND ITS PARATROOPERS (plane: game/c17.js) ──────────────────────────
// At least once per game, and again every 20-35 s of flight; never with a
// boss, the tanker or the airdrop plane, nor during the placement test and
// the new players' first lessons. No other enemy comes while it is there.
let _c17On = false;
function setupC17(bossLevel) {
  resetC17();
  resetFreeC17();
  _fcCount = 0;
  _fcDue = C17_FIRST_FREE_MIN_MS + Math.random() * (C17_FIRST_FREE_MAX_MS - C17_FIRST_FREE_MIN_MS);
  _c17On = !bossLevel && !isTutorialActive() && !guidedOff();
  if (_c17On && !_free) scheduleFirstC17();
}

// ── An-225 (rare) ────────────────────────────────────────────────────────
// A giant that cannot be shot down (like the C-17 and the tanker: it is
// not in G.enemies, so no weapon aims at it). It flies on (gentle turns, it
// never follows the player) and drops 1 to 3 nuclear bombs at once: each
// one spins up toward the screen and falls back down (like the B-2's nuke,
// without the nuke blast) onto a spot near the player (ahead of it in free
// flight), shown by a red dashed circle with a reddish centre: get out of
// it before it explodes. The first one after 20-45 s, then one every
// 45-90 s (not in boss levels, the placement test, the new players' first
// game). The youngest: 1 bomb. Free flight: an edge marker like the C-17.
const AN225_FIRST_MS = [20000, 45000], AN225_NEXT_MS = [45000, 90000];
const AN225_FALL = 110;             // steps from the bomb bay to the ground
const AN225_RADIUS = 1.35;          // its blast: this many player sizes (bigger than a missile's)
const AN225_DROPS = 2;              // drops per visit at most
const STRAIGHT_ENEMY_SPEED = 1.15;  // straight mode: every enemy plane a little faster (user asked)
const F15_STRAIGHT_SPEED = 1.35;    // the new F-15 (straight mode): faster
let _anOn = false, _anDue = 0, _anBombs = [], _anBlasts = [], _anPlanes = [];
const randIn = ([a, b]) => a + Math.random() * (b - a);
function setupAn225(bossLevel) {
  _anOn = !bossLevel && !isTutorialActive() && !guidedOff();
  _anDue = randIn(AN225_FIRST_MS);
  _anBombs = []; _anBlasts = []; _anPlanes = [];
}
function an225Step(frameMs) {
  if (!_anOn) return;
  if (planeFlying() && !_fuelCrash) _anDue -= frameMs;
  if (_anDue <= 0) {
    if (_anPlanes.length || tankerHold() || mysteryNoSpawn()) _anDue = 3000;
    else { spawnAn225(); _anDue = randIn(AN225_NEXT_MS); }
  }
  if (!_anPlanes.length) return;
  // It flies (game/enemies.js in straight mode, game/free-flight.js in free
  // flight), drops its bombs, and is drawn with its wing-tip trails.
  if (_free) {
    updateFreeEnemies(_anPlanes, {
      step: _frameStep, tick, cw: canvas.width, ch: canvas.height, player: G.player, playerSize: getPlayerSize(),
      speedMultFn: null, target: G.player, lockFrames: KAMIKAZE_LOCK_FRAMES,
    });
  } else {
    updateEnemies(_anPlanes, canvas.width, canvas.height, _frameStep);
  }
  const calm = guidedBreakActive() || aimLessonHoldsFire() || _levelEnding || tankerHold();
  for (const e of _anPlanes) {
    const size = getEnemyDrawSize(e);
    if (!_free && e.y > canvas.height + size) e.active = false;
    if (!e.active) continue;
    if (_free && !onScreen(e, canvas.width, canvas.height, size * 0.6)) continue;
    if (!calm) an225Drop(e);
    withTrail(e, () => withEnemyOutline(ctx, size, () => drawEnemySprite(ctx, e, 0)));
  }
  _anPlanes = _anPlanes.filter(e => e.active);
}
function spawnAn225() {
  const e = spawnEnemy(canvas.width, 'an225');
  if (_free) {
    placeFreeEnemies([e], {
      cw: canvas.width, ch: canvas.height, player: G.player, size: getEnemyDrawSize,
      speedK: 0.8 + 0.25 * Math.max(0.6, Math.min(1.8, levelCfg?.enemySpeedMult ?? 1)),
    });
  } else {
    e.x = canvas.width * (0.3 + Math.random() * 0.4);
    e.y = -getEnemyDrawSize(e) * 0.6;
  }
  e.speed *= (levelCfg?.enemySpeedMult ?? 1) * ENEMY_MOVEMENT_SPEED_SCALE
    * (isTouchMobile() ? TOUCH_ENEMY_SPEED_MULT : 1) * screenEnemySpeedMult();
  _anPlanes.push(e);
  SFX.tankerArrive();
  if (calloutsOn()) callout({ title: getLang() === 'fr' ? 'AN-225 ! ATTENTION AUX BOMBES' : 'AN-225! WATCH OUT FOR THE BOMBS', priority: 2 });
}
// Its bombs: when it is over the player's area (straight: above the plane,
// free flight: on the screen, near it).
function an225Drop(e) {
  e.bombCd = (e.bombCd || 0) - _frameStep;
  if (e.bombCd > 0 || (e.bombDrops || 0) >= AN225_DROPS || _playerDestroyed) return;
  const size = getEnemyDrawSize(e), ps = getPlayerSize(), p = G.player;
  const ok = _free
    ? onScreen(e, canvas.width, canvas.height, -size * 0.15) && Math.hypot(p.x - e.x, p.y - e.y) < Math.min(canvas.width, canvas.height) * 0.6
    : e.y > canvas.height * 0.1 && e.y < p.y - size * 0.55;
  if (!ok) return;
  const most = gentleFx() ? 1 : (_endless ? _endless.wave >= 2 : G.currentLevel >= 12) ? 3 : 2;
  const n = 1 + Math.floor(Math.random() * most);
  // Where the ground will be under the player when they land: ahead of it
  // in free flight (it flies on), above it in straight mode (the ground
  // scrolls down).
  const v = _free ? freeVelocity() : { x: 0, y: 0 };
  const cx = p.x + v.x * AN225_FALL * 0.85;
  const cy = _free ? p.y + v.y * AN225_FALL * 0.85 : p.y - TRAIL_DRIFT * AN225_FALL;
  const h = _free ? freeHeading() : 0, side = { x: Math.cos(h), y: Math.sin(h) };
  const gap = ps * AN225_RADIUS * 1.5;
  for (let i = 0; i < n; i++) {
    const o = (i - (n - 1) / 2) * gap + (Math.random() - 0.5) * ps * 0.5;
    _anBombs.push({ sx: e.x, sy: e.y, tx: cx + side.x * o, ty: cy + side.y * o, t: -i * 6, T: AN225_FALL, r: ps * AN225_RADIUS });
  }
  e.bombDrops = (e.bombDrops || 0) + 1;
  e.bombCd = 300;
  SFX.airdropRelease();
}
function updateAndDrawAnBombs() {
  if (!_anBombs.length && !_anBlasts.length) return;
  const s = _free ? freeShift() : { x: 0, y: TRAIL_DRIFT * (_frameStep || 1) };
  const ps = getPlayerSize();
  for (const b of _anBombs) {
    b.sx += s.x; b.sy += s.y; b.tx += s.x; b.ty += s.y;
    b.t += _frameStep;
    if (b.t < 0) continue;
    const p = Math.min(1, b.t / b.T);
    // Its blast zone on the ground: a red dashed circle, reddish in the
    // middle, redder as the bomb comes.
    const pulse = 0.5 + 0.5 * Math.sin(b.t * 0.3);
    ctx.save();
    const zone = ctx.createRadialGradient(b.tx, b.ty, 0, b.tx, b.ty, b.r);
    zone.addColorStop(0, `rgba(255,40,30,${0.3 + 0.25 * p})`);
    zone.addColorStop(0.55, `rgba(255,50,30,${0.12 + 0.12 * p})`);
    zone.addColorStop(1, `rgba(255,50,30,${0.05 + 0.08 * p})`);
    ctx.fillStyle = zone;
    ctx.beginPath(); ctx.arc(b.tx, b.ty, b.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = `rgba(255,70,40,${0.5 + 0.4 * pulse})`;
    ctx.lineWidth = Math.max(2, ps * 0.045);
    ctx.setLineDash([ps * 0.14, ps * 0.09]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    // The bomb, like the B-2's nuke: spinning, it grows as if it rose
    // toward the screen, then shrinks back as it falls onto its spot.
    const ease = p * p * (3 - 2 * p);
    const x = b.sx + (b.tx - b.sx) * ease, y = b.sy + (b.ty - b.sy) * ease;
    const lift = Math.sin(p * Math.PI);
    const size = ps * (0.45 + 1.15 * lift);
    ctx.save();
    ctx.globalAlpha = 0.45 + 0.35 * lift;
    ctx.drawImage(nukeGlowSprite(), x - size * 0.75, y - size * 0.75, size * 1.5, size * 1.5);
    ctx.globalAlpha = 1;
    drawFrame(ctx, 'nuke-pivot', Math.floor(b.t / 3) % 12, x, y, size, size);
    ctx.restore();
  }
  for (const b of _anBombs) if (b.t >= b.T) anBlast(b);
  _anBombs = _anBombs.filter(b => b.t < b.T);
  for (const k of _anBlasts) {
    k.x += s.x; k.y += s.y; k.t += _frameStep;
    const q = Math.min(1, k.t / 45);
    if (gentleFx()) { drawGlitterBurst(ctx, k.x, k.y, k.r * 2, q, k.gl || (k.gl = {})); continue; }
    ctx.save();
    ctx.fillStyle = `rgba(255,200,60,${(1 - q) * 0.5})`;
    ctx.beginPath(); ctx.arc(k.x, k.y, k.r * (0.6 + 0.8 * q), 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = `rgba(255,80,0,${(1 - q) * 0.9})`;
    ctx.lineWidth = Math.max(3, ps * 0.08);
    ctx.beginPath(); ctx.arc(k.x, k.y, k.r * (0.4 + 1.3 * q), 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = `rgba(255,225,80,${(1 - q) * 0.6})`;
    ctx.lineWidth = Math.max(2, ps * 0.04);
    ctx.beginPath(); ctx.arc(k.x, k.y, k.r * (0.3 + 1.05 * q), 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  _anBlasts = _anBlasts.filter(k => k.t < 45);
}
// A bomb lands: the blast, and a hit if the player is in its ring.
function anBlast(b) {
  spawnMissileExplosion(G.particles, b.tx, b.ty, 'nuke', 26);
  _anBlasts.push({ x: b.tx, y: b.ty, t: 0, r: b.r });
  SFX.explode();
  shakeFrames = Math.max(shakeFrames, 10);
  if (!_playerDestroyed && Math.hypot(G.player.x - b.tx, G.player.y - b.ty) < b.r + getPlayerSize() * 0.2) onEnemyMissileHit();
}

// Free flight: several C-17s (game/c17.js), each on its own course over the
// map, never following the player. The first after 9-15 s of flight (at
// 40 % of the questions at the latest), then one every 10-20 s, at most
// FREE_C17_MAX in the sky at once. Each jump: 3 to 12 soldiers.
const C17_FIRST_FREE_MIN_MS = 9000, C17_FIRST_FREE_MAX_MS = 15000;
const FREE_C17_NEXT_MIN_MS = 10000, FREE_C17_NEXT_MAX_MS = 20000;
const FREE_C17_MAX = 3;
const FREE_C17_SPEED = 0.55;     // its speed: this share of the player's plane
const MAX_SOLDIERS = 24;         // paratroopers in the sky at once
let _fcDue = 0, _fcCount = 0;
// 3 to 12 soldiers: more of them in the later levels (the youngest: 3).
function freeC17Soldiers() {
  if (gentleFx()) return 3;
  const lvl = _endless ? 4 + _endless.wave * 3 : (G.currentLevel || 1);
  const max = Math.max(4, Math.min(12, 4 + Math.floor(lvl / 4)));
  return 3 + Math.floor(Math.random() * (max - 2));
}
function spawnOneFreeC17() {
  const ps = getPlayerSize();
  const size = Math.min(ps * 3.5, canvas.height * 0.46, canvas.width * 0.86);
  const speed = baseSpeed(ps) * FREE_C17_SPEED;
  const p = spawnAround(canvas.width, canvas.height, G.player.x, G.player.y, size * 0.6, 0.7);
  spawnFreeC17({ x: p.x, y: p.y, h: crossCourse(p.x, p.y, G.player, size * 0.5, speed) }, size, freeC17Soldiers());
  _fcCount++;
  SFX.tankerArrive();
  if (calloutsOn()) callout({ title: getLang() === 'fr' ? 'C-17 ! VISE LES SOLDATS' : 'C-17! SHOOT THE SOLDIERS', priority: 2 });
}
function freeC17Step(frameMs, waiting) {
  if (planeFlying() && !_fuelCrash) _fcDue -= frameMs;
  const hurry = _fcCount === 0 && !_endless && (G.questionsAnswered || 0) >= Math.floor((levelCfg?.questionCount || 10) * 0.4);
  if ((_fcDue <= 0 || hurry) && freeC17s().length < FREE_C17_MAX && !tankerHold()) {
    spawnOneFreeC17();
    _fcDue = FREE_C17_NEXT_MIN_MS + Math.random() * (FREE_C17_NEXT_MAX_MS - FREE_C17_NEXT_MIN_MS);
  }
  updateFreeC17s(_frameStep, {
    cw: canvas.width, ch: canvas.height, shift: freeShift(),
    speed: baseSpeed(getPlayerSize()) * FREE_C17_SPEED, paused: waiting, release: dropFreeSoldier,
  });
  drawFreeC17s(ctx);
}
// A soldier leaves a free C-17's ramp: it glides a little to the side of
// the plane's course, then stays at its place in the sky (game.js shifts it
// with the world).
function dropFreeSoldier(x, y, i, k, h) {
  if (G.enemies.filter(e => e.active && e.type === 'soldier').length >= MAX_SOLDIERS) return;
  if (i === 0) SFX.airdropRelease();
  const spread = Math.min(canvas.width * 0.2, 220);
  const lane = x + Math.cos(h) * (1 - i) * spread * 0.6 + (Math.random() - 0.5) * spread * 0.3;
  G.enemies.push(spawnEnemy(canvas.width, 'soldier', { x, y, lane, gunDelay: 80 + i * 55 }));
}
// Jumps per visit: 1, 2 from level 15 (the youngest players: always 1).
function c17Drops() {
  if (gentleFx()) return 1;
  return (_endless ? _endless.wave >= 3 : !G.practiceMode && G.currentLevel >= 15) ? 2 : 1;
}
function c17Arrived() {
  if (_free) setEscortAngle(freeHeading() + (Math.random() - 0.5) * 4.4);
  SFX.tankerArrive();
  if (calloutsOn()) callout({ title: getLang() === 'fr' ? 'C-17 ! VISE LES SOLDATS' : 'C-17! SHOOT THE SOLDIERS', priority: 2 });
}
function updateAndDrawC17(frameMs) {
  if (!_c17On) return;
  const waiting = answeringQuestion() || _correctionWaiting;
  if (_free) {
    freeC17Step(frameMs, waiting);
    for (const e of G.enemies) if (e.type === 'soldier') e.held = waiting;
    return;
  }
  // A short game: it comes at 40 % of the questions at the latest.
  if (!_endless && (G.questionsAnswered || 0) >= Math.floor((levelCfg?.questionCount || 10) * 0.4)) hurryC17();
  const ev = updateC17(_frameStep, frameMs, {
    width: canvas.width, height: canvas.height, playerSize: getPlayerSize(),
    flying: planeFlying() && !_fuelCrash, paused: waiting, drops: c17Drops(),
    clear: !tankerOnScreen() && !tankerHold() && !airdropBusy() && !mysteryBusy() && !mysteryJamActive() && !mysteryNoSpawn(),
    release: dropSoldier,
    // free flight: in its own frame, centred on the player, turned toward escortAngle()
    free: _free ? { x: G.player.x, y: G.player.y, reach: Math.hypot(canvas.width, canvas.height) * 0.6 } : null,
  });
  if (ev === 'arrive') c17Arrived();
  if (ev === 'gone') scheduleC17(C17_NEXT_MIN_MS + Math.random() * (C17_NEXT_MAX_MS - C17_NEXT_MIN_MS));
  // The soldiers hang in the air while a question waits.
  for (const e of G.enemies) if (e.type === 'soldier') e.held = waiting;
  if (_free) withFrame(ctx, G.player.x, G.player.y, escortAngle(), () => drawC17(ctx));
  else drawC17(ctx);
}
// Soldier i (right, middle, left) leaves the ramp for its own column.
function dropSoldier(x, y, i) {
  if (i === 0) SFX.airdropRelease();
  const spread = Math.min(canvas.width * 0.31, 330);
  let lane = canvas.width / 2 + (1 - i) * spread + (Math.random() - 0.5) * spread * 0.3;
  // Free flight: from the C-17's turned frame to the screen.
  if (_free) {
    const a = escortAngle(), p = G.player;
    const l = toScreen(p.x + (1 - i) * spread * 0.8, y, p.x, p.y, a);
    ({ x, y } = toScreen(x, y, p.x, p.y, a));
    lane = l.x;
  }
  G.enemies.push(spawnEnemy(canvas.width, 'soldier', {
    x, y, lane,
    gunDelay: 80 + i * 55,   // one after the other, never all at once
  }));
}
// Short machine-gun bursts at the player, slow enough to be dodged.
function fireSoldierGun(e) {
  if (answeringQuestion() || _correctionWaiting || _stealthActive || e.mysJam) return;
  e.gunCooldown -= _frameStep;
  if (e.gunCooldown > 0) return;
  const tooClose = _free
    ? !onScreen(e, canvas.width, canvas.height, -10) || Math.hypot(e.x - G.player.x, e.y - G.player.y) < getPlayerSize() * 1.4
    : e.y > G.player.y - 80;
  if (tooClose || e.dropT < 60) { e.gunCooldown = 12; return; }
  if (e.gunBurst <= 0) {
    e.gunBurst = gentleFx() ? 2 : 4;
    const aim = enemyAimTarget(e);
    e.gunAimX = aim.x; e.gunAimY = aim.y;   // the whole burst goes where the player was
  }
  const s = getEnemyDrawSize(e);
  const bullet = createMissile(e.x, e.y + s * 0.46, e.gunAimX + (Math.random() - 0.5) * 30, e.gunAimY,
    (isTouchMobile() ? 5.6 : 5) * MISSILE_SPEED_SCALE, e.id, '#ffd34d');
  bullet.type = 'enemy-machine-gun';
  G.enemyMissiles.push(bullet);
  e.muzzleT = 5;
  SFX.missile('gun');
  e.gunBurst--;
  e.gunCooldown = e.gunBurst > 0 ? 8 : e.fireRate + Math.random() * 50;
}

// ── TANKER (plane: game/tanker.js, banner: screens/tanker-ui.js) ───────────
// It flies in, holds in formation; the player has 10 s to put the plane's
// nose in a basket; then the plane is held there while the tank fills up
// smoothly (no enemy fire, enemy shots cleared, the game's timer paused, a
// leak repaired); then a shield, and the tanker leaves.
// Co-op: one basket each (host left, guest right); the refuel starts only
// when both are connected; alone on a basket, MATE_WAIT_MS to wait for the
// teammate. A teammate who is down, gone or a bot does not hold it up.
const MATE_WAIT_MS = 3000;
const REATTACH_PAUSE_MS = 1200;
let _tk = { attached: -1, mateWait: 0, pause: 0, ms: 0, dur: 10000, from: 0, id: 0, seenId: 0, glug: 0 };
// From connecting until the end of the shield after the refuel: no enemy
// fires (their shots vanish), the player cannot be hit, and a question on
// screen (or one coming meanwhile) waits hidden with its timer paused; it
// comes back once the shield is over.
let _tkHoldUntil = 0;
function tankerHold() { return _tk.attached >= 0 || performance.now() < _tkHoldUntil; }
// No new question from the tanker's arrival until it has left (and the
// shield is over); the one asked meanwhile comes right after.
let _tkQuestionWaiting = false;
function tankerBlocksQuestions() { return fuelOn() && (tankerOnScreen() || tankerHold()); }
// A question on screen (or its correction): the 10 s to connect wait until
// it is answered, and the baskets cannot be used yet.
function tankerQuestionOpen() { return (!!G.question && !G.answerLocked) || _correctionWaiting; }

function resetTankerState() {
  resetTanker();
  _tkHoldUntil = 0;
  _tkQuestionWaiting = false;
  _tkDraw = null;
  document.getElementById('question-box')?.classList.remove('tanker-hold');
  _tk = { attached: -1, mateWait: 0, pause: 0, ms: 0, dur: 10000, from: 0, id: _tk.id, seenId: _tk.seenId, glug: 0 };
  setTankerBanner(null);
}
function tankerIsGuest() { return _coop?.mode === 'online' && coopRole() === 'guest'; }
function tankerIsOnlineHost() { return _coop?.mode === 'online' && coopRole() === 'host'; }
// Baskets this player may use: one each in online co-op, either one else.
function myBaskets() {
  if (_coop?.mode === 'online' && !tankerPartnerAbsent()) return [tankerIsGuest() ? 1 : 0];
  return [0, 1];
}
// The teammate does not hold the refuel up: no teammate, a bot, or one who is
// down (waiting to be revived), gone or not seen yet.
function tankerPartnerAbsent() {
  return _free || !_coop || _coop.mode !== 'online' || _coop.left || !_coop.seen || _coop.down;
}
function tankerPartnerReady() { return tankerPartnerAbsent() || !!_coop.tankerAttached; }

// Free flight: the tanker flies its own straight course (_tkH), at about
// half the player's speed; it does not follow the player. It comes from off
// the screen (a marker shows where), the player catches it up and puts the
// nose in a basket. Connected, the two fly together (the tanker holds the
// basket on the nose); then it speeds up and goes away on its course.
// _tkW: its centre on the screen.
const TANKER_FREE_SPEED = 0.45;       // x the player's speed
const TANKER_FREE_WAIT_MS = 25000;    // time to catch it and connect
let _tkH = 0, _tkW = null, _tkLeaveMs = 0;
function tankerFreeNose() {
  const ps = getPlayerSize(), p = G.player, h = freeHeading();
  return { x: p.x + Math.sin(h) * ps * 0.42, y: p.y - Math.cos(h) * ps * 0.42 };
}
function tankerFreePlace() {
  const ps = getPlayerSize(), p = G.player, h = freeHeading();
  _tkH = h + (Math.random() - 0.5) * 2;
  const a = h + (Math.random() - 0.5) * 1.6, d = dirOf(a);
  const far = edgeDist(p.x, p.y, d.x, d.y, canvas.width, canvas.height) + ps * 2.2;
  _tkW = { x: p.x + d.x * far, y: p.y + d.y * far };
  _tkLeaveMs = 0;
}
function tankerFreeEnv(ms) {
  if (!_free) return null;
  const p = G.player, ps = getPlayerSize();
  if (!_tkW) tankerFreePlace();
  const phase = tankerPhase();
  const noseS = tankerFreeNose();
  if (_tk.attached >= 0 || phase === 'refuel') {
    // together: the basket stays on the nose
    _tkH += angDiff(freeHeading(), _tkH) * Math.min(1, ms / 400);
    const nose = toFrame(noseS.x, noseS.y, p.x, p.y, _tkH);
    const off = basketOffset(Math.max(0, _tk.attached));
    _tkW = toScreen(nose.x - off.x, nose.y - off.y, p.x, p.y, _tkH);
  } else {
    const sh = freeShift(), v = Math.hypot(sh.x, sh.y), d = dirOf(_tkH);
    let k = TANKER_FREE_SPEED;
    if (phase === 'leave') { _tkLeaveMs += ms; k += Math.min(1.8, _tkLeaveMs / 1000); }
    _tkW.x += sh.x + d.x * v * k;
    _tkW.y += sh.y + d.y * v * k;
  }
  const c = toFrame(_tkW.x, _tkW.y, p.x, p.y, _tkH);
  const reach = Math.hypot(canvas.width, canvas.height) * 0.6 + ps * 3;
  const gone = phase === 'leave' && (_tkLeaveMs > 9000 || Math.hypot(_tkW.x - p.x, _tkW.y - p.y) > reach);
  return { cx: c.x, cy: c.y, waitMs: TANKER_FREE_WAIT_MS, gone, nose: toFrame(noseS.x, noseS.y, p.x, p.y, _tkH) };
}

function tankerArrived(sendNow = false) {
  if (_free) _tkW = null;   // placed off the screen on its next update
  if (!tankerOnScreen()) callTankerNow();
  SFX.tankerArrive();
  if (tankerIsOnlineHost()) { _tk.id += 1; if (sendNow) sendCoopStateNow(); }
}

function holdPlayerOnTanker() {
  if (_free || _tk.attached < 0 || !tankerOnScreen()) return;
  const p = holdPointFor(_tk.attached, getPlayerSize());
  G.player.x += (p.x - G.player.x) * 0.3;
  G.player.y += (p.y - G.player.y) * 0.3;
}

function tankerDetach(pause = REATTACH_PAUSE_MS) {
  _tk.attached = -1;
  _tk.pause = pause;
  if (_coop?.mode === 'online') sendCoopStateNow();
}

function tankerBeginRefuel() {
  startRefuel();
  _tk.ms = 0;
  _tk.from = fuelShare();
  _tk.dur = (REFUEL_SECONDS[planeUpgrades(G.activeAircraft).refuelFast] || 10) * 1000;
  repairLeak();
  G.enemyMissiles = [];
}

function tankerFinish() {
  setFuelShare(1);
  const shieldS = REFUEL_SHIELD_SECONDS[planeUpgrades(G.activeAircraft).shieldLong] || 3;
  G.airdropShieldUntil = Math.max(G.airdropShieldUntil || 0, performance.now() + shieldS * 1000);
  _tkHoldUntil = performance.now() + shieldS * 1000;   // no fire, question waits, until the shield ends
  SFX.fuelPickup();
  if (calloutsOn()) callout({ title: getLang() === 'fr' ? 'PLEIN FAIT !' : 'TANK FULL!', priority: 2 });
  tankerDetach(0);
  leaveTanker();
}

let _tkLastNow = 0;
function updateAndDrawTanker(_frameMs, now) {
  if (!fuelOn()) { setTankerBanner(null); return; }
  // Real time (the world runs slower while a question waits; the 10 s to
  // connect and the refuel must not).
  const frameMs = _tkLastNow ? Math.max(0, Math.min(250, now - _tkLastNow)) : 16;   // slow screens too
  _tkLastNow = now;
  const ps = getPlayerSize();
  const qOpen = tankerQuestionOpen();
  const tkFree = tankerFreeEnv(frameMs);
  const ev = updateTanker(frameMs, {
    flying: planeFlying() && !_fuelCrash && !c17OnScreen(), width: canvas.width, height: canvas.height, playerSize: ps, now,
    paused: qOpen, free: tkFree,
  });
  if (ev === 'arrive') tankerArrived(true);
  if (ev === 'missed' || ev === 'gone') { if (_tk.attached >= 0) tankerDetach(0); }
  if (ev === 'gone') _tkW = null;
  const phase = tankerPhase();
  const nose = tkFree ? tkFree.nose : { x: G.player.x, y: G.player.y - ps * 0.42 };
  if (phase === 'wait') {
    if (_tk.attached < 0) {
      if (_tk.pause > 0) _tk.pause -= frameMs;
      // free flight: from behind it (not head-on)
      else if (!_fuelCrash && !_playerDestroyed && !qOpen && (!_free || Math.abs(angDiff(freeHeading(), _tkH)) < 1)) {
        const i = basketTouched(nose, ps, _free ? [0, 1] : myBaskets());
        if (i >= 0) {
          _tk.attached = i;
          _tk.mateWait = MATE_WAIT_MS;
          SFX.tankerAttach();
          if (_coop?.mode === 'online') sendCoopStateNow();
        }
      }
    }
    if (_tk.attached >= 0) {
      if (tankerPartnerReady()) tankerBeginRefuel();
      else {
        _tk.mateWait -= frameMs;
        if (_tk.mateWait <= 0) tankerDetach();
      }
    }
  } else if (phase === 'refuel') {
    _tk.ms += frameMs;
    const p = Math.min(1, _tk.ms / _tk.dur);
    setFuelShare(_tk.from + (1 - _tk.from) * p);
    _tk.glug -= frameMs;
    if (_tk.glug <= 0) { _tk.glug = 450; SFX.refuelGlug(); }
    if (p >= 1) tankerFinish();
  }
  // Connected, then shielded: no enemy shot, the question waits hidden.
  const hold = tankerHold();
  if (hold) G.enemyMissiles = [];
  const qbox = document.getElementById('question-box');
  if (qbox) {
    const hideQ = hold && !!G.question && !G.answerLocked;
    if (hideQ !== qbox.classList.contains('tanker-hold')) {
      qbox.classList.toggle('tanker-hold', hideQ);
      if (!hideQ) { qbox.classList.remove('tanker-back'); void qbox.offsetWidth; qbox.classList.add('tanker-back'); }
    }
  }
  // The question asked while the tanker was there: now that it is gone.
  if (_tkQuestionWaiting && !tankerBlocksQuestions()) {
    _tkQuestionWaiting = false;
    nextQuestion();
  }
  // Banner.
  const after = tankerPhase();
  if (after === 'wait') {
    setTankerBanner(_tk.attached >= 0
      ? { mode: 'mate', seconds: _tk.mateWait / 1000 }
      : { mode: 'connect', seconds: tankerWaitLeft() / 1000, answerFirst: qOpen });
  } else if (after === 'refuel') {
    setTankerBanner({ mode: 'refuel', pct: fuelShare() * 100 });
  } else setTankerBanner(null);
  // Drawing.
  const partnerIdx = _coop?.mode === 'online' && _coop.tankerAttached ? (tankerIsGuest() ? 0 : 1) : -1;
  _tkDraw = {
    now, playerSize: ps, gentle: gentleFx(),
    targets: after === 'wait' && _tk.attached < 0 ? (_free ? [0, 1] : myBaskets()) : [],
    flowing: after === 'refuel' ? [_tk.attached, partnerIdx].filter(i => i >= 0) : [],
    arrowFrom: after === 'wait' && _tk.attached < 0 && !qOpen ? nose : null,
  };
}

// Drawn at the end of the frame, above every plane (like the airdrop carrier).
let _tkDraw = null;
function drawTankerLayer() {
  if (!_tkDraw || !tankerOnScreen()) return;
  withTrail('tanker', () => {
    if (_free) withFrame(ctx, G.player.x, G.player.y, _tkH, () => drawTanker(ctx, _tkDraw));
    else drawTanker(ctx, _tkDraw);
  });
}

// The plane falling: it spins and drops, with small explosions and smoke.
function drawFuelCrash(now) {
  const c = _fuelCrash;
  const t = Math.min(1, (now - c.start) / FUEL_CRASH_MS);
  const x = c.x + Math.sin(t * 5) * 6;
  const y = c.y + t * t * canvas.height * 0.32;
  const due = Math.floor(t * 7);
  while (c.booms < due) {
    c.booms++;
    spawnExplosion(G.particles, x + (Math.random() - 0.5) * 20, y + (Math.random() - 0.5) * 20, c.booms % 2 ? '#ff7a2c' : '#555555', 10);
    if (c.booms % 3 === 0) SFX.explode();
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(t * 2.6 + (_free ? freeHeading() : 0));
  ctx.scale(1 - t * 0.35, 1 - t * 0.35);
  ctx.globalAlpha = 1 - t * 0.7;
  drawAircraftSprite(ctx, G.activeAircraft, 0, 0, _shipFrame, 1, 0);
  ctx.restore();
}

// ── SHOT COINS (rules: systems/shot-coins.js, visuals: screens/shot-meter.js)
// Coins of the steps already shown in the HUD counter: a new step joins it
// when its "+5" lands there.
let _shotCoinsShown = 0;

// DUEL: the shot meter too (a hit on the other plane fills a pip).
const shotCoinsOn = () => comboOn() || _duel;
function updateShotMeter(hit = false) {
  setShotMeter(shotCoinsOn() ? shotProgress() : null, { hit });
}

// The player's own shot hit an enemy plane: one more pip in the meter; at
// each step, the coin sound and the "+5" that flies into the coin counter.
function onPilotHit() {
  const coins = countHit();
  updateShotMeter(true);
  if (!coins) return;
  SFX.shotStep();
  shotStepPop(coins, () => {
    _shotCoinsShown = liveShotCoins();
    updateGameCurrencyHUD();
  });
}

// Side callouts (screens/combo-fx.js): every game but the tutorial (it has
// the captain's own messages), never over the end of the level.
function calloutsOn() {
  return !isTutorialActive() && !_levelEnding;
}

const _reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// A light screen shake that grows with the combo.
function comboShake(amp, frames) {
  if (_reducedMotion()) return;
  _softShakeAmp = Math.max(_softShakeAmp, amp);
  shakeFrames = Math.max(shakeFrames, frames);
}

// xpBefore: the game's EXP before this answer (its own EXP included after).
function comboAfterCorrect(answerXp, lastQuestion, xpBefore) {
  const gain = comboCorrect(answerXp, answerSeconds());
  const reached = comboStepReached(gain);
  calloutAnswer({ fast: gain.fast, reached, xp: gameXpBreakdown().total - xpBefore });
  if (gain.capped) calloutExpMax();
  if (gain.mult > 1) SFX.comboUp(gain.mult);
  if (reached) comboShake(2 + reached * 1.5, 8 + reached * 2);
  // End of a wave (every WAVE_SIZE questions) or of the level: cash in.
  if (G.questionsAnswered % WAVE_SIZE === 0 || lastQuestion) comboCashIn();
  setComboBadge(comboState());
  updateGameCurrencyHUD();
}

// The pop shows the EXP really added (the game's EXP has a maximum).
function comboCashIn() {
  const before = gameXpBreakdown().total;
  if (cashCombo() <= 0) return;
  calloutCash(gameXpBreakdown().total - before);
  SFX.comboCash();
  comboShake(9, 14);
}

// A wrong answer or a timeout costs bonus EXP and combo steps by severity
// (number of mistakes, too fast, time's up: systems/xp-combo.js).
function comboAfterMistake({ seconds = 0, timeout = false, questionXp = 0 } = {}) {
  if (!comboOn()) {
    // Practice: the kind words, without EXP.
    if (calloutsOn()) calloutMistake({ reason: timeout ? 'timeout' : (seconds >= 0 && seconds < FAST_SECONDS ? 'fast' : 'wrong') });
    return;
  }
  const mistake = comboMistake({ seconds, timeout, questionXp });
  // The wave ends on this question: what is left of the pot is earned.
  if (G.questionsAnswered % WAVE_SIZE === 0) comboCashIn();
  calloutMistake(mistake);
  comboBadgeDrop(comboState());
  comboShake(2 + mistake.severity * 4, 6 + Math.round(mistake.severity * 6));
  updateGameCurrencyHUD();
}

function updateTimedPlayXp(frameMs) {
  _timedXpElapsedMs += frameMs;
  while (_timedXpElapsedMs >= 30000) {
    _timedXpElapsedMs -= 30000;
    const roll = Math.random();
    const reward = roll < 0.55 ? { rarity: 'COMMON', amount: 5 }
      : roll < 0.82 ? { rarity: 'UNCOMMON', amount: 10 }
        : roll < 0.94 ? { rarity: 'RARE', amount: 20 }
          : roll < 0.99 ? { rarity: 'EPIC', amount: 35 }
            : { rarity: 'LEGENDARY', amount: 50 };
    addSessionXp(reward.amount);
    G.lastTimedXpRarity = reward.rarity;
  }
}

function endLevel(won) {
  if (won && _spectating) {
    leaveSpectator();
    _playerDestroyed = false;
    G.lives = Math.max(1, G.lives);
    updateLivesHUD();
  }
  if (!won || _levelEnding || !canvas || !G.player) {
    if (!_levelEnding) finishLevel(won);
    return;
  }

  _levelEnding = true;
  _cutsceneActive = true;
  G.answerLocked = true;
  if (comboOn()) { comboCashIn(); hideComboBadge(); updateGameCurrencyHUD(); }
  clearInterval(G.timerInterval);
  G.timerInterval = null;
  $('timer-bar-wrap').classList.add('timer-finished');
  stopShootingWindow();
  clearInterval(G.timerInterval);
  G.timerInterval = null;
  G.enemyMissiles = [];
  clearQuestionUI();
  // Ended right after a correction: no dim left over the end animation.
  $('game-pause-overlay')?.classList.remove('dimmed', 'correction-dimmed');
  _smoothResumeAfterCorrection = false;

  const qbox = document.getElementById('question-box');
  const timer = document.getElementById('timer-bar-wrap');
  if (qbox) qbox.style.visibility = 'hidden';
  // The top bar stays: hidden, it kept its place and left an empty brown
  // band over the map during the MISSION COMPLETE animation.
  if (timer) timer.style.visibility = 'hidden';
  timer?.classList.add('timer-finished');

  // MISSION COMPLETE banner first (the plane keeps hovering), then the plane
  // pulls back and boosts off the top of the screen.
  showMissionCompleteBanner();
  const retreatDuration = 620;
  const boostDuration = 780;
  _finishPlaneAnim = {
    start: performance.now() + MISSION_COMPLETE_BANNER_MS,
    fromX: G.player.x,
    fromY: G.player.y,
    retreatY: Math.min(canvas.height + 20, G.player.y + Math.max(48, canvas.height * 0.12)),
    exitY: _free ? G.player.y - Math.hypot(canvas.width, canvas.height) : -Math.max(180, canvas.height * 0.32),
    retreatDuration,
    boostDuration,
  };

  const sid = _activeSessionId;
  if (!G.animFrame) _queueFrame(sid);
  setTimeout(() => {
    if (_isActiveSid(sid) && _levelEnding) SFX.missionBoost?.();
  }, MISSION_COMPLETE_BANNER_MS + retreatDuration - 120);
  setTimeout(() => {
    if (_isActiveSid(sid) && _levelEnding) finishLevel(true);
  }, MISSION_COMPLETE_BANNER_MS + retreatDuration + boostDuration + 80);
}

// End of a won level: a MISSION COMPLETE banner in the style of the START one
// (letters drop in, light sweep, speed streaks, zoom-out) with the number of
// good answers under it, and its own fanfare.
const MISSION_COMPLETE_BANNER_MS = 1900;
function showMissionCompleteBanner() {
  const host = $('tutorial-countdown')?.parentElement;
  if (!host) return;
  clearAnswerCelebration();
  const fr = getLang() === 'fr';
  const word = fr ? 'MISSION ACCOMPLIE' : 'MISSION COMPLETE';
  const letters = [...word]
    .map((ch, i) => `<span style="--i:${i}">${ch === ' ' ? '&nbsp;' : ch}</span>`).join('');
  const streaks = Array.from({ length: 8 }, (_, i) => `<i style="--s:${i}"></i>`).join('');
  // Boss level: only that the boss is down, not how many questions it took.
  const bossInfo = levelCfg?.isBossLevel ? BOSS_ALERT_INFO[levelCfg.num] : null;
  const bossName = bossInfo ? ((!fr && bossInfo.nameEn) || bossInfo.name) : '';
  // New players' practice: out of its own 6 questions (not the level's 10).
  const total = _guidedRun ? GUIDED_QUESTIONS : (levelCfg?.questionCount || 0);
  const sub = levelCfg?.isBossLevel
    ? (fr ? `BOSS ${bossName} VAINCU !` : `BOSS ${bossName} DEFEATED!`).replace('  ', ' ')
    : `${total ? `${G.correctAnswers}/${total}` : G.correctAnswers} ${fr ? 'BONNES RÉPONSES !' : 'GOOD ANSWERS!'}`;
  const banner = document.createElement('div');
  banner.className = 'level-start-banner streak-banner mission-complete-banner';
  banner.setAttribute('aria-hidden', 'true');
  banner.innerHTML = `
    <div class="lsb-streaks">${streaks}</div>
    <div class="lsb-stack">
      <div class="lsb-word lsb-word-long" style="--n:${word.length}">${letters}</div>
      <div class="lsb-sub">${sub}</div>
    </div>`;
  host.appendChild(banner);
  SFX.missionComplete?.(word.length);
  setTimeout(() => banner.remove(), MISSION_COMPLETE_BANNER_MS + 200);
}

// ── PUBLIC API ───────────────────────────────────────────────────────────────
// Speed lines — initialised per session, used in frame()
let _speedLines   = [];
const _skinImgCache = {};
let _lastFrameTs = 0;
let   _qboxH         = 180;  // cached question-box height — updated in resize()
let _perfTier = 2;
let _perfAvgMs = 16.7;
let _perfLastTs = 0;
let _perfSamples = 0;
let _frameStep = 1;
let _questionFocusBlend = 0;
let _drawBackgroundEveryOtherFrame = false;

function resetAdaptivePerformance() {
  _perfTier = isTouchMobile() ? 1 : 2;
  _perfAvgMs = 16.7;
  _perfLastTs = 0;
  _perfSamples = 0;
  _frameStep = 1;
  _questionFocusBlend = 0;
  _drawBackgroundEveryOtherFrame = false;
}

// Enemy numbers are the same on phone, tablet and computer: more planes, which
// arrive more often and more of them at once. Training / beginner practice
// keep their own calm pace. A slow phone is helped by cheaper drawing
// (tuneAdaptivePerformance), never by removing enemies or shots.
const SPAWN_INTERVAL_MULT = 0.7;   // 30% shorter wait between spawns

function extraEnemies() {
  return !isTutorialActive() && !guidedOff();
}

// More firepower, more enemies: a shot type that fires 3 missiles or more at
// once brings more planes on screen, growing with the missiles: 3 missiles
// (Triple tir) +1 plane at once and 20 % shorter waits between planes, 5
// (Tir en V, Assaut total) +2 and 40 %, 7 +3 and 60 % (at most): planes
// die faster with more missiles, so they also come in faster. Not in the
// tutorial / beginner run, nor on boss levels (the boss and its companions
// keep their own count).
const FIREPOWER_MAX_EXTRA = 3;
const FIREPOWER_SPAWN_STEP = 0.2;

function firepowerExtraEnemies() {
  if (!extraEnemies() || levelCfg?.isBossLevel) return 0;
  const shots = activeShootingPlan()?.missiles?.length || 1;
  return shots >= 3 ? Math.min(FIREPOWER_MAX_EXTRA, Math.round((shots - 1) / 2)) : 0;
}

function adaptiveSpawnRate() {
  return Math.round(baseSpawnRate * ENEMY_SPAWN_INTERVAL_SCALE * (_free ? FREE_SPAWN_MULT : 1)
    * (extraEnemies() ? SPAWN_INTERVAL_MULT : 1)
    * (1 - FIREPOWER_SPAWN_STEP * firepowerExtraEnemies()));
}

function adaptiveMaxEnemies() {
  if (baseMaxEnemies <= 0) return baseMaxEnemies;
  // Free flight: the planes never follow the player, so more of them.
  return (_free ? Math.round(baseMaxEnemies * FREE_ENEMY_MULT) : baseMaxEnemies) + firepowerExtraEnemies();
}

function tuneAdaptivePerformance(ts = 0) {
  if (!ts) return;
  if (!_perfLastTs) {
    _perfLastTs = ts;
    return;
  }
  const dt = Math.min(80, Math.max(8, ts - _perfLastTs));
  _perfLastTs = ts;
  _perfAvgMs = (_perfAvgMs * 0.92) + (dt * 0.08);
  if (++_perfSamples < 45) return;
  _perfSamples = 0;

  const lagMs = isTouchMobile() ? 19.5 : 31;
  const smoothMs = isTouchMobile() ? 16.9 : 19;
  if (_perfAvgMs > lagMs && _perfTier > 0) _perfTier--;
  else if (_perfAvgMs < smoothMs && _perfTier < 2) _perfTier++;
  _drawBackgroundEveryOtherFrame = isTouchMobile() && _perfTier === 0;
}

function initSpeedLines(cw, ch) {
  const count = 28;
  _speedLines = Array.from({ length: count }, () => ({
    x:      Math.random() * cw,
    y:      Math.random() * ch,
    len:    30 + Math.random() * 80,
    speed:  8  + Math.random() * 10,
    alpha:  0.08 + Math.random() * 0.14,
    width:  0.5 + Math.random() * 1.0,
  }));
}

function drawSpeedLines(ctx, cw, ch) {
  if (!_speedLines.length) return;
  if (_free) {
    // Free flight: the streaks run backward along the plane's heading.
    const d = dirOf(freeHeading());
    ctx.save();
    ctx.strokeStyle = '#ffffff';
    ctx.lineCap = 'round';
    ctx.lineWidth = 0.8;
    ctx.globalAlpha = 0.08;
    ctx.beginPath();
    for (const l of _speedLines) {
      l.x -= d.x * l.speed;
      l.y -= d.y * l.speed;
      if (l.x < -l.len) l.x += cw + l.len * 2; else if (l.x > cw + l.len) l.x -= cw + l.len * 2;
      if (l.y < -l.len) l.y += ch + l.len * 2; else if (l.y > ch + l.len) l.y -= ch + l.len * 2;
      ctx.moveTo(l.x, l.y);
      ctx.lineTo(l.x + d.x * l.len, l.y + d.y * l.len);
    }
    ctx.stroke();
    ctx.restore();
    return;
  }
  ctx.save();
  ctx.strokeStyle = '#ffffff';
  ctx.lineCap     = 'round';
  ctx.lineWidth   = 0.8;
  ctx.globalAlpha = 0.08;
  ctx.beginPath();
  for (const l of _speedLines) {
    l.y += l.speed;
    if (l.y > ch + l.len) { l.y = -l.len; l.x = Math.random() * cw; }
    ctx.moveTo(l.x, l.y);
    ctx.lineTo(l.x, l.y + l.len);
  }
  ctx.stroke();
  ctx.restore();
}

export function initGame(levelNum, onComplete) {
  _sessionId++;
  stopDuel();
  showDuelAllies(false);
  _duel = !!G.duelSession && !G.practiceMode;
  const airdropSelected = !_duel && rollAirdropForLevel({ practice: G.practiceMode, tutorial: !!G.tutorialMode && !G.practiceMode });
  _activeSessionId = _sessionId;
  _gamePausedFromQuit = false;
  G.pausedGameResume = null;
  G.question = null;
  resetExerciseSequence();   // "Dans l'ordre": each game starts at × 1
  _transitioning = false;
  _correctionWaiting = false;
  _correctionSnapshot = null;
  clearTimeout(_revealTimer);
  _revealTimer = null;
  stopShootingWindow();
  clearSmoothResumeState();
  _cutsceneActive = false;
  _bossDialogueActive = false;
  _bossDialogueSpeechStartedAt = 0;
  _bossDialogueExit = null;
  _bossDialogueEntrance = null;
  _bossDialogueSpeakerIsPlayer = false;
  _bossDialogueDim = 0;
  _bossPlayerAnchor = null;
  _finishPlaneAnim = null;
  _levelEnding = false;
  _bossDefeated = false;
  clearQuestionUI();
  const qbox = document.getElementById('question-box');
  if (qbox) qbox.style.visibility = '';
  $('game-hud').style.visibility      = '';
  $('timer-bar-wrap').style.visibility = '';
  $('timer-bar-wrap').classList.remove('timer-finished');
  document.getElementById('boss-health-wrap')?.classList.add('hidden');
  _invincible    = 0;
  _answerImmuneUntil = 0;
  _turboUntil = 0;
  _turboReadyAt = 0;
  _boostLeft = 0;
  _boostK = 0;
  _skillPausedAt = 0;
  _lastTurboHudSecond = -1;
  _nextRegenAt = performance.now() + PC21_REGEN_INTERVAL_MS;
  _bankTilt      = 0;
  _stealthActive = false;
  _stealthAnswers = 0;
  _nukeAnim    = 0;
  _nukeMissileAnim = 0;
  _nukeApplied = false;
  _nukeSweepUntil = 0;
  _nukeReadyAt = 0;
  _nukedBosses = new Set();
  updateNukeButton();
  clearAnswerCelebration();
  _godMode     = false;
  // Practice never runs the placement tutorial (it stays pending for levels).
  // Training rounds only for a placement asked on purpose (equation settings
  // "see my level"); an old tutorialMode flag (e.g. from a cloud save) alone
  // no longer turns real levels into training.
  _tutorialActive = !!G.tutorialMode && !G.practiceMode && !G.endlessMode && G.onboardingStartMode === 'placement';
  _nukeReadyAt = hasNukePlanEquipped() && !_tutorialActive ? performance.now() + NUKE_COOLDOWN_MS : 0;
  updateNukeButton();
  const savedTutorial = _tutorialActive ? getStoredTutorialProgress() : null;
  _tutorialRound = savedTutorial?.round || 1;
  // New-player practice run (main.js startPracticeFromOnboarding): 6
  // questions, 1-3 free (no timer, infinite lives), 4-6 timed with 3 lives.
  _guidedRun = !!G.practiceMode && !!G.onboardingPracticeRun;
  _guidedReal = false;
  startHandHelp();   // first 3 games: "use your right thumb to aim" bubbles
  G.coopWinXp = false;   // a new game: nothing won with a teammate yet
  G.onboardingPracticeRun = false;
  _guidedLives = GUIDED_LIVES;
  clearControlHints();
  _introFlyDone = false;
  _aimLessonShots = 0;
  _guidedBreakDone = false;
  _guidedBreakUntil = 0;
  _tutorialStats = _tutorialActive ? (savedTutorial?.stats || emptyTutorialStats()) : null;
  document.getElementById('tutorial-analysis')?.classList.add('hidden');
  document.getElementById('tutorial-countdown')?.classList.add('hidden');
  document.getElementById('tutorial-feedback')?.classList.add('hidden');
  document.getElementById('boss-dialogue')?.classList.add('hidden');
  document.getElementById('boss-dialogue')?.classList.remove('player-speaking');
  document.getElementById('tutorial-captain-guide')?.classList.add('hidden');
  document.getElementById('tutorial-round-summary')?.classList.add('hidden');
  document.getElementById('tutorial-hud')?.classList.add('hidden');   // training banner removed
  _gameCT.clear();
  const godBadge = document.getElementById('hud-godmode');
  if (godBadge) godBadge.classList.add('hidden');
  shakeFrames = 0;
  _bossDeaths = [];
  _bigShakeUntil = 0;
  tick        = 0;
  _shipFrame  = 0;
  _shipAnimLastTs = 0;
  _turnRightFrame = 0;
  _turnLeftFrame = 0;
  _speedLines = [];
  trackMission('games_played', 1);
  if (G.coopSession) trackMission('coop_games', 1);
  if (_duel) trackMission('duel_games', 1);
  if (G.practiceMode) trackMission('practice_games', 1);
  const snap = G.continueState;
  G.continueState = null;
  resetLevel();
  // End-of-game report: a new game starts a new count (a continued one keeps it).
  if (!snap) startSessionReport();
  resetCombo({ keepBanked: !!snap });   // EXP combo (systems/xp-combo.js)
  resetShotCoins({ keep: !!snap });     // shot coins (systems/shot-coins.js)
  _leakDrops = [];                      // fuel leak droplets
  resetComboFx();
  resetShotMeter();
  resetWingmen();
  // Fuel (game/fuel.js): a full tank; none in practice, the tutorial or the
  // beginner run; much gentler for the youngest players.
  _fuelCrash = null;
  _fuelTipsShown = false;
  const fuelUp = _duel ? {} : planeUpgrades(G.activeAircraft);   // DUEL: base stats
  resetFuel(G.activeAircraft, {
    on: fuelModeOn(), gentle: gentleFx(),
    canChance: FUEL_CAN_CHANCE_MULT[fuelUp.fuelCan] || 1,   // hangar PLUS DE BIDONS
    tankMult: TANK_SIZE_MULT[fuelUp.tankBig] || 1,          // RÉSERVOIR AGRANDI
    leakChance: _duel ? 0 : LEAK_CHANCE[fuelUp.tankStrong] ?? 0.25,     // RÉSERVOIR RENFORCÉ
  });
  // Tanker (game/tanker.js): 35 % of the normal levels, never on a boss
  // level; in online co-op only the host rolls it (the guest follows).
  resetTankerState();
  if (fuelOn() && !levelCfg?.isBossLevel && !_duel && !tankerIsGuest()) rollTanker();
  resetFuelGauge();
  setFuelGauge(fuelOn() ? fuelShare() : null);
  resetNukeReward({ keep: !!snap });   // nuke rewards (systems/nuke-reward.js)
  _shotCoinsShown = liveShotCoins();
  updateShotMeter();
  _timedXpElapsedMs = 0;
  G.airdropSessionCoins = 0;
  G.airdropSessionXP = 0;
  updateGameCurrencyHUD();   // show 0 now, not last game's total during the countdown
  G.airdropXrayUntil = 0;
  G.airdropNukePending = false;
  G.airdropSupportPending = false;
  G.airdropShieldUntil = 0;
  G.airdropWeapon = null;
  _airSupport = null;
  _coop = null;
  G.airdropXrayShotReset = false;
  _gadgetPausedAt = 0;
  G.currentLevel = levelNum;
  if (savedTutorial) {
    G.currentLevel = savedTutorial.currentLevel || levelNum;
    G.questionsAnswered = Math.max(0, savedTutorial.questionsAnswered || 0);
    G.correctAnswers = Math.max(0, savedTutorial.correctAnswers || 0);
  }
  // Reset SR-71 run tracker when starting level 1 (non-practice)
  if (levelNum === 1 && !G.practiceMode) {
    G.sr71WrongAnswers = 0;
    G.sr71MissileHits  = 0;
    G.sr71CleanLevels  = [];
    save('sr71WrongAnswers', 0);
    save('sr71MissileHits',  0);
    save('sr71CleanLevels',  []);
  }
  levelCfg       = applyOnboardingLevelLength(applyAgeModifiers(getLevel(levelNum), G.playerAge));
  // Practice: the weather picked in the practice drawer replaces the level's.
  if (G.practiceMode && WEATHER_TYPES[G.practiceWeather]) {
    levelCfg = { ...levelCfg, weather: WEATHER_TYPES[G.practiceWeather] };
  }
  // New-player practice: plain normal weather (no rain / storm / fog / snow).
  if (_guidedRun) levelCfg = { ...levelCfg, weather: WEATHER_TYPES.CLOUDY };
  // Lobby ERREURS button (screens/mistakes-lobby.js): a practice game whose
  // questions are the player's old mistakes, one each, then the end.
  // (A continued game keeps its questions.)
  if (!(snap && G.mistakesReviewRun && _mistakesQueue.length)) {
    _mistakesQueue = G.practiceMode && G.mistakesReview ? mistakesToReplay(MISTAKES_RUN_MAX) : [];
  }
  _mistakesRun = _mistakesQueue.length > 0;
  G.mistakesReview = false;
  G.mistakesReviewRun = _mistakesRun;
  if (_mistakesRun) levelCfg = { ...levelCfg, questionCount: _mistakesQueue.length };
  // New players' first runs (practice run after the questionnaire, placement
  // tutorial): the same enemy planes as level 1 (number, arrival, speed, fire).
  const enemyLevelNum = (_guidedRun || _tutorialActive) ? 1 : levelNum;
  if (enemyLevelNum !== levelNum) {
    const lvl1 = applyAgeModifiers(getLevel(1), G.playerAge);
    levelCfg = { ...levelCfg, spawnRate: lvl1.spawnRate, maxEnemies: lvl1.maxEnemies,
      enemySpeedMult: lvl1.enemySpeedMult, enemyFireRateMult: lvl1.enemyFireRateMult };
  }
  // DUEL: no end to the questions, no boss, normal weather, no enemy plane.
  if (_duel) {
    levelCfg = { ...levelCfg, questionCount: 1e9, isBossLevel: false, weather: WEATHER_TYPES.CLOUDY, maxEnemies: 0, bossCompanionMax: 0 };
    G.lives = DUEL.lives;
  }
  _maxLives = G.lives;
  _lastHudLives = null;
  if (snap) {
    G.lives             = snap.lives;
    G.correctAnswers    = snap.correctAnswers;
    G.questionsAnswered = snap.questionsAnswered;
    G.streak            = snap.streak;
  }
  _onComplete    = onComplete;
  G.currentWeather = levelCfg.weather || null;

  canvas = $('game-canvas');
  // Background always fully repaints the canvas every frame (drawBackground
  // tiles it edge-to-edge) — alpha:false skips the compositor's alpha-blend
  // pass against the page behind it, which matters on weaker mobile GPUs.
  ctx    = canvas.getContext('2d', { alpha: false });
  ctx.setTransform(1,0,0,1,0,0);
  ctx.globalAlpha = 1;

  const ro = new ResizeObserver(() => {
    if (_resizeTimer) return;
    _resizeTimer = setTimeout(() => { _resizeTimer = null; resize(); }, 200);
  });
  ro.observe(canvas);

  const copy = tutorialCopy();
  $('hud-level').textContent = isTutorialActive() ? copy.hudLevel
    : G.practiceMode ? t('practice_label')
    : levelCfg.isBossLevel ? `${t('bossLevel')}${levelNum}` : `${t('level')} ${levelNum}`;
  if (isTutorialActive()) {
    G.lives = 99;
    _maxLives = 1;
    $('hud-lives').innerHTML = `<span class="tutorial-safe-life">${copy.training}</span>`;
  } else if (G.practiceMode && !G.practiceHearts) {
    $('hud-lives').innerHTML = '<span style="opacity:0.3">∞</span>';
  } else {
    updateLivesHUD();
    _maxLives = G.lives;
    updateLivesHUD();
  }
  updateStreakHUD();

  resetAdaptivePerformance();
  baseSpawnRate = levelCfg.spawnRate;
  baseMaxEnemies = schoolYearEnemyCap(getLevel(enemyLevelNum).maxEnemies, levelCfg.maxEnemies);
  spawnRate = baseSpawnRate;
  maxEnemies = baseMaxEnemies;
  spawnTimer = isTouchMobile() ? 22 : 60;
  // ENDLESS MODE (screens/endless.js, data/endless.js): questions without
  // end from the player's own exercises, the plane's hearts, a wave every
  // 10 correct answers (more and faster enemies, a little less time).
  _endless = G.endlessMode ? {
    wave: 1, errors: 0, best: 0,
    base: { spawnRate: baseSpawnRate, maxEnemies: baseMaxEnemies, speed: levelCfg.enemySpeedMult ?? 1 },
  } : null;
  G.endlessMode = false;
  G.endlessResult = null;
  // Shop missile powers (game/missile-powers.js): what they need from the game.
  // Off in Endless and with a plane whose own gun replaces the missile.
  initMissilePowers({
    enemies: () => G.enemies,
    planeSize: getPlayerSize,
    streak: () => G.streak || 0,
    powersOff: () => !!_endless || _duel || !!planeAbility()?.weapon,
    sound: kind => ({ fire: SFX.powerFire, ice: SFX.powerIce, ray: SFX.powerRay, nuke: SFX.powerNuke })[kind]?.call(SFX),
    // A power's hit on a plane or a boss (normal rewards when it goes down).
    damage: (e, d, fx) => {
      const dead = hitEnemy(e, d);
      if (e.type === 'boss') updateBossHealthBar(e);
      if (dead) { SFX.explode(); aimLessonTargetDown(e); ctlTargetDown(e); destroyEnemyByPlayer(e, fx); }
      else spawnHitSpark(G.particles, e.x, e.y);
    },
    explode: (x, y, type, count) => { spawnMissileExplosion(G.particles, x, y, type, count); shakeFrames = Math.max(shakeFrames, 14); },
    // Enemy shots inside the nuke's zones disappear.
    clearEnemyShots: (x, y, r) => { G.enemyMissiles = G.enemyMissiles.filter(m => Math.hypot(m.x - x, m.y - y) > r); },
    onCharge: () => updatePowerCharge(),
    bonusCoins: (x, y, n) => {
      for (let i = 0; i < n; i++) {
        const before = _mapCoins.length;
        const cx = x + (i - (n - 1) / 2) * 34;
        spawnMapCoin(canvas.width, y, cx, 1);
        if (_free && _mapCoins.length > before) Object.assign(_mapCoins[_mapCoins.length - 1], { x: cx, y });
      }
    },
    destroy: (e, fx) => {
      SFX.explode();
      aimLessonTargetDown(e);
      ctlTargetDown(e);
      destroyEnemyByPlayer(e, fx);
    },
  });
  showPowerHud();
  if (_endless) {
    levelCfg = { ...levelCfg, questionCount: 1e9, isBossLevel: false };
    G.lives = endlessHearts(G.activeAircraft);
    _maxLives = G.lives;
    updateLivesHUD();
    applyEndlessWave();
    // The tanker comes about every 2 waves (first one ~40 s in).
    if (fuelOn()) { resetTankerState(); scheduleTanker(40000); }
    $('hud-level').textContent = getLang() === 'fr' ? 'MODE INFINI' : 'ENDLESS';
    showEndlessHud({ correct: 0, errors: 0, wave: 1, gentle: gentleFx() });
  } else hideEndlessHud();
  if (_duel) {
    baseMaxEnemies = 0; maxEnemies = 0;
    G.lives = DUEL.lives;
    _maxLives = DUEL.lives;
    updateLivesHUD();
    $('hud-level').textContent = `DUEL · ${getLang() === 'fr' ? 'NIV.' : 'LV'} ${levelNum}`;
  }

  loadControlSensitivity();
  _free = _freeWanted || _duel;   // co-op too (each player's LIBRE / DROIT choice); DUEL: always free flight
  _freeCam = { x: 0, y: 0 };
  resetFree(_free);
  setBackgroundFree(_free);
  setCloudsFree(_free);
  _freeBase = 1; _freeQ = 0; _freeTipShown = false;
  resetTrails();
  _freeAirA = Math.random() * Math.PI * 2;
  document.getElementById('s-game')?.classList.toggle('free-flight', _free && isTouchMobile());
  _aimAngle = _aimTarget = 0;
  _aimCursor = null;
  _aimPadTouch = null;
  attachInputListeners();
  const turboButton = document.getElementById('btn-aircraft-turbo');
  if (turboButton) {
    _turboButtonHandler = event => { event.preventDefault(); activateAircraftTurbo(); };
    turboButton.addEventListener('pointerdown', _turboButtonHandler);
    updateAircraftTurboButton(performance.now(), true);
  }

  const quitBtn = $('btn-quit-game');
  const nukeBtn = $('btn-nuke-strike');
  if (nukeBtn) nukeBtn.onclick = triggerNukeStrike;
  quitBtn.onclick = () => {
    _gamePausedFromQuit = true;
    stopShootingWindow();
    clearInterval(G.timerInterval);
    G.timerInterval = null;
    if (_resizeTimer) {
      clearTimeout(_resizeTimer);
      _resizeTimer = null;
    }
    if (_skipHandler) {
      document.removeEventListener('pointerdown', _skipHandler, true);
      _skipHandler = null;
    }
    _stopGameLoop();
    _countdownPlaneAnim = null;
    _planeWaitingOffscreen = false;
    pointerTarget = null;
    _jsOrigin = _jsCurrent = null;
    _touchId  = null;
    _jsVelX = _jsVelY = 0;
    velX = 0; velY = 0;
    Object.keys(keys).forEach(k => keys[k] = false);
    G.pausedGameResume = () => {
      if (!_isActiveSid(sid)) return;
      _gamePausedFromQuit = false;
      showScreen('s-game');
      SFX.stopSFX();
      SFX.playMusic(_bossDialogueActive ? 'dialogue' : levelMusicKey());
      SFX.weatherStart(levelCfg.weather?.id);
      SFX.engineStart(G.activeAircraft);
      _lastFrameTs = 0;
      if (!G.answerLocked) startTimer(false);
      _startGameLoop(sid);
    };
    window._gameResume = G.pausedGameResume;
    SFX.stopSFX();
    SFX.stopMusic();
    SFX.weatherStop();
    SFX.engineStop();
    SFX.airdropPlaneStop();
    $('gameover-title').textContent = getLang() === 'fr' ? 'PARTIE ARRÊTÉE' : 'GAME STOPPED';
    $('gameover-score').textContent = getLang() === 'fr'
      ? "Choisis continuer, recommencer ou retourner à l'accueil."
      : 'Choose continue, restart, or go back to the lobby.';
    // Paused, not finished: no end-of-game report here.
    $('gameover-report')?.replaceChildren();
    const continueBtn = $('btn-continue-game');
    if (continueBtn) {
      continueBtn.classList.remove('hidden');
      continueBtn.textContent = getLang() === 'fr' ? 'CONTINUER' : 'CONTINUE';
      continueBtn.onclick = () => G.pausedGameResume?.();
    }
    $('btn-retry').textContent = getLang() === 'fr' ? 'RECOMMENCER' : 'RETRY';
    $('btn-go-map').textContent = getLang() === 'fr' ? 'ACCUEIL' : 'LOBBY';
    showScreen('s-gameover');
  };



  const sid = _sessionId;
  // Every game load (levels, practice, training, retry, MULTI): the yellow
  // T-6 loading screen covers the level while it loads.
  _yellowLoader?.remove();
  _yellowLoader = showYellowLoader();
  _levelLoading = true;
  const loader = _yellowLoader;

  function tryStart() {
    if (!_isActiveSid(sid)) { loader?.remove(); return; }
    const cw = canvas.clientWidth, ch = canvas.clientHeight;
    if (!cw || !ch) { requestAnimationFrame(tryStart); return; }
    _setCanvasSize(cw, ch);
    setSpriteCanvasWidth(canvas.width, canvas.height);
    ctx.setTransform(1, 0, 0, 1, 0, 0);

    // Animate loading screen while sprites download
    let _loadRaf = requestAnimationFrame(function loadTick() {
      if (!_isActiveSid(sid)) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      drawLoadingScreen();
      _loadRaf = requestAnimationFrame(loadTick);
    });

    // Planes, map and sounds are all downloaded before anything starts: the
    // loading screen is silent and nothing moves underneath. The music is not
    // waited for (the game music is a 4 MB WAV): its player plays it while it
    // arrives, often already downloaded in the background (main.js
    // warmUpAssets, warmUpGame).
    Promise.all([
      withTimeout(preloadBiome(levelCfg.biome, {
        aircraftId: G.activeAircraft,
        levelNum: levelCfg.num,
        enemyTypes: [
          ...RANDOM_ENEMY_TYPES,
          ...(levelCfg.isBossLevel ? ['boss'] : []),
        ],
      }), 30000).catch(() => {}).then(() => ensureMapLoaded(levelCfg.biome, levelCfg.num)),
      withTimeout(SFX.preloadGame(), 30000).catch(() => {}),
      // The level's 2.5D map (game/map25d.js), free flight and straight mode.
      withTimeout(loadMap25d(levelCfg.biome, levelCfg.num, canvas.width, canvas.height, isTouchMobile()), 30000).catch(() => {}),
    ]).then(() => {
      cancelAnimationFrame(_loadRaf);
      if (!_isActiveSid(sid)) { loader?.remove(); return; }
      initBackground(levelCfg.biome, levelCfg.num);
      initClouds(levelCfg.biome, canvas.width, canvas.height, levelCfg.weather?.id);
      initWeatherFx(levelCfg.weather, canvas.width, canvas.height);
      initAirdrop(airdropSelected, canvas.width, canvas.height);
      setupMystery();
      setupC17(!!levelCfg?.isBossLevel || _duel);
      setupAn225(!!levelCfg?.isBossLevel || _duel);
      if (airdropSelected) preloadSprite('ship-b2').catch(() => {});
      _qboxH = $('question-box').offsetHeight || 180;
      placePlayer();
      _planeWaitingOffscreen = true;   // flies in with the countdown
      startCoop();   // MULTI teammate (bot or real player), if any
      if (_duel) startDuelGame();   // DUEL: the other plane, the arena
      // The canvas has its final dimensions here. Creating map coins earlier
      // can place them outside the visible playfield on a fresh game launch.
      resetMapCoins();

      // Boss level: spawn one static boss centred near top, infinite questions
      if (levelCfg.isBossLevel) {
        maxEnemies = 0; // prevent re-spawning via timer
        const boss = spawnEnemy(canvas.width, 'boss');
        // Hidden until START and the BOSS ALERT have played; it then makes
        // its entrance with the intro dialogue (startA330BossIntro).
        boss.holdEntry = true;
        const milestone = levelNum / 10;
        boss.hp       = 4 + milestone * 4;   // 8, 12, 16, 20, 24 for lv10-50
        boss.currentHp = boss.hp;
        boss.maxHp     = boss.hp;
        boss.x         = canvas.width / 2;
        boss.y         = canvas.height * 0.18;
        boss.speed        = 0;
        if (levelNum === 10) {
          boss.a330Boss = true;
          boss.spriteKey = 'boss-a330';
          boss.spriteFilter = '';
          boss.size = 66;
          boss.antiMissileCycle = 0;
          boss.antiMissileActive = true;
          boss.antiMissileRadius = Math.min(canvas.width * 0.30, 150);
          boss.a330SalvoCooldown = 300;
          boss.combatActive = false;
          boss.entryActive = true;
          boss.entryProgress = 0;
          boss.spawnAlpha = 0;
          boss.entryTargetY = bossRestY(boss);
          boss.entryStartY = -Math.max(180, getEnemyDrawSize(boss) * 0.7);
          boss.y = boss.entryStartY;
        } else if (levelNum === 20) {
          boss.b52Boss = true;
          boss.spriteKey = 'boss-b52';
          boss.spriteFilter = '';
          boss.size = 70;
          boss.antiMissileActive = false;
          boss.b52LaserCycle = 0;
          boss.b52LaserCooldown = 18;
          boss.b52TurretFrame = 0;
          boss.b52ReturnFrame = 0;
          boss.b52TurretDirection = 'right';
          boss.b52TurretAim = 0;
          boss.animFrame = 0;
          boss.animFrames = 24;
          boss.animRate = 0;
          boss.interpolateFrames = false;
          boss.combatActive = false;
          boss.entryActive = true;
          boss.entryProgress = 0;
          boss.spawnAlpha = 0;
          boss.entryTargetY = bossRestY(boss);
          boss.entryStartY = -Math.max(180, getEnemyDrawSize(boss) * 0.7);
          boss.y = boss.entryStartY;
        } else if (levelNum === 30) {
          boss.kawasakiBoss = true;
          boss.spriteKey = 'boss-kawasaki-c2';
          boss.spriteFilter = '';
          boss.size = 70;
          boss.antiMissileActive = false;
          boss.b52LaserCycle = 0;
          boss.b52LaserCooldown = 18;
          boss.b52TurretAim = 0;
          boss.animFrame = 0;
          boss.animFrames = 24;
          boss.animRate = 0;
          boss.interpolateFrames = false;
          boss.combatActive = false;
          boss.entryActive = true;
          boss.entryProgress = 0;
          boss.spawnAlpha = 0;
          boss.entryTargetY = bossRestY(boss);
          boss.entryStartY = -Math.max(180, getEnemyDrawSize(boss) * 0.7);
          boss.y = boss.entryStartY;
        } else if (levelNum === 40) {
          boss.c5Boss = true;
          boss.spriteKey = 'boss-c5-galaxy';
          boss.spriteFilter = '';
          boss.size = 74;
          boss.antiMissileActive = false;
          boss.b52LaserCycle = 0;
          boss.b52LaserCooldown = 18;
          boss.b52TurretAim = 0;
          boss.animFrame = 0;
          boss.animFrames = 1;
          boss.animRate = 0;
          boss.interpolateFrames = false;
          boss.combatActive = false;
          boss.entryActive = true;
          boss.entryProgress = 0;
          boss.spawnAlpha = 0;
          boss.entryTargetY = bossRestY(boss);
          boss.entryStartY = -Math.max(180, getEnemyDrawSize(boss) * 0.7);
          boss.y = boss.entryStartY;
        } else if (levelNum === 50) {
          boss.spaceShuttleBoss = true;
          boss.spriteKey = 'boss-space-shuttle';
          boss.spriteFilter = '';
          boss.size = 78;
          boss.antiMissileActive = false;
          boss.b52LaserCycle = 0;
          boss.b52LaserCooldown = 18;
          boss.b52TurretAim = 0;
          boss.animFrame = 0;
          boss.animFrames = 10;
          boss.animRate = 0;
          boss.interpolateFrames = false;
          boss.combatActive = false;
          boss.entryActive = true;
          boss.entryProgress = 0;
          boss.spawnAlpha = 0;
          boss.entryTargetY = bossRestY(boss);
          boss.entryStartY = -Math.max(180, getEnemyDrawSize(boss) * 0.7);
          boss.y = boss.entryStartY;
        }
        boss.bossPhase      = 'pause';
        boss.bossPauseTimer = 150;
        boss.bossBurstMax   = 2 + milestone;
        boss.bossBurstFired = 0;
        boss.bossBurstTimer = 0;

        // Per-milestone theme: attack cadence only — sprites keep their
        // normal livery (spriteFilter stays '' as set above) rather than
        // being recolored per milestone.
        const BOSS_THEMES = [
          null,
          { color: '#94a3b8', pauseF: 320, burstI: 32, missileSpd: 2.5, missileColor: '#94a3b8' }, // lv10
          { color: '#d97706', pauseF: 310, burstI: 31, missileSpd: 2.6, missileColor: '#f59e0b' }, // lv20
          { color: '#e2e8f0', pauseF: 295, burstI: 30, missileSpd: 2.7, missileColor: '#e2e8f0' }, // lv30
          { color: '#a855f7', pauseF: 280, burstI: 30, missileSpd: 2.8, missileColor: '#c084fc' }, // lv40
          { color: '#fbbf24', pauseF: 260, burstI: 28, missileSpd: 3.0, missileColor: '#fbbf24' }, // lv50
        ];
        const theme = BOSS_THEMES[milestone] ?? BOSS_THEMES[1];
        boss.color         = theme.color;
        boss._pauseFrames  = theme.pauseF;
        boss._burstInterval = theme.burstI;
        boss._missileSpd   = theme.missileSpd;
        boss._missileColor = theme.missileColor;

        // Per-milestone movement profile
        // Higher milestones = faster, wider range, more player tracking
        const BOSS_MOVES = [
          null,
          { speed: 0.0005, interval: 420, xRange: 0.60, yMinF: 0.08, yMaxF: 0.25, trackX: 0.00 }, // lv10
          { speed: 0.0007, interval: 390, xRange: 0.68, yMinF: 0.07, yMaxF: 0.28, trackX: 0.12 }, // lv20
          { speed: 0.0009, interval: 360, xRange: 0.75, yMinF: 0.06, yMaxF: 0.30, trackX: 0.22 }, // lv30
          { speed: 0.0011, interval: 330, xRange: 0.82, yMinF: 0.05, yMaxF: 0.32, trackX: 0.33 }, // lv40
          { speed: 0.0013, interval: 300, xRange: 0.86, yMinF: 0.05, yMaxF: 0.34, trackX: 0.42 }, // lv50
        ];
        const bm           = BOSS_MOVES[milestone] ?? BOSS_MOVES[1];
        boss._moveSpeed    = bm.speed;
        boss._moveInterval = bm.interval;
        boss._xRange       = bm.xRange;
        boss._yMinF        = bm.yMinF;
        boss._yMaxF        = bm.yMaxF;
        boss._trackX       = bm.trackX;
        boss._targetX      = boss.x;
        boss._targetY      = boss.y;
        boss._moveTimer    = bm.interval;
        boss._vx           = 0;
        boss._vy           = 0;

        G.enemies.push(boss);
        updateBossHealthBar(boss);
        // Companions spawn via normal timer — set maxEnemies to companion count
        baseMaxEnemies = schoolYearEnemyCap(levelCfg.bossCompanionMax);
        maxEnemies = baseMaxEnemies;
      }

      // The map is drawn once now (its scaled copy is built here), so the
      // game never starts on a blank or half-drawn background.
      drawCountdownSafeFrame();
      updateTutorialHUD();
      const startLevelFlowNow = () => {
        _cutsceneActive = true;
        drawCountdownSafeFrame();
        _lastFrameTs = 0;
        showStartCountdown(() => {
          if (!_duel && [10, 20, 30, 40, 50].includes(levelNum)) startA330BossIntro(nextQuestion);
          else nextQuestion();
        });
      };
      const startLevelFlow = startLevelFlowNow;
      const afterLoading = () => {
      if (!_duel && (shouldForceIntroBriefingBeforeFirstRound() || shouldShowIntroBriefing(levelNum))) {
        _cutsceneActive = true;
        _stopGameLoop();
        drawCountdownSafeFrame();
        showIntroBriefing(() => {
          if (typeof window._showDailyRewardAfterIntro === 'function') {
            window._showDailyRewardAfterIntro(startLevelFlow);
          } else {
            startLevelFlow();
          }
        });
      } else startLevelFlow();
      };
      // Yellow loading screen: what comes next (briefing or countdown) starts
      // once it has gone; nothing moves underneath meanwhile.
      // The level's music starts once loading is over (from the beginning,
      // for a new or replayed level).
      const startMusic = () => SFX.playMusic(!_duel && [10, 20, 30, 40, 50].includes(levelNum) ? 'dialogue' : 'game', { restart: true });
      const startPlay = () => {
        _levelLoading = false;
        startMusic();
        SFX.weatherStart(levelCfg.weather?.id);
        _startGameLoop(sid);
        afterLoading();
      };
      if (!loader) { startPlay(); return; }
      _cutsceneActive = true;
      loader.hide().then(() => {
        if (_yellowLoader === loader) _yellowLoader = null;
        if (!_isActiveSid(sid)) return;
        startPlay();
      });
    });
  }
  requestAnimationFrame(tryStart);

  // Pause loop when tab is hidden, resume when visible again
  const _onVisibility = () => {
    if (document.hidden) {
      _stopGameLoop();
    } else if (!_cutsceneActive && _canRunSid(sid)) {
      _lastFrameTs = 0;
      if (!G.animFrame) _startGameLoop(sid);
    }
  };
  document.addEventListener('visibilitychange', _onVisibility);

  return () => {
    _yellowLoader?.remove(); _yellowLoader = null;
    _levelLoading = false;
    _sessionId++;
    SFX.weatherStop();
    SFX.engineStop();
    SFX.airdropPlaneStop();
    stopCoop();
    stopDuel();
    showDuelAllies(false);
    // Kept for RETRY: the teammate comes back (full hearts) in the new run.
    G.lastCoopSession = G.coopSession || null;
    G.coopSession = null;
    if (G.duelSession) G.lastDuelSession = G.duelSession;
    G.duelSession = null;
    _countdownPlaneAnim = null;
    _planeWaitingOffscreen = false;
    clearControlHints();
    if (_activeSessionId === sid) _activeSessionId = 0;
    _gamePausedFromQuit = false;
    G.pausedGameResume = null;
    clearInterval(G.timerInterval);
    clearTimeout(_revealTimer);
    _revealTimer = null;
    stopShootingWindow();
    _transitioning = false;
    _correctionWaiting = false;
    clearSmoothResumeState();
    G.question = null;
    if (_resizeTimer) {
      clearTimeout(_resizeTimer);
      _resizeTimer = null;
    }
    if (_skipHandler) {
      document.removeEventListener('pointerdown', _skipHandler, true);
      _skipHandler = null;
    }
    _stopGameLoop();
    document.removeEventListener('visibilitychange', _onVisibility);
    G.timerInterval = null;
    G.animFrame     = null;
    detachInputListeners();
    const turboButton = document.getElementById('btn-aircraft-turbo');
    if (turboButton && _turboButtonHandler) turboButton.removeEventListener('pointerdown', _turboButtonHandler);
    turboButton?.classList.add('hidden');
    _turboButtonHandler = null;
    pointerTarget = null;
    _jsOrigin = _jsCurrent = null;
    _touchId  = null;
    _jsVelX = _jsVelY = 0;
    velX = 0; velY = 0;
    Object.keys(keys).forEach(k => keys[k] = false);
    if (ctx) { ctx.setTransform(1,0,0,1,0,0); ctx.globalAlpha = 1; }
    clearQuestionUI();
    ro.disconnect();
  };
}
