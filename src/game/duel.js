// ── DUEL (lobby DUEL button, screens/multiplayer.js) ─────────────────────────
// Two planes face to face in free flight, inside a red dotted circle (the
// arena, much smaller than the free-flight map). No enemy planes: only the two
// pilots, the mystery boxes, the airdrop crates and the coins. Each pilot has 3 hearts; a right
// answer fires a missile at the other plane. The missile follows its target
// but turns slower than a plane: a hard turn always dodges it.
// Each pilot answers the questions of the level they chose, and the questions
// come at the same time: the next one only when both have answered.
// The duel is played in ROUNDS (best of 3): a pilot who loses their 3 hearts
// loses the round; the first to win 2 rounds wins the duel. Between two
// rounds: a short break, then everything starts again (hearts, places,
// boxes, allies). In the code, D.round is one question; D.set is one round.
// Everything is "the base of the base": no plane ability, no upgrade, no
// missile power, no extra heart, whatever plane was chosen (game.js).
// The opponent is a bot of the player's level, or a real player (the same
// Supabase Realtime room and code as before, online/coop-realtime.js).
// ALLIES: square buttons on the side of the screen call a C-17 (crates), an
// F-15 escort (2 missiles) or the An-225 (big bombs), each a few times per
// duel with its own reload time (see DUEL_ALLIES).
//
// Positions are in "plane sizes" in the world shared by the two games (the
// same on a phone and a computer), like the old co-op in free flight.
import { G } from '../state.js';
import { coopSend as wsSend, coopOn as wsOn } from '../online/coop-realtime.js';
import { load, save } from '../utils/storage.js';
import { getLang } from '../i18n.js';
import { drawFrame } from './sprites.js';
import { gentleFx, drawGlitterBurst } from './glitter.js';

// ── ALL THE SETTINGS ARE HERE ───────────────────────────────────────────────
export const DUEL = {
  lives: 3,               // hearts of each pilot
  arenaRadius: 11,        // the red circle (plane sizes from its centre)
  startGap: 4,            // the two planes start side by side, this far from the centre line
  startAhead: 3,          // ...and a little behind the centre (both fly north)
  missileSpeed: 3.8,      // plane sizes per second (a plane flies 2.2)
  missileTurn: 0.9,       // rad per second (a plane turns about 1.9: a hard turn dodges)
  lockCone: 0.7,          // rad: the plane more than this off the missile's nose = lock lost
  missileArmMs: 300,      // it first flies straight (toward where the other plane was)
  missileLifeMs: 5500,    // then it is out of fuel
  hitRadius: 0.42,        // plane sizes
  hitImmuneMs: 1500,      // after a hit, the plane blinks and cannot be hit
  roundGapMs: 900,        // pause between two questions (nobody fired)
  dodgeMs: 6000,          // after FEU!: at most this long to dodge (the next question comes once the missiles are gone)
  roundMaxMs: 45000,      // a round never waits longer (a message lost on the way)
  sendMs: 200,            // the plane's position goes to the other game 5 times a second
  winBonusCoins: 25,      // coins for the winner (on top of the coins picked up)
  roundsToWin: 2,         // rounds won to win the duel (best of 3)
  roundBreakMs: 3800,     // the break between two rounds (the banner)
  // Things to pick up in the red circle (fly into them):
  boxes: 7,               // mystery boxes on the map at the same time
  crates: 3,              // airdrop crates (parachute) at the same time
  boxRespawnMs: 3500,     // a new box this long after one is taken
  crateRespawnMs: 7000,   // a new crate this long after one is taken
  pickupReach: 0.62,      // plane sizes: how close the plane must fly
  crateShieldMs: 8000,    // airdrop protection bubble: this long
  // THE SHIELD (the user's rule): the other pilot answered first and you are
  // still answering: you get a shield, seen by the other pilot only. It lasts
  // at most shieldMaxMs after the other one's answer (being slow on purpose
  // gives nothing), then shieldAfterMs more once you have answered in time.
  shieldMaxMs: 5000,
  shieldAfterMs: 3000,
  // FUEL BARRELS (the fuel cans of the levels) in the red circle: fly into
  // one to fill the tank; a missile (or a bomb) that touches one blows it
  // up: a heart lost close to it, and a push further away.
  barrels: 4,             // at the same time
  barrelRespawnMs: 6000,  // a new one this long after one is gone
  barrelHit: 0.5,         // plane sizes: a missile this close blows it up
  barrelHeartR: 1.6,      // plane sizes: a heart lost this close to the blast
  // THE SHRINKING CIRCLE: a round that lasts too long gets harder. After
  // shrinkAfterMs of play, the red circle gets smaller over shrinkMs, down to
  // shrinkMinRadius: the planes are closer, missiles come faster, and they
  // home a little better (missileTurnMax). Every round starts full again.
  shrinkAfterMs: 60000,   // 1 minute of play in the round
  shrinkMs: 60000,        // then 1 minute to get small
  shrinkMinRadius: 4.5,   // plane sizes (it starts at arenaRadius)
  shrinkWarnMs: 5000,     // the warning comes this long before
  missileTurnMax: 1.35,
  // MYSTERY ITEMS against the other pilot (DUEL_ITEMS):
  jamSpinMs: 3500,        // BROUILLAGE: its plane spins this long...
  jamSpinRate: 5,         // ...this fast (rad per second: almost a turn a second), no steering
  itemHitGapMs: 2000,     // CHALUMEAU / LASER: at most one heart lost every 2 s from the same item
  torchMs: 8000,          // how long the CHALUMEAU lasts in a duel (its time stops during questions)
  laserMs: 8000,          // how long the LASER lasts in a duel   // rad per second once the circle is small (still under a plane's 1.9)
  barrelPushR: 3.4,       // plane sizes: pushed away this close
  barrelPush: 7,          // plane sizes per second, right at the barrel
};

// Mystery box items in a duel (game/mystery.js rollItem): only these.
// The mystery boxes' items in the duel. The user's rule: an item that
// attacks works on the other pilot. BROUILLAGE: its plane spins on itself
// and cannot be steered; CHALUMEAU and LASER (aimed with the nose): a heart
// lost when they touch it; ÉCLAIR: a bolt strikes it (a heart lost).
// BOUCLIER, LEURRES and VIE stay for yourself.
export const DUEL_ITEMS = ['shield', 'flares', 'jam', 'life', 'torch', 'laser', 'lightning'];

// ── ALLIES: the square buttons on the side of the screen ────────────────────
// Each pilot can call allies a few times per duel. The rarer and stronger the
// ally, the fewer calls (uses) and the longer its reload (reloadMs). firstMs:
// it is ready this long after the start of the duel.
//  · C-17 (common): flies to the other plane, stays in the red circle and
//    drops 3 to 12 paratroopers (3 per jump), then leaves the circle. The
//    paratroopers come down slowly and fire machine-gun bullets at the other
//    plane (dodged by flying on: they go where the plane was).
//  · ESCORTE (rare): 2 F-15 fly to the other plane and fire 2 missiles each
//    (dodged like every missile: a hard turn).
//  · AN-225 (legendary): flies over the other plane and drops 3 big bombs
//    ahead of it: red circles on the ground, get out before they explode.
// Like the missiles: a pilot behind THE SHIELD (see DUEL) cannot be hit (the
// F-15 wait to fire, the An-225 waits to drop its bombs).
export const DUEL_ALLIES = [
  { id: 'c17',    rarity: 'common',    uses: 3, firstMs: 5000,  reloadMs: 15000 },
  { id: 'escort', rarity: 'rare',      uses: 2, firstMs: 15000, reloadMs: 30000 },
  { id: 'an225',  rarity: 'legendary', uses: 1, firstMs: 30000, reloadMs: 0 },
];
const ALLY_BY_ID = Object.fromEntries(DUEL_ALLIES.map(a => [a.id, a]));
const ALLY = {
  c17Speed: 3.6,          // plane sizes per second (a plane flies 2.2)
  c17DropSpeed: 2.6,      // slower while it drops its soldiers
  soldiers: [3, 12],      // paratroopers per C-17 (3 per jump)
  soldierLifeMs: 13000,   // then it has landed (gone)
  soldierBursts: 3,       // machine-gun bursts per soldier
  soldierRange: 7,        // it fires at a plane this close (plane sizes)
  bulletSpeed: 5.5,       // plane sizes per second, straight
  bulletLifeMs: 1700,
  bulletHit: 0.38,
  escortSpeed: 3.4,
  escortTurn: 2.4,        // rad per second
  escortFire: [1.8, 8],   // the F-15 fire from this far (plane sizes)
  escortAmmo: 2,          // missiles per F-15
  escortGapMs: 1100,      // between two missiles of one F-15
  an225Speed: 2.8,
  an225Turn: 0.8,
  bombs: 3,               // dropped side by side, across the plane's path
  bombGap: 2.3,           // plane sizes between two bombs
  bombRadius: 1.5,        // the blast (plane sizes)
  bombFallMs: 2300,       // time to get out of the red circles
  bombLead: 0.8,          // the bombs fall this share of the way ahead of the plane
  giveUpMs: 30000,        // an ally that could not attack in this long goes home
  botChance: 0.05,        // the bot: chance per second to call a ready ally
};
const allySlots = () => Object.fromEntries(DUEL_ALLIES.map(a => [a.id, { left: a.uses, readyAt: a.firstMs }]));

// How small the circle got: 0 = full, 1 = as small as it gets.
function shrinkK() {
  if (!D) return 0;
  return Math.max(0, Math.min(1, (D.zone - DUEL.shrinkAfterMs) / DUEL.shrinkMs));
}
// The red circle's radius now (plane sizes).
export function duelArenaRadius() {
  return DUEL.arenaRadius - (DUEL.arenaRadius - DUEL.shrinkMinRadius) * shrinkK();
}

// A random place inside the red circle (coins, mystery boxes).
export function duelArenaSpot() {
  const a = Math.random() * Math.PI * 2;
  const r = duelArenaRadius() * 0.8 * Math.sqrt(Math.random());
  return { x: Math.sin(a) * r, y: -Math.cos(a) * r };
}
// A free place for a new box or crate: not on a plane, not on another one.
function freeLootSpot(away) {
  let best = null, bestD = -1;
  for (let i = 0; i < 12; i++) {
    const p = duelArenaSpot();
    const d = Math.min(...away.map(o => Math.hypot(p.x - o.x, p.y - o.y) / (o.r || 1)));
    if (d >= 1) return p;
    if (d > bestD) { bestD = d; best = p; }
  }
  return best;
}

let D = null;          // the duel being played
let env = null;        // what game.js gives (initGame)
let _handlersReady = false;
let _nextId = 1;

const fr = () => getLang() === 'fr';
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const dirOf = a => ({ x: Math.sin(a), y: -Math.cos(a) });   // 0 = up (north), clockwise
const headingTo = (from, to) => Math.atan2(to.x - from.x, -(to.y - from.y));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const PLANE_TURN = 110 * Math.PI / 180;   // rad / s (game/free-flight.js FREE_TURN_DEG)
const PLANE_SPEED = 2.2;                   // plane sizes / s (FREE_SPEED_PLANES)

// ── WINS (the DUEL podium of the TOP 20) ────────────────────────────────────
// Only wins against a real player count (the user's choice: no bot farming).
export function duelWins() {
  if (G.duelWins == null) G.duelWins = Math.max(0, Number(load('duelWins', 0)) || 0);
  return G.duelWins;
}
function addDuelWin() {
  G.duelWins = duelWins() + 1;
  save('duelWins', G.duelWins);
  window.dispatchEvent(new Event('jexongo:duel-win'));   // systems/leaderboard-sync.js
}

duelWins();   // read at start-up, so the cloud save (systems/cloud-save.js) has it

// ── START / STOP ────────────────────────────────────────────────────────────
export const duelActive = () => !!D;

// Where the local plane starts: the bot game's player and the host on the
// left, the guest on the right; both fly north toward the centre.
function hostSide(session) { return session.mode === 'bot' || session.role !== 'guest'; }
export function duelStartSpot(session) {
  return { x: hostSide(session) ? -DUEL.startGap : DUEL.startGap, y: DUEL.startAhead, h: 0 };
}

// Bot strength from the level (1 -> 50): slower and less sure at the start.
function botSkill(level) {
  const f = Math.max(0, Math.min(1, ((level || 1) - 1) / 49));
  return {
    answerMs: 6500 - 3300 * f,        // time to answer a question
    correct: 0.62 + 0.23 * f,         // chance the answer is right (= a missile)
    turn: 0.72 + 0.25 * f,            // share of a plane's turn speed
    dodge: 0.35 + 0.4 * f,            // chance to see a missile coming in time
    wobble: 0.5 - 0.3 * f,            // how badly it points its nose at the player
  };
}

