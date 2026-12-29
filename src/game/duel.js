// ── DUEL (lobby DUEL button, screens/multiplayer.js) ─────────────────────────
// Two planes face to face in free flight, inside a red dotted circle (the
// arena, much smaller than the free-flight map). No enemy planes: only the two
// pilots, the mystery boxes, the airdrop crates and the coins. Each pilot has 3 hearts; a right
// answer fires a missile at the other plane. The missile follows its target
// but turns slower than a plane: a hard turn always dodges it.
// Each pilot answers the questions of the level they chose, and the questions
// come at the same time: the next one only when both have answered (rounds).
// Everything is "the base of the base": no plane ability, no upgrade, no
// missile power, no extra heart, whatever plane was chosen (game.js).
// The opponent is a bot of the player's level, or a real player (the same
// Supabase Realtime room and code as before, online/coop-realtime.js).
//
// Positions are in "plane sizes" in the world shared by the two games (the
// same on a phone and a computer), like the old co-op in free flight.
import { G } from '../state.js';
import { coopSend as wsSend, coopOn as wsOn } from '../online/coop-realtime.js';
import { load, save } from '../utils/storage.js';
import { getLang } from '../i18n.js';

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
  // Things to pick up in the red circle (fly into them):
  boxes: 7,               // mystery boxes on the map at the same time
  crates: 3,              // airdrop crates (parachute) at the same time
  boxRespawnMs: 3500,     // a new box this long after one is taken
  crateRespawnMs: 7000,   // a new crate this long after one is taken
  pickupReach: 0.62,      // plane sizes: how close the plane must fly
  crateShieldMs: 8000,    // airdrop protection bubble: this long
};

// Mystery box items in a duel (game/mystery.js rollItem): only these.
export const DUEL_ITEMS = ['shield', 'flares', 'jam', 'life'];

// A random place inside the red circle (coins, mystery boxes).
export function duelArenaSpot() {
  const a = Math.random() * Math.PI * 2;
  const r = DUEL.arenaRadius * 0.8 * Math.sqrt(Math.random());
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
  };
  // The circle starts full of boxes and crates (not on the two planes).
  for (let i = 0; i < DUEL.boxes; i++) spawnLoot('box', [mySpot, foeSpot]);
  for (let i = 0; i < DUEL.crates; i++) spawnLoot('crate', [mySpot, foeSpot]);
  if (D.mode === 'online') ensureHandlers();
}

export function stopDuel() { D = null; }

// ── ROUNDS: the questions come at the same time ─────────────────────────────
// 1. Both pilots get a question (each one of their own level).
// 2. A right answer loads one missile; a wrong one (or no answer) loads none.
// 3. Once BOTH have answered: FEU! Every loaded missile leaves at once.
// 4. Time to dodge (no question), then the next question.
// So nobody is shot while busy with the maths, and the slower pilot's
// missile is never wasted.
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
  if (D.mode === 'online') { wsSend({ type: 'duel_done', r: r.n, shot: !!r.myShot }); sendState(true); }
  tryAdvance();
}

function botAnswers() {
  const r = D.round;
  if (r.foeDone) return;
  r.foeDone = true;
  r.foeShot = r.botCorrect;
}