export function startDuel(session, e) {
  env = e;
  const mySpot = duelStartSpot(session);
  const foeSpot = { x: -mySpot.x, y: mySpot.y, h: mySpot.h };   // the other side
  const now = performance.now();
  D = {
    session, mode: session.mode, sid: env.sid(),
    foe: {
      name: String(session.foeName || (session.mode === 'bot' ? 'BOT' : 'PILOTE')).toUpperCase().slice(0, 16),
      aircraft: session.foeAircraft || 't6', level: session.foeLevel || 1,
      x: foeSpot.x, y: foeSpot.y, h: 0, hp: DUEL.lives, turnRate: 0,
      seen: session.mode === 'bot', left: false, hitUntil: 0, lastSeen: now,
      tx: foeSpot.x, ty: foeSpot.y, th: 0, vx: 0, vy: 0, stateAt: 0,
      dodge: null, wobbleSeed: Math.random() * 10, circle: Math.random() < 0.5 ? 1 : -1, nextFlip: 0,
    },
    hp: DUEL.lives, hitUntil: 0,
    mine: [], theirs: [],          // missiles: { id, x, y, h, age }
    round: { n: 1, myDone: false, foeDone: false, myShot: false, foeShot: false, doneAt: 0, botAt: Infinity, botCorrect: false },
    pendingRound: 0, pendingGap: 0, fireFlashUntil: 0,
    nextSend: 0, over: false, outside: false,
    bot: session.mode === 'bot' ? botSkill(session.myLevel || 1) : null,
    loot: [],                      // { kind: 'box' | 'crate', x, y, t }
    lootDue: [],                   // { kind, at }: comes back later
    set: { n: 1, me: 0, foe: 0, ended: false, pause: false },   // the round (best of 3) and the score
    clock: 0,                      // ms of duel played (the allies' reloads)
    zone: 0,                       // ms of this round played (THE SHRINKING CIRCLE)
    ally: { me: allySlots(), foe: allySlots() },
    flights: [],                   // allies in the air: { kind, side: 'me' | 'foe', ... }
    bombs: [], blasts: [],         // the An-225's bombs and their blasts
    soldiers: [], bullets: [],     // the C-17's paratroopers and their bullets
    shield: { me: 0, foe: 0 },     // THE SHIELD: up to this time (performance.now)
    barrels: [], barrelDue: [],    // fuel barrels { id, x, y, t } and the ones to come back
    barrelSeq: 0, barrelGone: new Set(), barrelSeen: new Set(), barrelEv: [],
    push: { vx: 0, vy: 0 },        // a barrel's blast pushes our plane
    held: { mine: false, bot: false },   // FEU! missiles waiting for a shield to end
    spinUntil: 0, spinDir: 1,      // BROUILLAGE on our plane: it spins until then
    itemEv: [], itemSeq: 0, itemSeen: new Set(), itemGap: {},   // items that hit the other pilot (online)
    bolts: [],                     // ÉCLAIR: { x, y, t } strikes to draw
  };
  // The circle starts full of boxes and crates (not on the two planes).
  for (let i = 0; i < DUEL.boxes; i++) spawnLoot('box', [mySpot, foeSpot]);
  for (let i = 0; i < DUEL.crates; i++) spawnLoot('crate', [mySpot, foeSpot]);
  D.foe.push = { vx: 0, vy: 0 };
  D.foe.spinUntil = 0;
  if (barrelOwner()) for (let i = 0; i < DUEL.barrels; i++) spawnBarrel([mySpot, foeSpot]);
  if (D.mode === 'online') ensureHandlers();
}

export function stopDuel() { D = null; }

// ── ROUNDS: the questions come at the same time ─────────────────────────────
// 1. Both pilots get a question (each one of their own level).
// 2. A right answer loads one missile; a wrong one (or no answer) loads none.
// 3. Once BOTH have answered: FEU! Every loaded missile leaves at once.
// 4. Time to dodge (no question), then the next question.
// A wrong answer (or no answer) costs a heart. The slower pilot gets THE
// SHIELD (see DUEL): a missile at it waits until the shield is gone.
// game.js: a new question is on screen.
export function duelQuestionShown() {
  if (!D || D.over) return;
  const r = D.round;
  r.myDone = false;
  r.myShot = false;
  r.shownAt = performance.now();
  if (D.bot) {
    r.foeDone = false;
    r.botAt = r.shownAt + D.bot.answerMs * (0.8 + Math.random() * 0.5);
    r.botCorrect = Math.random() < D.bot.correct;
  }
}

// game.js: this question is over (right at once; wrong / timed out after
// CONTINUE). The missiles leave when the other pilot is done too.
export function duelQuestionDone() {
  if (!D || D.over) return;
  const r = D.round;
  if (r.myDone || r.waiting || !r.shownAt) return;
  r.myDone = true;
  r.doneAt = performance.now();
  // Answered while behind the shield, in time: 3 seconds more of shield.
  if (r.foeDoneAt && r.doneAt <= r.foeDoneAt + DUEL.shieldMaxMs) D.shield.me = r.doneAt + DUEL.shieldAfterMs;
  if (D.mode === 'online') { wsSend({ type: 'duel_done', r: r.n, shot: !!r.myShot }); sendState(true); }
  tryAdvance();
}

function botAnswers() {
  const r = D.round, now = performance.now();
  if (r.foeDone) return;
  r.foeDone = true;
  r.foeDoneAt = now;
  r.foeShot = r.botCorrect;
  if (r.myDone && now <= r.doneAt + DUEL.shieldMaxMs) D.shield.foe = now + DUEL.shieldAfterMs;
  if (!r.botCorrect) foeLosesHeart(now);   // a wrong answer costs it a heart too
}

// game.js: a wrong answer (or no answer), or an empty tank: one heart less.
export function duelWrongAnswer() {
  if (!D || D.over || D.set.pause) return;
  D.hp = Math.max(0, D.hp - 1);
  env.onHit(D.hp);
  if (D.mode === 'online') sendState(true);
  if (D.hp <= 0) {
    if (D.mode === 'online') wsSend({ type: 'duel_over', s: D.set.n });
    endSet(false);
  }
}
// The bot's wrong answer (a real player's game counts its own).
function foeLosesHeart(now) {
  const foe = D.foe;
  if (D.over || D.set.pause || foe.hp <= 0) return;
  foe.hp = Math.max(0, foe.hp - 1);
  foe.hitUntil = Math.max(foe.hitUntil, now + 600);   // it blinks a little
  env.spark(env.screenOf(foe.x, foe.y));
  if (foe.hp <= 0) { env.boom(env.screenOf(foe.x, foe.y), true); endSet(true); }
}

// THE SHIELD, every frame (see DUEL). Our game gives our own shield (and the
// bot's); a real player's game sends its own (duel_state "sh").
function updateShields(now) {
  const r = D.round, S = D.shield;
  if (r.waiting || !r.shownAt || D.set.pause || D.over) return;
  // Still answering: the shield lasts until the end of its time (it never
  // waits longer); the answer, in time, gives 3 seconds more instead.
  if (r.foeDoneAt && !r.myDone) S.me = r.foeDoneAt + DUEL.shieldMaxMs;
  if (D.bot && r.myDone && !r.foeDone) S.foe = r.doneAt + DUEL.shieldMaxMs;
}
const shielded = (side, now = performance.now()) => !!D && now < D.shield[side];

function tryAdvance() {
  if (!D || D.over || D.set.pause) return;
  const r = D.round;
  if (!r.myDone) return;
  if (D.mode === 'bot') {
    // The player was quicker: the bot still takes its own time (updateDuel).
    if (!r.foeDone) return;
    const shots = (r.myShot ? 1 : 0) + (r.foeShot ? 1 : 0);
    launch(r.myShot, r.foeShot);
    nextRound(r.n + 1, shots ? DUEL.dodgeMs : DUEL.roundGapMs);
    return;
  }
  if (D.session.role === 'guest') {
    // The host says when the round is over (duel_round).
    if (D.pendingRound > r.n) {
      launch(r.myShot, false);
      nextRound(D.pendingRound, D.pendingGap || DUEL.dodgeMs);
    }
    return;
  }
  if (r.foeDone) {
    const gap = r.myShot || r.foeShot ? DUEL.dodgeMs : DUEL.roundGapMs;
    wsSend({ type: 'duel_round', r: r.n + 1, gap });
    launch(r.myShot, false);   // the guest's game sends its own missile
    nextRound(r.n + 1, gap);
  }
}

function nextRound(n, gapMs = DUEL.roundGapMs) {
  if (!D || D.over || D.round.n >= n) return;
  D.round = { n, myDone: false, foeDone: false, myShot: false, foeShot: false, doneAt: 0, botAt: Infinity,
    botCorrect: false, waiting: true, shownAt: 0 };
  const held = D.held.mine || D.held.bot;
  const sid = D.sid, until = performance.now() + gapMs + (held ? DUEL.shieldAfterMs : 0);
  // After FEU!: the next question once every missile is gone (or at most gapMs).
  const go = () => {
    if (!D || D.over || D.sid !== sid || D.round.n !== n || D.set.pause) return;
    const now = performance.now();
    if (now < until && (D.mine.length || D.theirs.length || D.held.mine || D.held.bot)) { setTimeout(go, 150); return; }
    D.held.mine = D.held.bot = false;
    D.round.waiting = false;
    env.nextQuestion();
  };
  setTimeout(go, Math.min(gapMs, DUEL.roundGapMs + 600));
}

// Mystery box heart: +1 (never more than the 3 of the start). The new
// number of hearts.
export function duelHeal() {
  if (!D || D.over) return G.lives;
  D.hp = Math.min(DUEL.lives, D.hp + 1);
  if (D.mode === 'online') sendState(true);
  return D.hp;
}

// ── SHOTS ───────────────────────────────────────────────────────────────────
// game.js: a right answer loads one missile (the base of the base). It
// leaves with the other pilot's at FEU! (launch).
export function duelPlayerFire() {
  if (!D || D.over) return false;
  D.round.myShot = true;
  return true;
}

// FEU! Our loaded missile (and the bot's) leave the noses.
function launch(mine, bots) {
  if (!D || D.over) return;
  // Behind its shield, the other plane cannot be hit: the missile waits for
  // the shield to end (updateDuel), then leaves.
  if (mine && shielded('foe')) { D.held.mine = true; mine = false; }
  if (bots && shielded('me')) { D.held.bot = true; bots = false; }
  if (mine || bots) D.fireFlashUntil = performance.now() + 900;
  // Each missile leaves toward the other plane (no aiming needed: the
  // whole game is to dodge), then follows it, slower to turn than a plane.
  if (mine) {
    const me = env.me();
    const h = D.foe.seen && !D.foe.left ? headingTo(me, D.foe) : env.heading();
    const nose = dirOf(h);
    const m = { id: `${_nextId++}`, x: me.x + nose.x * 0.55, y: me.y + nose.y * 0.55, h, age: 0 };
    D.mine.push(m);
    if (D.mode === 'online') wsSend({ type: 'duel_shot', s: D.set.n, id: m.id, x: +m.x.toFixed(3), y: +m.y.toFixed(3), h: +h.toFixed(3) });
    env.sound('shot');
  }
  if (bots) botFire();
}

function botFire() {
  const b = D.foe;
  const h = headingTo(b, env.me());
  const nose = dirOf(h);
  D.theirs.push({ id: `b${_nextId++}`, x: b.x + nose.x * 0.55, y: b.y + nose.y * 0.55, h, age: 0 });
  env.sound('shot');
}

// One missile: straight out of the nose, then it turns toward its target
// (slower than a plane), until its fuel is out.
// Jammed (mystery box), the missile flies straight on. Its fuel counts real
// time (ms).
function flyMissile(m, target, dt, realMs, homing = true) {
  m.age += realMs;
  if (homing && target && !m.lost && m.age > DUEL.missileArmMs) {
    const off = angDiff(headingTo(m, target), m.h);
    if (Math.abs(off) > DUEL.lockCone) {
      // Dodged: the plane left its seeker. It flies on and soon burns out.
      m.lost = true;
      m.age = Math.max(m.age, DUEL.missileLifeMs - 700);
    } else {
      const maxT = (DUEL.missileTurn + (DUEL.missileTurnMax - DUEL.missileTurn) * shrinkK()) * dt;
      m.h += Math.max(-maxT, Math.min(maxT, off));
    }
  }
  const d = dirOf(m.h);
  m.x += d.x * DUEL.missileSpeed * dt;
  m.y += d.y * DUEL.missileSpeed * dt;
  return m.age < DUEL.missileLifeMs && Math.hypot(m.x, m.y) < DUEL.arenaRadius + 4;
}

// ── EVERY FRAME ─────────────────────────────────────────────────────────────
export function updateDuel(dt, realMs = 16.7) {
  if (!D || !env) return;
  const now = performance.now();
  const me = env.me();
  const playing = !D.over && !D.set.pause && env.playing();
  updateShields(now);
  // The user's rule: a pilot's gadgets (allies, their bombs, missiles,
  // paratroopers and bullets) stop while that pilot answers a question,
  // and go on once it has answered.
  D.frozen = { me: sideAnswering('me'), foe: sideAnswering('foe') };
  const meBusy = shielded('me', now);    // behind THE SHIELD: cannot be hit
  const foeBusy = shielded('foe', now);
  // FEU! missiles that waited for a shield: they leave now.
  if (playing && (D.held.mine && !foeBusy || D.held.bot && !meBusy)) {
    const m = D.held.mine && !foeBusy, b = D.held.bot && !meBusy;
    if (m) D.held.mine = false;
    if (b) D.held.bot = false;
    launch(m, b);
  }

  // The opponent's plane (the bot flies straight on during the countdown).
  if (D.bot) { if (playing || (D.set.pause && D.foe.hp > 0)) updateBot(dt, me, now); else if (!(D.over && D.foe.hp <= 0)) cruise(D.foe, dt); }
  else followOnline(now);

  // Bot: it answers on its own time.
  if (D.bot && playing && !D.round.foeDone && !D.round.waiting && now >= D.round.botAt) { botAnswers(); tryAdvance(); }
  // Host: never stuck on a lost message.
  if (D.mode === 'online' && D.session.role !== 'guest' && D.round.myDone && !D.round.foeDone
    && now - D.round.doneAt > DUEL.roundMaxMs) { D.round.foeDone = true; tryAdvance(); }

  // My missiles: at the opponent. Only the bot is hit here; a real player's
  // game says itself when it is hit (duel_hit), its hearts come with its state.
  const foe = D.foe;
  for (let i = D.mine.length - 1; i >= 0; i--) {
    const m = D.mine[i];
    if (m.ally && D.frozen.me) continue;   // our F-15's missile waits while we answer
    if (!flyMissile(m, foe.left ? null : foe, dt, realMs)) { env.spark(env.screenOf(m.x, m.y)); D.mine.splice(i, 1); continue; }
    if (D.over || dist(m, foe) > DUEL.hitRadius) continue;
    // Its shield stops the missile (a real player's game says itself when hit).
    if (foeBusy) { env.spark(env.screenOf(m.x, m.y)); D.mine.splice(i, 1); continue; }
    if (!D.bot) continue;
    D.mine.splice(i, 1);
    if (!hurtFoe(now)) env.spark(env.screenOf(m.x, m.y));
  }
  // Their missiles: at me.
  const jammed = env.jammed();
  for (let i = D.theirs.length - 1; i >= 0; i--) {
    const m = D.theirs[i];
    if (m.ally && D.frozen.foe) continue;   // its F-15's missile waits while it answers
    if (!flyMissile(m, me, dt, realMs, !jammed)) { env.spark(env.screenOf(m.x, m.y)); D.theirs.splice(i, 1); continue; }
    if (D.over) continue;
    const d = dist(m, me);
    // Mystery box flares: a missile close to the plane is caught by a decoy.
    if (d < 1.4 && env.flares()) { env.spark(env.screenOf(m.x, m.y)); D.theirs.splice(i, 1); continue; }
    if (d > DUEL.hitRadius || !playing) continue;
    D.theirs.splice(i, 1);
    if (meBusy) { env.spark(env.screenOf(m.x, m.y)); continue; }   // stopped by the shield
    if (!hurtMe(now, m.id)) env.spark(env.screenOf(m.x, m.y));
  }

  // Out of the arena: the plane turns back in (game.js steers it).
  D.outside = Math.hypot(me.x, me.y) > duelArenaRadius();
  // THE SHRINKING CIRCLE pushes the boxes, crates and fuel cans in with it.
  if (shrinkK() > 0) {
    const edge = duelArenaRadius() * 0.9;
    for (const o of [...D.loot, ...D.barrels]) {
      const d = Math.hypot(o.x, o.y);
      if (d > edge) { o.x *= edge / d; o.y *= edge / d; }
    }
  }
  updateLoot(dt, me, now, playing);
  updateBarrels(dt, now, me, playing);
  if (playing) { D.clock += realMs; D.zone += realMs; }
  D.itemEv = D.itemEv.filter(e => now - e.at < 1600);
  D.bolts = D.bolts.filter(b => now - b.t < 450);
  updateAllies(dt, realMs, now, playing, meBusy, foeBusy);

  if (D.mode === 'online' && now >= D.nextSend) sendState();
}

// One heart less for our plane (a missile, a bomb). False: it did not count
// (it still blinks from the last hit, or a shield / bubble stopped it).
function hurtMe(now, id = '') {
  if (now < D.hitUntil || env.blockHit()) return false;
  D.hp = Math.max(0, D.hp - 1);
  D.hitUntil = now + DUEL.hitImmuneMs;
  env.onHit(D.hp);
  if (D.mode === 'online') { wsSend({ type: 'duel_hit', s: D.set.n, id }); sendState(true); }
  if (D.hp <= 0) {
    if (D.mode === 'online') wsSend({ type: 'duel_over', s: D.set.n });
    endSet(false);
  }
  return true;
}
// One heart less for the bot (a real player's game counts its own hits).
function hurtFoe(now) {
  const foe = D.foe;
  if (now < foe.hitUntil) return false;
  foe.hp = Math.max(0, foe.hp - 1);
  foe.hitUntil = now + DUEL.hitImmuneMs;
  env.boom(env.screenOf(foe.x, foe.y), foe.hp <= 0);
  env.foeHit();
  if (foe.hp <= 0) endSet(true);
  return true;
}

// ── ROUNDS (best of 3) ──────────────────────────────────────────────────────
// A pilot lost their last heart: the round is over. Each game sees it (ours
// by our hearts, the other one's by its duel_over message or its state), so
// both count the same score. 2 rounds won: the duel is over.
function endSet(iWon) {
  const st = D.set;
  if (D.over || st.ended) return;
  st.ended = true;
  D.pendingRound = 0;   // the host starts the questions again after the break
  D.held.mine = D.held.bot = false;
  if (iWon) st.me++; else st.foe++;
  if (st.me >= DUEL.roundsToWin || st.foe >= DUEL.roundsToWin) { finish(st.me > st.foe); return; }
  // The break: no question, no missile, no attack.
  st.pause = true;
  D.mine = []; D.theirs = []; D.bombs = []; D.flights = []; D.soldiers = []; D.bullets = [];
  D.round = { ...D.round, myDone: true, foeDone: true, myShot: false, foeShot: false, waiting: true };
  env.roundOver?.({ won: iWon, n: st.n, me: st.me, foe: st.foe, foeName: D.foe.name });
  const sid = D.sid;
  setTimeout(() => { if (D && D.sid === sid && !D.over) startSet(); }, DUEL.roundBreakMs);
}

// The next round: full hearts, back to the start places, new boxes and
// crates, the allies ready again (their first wait again).
function startSet() {
  const st = D.set;
  st.n++;
  st.ended = false;
  st.pause = false;
  D.hp = DUEL.lives; D.hitUntil = 0;
  const f = D.foe;
  f.hp = DUEL.lives; f.hitUntil = 0;
  const mySpot = duelStartSpot(D.session);
  env.resetSpot?.(mySpot);
  if (D.bot) Object.assign(f, { x: -mySpot.x, y: mySpot.y, h: 0, dodge: null });
  D.loot = []; D.lootDue = [];
  for (let i = 0; i < DUEL.boxes; i++) spawnLoot('box', [mySpot, { x: -mySpot.x, y: mySpot.y }]);
  for (let i = 0; i < DUEL.crates; i++) spawnLoot('crate', [mySpot, { x: -mySpot.x, y: mySpot.y }]);
  D.ally = { me: allySlots(), foe: allySlots() };
  D.clock = 0; D.zone = 0;
  D.barrels = []; D.barrelDue = []; D.barrelEv = [];
  D.push = { vx: 0, vy: 0 }; f.push = { vx: 0, vy: 0 };
  D.spinUntil = 0; f.spinUntil = 0; D.bolts = []; D.itemEv = []; D.itemGap = {};
  if (barrelOwner()) for (let i = 0; i < DUEL.barrels; i++) spawnBarrel([mySpot, { x: -mySpot.x, y: mySpot.y }]);
  env.roundStart?.({ n: st.n, me: st.me, foe: st.foe });
  // The questions again: the bot game and the host start them, the guest
  // follows the host's duel_round (tryAdvance).
  const next = D.round.n + 1, gap = DUEL.roundGapMs + 900;
  if (D.mode === 'bot') nextRound(next, gap);
  else if (D.session.role !== 'guest') { wsSend({ type: 'duel_round', r: next, gap }); nextRound(next, gap); }
  else tryAdvance();
  if (D.mode === 'online') sendState(true);
}

// game.js: the round number and the score (the result, the HUD).
export function duelRounds() { return D ? { n: D.set.n, me: D.set.me, foe: D.set.foe, pause: D.set.pause } : null; }

// ── BOXES AND CRATES ────────────────────────────────────────────────────────
// Mystery boxes and airdrop crates lie in the red circle; the plane takes one
// by flying into it, and a new one comes a little later somewhere else. Each
// game has its own (only its own plane takes them).
function spawnLoot(kind, away = []) {
  const planes = [...away.map(p => ({ x: p.x, y: p.y, r: 2.2 }))];
  if (env) { const me = env.me(); planes.push({ x: me.x, y: me.y, r: 2.2 }); }
  if (D?.foe) planes.push({ x: D.foe.x, y: D.foe.y, r: 2.2 });
  const others = (D?.loot || []).map(l => ({ x: l.x, y: l.y, r: 1.6 }));
  const p = freeLootSpot([...planes, ...others]);
  if (!p) return;
  D.loot.push({ kind, x: p.x, y: p.y, t: Math.random() * 100 });
}
function updateLoot(dt, me, now, playing) {
  for (const l of D.loot) { l.t += dt * 60; if (l.fall > 0) l.fall = Math.max(0, l.fall - dt * 1000); }
  if (!playing || D.over) return;
  for (let i = D.loot.length - 1; i >= 0; i--) {
    const l = D.loot[i];
    if (l.fall > 0 || Math.hypot(l.x - me.x, l.y - me.y) > DUEL.pickupReach) continue;
    D.loot.splice(i, 1);
    // The C-17's crates are extra: they do not come back.
    if (!l.extra) D.lootDue.push({ kind: l.kind, at: now + (l.kind === 'box' ? DUEL.boxRespawnMs : DUEL.crateRespawnMs) });
    const p = env.screenOf(l.x, l.y);
    if (l.kind === 'box') env.openBox?.(p);
    else env.openCrate?.(p);
  }
  for (let i = D.lootDue.length - 1; i >= 0; i--) {
    if (now < D.lootDue[i].at) continue;
    spawnLoot(D.lootDue[i].kind);
    D.lootDue.splice(i, 1);
  }
}
// Where the boxes and crates are (game.js: markers on the screen edge).
export function duelLoot() { return D ? D.loot.filter(l => !(l.fall > 0)) : []; }
// Drawn under the planes (with the red circles of the An-225's bombs).
export function drawDuelLoot(ctx) {
  if (!D || !env) return;
  for (const l of D.loot) {
    const p = env.screenOf(l.x, l.y);
    if (p.x < -80 || p.y < -80 || p.x > env.width() + 80 || p.y > env.height() + 80) continue;
    if (l.kind === 'box') env.drawBox?.(ctx, p.x, p.y, l.t);
    else if (l.fall > 0) {
      // A C-17 crate still coming down: small (high up), growing as it lands.
      const k = 1 - l.fall / CRATE_FALL_MS;
      ctx.save();
      ctx.globalAlpha = 0.55 + 0.45 * k;
      ctx.translate(p.x, p.y); ctx.scale(0.45 + 0.55 * k, 0.45 + 0.55 * k);
      env.drawCrate?.(ctx, 0, 0, l.t);
      ctx.restore();
    } else env.drawCrate?.(ctx, p.x, p.y, l.t);
  }
  drawBarrels(ctx);
  drawBombZones(ctx);
}