function tryAdvance() {
  if (!D || D.over) return;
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
  const sid = D.sid, until = performance.now() + gapMs;
  // After FEU!: the next question once every missile is gone (or at most gapMs).
  const go = () => {
    if (!D || D.over || D.sid !== sid || D.round.n !== n) return;
    const now = performance.now();
    if (now < until && (D.mine.length || D.theirs.length)) { setTimeout(go, 150); return; }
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
  if (mine || bots) D.fireFlashUntil = performance.now() + 900;
  // Each missile leaves toward the other plane (no aiming needed: the
  // whole game is to dodge), then follows it, slower to turn than a plane.
  if (mine) {
    const me = env.me();
    const h = D.foe.seen && !D.foe.left ? headingTo(me, D.foe) : env.heading();
    const nose = dirOf(h);
    const m = { id: `${_nextId++}`, x: me.x + nose.x * 0.55, y: me.y + nose.y * 0.55, h, age: 0 };
    D.mine.push(m);
    if (D.mode === 'online') wsSend({ type: 'duel_shot', id: m.id, x: +m.x.toFixed(3), y: +m.y.toFixed(3), h: +h.toFixed(3) });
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
// While the target answers a question (or reads its correction) the missile
// does not follow it: it flies straight on and cannot hit it, so nobody is
// shot while busy with the maths. Its fuel counts real time (ms).
function flyMissile(m, target, dt, realMs, homing = true) {
  m.age += realMs;
  if (homing && target && !m.lost && m.age > DUEL.missileArmMs) {
    const off = angDiff(headingTo(m, target), m.h);
    if (Math.abs(off) > DUEL.lockCone) {
      // Dodged: the plane left its seeker. It flies on and soon burns out.
      m.lost = true;
      m.age = Math.max(m.age, DUEL.missileLifeMs - 700);
    } else {
      const maxT = DUEL.missileTurn * dt;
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
  const playing = !D.over && env.playing();
  const meBusy = env.answering();
  const foeBusy = foeAnswering();

  // The opponent's plane (the bot flies straight on during the countdown).
  if (D.bot) { if (playing) updateBot(dt, me, now); else if (!(D.over && D.foe.hp <= 0)) cruise(D.foe, dt); }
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
    if (!flyMissile(m, foe.left ? null : foe, dt, realMs, !foeBusy)) { env.spark(env.screenOf(m.x, m.y)); D.mine.splice(i, 1); continue; }
    if (!D.bot || D.over || foeBusy || dist(m, foe) > DUEL.hitRadius) continue;
    D.mine.splice(i, 1);
    if (now < foe.hitUntil) { env.spark(env.screenOf(m.x, m.y)); continue; }
    foe.hp = Math.max(0, foe.hp - 1);
    foe.hitUntil = now + DUEL.hitImmuneMs;
    env.boom(env.screenOf(foe.x, foe.y), foe.hp <= 0);
    env.foeHit();
    if (foe.hp <= 0) finish(true);
  }
  // Their missiles: at me.
  const jammed = env.jammed();
  for (let i = D.theirs.length - 1; i >= 0; i--) {
    const m = D.theirs[i];
    if (!flyMissile(m, me, dt, realMs, !jammed && !meBusy)) { env.spark(env.screenOf(m.x, m.y)); D.theirs.splice(i, 1); continue; }
    if (D.over) continue;
    const d = dist(m, me);
    // Mystery box flares: a missile close to the plane is caught by a decoy.
    if (d < 1.4 && env.flares()) { env.spark(env.screenOf(m.x, m.y)); D.theirs.splice(i, 1); continue; }
    if (d > DUEL.hitRadius || !playing || meBusy) continue;
    D.theirs.splice(i, 1);
    if (now < D.hitUntil || env.blockHit()) { env.spark(env.screenOf(m.x, m.y)); continue; }
    D.hp = Math.max(0, D.hp - 1);
    D.hitUntil = now + DUEL.hitImmuneMs;
    env.onHit(D.hp);
    if (D.mode === 'online') { wsSend({ type: 'duel_hit', id: m.id }); sendState(true); }
    if (D.hp <= 0) {
      if (D.mode === 'online') wsSend({ type: 'duel_over' });
      finish(false);
    }
  }

  // Out of the arena: the plane turns back in (game.js steers it).
  D.outside = Math.hypot(me.x, me.y) > DUEL.arenaRadius;
  updateLoot(dt, me, now, playing);

  if (D.mode === 'online' && now >= D.nextSend) sendState();
}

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
  for (const l of D.loot) l.t += dt * 60;
  if (!playing || D.over) return;
  for (let i = D.loot.length - 1; i >= 0; i--) {
    const l = D.loot[i];
    if (Math.hypot(l.x - me.x, l.y - me.y) > DUEL.pickupReach) continue;
    D.loot.splice(i, 1);
    D.lootDue.push({ kind: l.kind, at: now + (l.kind === 'box' ? DUEL.boxRespawnMs : DUEL.crateRespawnMs) });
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
export function duelLoot() { return D ? D.loot : []; }
// Drawn under the planes.
export function drawDuelLoot(ctx) {
  if (!D || !env) return;
  for (const l of D.loot) {
    const p = env.screenOf(l.x, l.y);
    if (p.x < -80 || p.y < -80 || p.x > env.width() + 80 || p.y > env.height() + 80) continue;
    if (l.kind === 'box') env.drawBox?.(ctx, p.x, p.y, l.t);
    else env.drawCrate?.(ctx, p.x, p.y, l.t);
  }
}

// Steering while out of the red circle: back toward the centre (-1..1).
export function duelSteer(input) {
  if (!D || !D.outside) return input;
  const me = env.me();
  const want = headingTo(me, { x: 0, y: 0 });
  return Math.max(-1, Math.min(1, angDiff(want, env.heading()) / 0.35));
}

// Is the other pilot busy with a question? (Its plane cannot be hit then.)
function foeAnswering() {
  if (D.bot) return !D.round.foeDone && !D.round.waiting && !!D.round.shownAt;
  return !!D.foe.q;
}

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
      if (Math.hypot(b.x, b.y) > DUEL.arenaRadius - 1.8) want = headingTo(b, { x: 0, y: 0 });
      else if (unseen) want = toMe + Math.sin(now / 700 + b.wobbleSeed) * s.wobble * 0.5;
      else if (d < 4) want = toMe + Math.PI * 0.75 * b.circle;     // too close: away
      else if (d > 8) want = toMe + Math.sin(now / 900 + b.wobbleSeed) * s.wobble;   // too far: closer
      else want = toMe + Math.PI / 2 * b.circle;                   // circle around
    }
  }
  const maxT = PLANE_TURN * s.turn * dt;
  const turn = Math.max(-maxT, Math.min(maxT, angDiff(want, b.h)));
  b.h = angDiff(b.h + turn, 0);
  b.turnRate = maxT > 0 ? turn / maxT : 0;
  const d = dirOf(b.h);
  b.x += d.x * PLANE_SPEED * dt;
  b.y += d.y * PLANE_SPEED * dt;
  // now and then it circles the other way
  if (now > (b.nextFlip || 0)) { b.nextFlip = now + 6000 + Math.random() * 6000; if (b.nextFlip && Math.random() < 0.5) b.circle = -b.circle; }
}

// ── ONLINE ──────────────────────────────────────────────────────────────────
function sendState(force = false) {
  if (!D || D.mode !== 'online') return;
  const now = performance.now();
  if (!force && now < D.nextSend) return;
  D.nextSend = now + DUEL.sendMs;
  const me = env.me();
  wsSend({ type: 'duel_state', x: +me.x.toFixed(3), y: +me.y.toFixed(3), h: +env.heading().toFixed(3),
    hp: D.hp, r: D.round.n, done: D.round.myDone, shot: !!D.round.myShot, q: !!env.answering(), aircraft: G.activeAircraft });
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
  f.turnRate = Math.max(-1, Math.min(1, dh * 30));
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
    f.stateAt = now; f.lastSeen = now;
    if (Number.isFinite(msg.hp)) f.hp = Math.max(0, Math.min(DUEL.lives, msg.hp | 0));
    f.q = !!msg.q;
    if (typeof msg.aircraft === 'string' && msg.aircraft) f.aircraft = msg.aircraft;
    // Rounds (in case a duel_done / duel_round message was lost).
    const r = Number(msg.r) || 0;
    if (D.session.role === 'guest') {
      if (r > D.round.n) { D.pendingRound = Math.max(D.pendingRound, r); tryAdvance(); }
    } else if (r === D.round.n && msg.done && !D.round.foeDone) { D.round.foeDone = true; D.round.foeShot = !!msg.shot; tryAdvance(); }
    if (f.hp <= 0 && !D.over) finish(true);
  });
  wsOn('duel_done', msg => {
    if (!D || D.mode !== 'online' || D.session.role === 'guest') return;
    if ((Number(msg.r) || 0) !== D.round.n) return;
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
    if (!D || D.mode !== 'online' || D.over) return;
    const x = Number(msg.x), y = Number(msg.y), h = Number(msg.h);
    if (![x, y, h].every(Number.isFinite)) return;
    D.theirs.push({ id: String(msg.id || ''), x, y, h, age: 0 });
    env.sound('shot');
  });
  // The other game was hit by one of my missiles.
  wsOn('duel_hit', msg => {
    if (!D || D.mode !== 'online') return;
    const i = D.mine.findIndex(m => m.id === String(msg.id || ''));
    if (i >= 0) D.mine.splice(i, 1);
    D.foe.hp = Math.max(0, D.foe.hp - 1);
    D.foe.hitUntil = performance.now() + DUEL.hitImmuneMs;
    env.boom(env.screenOf(D.foe.x, D.foe.y), D.foe.hp <= 0);
    env.foeHit();
  });
  wsOn('duel_over', () => {
    if (!D || D.mode !== 'online' || D.over) return;
    D.foe.hp = 0;
    env.boom(env.screenOf(D.foe.x, D.foe.y), true);
    finish(true);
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
  const real = D.mode === 'online';
  if (won && real) addDuelWin();
  env.finish({ won, real, forfeit, foeName: D.foe.name, wins: duelWins(), bonusCoins: won ? DUEL.winBonusCoins : 0 });
}

// ── DRAWING ─────────────────────────────────────────────────────────────────
// The red dotted circle, under the planes.
export function drawDuelArena(ctx, now) {
  if (!D || !env) return;
  const c = env.screenOf(0, 0), r = DUEL.arenaRadius * env.planeSize();
  const lw = Math.max(3, env.planeSize() * 0.07);
  ctx.save();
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
export function drawDuel(ctx, now) {
  if (!D || !env) return;
  const size = env.planeSize();
  const f = D.foe;
  const mk = (m, enemy) => { const p = env.screenOf(m.x, m.y), d = dirOf(m.h); return { x: p.x, y: p.y, vx: d.x, vy: d.y, type: enemy ? 'enemy-homing' : 'duel', enemyStyle: !enemy, boltFrame: 0 }; };
  env.drawMissiles(ctx, D.mine.map(m => mk(m, false)), false);
  env.drawMissiles(ctx, D.theirs.map(m => mk(m, true)), true);
  if (f.seen && !(D.over && f.hp <= 0)) {
    const p = env.screenOf(f.x, f.y);
    const stale = D.mode === 'online' && (f.left || now - f.lastSeen > 3000);
    const blink = now < f.hitUntil && Math.floor(now / 100) % 2 === 0;
    env.drawPlane(ctx, f.aircraft, p.x, p.y, size, stale ? 0.3 : blink ? 0.35 : 1, f.h, f.turnRate);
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
  ctx.fillText(`${youTxt}  VS  ${f.name}`, W / 2, y0);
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
  return { x: p.x, y: p.y, aircraft: D.foe.aircraft, h: D.foe.h };
}

// Tests (headless probes): a short summary of the duel.
export function duelDebug() {
  if (!D) return null;
  const me = env?.me?.();
  return {
    hp: D.hp, foeHp: D.foe.hp, round: D.round.n, myDone: D.round.myDone, foeDone: D.round.foeDone,
    mine: D.mine.length, theirs: D.theirs.length, over: D.over, outside: D.outside,
    me: me && [+me.x.toFixed(2), +me.y.toFixed(2)], foe: [+D.foe.x.toFixed(2), +D.foe.y.toFixed(2)],
    h: env?.heading?.(), loot: D.loot.length,
  };
}