// ── FUEL BARRELS ────────────────────────────────────────────────────────────
// The same barrels in both games: the bot game or the host places them (and
// sends where they are with its state); a barrel taken or blown up in one
// game goes in the other one too (events in the state, "be"). Each game
// decides what the blast does to its own plane (and to the bot).
const barrelOwner = () => !!D && (D.mode === 'bot' || D.session.role !== 'guest');
function spawnBarrel(away = []) {
  const spots = away.map(p => ({ x: p.x, y: p.y, r: 2.4 }));
  if (env) { const me = env.me(); spots.push({ x: me.x, y: me.y, r: 2.4 }); }
  if (D.foe) spots.push({ x: D.foe.x, y: D.foe.y, r: 2.4 });
  for (const l of [...D.loot, ...D.barrels]) spots.push({ x: l.x, y: l.y, r: 1.6 });
  const p = freeLootSpot(spots);
  if (!p) return;
  D.barrels.push({ id: D.set.n * 1000 + (++D.barrelSeq), x: p.x, y: p.y, t: Math.random() * 100 });
}
function barrelGone(b, kind, local) {
  const i = D.barrels.indexOf(b);
  if (i >= 0) D.barrels.splice(i, 1);
  D.barrelGone.add(b.id);
  D.barrelSeen.add(b.id);
  if (local && D.mode === 'online') { D.barrelEv.push({ id: b.id, e: kind, at: performance.now() }); sendState(true); }
  if (barrelOwner()) D.barrelDue.push(performance.now() + DUEL.barrelRespawnMs);
}
// Our plane flew into it: fuel.
function takeBarrel(b) {
  barrelGone(b, 't', true);
  env.refuel?.(env.screenOf(b.x, b.y));
}
// A missile or a bomb touched it: BOOM. A heart lost close to it (not behind
// a shield), and every plane near it is pushed away.
function boomBarrel(b, local, now = performance.now()) {
  barrelGone(b, 'b', local);
  const p = env.screenOf(b.x, b.y);
  env.barrelBoom?.(p);
  D.blasts.push({ x: b.x, y: b.y, t: 0, gl: {}, r: DUEL.barrelPushR });
  if (D.over || D.set.pause) return;
  const blastOn = (plane, push) => {
    const d = dist(plane, b);
    if (d >= DUEL.barrelPushR) return Infinity;
    const k = DUEL.barrelPush * (1 - d / DUEL.barrelPushR);
    const ax = d > 0.01 ? (plane.x - b.x) / d : Math.sin(Math.random() * 6.3), ay = d > 0.01 ? (plane.y - b.y) / d : Math.cos(Math.random() * 6.3);
    push.vx += ax * k; push.vy += ay * k;
    return d;
  };
  const me = env.me();
  if (blastOn(me, D.push) < DUEL.barrelHeartR && env.playing() && !shielded('me', now)) hurtMe(now, `x${b.id}`);
  if (D.bot && D.foe.hp > 0 && blastOn(D.foe, D.foe.push) < DUEL.barrelHeartR && !shielded('foe', now)) hurtFoe(now);
}
function updateBarrels(dt, now, me, playing) {
  for (const b of D.barrels) b.t += dt * 60;
  if (playing && !D.over) {
    // Picked up: flown into.
    for (const b of [...D.barrels]) if (Math.hypot(b.x - me.x, b.y - me.y) <= DUEL.pickupReach) { takeBarrel(b); break; }
    // A missile (anyone's) touching a barrel: both blow up.
    for (const b of [...D.barrels]) {
      for (const list of [D.mine, D.theirs]) {
        const i = list.findIndex(m => m.age > 150 && dist(m, b) < DUEL.barrelHit);
        if (i < 0) continue;
        list.splice(i, 1);
        boomBarrel(b, true, now);
        break;
      }
    }
  }
  if (barrelOwner() && !D.set.pause) {
    D.barrelDue = D.barrelDue.filter(at => { if (now < at) return true; if (D.barrels.length < DUEL.barrels) spawnBarrel(); return false; });
  }
  D.barrelEv = D.barrelEv.filter(e => now - e.at < 1600);
  // The blast's push: it slows down quickly.
  const slow = Math.exp(-4 * dt);
  for (const [push, move] of [[D.push, (x, y) => env.nudge?.(x, y)], [D.foe.push, (x, y) => { D.foe.x += x; D.foe.y += y; }]]) {
    if (!push || Math.abs(push.vx) + Math.abs(push.vy) < 0.02) continue;
    if (push === D.foe.push && !D.bot) { push.vx = push.vy = 0; continue; }
    move(push.vx * dt, push.vy * dt);
    push.vx *= slow; push.vy *= slow;
  }
}
// The other game's barrels (in its state): events first, then (from the
// host) where they are.
function barrelMessage(msg) {
  if (Array.isArray(msg.be)) {
    for (const ev of msg.be.slice(0, 12)) {
      const id = Number(ev?.[0]);
      if (!Number.isFinite(id) || D.barrelSeen.has(id)) continue;
      const b = D.barrels.find(x => x.id === id);
      if (!b) { if (barrelOwner()) continue; D.barrelSeen.add(id); D.barrelGone.add(id); continue; }
      if (ev[1] === 'b') boomBarrel(b, false); else barrelGone(b, 't', false);
    }
  }
  if (!barrelOwner() && Array.isArray(msg.bl)) {
    const old = new Map(D.barrels.map(b => [b.id, b]));
    D.barrels = msg.bl.slice(0, 8).map(a => ({ id: Number(a?.[0]), x: Number(a?.[1]), y: Number(a?.[2]) }))
      .filter(b => [b.id, b.x, b.y].every(Number.isFinite) && !D.barrelGone.has(b.id))
      .map(b => ({ ...b, t: old.get(b.id)?.t ?? Math.random() * 100 }));
  }
}
// Where the barrels are (game.js: a marker on the screen edge).
export function duelBarrels() { return D ? D.barrels : []; }
function drawBarrels(ctx) {
  for (const b of D.barrels) {
    const p = env.screenOf(b.x, b.y);
    if (p.x < -80 || p.y < -80 || p.x > env.width() + 80 || p.y > env.height() + 80) continue;
    env.drawCan?.(ctx, p.x, p.y, b.t);
  }
}

// ── ALLIES ──────────────────────────────────────────────────────────────────
// side 'me': called by us, against the other plane. side 'foe': called by the
// other pilot (the bot here, a real player's game by message), against us.
// What hurts us is always decided in our game; what hurts the other plane is
// decided here only for the bot (a real player's game decides its own hits,
// so our allies there are only pictures, like its missiles in our game).
const CRATE_FALL_MS = 900;
const targetOf = side => (side === 'me' ? D.foe : env.me());
const targetHeading = side => (side === 'me' ? D.foe.h : env.heading());
const counts = side => side === 'foe' || !!D.bot;   // its attacks hurt here

// Can this ally be called now? (game.js: the buttons)
function allyReady(slots, id) {
  const s = slots[id];
  return !!s && s.left > 0 && D.clock >= s.readyAt;
}
function useAlly(slots, id) {
  const a = ALLY_BY_ID[id], s = slots[id];
  if (!a || !s || s.left <= 0) return false;
  s.left--;
  s.readyAt = D.clock + a.reloadMs;
  return true;
}

// game.js: a button was pressed. False: not ready (used up, reloading).
export function duelCallAlly(id) {
  if (!D || D.over || D.set.pause || !env?.playing() || !allyReady(D.ally.me, id) || !useAlly(D.ally.me, id)) return false;
  const me = env.me(), h = env.heading();
  const n = soldierCount();
  spawnFlight(id, 'me', { x: me.x, y: me.y, h }, n);
  if (D.mode === 'online') wsSend({ type: 'duel_ally', s: D.set.n, kind: id, x: +me.x.toFixed(3), y: +me.y.toFixed(3), h: +h.toFixed(3), n });
  env.allyCalled?.(id, true);
  return true;
}

// game.js: what each button shows.
export function duelAllyState() {
  if (!D) return [];
  return DUEL_ALLIES.map(a => {
    const s = D.ally.me[a.id];
    const wait = Math.max(0, s.readyAt - D.clock);
    const full = s.left === a.uses ? a.firstMs : a.reloadMs;
    return { id: a.id, rarity: a.rarity, left: s.left, uses: a.uses, ready: s.left > 0 && wait <= 0,
      waitMs: s.left > 0 ? wait : 0, waitShare: s.left > 0 && full > 0 ? Math.min(1, wait / full) : 0 };
  });
}

const soldierCount = () => ALLY.soldiers[0] + Math.floor(Math.random() * (ALLY.soldiers[1] - ALLY.soldiers[0] + 1));
function spawnFlight(kind, side, from, n = soldierCount()) {
  const now = performance.now();
  const target = targetOf(side);
  if (kind === 'c17') {
    // From behind the caller, toward the other plane; n soldiers on board
    // (the same number in both games: it comes with the call).
    const h = target ? headingTo(from, target) : from.h;
    const back = dirOf(h);
    const left = Math.max(ALLY.soldiers[0], Math.min(ALLY.soldiers[1], n | 0));
    D.flights.push({ kind, side, x: from.x - back.x * 4, y: from.y - back.y * 4, h, t: 0, phase: 'in', born: now, left });
  } else if (kind === 'escort') {
    // Two F-15 just behind the caller, one on each side.
    const d = dirOf(from.h), sx = -d.y, sy = d.x;
    for (const k of [-1, 1]) {
      D.flights.push({ kind, side, x: from.x - d.x * 1.6 + sx * k, y: from.y - d.y * 1.6 + sy * k, h: from.h,
        t: k > 0 ? -450 : 0, phase: 'in', born: now, ammo: ALLY.escortAmmo, shotAt: 0 });
    }
  } else if (kind === 'an225') {
    // From far behind the caller, toward the other plane.
    const h = target ? headingTo(from, target) : from.h;
    const d = dirOf(h);
    D.flights.push({ kind, side, x: from.x - d.x * 5, y: from.y - d.y * 5, h, t: 0, phase: 'in', born: now });
  }
}

function turnToward(f, want, rate, dt) {
  const maxT = rate * dt;
  const turn = Math.max(-maxT, Math.min(maxT, angDiff(want, f.h)));
  f.h = angDiff(f.h + turn, 0);
  f.tr = dt > 0 ? turn / dt : 0;   // rad / s, > 0: turning right
}

// The roll pictures follow the turn, smoothly (like the free-flight enemies,
// game/free-flight.js bankFrom): f.bank > 0 banks left, < 0 banks right.
function rollAlly(f, dt, realMs) {
  f.bank = (f.bank || 0) + (-(f.tr || 0) * 1.33 - (f.bank || 0)) * Math.min(1, 10.8 * dt);
  f.burn = Math.abs(f.bank) > 0.08 ? 0 : (f.burn || 0) + realMs;
  f.tr = 0;
}
// Its picture in the sheet: 0-9 bank left, 10-19 bank right, 20-29 level
// flight (C-17: 28-29, the engines' loop).
function allyFrame(f) {
  if (f.kind === 'c17' && f.phase === 'drop') return c17DropFrame(f);
  const b = Math.min(9, Math.round(Math.abs(f.bank || 0) * 6));
  if (b > 0) return (f.bank > 0 ? 0 : 10) + b;
  const k = Math.floor((f.burn || 0) / 117);
  if (f.kind === 'c17') return 28 + k % 2;
  return 20 + (k < 10 ? k : 8 + k % 2);
}
function fly(f, speed, dt) {
  const d = dirOf(f.h);
  f.x += d.x * speed * dt;
  f.y += d.y * speed * dt;
}

function updateAllies(dt, realMs, now, playing, meBusy, foeBusy) {
  // The bot calls its own allies now and then.
  if (D.bot && playing && !D.over && !D.set.pause && !D.frozen.foe) {
    for (const id of ['c17', 'escort', 'an225']) {
      if (!allyReady(D.ally.foe, id) || D.flights.some(f => f.side === 'foe' && f.kind === id)) continue;
      if (Math.random() < ALLY.botChance * (0.6 + 0.8 * D.bot.dodge) * dt && useAlly(D.ally.foe, id)) {
        spawnFlight(id, 'foe', { x: D.foe.x, y: D.foe.y, h: D.foe.h });
        env.allyCalled?.(id, false);
      }
    }
  }
  for (let i = D.flights.length - 1; i >= 0; i--) {
    const f = D.flights[i];
    f.frozen = !!D.frozen?.[f.side];
    if (f.frozen) continue;   // its pilot is answering: it waits where it is
    f.t += realMs;
    if (f.t < 0) continue;   // the second F-15 comes a little later
    const target = targetOf(f.side);
    const busy = f.side === 'me' ? foeBusy : meBusy;
    const caller = f.side === 'me' ? env.me() : D.foe;
    const age = now - f.born;
    if (f.phase === 'leave') {
      // It breaks away (a smooth turn), then flies straight home.
      if (f.leaveH != null) turnToward(f, f.leaveH, f.kind === 'escort' ? ALLY.escortTurn : 1, dt);
      fly(f, f.kind === 'an225' ? ALLY.an225Speed : f.kind === 'c17' ? ALLY.c17Speed : ALLY.escortSpeed, dt);
      rollAlly(f, dt, realMs);
      f.out = (f.out || 0) + realMs;
      if (f.out > 4500) D.flights.splice(i, 1);
      continue;
    }
    if (f.kind === 'c17') {
      updateC17(f, target, dt, realMs, age);
      continue;
    }
    if (f.kind === 'escort') {
      const d = target ? dist(f, target) : 99;
      const want = target ? headingTo(f, target) : f.h;
      // Too close: it flies on and comes round again.
      if (d > ALLY.escortFire[0] || f.t < 900) turnToward(f, want, ALLY.escortTurn, dt);
      fly(f, ALLY.escortSpeed, dt);
      rollAlly(f, dt, realMs);
      const aimed = Math.abs(angDiff(want, f.h)) < 0.6;
      // It holds its fire while the other plane is behind its shield.
      if (target && playing && !D.over && !busy && f.t > 700 && f.t >= f.shotAt && aimed
        && d > ALLY.escortFire[0] && d < ALLY.escortFire[1]) {
        allyMissile(f, target);
        f.ammo--;
        f.shotAt = f.t + ALLY.escortGapMs;
        if (f.ammo <= 0) { f.phase = 'leave'; f.leaveH = angDiff(f.h + (Math.random() < 0.5 ? 1 : -1) * 1.2, 0); }
      } else if (age > ALLY.giveUpMs || D.over) f.phase = 'leave';
      continue;
    }
    if (f.kind === 'an225') {
      if (!target) { f.phase = 'leave'; continue; }
      // Where the bombs will fall: ahead of the target (it flies on).
      const lead = dirOf(targetHeading(f.side));
      const ahead = PLANE_SPEED * (ALLY.bombFallMs / 1000) * ALLY.bombLead;
      const spot = { x: target.x + lead.x * ahead, y: target.y + lead.y * ahead };
      turnToward(f, headingTo(f, spot), ALLY.an225Turn, dt);
      fly(f, ALLY.an225Speed, dt);
      rollAlly(f, dt, realMs);
      if (playing && !D.over && !busy && f.t > 1500 && dist(f, spot) < 2.6) {
        dropBombs(f, spot, targetHeading(f.side));
        f.phase = 'leave';
      } else if (age > ALLY.giveUpMs || D.over) f.phase = 'leave';
    }
  }
  updateBombs(realMs, now, meBusy, foeBusy);
  updateSoldiers(dt, realMs, now, playing, meBusy, foeBusy);
}

// ── THE C-17 AND ITS PARATROOPERS ──────────────────────────────────────────
// It flies to the other plane, then circles over it inside the red circle:
// door open (c17-drop 0-9), soldiers run (10-19), jump (20-29): three
// paratroopers leave, again until all are out; door closes (30-39), and it
// flies out of the circle. One picture every C17_FRAME_MS.
const C17_FRAME_MS = 100;
const C17_BETWEEN_MS = 1500, C17_STAY_MS = 700;
const CHUTES = [{ x: 165, y: 222 }, { x: 128, y: 238 }, { x: 91, y: 216 }];   // game/c17.js
function c17DropFrame(f) {
  const k = Math.min(9, Math.floor(f.dpT / C17_FRAME_MS));
  return { open: k, run: 10 + k, jump: 20 + k, close: 30 + k }[f.dp] ?? 9;
}
function updateC17(f, target, dt, realMs, age) {
  const R = duelArenaRadius();
  // Inside the circle: over the other plane; near the edge: back to the middle.
  const inside = Math.hypot(f.x, f.y) < R * 0.72;
  const aim = !inside ? { x: 0, y: 0 } : target || { x: 0, y: 0 };
  if (f.phase === 'in') {
    turnToward(f, headingTo(f, aim), 1.3, dt);
    fly(f, ALLY.c17Speed, dt);
    rollAlly(f, dt, realMs);
    if ((target && dist(f, target) < 3 && Math.hypot(f.x, f.y) < R * 0.9) || age > 9000) { f.phase = 'drop'; f.dp = 'open'; f.dpT = 0; }
    return;
  }
  // Dropping: slower, circling over the other plane.
  turnToward(f, headingTo(f, aim), 0.9, dt);
  fly(f, ALLY.c17DropSpeed, dt);
  rollAlly(f, dt, realMs);
  const paused = D.set.pause || D.over;
  f.dpT += realMs;
  const over = f.dpT >= C17_FRAME_MS * 10;
  const next = dp => { f.dp = dp; f.dpT = 0; };
  if (f.dp === 'open') { if (over && !paused) next('run'); }
  else if (f.dp === 'run') { if (over) next('jump'); }
  else if (f.dp === 'jump') {
    if (over) {
      releaseSoldiers(f, Math.min(3, f.left));
      f.left -= 3;
      next(f.left > 0 ? 'between' : 'stay');
    }
  } else if (f.dp === 'between') { if (f.dpT >= C17_BETWEEN_MS && !paused) next('run'); }
  else if (f.dp === 'stay') { if (f.dpT >= C17_STAY_MS) next('close'); }
  else if (f.dp === 'close' && over) {
    // Done: it flies out of the circle (away from the middle).
    f.phase = 'leave';
    f.leaveH = headingTo({ x: 0, y: 0 }, f);
  }
  if (paused && f.dp !== 'close' && f.dp !== 'stay') { f.left = 0; next('close'); }
}
function releaseSoldiers(f, n) {
  const k = 2.3 / 256, cs = Math.cos(f.h), sn = Math.sin(f.h);
  const d = dirOf(f.h);
  for (let i = 0; i < n; i++) {
    const lx = (CHUTES[i].x - 128) * k, ly = (CHUTES[i].y - 128) * k;
    D.soldiers.push({
      side: f.side, x: f.x + lx * cs - ly * sn, y: f.y + lx * sn + ly * cs,
      vx: d.x * 0.9 + (Math.random() - 0.5) * 0.5, vy: d.y * 0.9 + (Math.random() - 0.5) * 0.5,
      t: 0, sw: Math.random() * 6.3, bursts: ALLY.soldierBursts, burst: 0,
      nextAt: 1100 + i * 450 + Math.random() * 600, muzzle: 0,
    });
  }
  env.allyDrop?.('c17', env.screenOf(f.x, f.y));
}
let _gunSoundAt = 0;
function updateSoldiers(dt, realMs, now, playing, meBusy, foeBusy) {
  const R = duelArenaRadius() * 0.95;
  for (let i = D.soldiers.length - 1; i >= 0; i--) {
    const s = D.soldiers[i];
    if (!s) break;   // the round ended meanwhile (the lists were emptied)
    if (D.frozen?.[s.side]) continue;   // its pilot is answering: it waits
    s.t += realMs;
    if (s.t > ALLY.soldierLifeMs) { D.soldiers.splice(i, 1); continue; }   // landed
    // It glides away from the ramp, then hangs under its canopy, swaying.
    const slow = Math.exp(-1.6 * dt);
    s.vx *= slow; s.vy *= slow;
    s.x += (s.vx + Math.cos(s.sw + s.t / 900) * 0.12) * dt;
    s.y += s.vy * dt;
    const r = Math.hypot(s.x, s.y);
    if (r > R) { s.x *= R / r; s.y *= R / r; }
    s.muzzle = Math.max(0, s.muzzle - realMs);
    // Fire: short bursts at the other plane, where it will be (roughly).
    const target = targetOf(s.side);
    const shielded = s.side === 'me' ? foeBusy : meBusy;
    if (!target || !playing || D.over || shielded || s.t < s.nextAt || s.bursts <= 0) continue;
    const d = dist(s, target);
    if (d > ALLY.soldierRange || d < 0.7) { s.nextAt = s.t + 300; continue; }
    if (s.burst <= 0) { s.burst = gentleFx() ? 1 : 2; s.lead = Math.random() * 0.7; }
    const th = s.side === 'me' ? D.foe.h : env.heading();
    const tv = dirOf(th), travel = d / ALLY.bulletSpeed;
    const ax = target.x + tv.x * PLANE_SPEED * travel * s.lead, ay = target.y + tv.y * PLANE_SPEED * travel * s.lead;
    const h = headingTo(s, { x: ax, y: ay }) + (Math.random() - 0.5) * 0.12;
    const v = dirOf(h);
    D.bullets.push({ side: s.side, x: s.x, y: s.y, vx: v.x * ALLY.bulletSpeed, vy: v.y * ALLY.bulletSpeed, age: 0 });
    s.muzzle = 90;
    if (now - _gunSoundAt > 90) { _gunSoundAt = now; env.gun?.(); }
    s.burst--;
    if (s.burst <= 0) { s.bursts--; s.nextAt = s.t + 2600 + Math.random() * 1600; } else s.nextAt = s.t + 150;
  }
  for (let i = D.bullets.length - 1; i >= 0; i--) {
    const b = D.bullets[i];
    if (!b) break;   // the round ended meanwhile
    if (D.frozen?.[b.side]) continue;   // its pilot is answering: it waits
    b.age += realMs;
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.age > ALLY.bulletLifeMs) { D.bullets.splice(i, 1); continue; }
    if (D.over || !counts(b.side)) continue;
    const target = targetOf(b.side);
    if (!target || dist(b, target) > ALLY.bulletHit) continue;
    D.bullets.splice(i, 1);
    if (b.side === 'foe') {
      if (meBusy || !playing) env.spark(env.screenOf(b.x, b.y));
      else if (!hurtMe(now, `g${i}`)) env.spark(env.screenOf(b.x, b.y));
    } else if (foeBusy || !hurtFoe(now)) env.spark(env.screenOf(b.x, b.y));
  }
}
function drawSoldiers(ctx) {
  const ps = env.planeSize();
  const W = env.width(), H = env.height();
  for (const s of D.soldiers) {
    const p = env.screenOf(s.x, s.y);
    if (p.x < -60 || p.y < -60 || p.x > W + 60 || p.y > H + 60) continue;
    // It grows from the small canopy seen behind the C-17 (like the levels),
    // and fades as it lands.
    const k = 0.45 + 0.55 * Math.min(1, s.t / 830);
    const size = ps * 0.62 * k;
    const swing = Math.sin(s.sw + s.t / 470);
    const frame = s.muzzle > 0 ? 4 + Math.floor(s.muzzle / 50) % 2 : Math.floor(s.t / 233) % 4;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = Math.min(1, (ALLY.soldierLifeMs - s.t) / 700);
    drawFrame(ctx, 'enemy-soldier', frame, p.x, p.y, size * 40 / 48, size, { rotate: swing * 0.09 });
    // Whose side: a small green (ours) or red (theirs) pixel diamond above.
    const px = Math.max(2, Math.round(ps * 0.04));
    ctx.fillStyle = s.side === 'me' ? '#5ee87a' : '#ff5a5a';
    const y = Math.round(p.y - size * 0.62);
    ctx.fillRect(Math.round(p.x - px / 2), y - px, px, px);
    ctx.fillRect(Math.round(p.x - px * 1.5), y, px * 3, px);
    ctx.fillRect(Math.round(p.x - px / 2), y + px, px, px);
    ctx.restore();
  }
  const list = D.bullets.map(b => { const q = env.screenOf(b.x, b.y); return { x: q.x, y: q.y, vx: b.vx, vy: b.vy, type: 'enemy-machine-gun' }; });
  if (list.length) env.drawMissiles(ctx, list, true);
}

// An F-15's missile: like a pilot's (it follows, a hard turn dodges it).
function allyMissile(f, target) {
  const h = headingTo(f, target), nose = dirOf(h);
  const m = { id: `a${_nextId++}`, x: f.x + nose.x * 0.5, y: f.y + nose.y * 0.5, h, age: 0, ally: true };
  // Our F-15 against a real player: only a picture (its game fires its own).
  if (f.side === 'me') D.mine.push(m); else D.theirs.push(m);
  env.sound('shot');
}

// The An-225's bombs: side by side across the target's path.
function dropBombs(f, spot, th) {
  const side = { x: Math.cos(th), y: Math.sin(th) };
  for (let i = 0; i < ALLY.bombs; i++) {
    const o = (i - (ALLY.bombs - 1) / 2) * ALLY.bombGap;
    D.bombs.push({ side: f.side, sx: f.x, sy: f.y, x: spot.x + side.x * o, y: spot.y + side.y * o,
      t: -i * 140, T: ALLY.bombFallMs, id: `n${_nextId++}` });
  }
  env.allyDrop?.('an225', env.screenOf(f.x, f.y));
}

function updateBombs(realMs, now, meBusy, foeBusy) {
  for (let i = D.bombs.length - 1; i >= 0; i--) {
    const b = D.bombs[i];
    if (!b) break;   // the round ended meanwhile (the lists were emptied)
    if (D.frozen?.[b.side]) continue;   // its pilot is answering: it waits in the air
    b.t += realMs;
    if (b.t < b.T) continue;
    D.bombs.splice(i, 1);
    D.blasts.push({ x: b.x, y: b.y, t: 0, gl: {} });
    env.boom(env.screenOf(b.x, b.y), true);
    for (const k of [...D.barrels]) if (dist(k, b) < ALLY.bombRadius) boomBarrel(k, true, now);
    if (D.over || !counts(b.side)) continue;
    const target = targetOf(b.side);
    if (!target || dist(b, target) > ALLY.bombRadius) continue;
    if (b.side === 'foe') { if (!meBusy && env.playing()) hurtMe(now, b.id); }
    else if (!foeBusy) hurtFoe(now);
  }
  for (const k of D.blasts) k.t += realMs;
  D.blasts = D.blasts.filter(k => k.t < 750);
}

// The red circles where the bombs will fall (under the planes).
function drawBombZones(ctx) {
  const ps = env.planeSize();
  for (const b of D.bombs) {
    if (b.t < 0) continue;
    const p = env.screenOf(b.x, b.y), r = ALLY.bombRadius * ps, q = Math.min(1, b.t / b.T);
    const pulse = 0.5 + 0.5 * Math.sin(b.t / 60);
    ctx.save();
    const zone = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    zone.addColorStop(0, `rgba(255,40,30,${0.3 + 0.25 * q})`);
    zone.addColorStop(0.55, `rgba(255,50,30,${0.12 + 0.12 * q})`);
    zone.addColorStop(1, `rgba(255,50,30,${0.05 + 0.08 * q})`);
    ctx.fillStyle = zone;
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = `rgba(255,70,40,${0.5 + 0.4 * pulse})`;
    ctx.lineWidth = Math.max(2, ps * 0.045);
    ctx.setLineDash([ps * 0.14, ps * 0.09]);
    ctx.stroke();
    ctx.restore();
  }
}

// The allies in the air, the falling bombs and their blasts.
function drawAllies(ctx, now) {
  drawSoldiers(ctx);
  const ps = env.planeSize();
  const W = env.width(), H = env.height();
  const off = (p, m) => p.x < -m || p.y < -m || p.x > W + m || p.y > H + m;
  for (const f of D.flights) {
    if (f.t < 0) continue;
    const p = env.screenOf(f.x, f.y);
    const size = ps * (f.kind === 'an225' ? 3.2 : f.kind === 'c17' ? 2.3 : 1.15);
    if (off(p, size)) continue;
    const a = f.phase === 'leave' ? Math.max(0, 1 - (f.out || 0) / 4500) : Math.min(1, f.t / 400);
    ctx.save();
    ctx.globalAlpha = a * (f.frozen ? 0.55 : 1);   // waiting for its pilot's answer
    ctx.imageSmoothingEnabled = false;
    // The sheets are drawn nose up: turned by its heading, the nose points
    // where it flies (0 = up), rolling in its turns.
    const key = f.kind === 'c17' ? (f.phase === 'drop' ? 'c17-drop' : 'c17-fly') : f.kind === 'an225' ? 'enemy-an225' : 'enemy-f15-v1';
    drawFrame(ctx, key, allyFrame(f), p.x, p.y, size, size, { rotate: f.h });
    // Whose side it is on: a small green (ours) or red (theirs) tag.
    ctx.globalAlpha = a * 0.95;
    ctx.textAlign = 'center';
    ctx.font = `${env.mobile() ? 7 : 8}px 'Press Start 2P', monospace`;
    ctx.fillStyle = f.side === 'me' ? '#5ee87a' : '#ff5a5a';
    ctx.shadowColor = '#000'; ctx.shadowBlur = 4;
    ctx.fillText(f.side === 'me' ? (fr() ? 'ALLIÉ' : 'ALLY') : (fr() ? 'ENNEMI' : 'ENEMY'), p.x, p.y - size * (f.kind === 'escort' ? 0.55 : 0.32));
    ctx.restore();
  }
  for (const b of D.bombs) {
    if (b.t < 0) continue;
    // Spinning, it grows as if it rose toward the screen, then falls back
    // down onto its spot (like the An-225's bombs of the levels).
    const q = Math.min(1, b.t / b.T), e = q * q * (3 - 2 * q), lift = Math.sin(q * Math.PI);
    const s = env.screenOf(b.sx + (b.x - b.sx) * e, b.sy + (b.y - b.sy) * e);
    const size = ps * (0.45 + 1.0 * lift);
    ctx.save();
    ctx.globalAlpha = 0.4 + 0.3 * lift;
    const glow = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, size * 0.75);
    glow.addColorStop(0, 'rgba(255,220,90,0.9)'); glow.addColorStop(1, 'rgba(255,80,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(s.x, s.y, size * 0.75, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    drawFrame(ctx, 'nuke-pivot', Math.floor(b.t / 50) % 12, s.x, s.y, size, size);
    ctx.restore();
  }
  const gentle = gentleFx();
  for (const k of D.blasts) {
    const p = env.screenOf(k.x, k.y), r = (k.r || ALLY.bombRadius) * ps * (k.r ? 0.6 : 1), q = Math.min(1, k.t / 750);
    if (gentle) { drawGlitterBurst(ctx, p.x, p.y, r * 2, q, k.gl); continue; }
    ctx.save();
    ctx.fillStyle = `rgba(255,200,60,${(1 - q) * 0.5})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, r * (0.6 + 0.8 * q), 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = `rgba(255,80,0,${(1 - q) * 0.9})`;
    ctx.lineWidth = Math.max(3, ps * 0.08);
    ctx.beginPath(); ctx.arc(p.x, p.y, r * (0.4 + 1.3 * q), 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
}

// The allies of a real player, sent by its game: drawn here; its F-15 and
// its bombs hurt our plane (our game decides our hits).
function foeAllyMessage(msg) {
  const id = String(msg.kind || '');
  if (!ALLY_BY_ID[id] || !useAlly(D.ally.foe, id)) return;   // never more than its uses
  const x = Number(msg.x), y = Number(msg.y), h = Number(msg.h);
  const from = [x, y, h].every(Number.isFinite) ? { x, y, h } : { x: D.foe.x, y: D.foe.y, h: D.foe.h };
  spawnFlight(id, 'foe', from, Number(msg.n) || undefined);
  env.allyCalled?.(id, false);
}

// Steering while out of the red circle: back toward the centre (-1..1).
export function duelSteer(input) {
  if (!D || !D.outside) return input;
  const me = env.me();
  const want = headingTo(me, { x: 0, y: 0 });
  return Math.max(-1, Math.min(1, angDiff(want, env.heading()) / 0.35));
}

// Is the other pilot busy with a question? (Its plane cannot be hit then.)
function cruise(b, dt) {
  const d = dirOf(b.h);
  b.x += d.x * PLANE_SPEED * dt;
  b.y += d.y * PLANE_SPEED * dt;
  b.turnRate = 0;
}

// ── THE BOT ─────────────────────────────────────────────────────────────────
// It flies like a plane (same speed, a little slower turns). It keeps a
// medium distance from the player (circling around), turns back before the
// red circle, and dodges the missiles it sees coming: a hard turn across the
// missile's path. How often it sees them in time grows with the level.
function updateBot(dt, me, now) {
  const b = D.foe, s = D.bot;
  let want = null;
  if (b.dodge && now < b.dodge.until) want = b.dodge.h;
  else {
    b.dodge = null;
    for (const m of D.mine) {
      if (m.seenBy || m.age < DUEL.missileArmMs) continue;
      const d = dist(m, b);
      if (m.lost || d > 2.9 || Math.abs(angDiff(headingTo(m, b), m.h)) > 0.8) continue;
      m.seenBy = true;
      if (Math.random() >= s.dodge) continue;   // did not see it in time
      // across the missile's path, on the side the plane already leans to
      const side = angDiff(b.h, m.h) >= 0 ? 1 : -1;
      b.dodge = { h: m.h + side * Math.PI * 0.55, until: now + 1300 };
      want = b.dodge.h;
      break;
    }
    if (want == null) {
      const d = dist(b, me);
      const toMe = headingTo(b, me);
      // A missile of the player in the air that it has not seen: it keeps its
      // nose on the player (and flies into it).
      const unseen = D.mine.some(m => !m.lost);
      if (Math.hypot(b.x, b.y) > duelArenaRadius() - 1.8) want = headingTo(b, { x: 0, y: 0 });
      else if (unseen) want = toMe + Math.sin(now / 700 + b.wobbleSeed) * s.wobble * 0.5;
      else if (d < 4) want = toMe + Math.PI * 0.75 * b.circle;     // too close: away
      else if (d > 8) want = toMe + Math.sin(now / 900 + b.wobbleSeed) * s.wobble;   // too far: closer
      else want = toMe + Math.PI / 2 * b.circle;                   // circle around
    }
  }
  const maxT = PLANE_TURN * s.turn * dt;
  const turn = Math.max(-maxT, Math.min(maxT, angDiff(want, b.h)));
  if (now < (b.spinUntil || 0)) {   // BROUILLAGE: it spins, no steering
    b.h = angDiff(b.h + (b.spinDir || 1) * DUEL.jamSpinRate * dt, 0);
    b.turnRate = b.spinDir || 1;
  } else {
    b.h = angDiff(b.h + turn, 0);
    b.turnRate = maxT > 0 ? turn / maxT : 0;
  }
  const d = dirOf(b.h);
  b.x += d.x * PLANE_SPEED * dt;
  b.y += d.y * PLANE_SPEED * dt;
  // now and then it circles the other way
  if (now > (b.nextFlip || 0)) { b.nextFlip = now + 6000 + Math.random() * 6000; if (b.nextFlip && Math.random() < 0.5) b.circle = -b.circle; }
}

// ── MYSTERY ITEMS AGAINST THE OTHER PILOT ───────────────────────────────────
// game/mystery.js calls these through game.js (DUEL_ITEMS). Our game sees
// the hit on the other plane; the bot's hearts are counted here, a real
// player's game gets the hit in duel_state "ie" and counts its own hearts.
// Is this pilot answering a question now? (Its gadgets wait meanwhile.)
// Ours: our game knows; the bot: its answer has not come yet; a real
// player: its game says it in duel_state ("q").
function sideAnswering(side) {
  if (!D || D.over || D.set.pause) return false;
  if (side === 'me') return !!env.answering?.();
  if (D.bot) { const r = D.round; return !!r.shownAt && !r.waiting && !r.foeDone; }
  return !!D.foe.q;
}
const itemLive = () => !!D && !D.over && !D.set.pause && D.foe.seen && !D.foe.left && D.foe.hp > 0;
// BROUILLAGE on our plane: the turn it makes (rad per second), or 0.
export function duelSpin() {
  if (!D || D.over || D.set.pause || performance.now() >= D.spinUntil) return 0;
  return D.spinDir * DUEL.jamSpinRate;
}
export const duelSpinning = () => duelSpin() !== 0;
// How long the aimed items last in a duel (frames at 60 a second), or 0.
export function duelItemFrames(key) {
  if (key === 'torch') return Math.round(DUEL.torchMs * 0.06);
  if (key === 'laser') return Math.round(DUEL.laserMs * 0.06);
  return 0;
}
// The other plane on the screen, for the aimed items (null: nothing to hit).
export function duelFoeTarget() {
  if (!itemLive()) return null;
  const p = env.screenOf(D.foe.x, D.foe.y);
  return { x: p.x, y: p.y, r: env.planeSize() * 0.32 };
}
// The other pilot gets an item's hit: the bot here, a real player by message.
function sendItem(k) {
  if (D.mode !== 'online') return;
  D.itemEv.push({ id: ++D.itemSeq, k, at: performance.now() });
  sendState(true);
}
function itemDamage(kind, now) {
  const f = D.foe, p = env.screenOf(f.x, f.y);
  if (shielded('foe', now)) { env.spark(p); return false; }   // THE SHIELD stops it
  if (D.bot) return hurtFoe(now);
  if (now < f.hitUntil) return false;
  f.hitUntil = now + DUEL.hitImmuneMs;   // it blinks here (its own game counts the heart)
  env.boom(p, false);
  env.foeHit();
  sendItem(kind);
  return true;
}
// CHALUMEAU / LASER touching the other plane (at most a heart every 2 s).
export function duelItemHit(kind) {
  if (!itemLive()) return false;
  const now = performance.now();
  if (now < (D.itemGap[kind] || 0)) return false;
  D.itemGap[kind] = now + DUEL.itemHitGapMs;
  return itemDamage(kind, now);
}
// An item that acts at once: BROUILLAGE and ÉCLAIR. true = the duel used it
// (game/mystery.js does nothing more with it).
export function duelUseItem(key) {
  if (!D) return false;
  if (key !== 'jam' && key !== 'lightning') return false;
  if (!itemLive()) return true;   // nobody to hit: used for nothing
  const now = performance.now(), f = D.foe;
  if (key === 'jam') {
    f.spinUntil = now + DUEL.jamSpinMs;
    f.spinDir = Math.random() < 0.5 ? -1 : 1;
    env.spark(env.screenOf(f.x, f.y));
    sendItem('jam');
  } else {
    D.bolts.push({ x: f.x, y: f.y, t: now, seed: Math.random() * 1000 });
    env.thunder?.();
    itemDamage('bolt', now);
  }
  return true;
}
// A real player's items on our plane (duel_state "ie").
function itemMessage(msg, now) {
  if (!Array.isArray(msg.ie)) return;
  for (const ev of msg.ie.slice(0, 12)) {
    const id = Number(ev?.[0]), k = String(ev?.[1] || '');
    if (!Number.isFinite(id) || D.itemSeen.has(id)) continue;
    D.itemSeen.add(id);
    const me = env.me();
    if (k === 'jam') {
      D.spinUntil = now + DUEL.jamSpinMs;
      D.spinDir = Math.random() < 0.5 ? -1 : 1;
      env.spark(env.screenOf(me.x, me.y));
      env.jammedMe?.();
      continue;
    }
    if (k === 'bolt') { D.bolts.push({ x: me.x, y: me.y, t: now, seed: Math.random() * 1000 }); env.thunder?.(); }
    if (k !== 'bolt' && k !== 'torch' && k !== 'laser') continue;
    if (shielded('me', now)) { env.spark(env.screenOf(me.x, me.y)); continue; }
    hurtMe(now, 'i' + id);
  }
}
// ÉCLAIR: a pixel lightning bolt from the top of the screen down to the plane.
function drawBolts(ctx, now) {
  for (const b of D.bolts) {
    const p = env.screenOf(b.x, b.y), k = (now - b.t) / 450;
    const px = Math.max(3, Math.round(env.planeSize() * 0.06));
    const pts = [];
    let x = p.x + Math.sin(b.seed) * px * 6;
    for (let y = -20, i = 0; y < p.y; y += px * 5, i++) {
      pts.push([x, y]);
      x += (Math.sin(b.seed + i * 2.7) * 2.2) * px;
    }
    pts.push([p.x, p.y]);
    ctx.save();
    ctx.globalAlpha = k < 0.15 ? 1 : Math.max(0, 1 - (k - 0.15) / 0.85);
    ctx.lineJoin = 'miter';
    for (const [w, c] of [[px * 3, '#3a1d00'], [px * 1.8, '#ffe14d'], [px * 0.7, '#ffffff']]) {
      ctx.strokeStyle = c; ctx.lineWidth = w;
      ctx.beginPath(); pts.forEach(([a, y], i) => (i ? ctx.lineTo(a, y) : ctx.moveTo(a, y))); ctx.stroke();
    }
    ctx.restore();
  }
}

// ── ONLINE ──────────────────────────────────────────────────────────────────
function sendState(force = false) {
  if (!D || D.mode !== 'online') return;
  const now = performance.now();
  if (!force && now < D.nextSend) return;
  D.nextSend = now + DUEL.sendMs;
  const me = env.me();
  wsSend({ type: 'duel_state', x: +me.x.toFixed(3), y: +me.y.toFixed(3), h: +env.heading().toFixed(3),
    tn: +(env.turn?.() || 0).toFixed(2), sh: Math.max(0, Math.round(D.shield.me - now)),
    be: D.barrelEv.map(e => [e.id, e.e]), ie: D.itemEv.map(e => [e.id, e.k]),
    ...(barrelOwner() ? { bl: D.barrels.map(b => [b.id, +b.x.toFixed(2), +b.y.toFixed(2)]) } : {}), zc: Math.round(D.zone), hp: D.hp, s: D.set.n, r: D.round.n, done: D.round.myDone, shot: !!D.round.myShot, q: !!env.answering(), aircraft: G.activeAircraft });
}

// Its plane follows the place it sends, predicted between two messages.
function followOnline(now) {
  const f = D.foe;
  if (!f.seen) return;
  const ahead = Math.min(400, now - (f.stateAt || now)) / 1000;
  const k = Math.min(1, 0.25 * (env.step() || 1));
  f.x += (f.tx + f.vx * ahead - f.x) * k;
  f.y += (f.ty + f.vy * ahead - f.y) * k;
  const dh = angDiff(f.th, f.h) * Math.min(1, 0.2 * (env.step() || 1));
  f.h = angDiff(f.h + dh, 0);
  // Its own stick (sent with its place), else guessed from its heading.
  f.turnRate = Number.isFinite(f.tn) ? f.tn : Math.max(-1, Math.min(1, dh * 30));
}

function ensureHandlers() {
  if (_handlersReady) return;
  _handlersReady = true;
  wsOn('duel_state', msg => {
    if (!D || D.mode !== 'online') return;
    const f = D.foe, now = performance.now();
    const x = Number(msg.x), y = Number(msg.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    const dt = (now - (f.stateAt || 0)) / 1000;
    if (f.seen && dt > 0.03 && dt < 1.5) { f.vx = (x - f.tx) / dt; f.vy = (y - f.ty) / dt; } else { f.vx = f.vy = 0; }
    if (!f.seen) { f.x = x; f.y = y; f.h = Number(msg.h) || 0; f.seen = true; }
    f.tx = x; f.ty = y; f.th = Number(msg.h) || 0;
    f.tn = Number.isFinite(msg.tn) ? Math.max(-1, Math.min(1, msg.tn)) : undefined;
    f.stateAt = now; f.lastSeen = now;
    // Its hearts: only those of the round being played (not an old message).
    const sameSet = (Number(msg.s) || 1) === D.set.n && !D.set.pause;
    if (sameSet && Number.isFinite(msg.hp)) f.hp = Math.max(0, Math.min(DUEL.lives, msg.hp | 0));
    if (sameSet) barrelMessage(msg);
    if (sameSet) itemMessage(msg, now);
    // THE SHRINKING CIRCLE: the guest follows the host's round clock (same circle).
    if (sameSet && D.session.role === 'guest' && Number.isFinite(msg.zc) && Math.abs(msg.zc - D.zone) > 400) D.zone = Math.max(0, msg.zc);
    // Its shield (its game decides it): seen on its plane here.
    if (sameSet && Number.isFinite(msg.sh)) D.shield.foe = now + Math.max(0, Math.min(DUEL.shieldMaxMs + DUEL.shieldAfterMs, msg.sh));
    f.q = !!msg.q;
    if (typeof msg.aircraft === 'string' && msg.aircraft) f.aircraft = msg.aircraft;
    // Rounds (in case a duel_done / duel_round message was lost).
    const r = Number(msg.r) || 0;
    if (r === D.round.n && msg.done && !D.round.foeDoneAt && !D.round.waiting) D.round.foeDoneAt = now;
    if (D.session.role === 'guest') {
      if (r > D.round.n) { D.pendingRound = Math.max(D.pendingRound, r); tryAdvance(); }
    } else if (r === D.round.n && msg.done && !D.round.foeDone) { D.round.foeDone = true; D.round.foeShot = !!msg.shot; tryAdvance(); }
    if (sameSet && f.hp <= 0 && !D.over) endSet(true);
  });
  wsOn('duel_done', msg => {
    if (!D || D.mode !== 'online') return;
    if ((Number(msg.r) || 0) !== D.round.n) return;
    if (!D.round.foeDoneAt && !D.round.waiting) D.round.foeDoneAt = performance.now();
    if (D.session.role === 'guest') return;
    D.round.foeDone = true;
    D.round.foeShot = !!msg.shot;
    tryAdvance();
  });
  wsOn('duel_round', msg => {
    if (!D || D.mode !== 'online' || D.session.role !== 'guest') return;
    D.pendingRound = Math.max(D.pendingRound, Number(msg.r) || 0);
    D.pendingGap = Math.max(0, Math.min(8000, Number(msg.gap) || DUEL.dodgeMs));
    tryAdvance();
  });
  wsOn('duel_shot', msg => {
    if (!D || D.mode !== 'online' || D.over || D.set.pause || (Number(msg.s) || 1) !== D.set.n) return;
    const x = Number(msg.x), y = Number(msg.y), h = Number(msg.h);
    if (![x, y, h].every(Number.isFinite)) return;
    D.theirs.push({ id: String(msg.id || ''), x, y, h, age: 0 });
    env.sound('shot');
  });
  wsOn('duel_ally', msg => {
    if (!D || D.mode !== 'online' || D.over || D.set.pause || (Number(msg.s) || 1) !== D.set.n) return;
    foeAllyMessage(msg);
  });
  // The other game was hit by one of my missiles.
  wsOn('duel_hit', msg => {
    if (!D || D.mode !== 'online' || D.over || D.set.ended || (Number(msg.s) || 1) !== D.set.n) return;
    const i = D.mine.findIndex(m => m.id === String(msg.id || ''));
    if (i >= 0) D.mine.splice(i, 1);
    D.foe.hp = Math.max(0, D.foe.hp - 1);
    D.foe.hitUntil = performance.now() + DUEL.hitImmuneMs;
    env.boom(env.screenOf(D.foe.x, D.foe.y), D.foe.hp <= 0);
    env.foeHit();
  });
  // The other pilot lost their last heart: we win this round.
  wsOn('duel_over', msg => {
    if (!D || D.mode !== 'online' || D.over || D.set.ended || (Number(msg.s) || 1) !== D.set.n) return;
    D.foe.hp = 0;
    env.boom(env.screenOf(D.foe.x, D.foe.y), true);
    endSet(true);
  });
  // The other pilot left (closed the game, lost the connection): we win.
  wsOn('coop_partner_left', () => {
    if (!D || D.mode !== 'online' || D.over) return;
    D.foe.left = true;
    env.notice(fr() ? `${D.foe.name} a quitté le duel.` : `${D.foe.name} left the duel.`);
    finish(true, { forfeit: true });
  });
}

// ── THE END ─────────────────────────────────────────────────────────────────
function finish(won, { forfeit = false } = {}) {
  if (!D || D.over) return;
  D.over = true;
  D.theirs = [];
  D.bombs = D.bombs.filter(b => b.side === 'me');
  const real = D.mode === 'online';
  if (won && real) addDuelWin();
  env.finish({ won, real, forfeit, foeName: D.foe.name, foeAircraft: D.foe.aircraft, wins: duelWins(), bonusCoins: won ? DUEL.winBonusCoins : 0,
    rounds: [D.set.me, D.set.foe] });
}

// ── DRAWING ─────────────────────────────────────────────────────────────────
// The red dotted circle, under the planes.
export function drawDuelArena(ctx, now) {
  if (!D || !env) return;
  const c = env.screenOf(0, 0), r = duelArenaRadius() * env.planeSize();
  const lw = Math.max(3, env.planeSize() * 0.07);
  ctx.save();
  // THE SHRINKING CIRCLE: where it is going (thin white dots) while it shrinks.
  const k = shrinkK(), warn = D.zone > DUEL.shrinkAfterMs - DUEL.shrinkWarnMs;
  if (warn && k < 1) {
    ctx.setLineDash([lw * 1.5, lw * 2.5]);
    ctx.lineWidth = Math.max(2, lw * 0.6);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.arc(c.x, c.y, DUEL.shrinkMinRadius * env.planeSize(), 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.lineWidth = lw * 2.2;
  ctx.strokeStyle = 'rgba(80,0,0,0.35)';
  ctx.beginPath(); ctx.arc(c.x, c.y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([lw * 4, lw * 3]);
  ctx.lineDashOffset = -now / 40;
  ctx.lineWidth = lw;
  ctx.strokeStyle = D.outside ? (Math.floor(now / 180) % 2 ? '#ffe14d' : '#ff2a2a') : '#ff2a2a';
  ctx.beginPath(); ctx.arc(c.x, c.y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

// The game's own pixel heart (the HUD's), faded when lost.
let _heartImg = null;
function heartImg() {
  if (!_heartImg && typeof Image !== 'undefined') { _heartImg = new Image(); _heartImg.src = '/assets/fx/Iteam/heart-full.png'; }
  return _heartImg;
}
function drawHearts(ctx, x, y, size, hp) {
  const img = heartImg();
  if (!img?.complete || !img.naturalWidth) return;
  const s = Math.max(14, Math.round(size * 0.3)), gap = s + 2;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  for (let i = 0; i < DUEL.lives; i++) {
    const hx = Math.round(x + (i - (DUEL.lives - 1) / 2) * gap - s / 2);
    ctx.globalAlpha = i < hp ? 1 : 0.3;
    ctx.drawImage(img, hx, Math.round(y - s / 2), s, s);
  }
  ctx.restore();
}

// The opponent's plane, its hearts and name, and every missile.
// THE SHIELD around the other plane: a blue pixel bubble (blinking in its
// last second), with its seconds left. Its own pilot does not see it.
function drawFoeShield(ctx, p, size, leftMs, now) {
  if (leftMs < 1000 && Math.floor(now / 110) % 2 === 0) return;
  const r = size * 0.74, px = Math.max(3, Math.round(size * 0.075));
  const pulse = 0.5 + 0.5 * Math.sin(now / 160);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = 0.26 + 0.1 * pulse;
  ctx.fillStyle = '#4fc8ff';
  ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
  // The rim: a ring of square pixels (16-bit look), dark edge then bright.
  ctx.globalAlpha = 1;
  const n = Math.max(28, Math.round(r * 2 * Math.PI / px));
  for (const [k, col, w] of [[1, '#0b2a4a', px + 2], [0, null, px]]) {
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + now / 1400;
      ctx.fillStyle = col || (i % 5 === 0 ? '#ffffff' : '#8ae6ff');
      ctx.fillRect(Math.round(p.x + Math.cos(a) * r - w / 2), Math.round(p.y + Math.sin(a) * r - w / 2), w, w);
    }
    void k;
  }
  // Its seconds left, under the bubble.
  const label = `${fr() ? 'BOUCLIER' : 'SHIELD'} ${Math.ceil(leftMs / 1000)}`;
  ctx.textAlign = 'center';
  ctx.font = `${env.mobile() ? 8 : 10}px 'Press Start 2P', monospace`;
  ctx.lineWidth = 3; ctx.strokeStyle = '#0b2a4a';
  ctx.strokeText(label, p.x, p.y + r + px + 12);
  ctx.fillStyle = '#8ae6ff';
  ctx.fillText(label, p.x, p.y + r + px + 12);
  ctx.restore();
}

// BROUILLÉ: a blinking tag and radar static around a jammed plane.
function drawJamTag(ctx, p, size, now, label = true) {
  const px = Math.max(2, Math.round(size * 0.04));
  ctx.save();
  ctx.fillStyle = Math.floor(now / 120) % 2 ? '#9fd8ff' : '#ffffff';
  for (let i = 0; i < 8; i++) {
    const a = now / 180 + i * 0.785, r = size * (0.42 + 0.08 * Math.sin(now / 90 + i));
    ctx.fillRect(Math.round(p.x + Math.sin(a) * r), Math.round(p.y - Math.cos(a) * r), px * 2, px);
  }
  if (label) {
    ctx.textAlign = 'center';
    ctx.font = `${env.mobile() ? 7 : 9}px 'Press Start 2P', monospace`;
    ctx.fillStyle = '#9fd8ff';
    ctx.shadowColor = '#000'; ctx.shadowBlur = 4;
    ctx.fillText(fr() ? 'BROUILLÉ' : 'JAMMED', p.x, p.y + size * 0.62);
  }
  ctx.restore();
}

export function drawDuel(ctx, now) {
  if (!D || !env) return;
  drawBolts(ctx, now);
  if (duelSpinning()) { const me = env.me(); drawJamTag(ctx, env.screenOf(me.x, me.y), env.planeSize(), now, false); }
  const size = env.planeSize();
  const f = D.foe;
  const mk = (m, enemy) => { const p = env.screenOf(m.x, m.y), d = dirOf(m.h); return { x: p.x, y: p.y, vx: d.x, vy: d.y, type: enemy ? 'enemy-homing' : 'duel', enemyStyle: !enemy, boltFrame: 0 }; };
  env.drawMissiles(ctx, D.mine.map(m => mk(m, false)), false);
  env.drawMissiles(ctx, D.theirs.map(m => mk(m, true)), true);
  drawAllies(ctx, now);
  if (f.seen && !(D.over && f.hp <= 0)) {
    const p = env.screenOf(f.x, f.y);
    const stale = D.mode === 'online' && (f.left || now - f.lastSeen > 3000);
    const blink = now < f.hitUntil && Math.floor(now / 100) % 2 === 0;
    env.drawPlane(ctx, f.aircraft, p.x, p.y, size, stale ? 0.3 : blink ? 0.35 : 1, f.h, f.turnRate);
    if (shielded('foe', now)) drawFoeShield(ctx, p, size, D.shield.foe - now, now);
    if (now < (f.spinUntil || 0)) drawJamTag(ctx, p, size, now);
    const hy = p.y - size * 0.62;
    drawHearts(ctx, p.x, hy, size, f.hp);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = `bold ${env.mobile() ? 8 : 10}px 'Press Start 2P', monospace`;
    ctx.fillStyle = '#ff6b6b';
    ctx.shadowColor = '#000';
    ctx.shadowBlur = 5;
    ctx.fillText(f.name, p.x, hy - Math.max(14, size * 0.3) * 0.85);
    ctx.restore();
  }
  // Top of the screen: the score of hearts, and what we wait for.
  const W = env.width();
  const y0 = env.height() * 0.135;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = `${env.mobile() ? 8 : 11}px 'Press Start 2P', monospace`;
  ctx.shadowColor = '#000';
  ctx.shadowBlur = 6;
  ctx.fillStyle = '#ffffff';
  const youTxt = fr() ? 'TOI' : 'YOU';
  // The round (best of 3) and the rounds won: TOI 1 - 0 BOT.
  ctx.save();
  ctx.fillStyle = '#ffe14d';
  ctx.font = `${env.mobile() ? 7 : 9}px 'Press Start 2P', monospace`;
  ctx.fillText(`ROUND ${Math.min(D.set.n, DUEL.roundsToWin * 2 - 1)}/${DUEL.roundsToWin * 2 - 1}`, W / 2, y0 - (env.mobile() ? 14 : 18));
  ctx.restore();
  ctx.fillText(`${youTxt}  ${D.set.me} - ${D.set.foe}  ${f.name}`, W / 2, y0);
  drawHearts(ctx, W / 2 - size * 1.25, y0 + size * 0.36, size, D.hp);
  drawHearts(ctx, W / 2 + size * 1.25, y0 + size * 0.36, size, f.hp);
  const r = D.round;
  if (!D.over && now < D.fireFlashUntil) {
    ctx.save();
    ctx.font = `${env.mobile() ? 16 : 22}px 'Press Start 2P', monospace`;
    ctx.fillStyle = Math.floor(now / 120) % 2 ? '#ffe14d' : '#ff6b2b';
    ctx.fillText(fr() ? 'FEU !' : 'FIRE!', W / 2, env.height() * 0.3);
    ctx.restore();
  }
  if (!D.over && r.myDone && !r.foeDone) {
    ctx.fillStyle = Math.floor(now / 400) % 2 ? '#ffe14d' : '#ffffff';
    ctx.fillText(fr() ? `${f.name} RÉPOND…` : `${f.name} IS ANSWERING…`, W / 2, y0 + size * 0.9);
  }
  // THE SHRINKING CIRCLE: the warning, then 3 s of "it shrinks".
  const zw = D.zone - (DUEL.shrinkAfterMs - DUEL.shrinkWarnMs);
  if (!D.over && !D.set.pause && !D.outside && zw > 0 && zw < DUEL.shrinkWarnMs + 3000) {
    const soon = zw < DUEL.shrinkWarnMs;
    ctx.fillStyle = Math.floor(now / 300) % 2 ? '#ff2a2a' : '#ffffff';
    ctx.fillText(soon
      ? (fr() ? `LE CERCLE RÉTRÉCIT DANS ${Math.ceil((DUEL.shrinkWarnMs - zw) / 1000)}` : `THE CIRCLE SHRINKS IN ${Math.ceil((DUEL.shrinkWarnMs - zw) / 1000)}`)
      : (fr() ? 'LE CERCLE RÉTRÉCIT !' : 'THE CIRCLE IS SHRINKING!'), W / 2, env.height() * 0.42);
  }
  if (duelSpinning()) {
    ctx.fillStyle = Math.floor(now / 200) % 2 ? '#9fd8ff' : '#ffffff';
    const gap = env.mobile() ? 14 : 18;
    ctx.fillText(fr() ? 'BROUILLÉ !' : 'JAMMED!', W / 2, env.height() * 0.34);
    ctx.fillText(fr() ? 'TON AVION TOURNE' : 'YOUR PLANE SPINS', W / 2, env.height() * 0.34 + gap);
  }
  if (D.outside && !D.over) {
    ctx.fillStyle = Math.floor(now / 250) % 2 ? '#ff2a2a' : '#ffe14d';
    ctx.fillText(fr() ? 'RETOURNE DANS L’ARÈNE !' : 'BACK INTO THE ARENA!', W / 2, env.height() * 0.42);
  }
  ctx.restore();
}

// The opponent for the marker on the edge of the screen (free flight).
export function duelFoeMarker() {
  if (!D || !D.foe.seen || D.foe.left || (D.over && D.foe.hp <= 0)) return null;
  const p = env.screenOf(D.foe.x, D.foe.y);
  return { x: p.x, y: p.y, aircraft: D.foe.aircraft, h: D.foe.h, shield: shielded('foe') };
}

// Tests (headless probes): a barrel between the two planes (k: share of the
// way from our plane), to see a missile blow it up.
export function duelBarrelForTest(k = 0.5) {
  if (!D || !env) return false;
  const me = env.me();
  D.barrels.push({ id: D.set.n * 1000 + (++D.barrelSeq), x: me.x + (D.foe.x - me.x) * k, y: me.y + (D.foe.y - me.y) * k, t: 0 });
  return true;
}

// Tests (headless probes): a short summary of the duel.
export function duelDebug() {
  if (!D) return null;
  const me = env?.me?.();
  return {
    hp: D.hp, foeHp: D.foe.hp, round: D.round.n, myDone: D.round.myDone, foeDone: D.round.foeDone,
    mine: D.mine.length, theirs: D.theirs.length, over: D.over, outside: D.outside,
    me: me && [+me.x.toFixed(2), +me.y.toFixed(2)], foe: [+D.foe.x.toFixed(2), +D.foe.y.toFixed(2)],
    h: env?.heading?.(), loot: D.loot.length, clock: Math.round(D.clock), zone: Math.round(D.zone), frozen: D.frozen, bombT: D.bombs.map(b => Math.round(b.t)), flightT: D.flights.map(f => Math.round(f.t)), spin: Math.max(0, Math.round(D.spinUntil - performance.now())), foeSpin: Math.max(0, Math.round((D.foe.spinUntil || 0) - performance.now())), itemIds: [...D.itemSeen], radius: +duelArenaRadius().toFixed(2), set: [D.set.n, D.set.me, D.set.foe, D.set.pause],
    flights: D.flights.map(f => `${f.side}:${f.kind}:${f.phase}:f${allyFrame(f)}${f.ammo != null ? `:a${f.ammo}` : ''}`), bombs: D.bombs.length, soldiers: D.soldiers.length, bullets: D.bullets.length, barrels: D.barrels.length, barrelIds: D.barrels.map(b => b.id).sort().join(','), push: [+D.push.vx.toFixed(2), +D.push.vy.toFixed(2)], shield: [Math.max(0, Math.round(D.shield.me - performance.now())), Math.max(0, Math.round(D.shield.foe - performance.now()))], held: [D.held.mine, D.held.bot],
    ally: Object.fromEntries(Object.entries(D.ally.me).map(([k, v]) => [k, v.left])),
    foeAlly: Object.fromEntries(Object.entries(D.ally.foe).map(([k, v]) => [k, v.left])),
  };
}
