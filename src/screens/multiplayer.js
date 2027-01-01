// DUEL screen (DUEL button of the lobby; it used to be MULTI, co-op).
// The player's plane ("TOI") and the opponent ("ADVERSAIRE") on the hangar
// background, and JOUER opens the choices:
//   - AGAINST A BOT: a bot of the player's level, with a random plane;
//   - AGAINST A REAL PLAYER: CREATE a duel (a 6-character code to share) or
//     JOIN one by typing a friend's code (5 to 7 letters / digits).
// Each pilot picks their own level on the level map (the questions of that
// level). The duel itself: game/duel.js (rules) and screens/game.js.
import { SFX } from '../audio/sound.js';
import { G, startingLives } from '../state.js';
import { getLang, numLocale } from '../i18n.js';
// The duel runs over Supabase Realtime (no game server to host), the same
// rooms and codes as the old co-op.
import { coopConnect as wsConnect, coopSend as wsSend, coopOn as wsOn, coopDisconnect as wsDisconnect, coopRole } from '../online/coop-realtime.js';
import { highestUnlockedLevel } from '../systems/progression.js';
import { TOTAL_LEVELS } from '../data/levels.js';
import { publicPilotName } from '../utils/pilot-name.js';
import { AIRCRAFT } from '../data/aircraft.js';
import { coinIcon } from '../utils/icons.js';
import { DUEL, DUEL_ALLIES, duelWins } from '../game/duel.js';
import { load, save } from '../utils/storage.js';

const CODE_MIN = 5;
const CODE_MAX = 7;

let _nav = null;
let _waiting = false;          // waiting for the opponent (created or joining)
let _handlersReady = false;
let _hostLevel = 1;            // level chosen for the duel we create
let _hostCode = '';            // its code (shown while waiting)
let _joinLevel = 1;            // level chosen by the player who joins

// Highest level this player has unlocked (the same rule as the level map).
function maxUnlockedLevel() {
  return Math.max(1, Math.min(TOTAL_LEVELS,
    highestUnlockedLevel(G.levelStars || {}, G.highestLevel, G.tutorialPlan?.startLevel || 1)));
}

const $ = id => document.getElementById(id);
const fr = () => getLang() === 'fr';
const foeTag = () => (fr() ? 'ADVERSAIRE' : 'OPPONENT');

export function initMultiplayer(nav) {
  _nav = nav;
}

// DUEL mode is the lobby itself (#s-menu.is-multi): same hangar, top bar,
// arrows, minutes tab and HANGAR sheet, plus the opponent beside the
// player's plane. JOUER opens the duel choices; the DUEL button reads SOLO.
export function isMultiLobby() {
  return !!$('s-menu')?.classList.contains('is-multi');
}

// The opponent always matches the size of the player's own lobby plane (its
// width varies per device and per aircraft), so the two read as equals.
let _sizeObserver = null;
function syncPartnerSize() {
  const own = $('menu-selected-plane');
  const p2 = $('mp-lobby-p2');
  if (!own || !p2) return;
  const w = own.getBoundingClientRect().width;
  if (w > 0) p2.style.width = `${Math.round(w)}px`;
}

export function enterMultiplayer() {
  $('s-menu')?.classList.add('is-multi');
  if (!_sizeObserver && window.ResizeObserver && $('menu-selected-plane')) {
    _sizeObserver = new ResizeObserver(syncPartnerSize);
    _sizeObserver.observe($('menu-selected-plane'));
  }
  requestAnimationFrame(syncPartnerSize);
  setPartner(foeTag(), 'f18');
  const youTag = $('mp-you-name');
  if (youTag) youTag.textContent = fr() ? 'TOI' : 'YOU';
  const label = $('jx-multi-label');
  if (label) label.textContent = 'SOLO';
  hideSheet();
}

export function exitMultiplayer() {
  if (!isMultiLobby()) return;
  cancelWaiting();
  hideSheet();
  $('s-menu')?.classList.remove('is-multi');
  const label = $('jx-multi-label');
  if (label) label.textContent = 'DUEL';
}

export function openMultiChoices() {
  // The very first time: the rules first (then the choices).
  if (!load('duelRulesSeen', false)) { save('duelRulesSeen', true); showRules(); return; }
  showChoices();
}

// THE RULES of the duel, in short lines (RÈGLES button of the DUEL sheet).
function showRules() {
  const f = fr();
  const n = DUEL.roundsToWin * 2 - 1;
  const a = Object.fromEntries(DUEL_ALLIES.map(x => [x.id, x]));
  const rules = f ? [
    `Le duel se joue en <b>${n} rounds</b>. Le premier qui gagne <b>${DUEL.roundsToWin} rounds</b> gagne le duel.`,
    `À chaque round, tu as <b>${DUEL.lives} cœurs</b>. Tu perds tes ${DUEL.lives} cœurs : tu perds le round.`,
    `Une question arrive pour vous deux en même temps. Chacun a les questions de <b>son niveau</b>.`,
    `<b>Bonne réponse = 1 missile.</b> Mauvaise réponse : pas de missile, et tu perds <b>1 cœur</b>.`,
    `Quand vous avez répondu tous les deux : <b>FEU !</b> Les missiles partent en même temps.`,
    `Pour esquiver un missile : <b>tourne fort</b>. Un missile, une bombe ou un allié qui te touche : <b>1 cœur</b> de moins.`,
    `Si l'autre a déjà répondu et que tu réponds encore, tu as un <b>bouclier</b> (seul l'autre le voit) : ${DUEL.shieldMaxMs / 1000} secondes au maximum, puis ${DUEL.shieldAfterMs / 1000} secondes après ta réponse. Traîner exprès ne sert à rien : après ${DUEL.shieldMaxMs / 1000} secondes, il disparaît.`,
    `Reste dans le <b>cercle rouge</b>. Si tu sors, ton avion revient tout seul.`,
    `Vole dans les <b>boîtes mystère</b> et les <b>caisses</b> : bouclier, leurres, cœur, bulle, pièces.`,
    `Les objets d'attaque touchent <b>ton adversaire</b> : BROUILLAGE (son avion tourne sur lui-même), CHALUMEAU et LASER (vise-le avec ton nez), ÉCLAIR (la foudre le frappe). Jamais le chalumeau et le laser en même temps.`,
    `Pendant que tu réponds à une question, <b>tes gadgets s'arrêtent</b> (alliés, bombes, parachutistes, objets). Ils repartent quand tu as répondu. Pareil pour ton adversaire.`,
    `Les <b>boutons à droite</b> appellent tes alliés : C-17 (${a.c17.uses} fois, 3 à 12 parachutistes qui tirent sur l'autre avion), ESCORTE (${a.escort.uses} fois, 2 F-15 et 4 missiles), AN-225 (${a.an225.uses} fois, des bombes). Ils se rechargent à chaque round.`,
    `Une bombe tombe dans un <b>cercle rouge</b> au sol : sors du cercle avant qu'elle explose !`,
    `Ton <b>essence</b> baisse quand tu voles. Vole dans les <b>bidons</b> pour faire le plein. Réservoir vide : <b>1 cœur</b> de moins.`,
    `Un missile qui touche un <b>bidon</b> le fait <b>exploser</b> : 1 cœur de moins tout près, et l'explosion repousse les avions autour.`,
    `Un round dure trop longtemps ? Après <b>${Math.round(DUEL.shrinkAfterMs / 1000)} secondes</b>, le <b>cercle rouge rétrécit</b> : les avions sont plus proches et les missiles plus dangereux.`,
    `Dans un duel, tous les avions ont <b>la même force</b>.`,
    `Le gagnant reçoit <b>${DUEL.winBonusCoins} pièces</b>. Gagner contre un vrai joueur compte au podium DUEL.`,
  ] : [
    `The duel is played in <b>${n} rounds</b>. The first to win <b>${DUEL.roundsToWin} rounds</b> wins the duel.`,
    `Each round, you have <b>${DUEL.lives} hearts</b>. Lose your ${DUEL.lives} hearts: you lose the round.`,
    `A question comes for both of you at the same time. Each one gets the questions of <b>their own level</b>.`,
    `<b>Right answer = 1 missile.</b> Wrong answer: no missile, and you lose <b>1 heart</b>.`,
    `When you have both answered: <b>FIRE!</b> The missiles leave at the same time.`,
    `To dodge a missile: <b>turn hard</b>. A missile, a bomb or an ally that hits you: <b>1 heart</b> less.`,
    `If the other pilot has already answered and you are still answering, you get a <b>shield</b> (only they see it): ${DUEL.shieldMaxMs / 1000} seconds at most, then ${DUEL.shieldAfterMs / 1000} seconds after your answer. Stalling on purpose gives nothing: after ${DUEL.shieldMaxMs / 1000} seconds, it is gone.`,
    `Stay inside the <b>red circle</b>. If you fly out, your plane comes back by itself.`,
    `Fly into the <b>mystery boxes</b> and the <b>crates</b>: shield, flares, heart, bubble, coins.`,
    `The attack items hit <b>your opponent</b>: JAMMING (its plane spins out of control), BLOWTORCH and LASER (aim with your nose), LIGHTNING (it gets struck). Never the blowtorch and the laser at the same time.`,
    `While you answer a question, <b>your gadgets stop</b> (allies, bombs, paratroopers, items). They go on once you have answered. The same for your opponent.`,
    `The <b>buttons on the right</b> call your allies: C-17 (${a.c17.uses} times, 3 to 12 paratroopers who shoot at the other plane), ESCORT (${a.escort.uses} times, 2 F-15s and 4 missiles), AN-225 (${a.an225.uses} time, bombs). They reload every round.`,
    `A bomb falls in a <b>red circle</b> on the ground: get out of the circle before it explodes!`,
    `Your <b>fuel</b> goes down while you fly. Fly into the <b>fuel cans</b> to fill up. Empty tank: <b>1 heart</b> less.`,
    `A missile that hits a <b>fuel can</b> makes it <b>explode</b>: 1 heart less right next to it, and the blast pushes the planes around it away.`,
    `A round takes too long? After <b>${Math.round(DUEL.shrinkAfterMs / 1000)} seconds</b>, the <b>red circle shrinks</b>: the planes are closer and the missiles more dangerous.`,
    `In a duel, every plane has <b>the same strength</b>.`,
    `The winner gets <b>${DUEL.winBonusCoins} coins</b>. Beating a real player counts on the DUEL podium.`,
  ];
  const sheet = openSheet(`
    <div class="mp-title">${f ? 'RÈGLES DU DUEL' : 'DUEL RULES'}</div>
    <ol class="mp-rules">${rules.map(r => `<li>${r}</li>`).join('')}</ol>
    <button class="mp-choice mp-choice-small" type="button" data-mp="ok">${f ? "J'AI COMPRIS" : 'GOT IT'}</button>`);
  sheet.querySelector('[data-mp="ok"]').onclick = showChoices;
}

// Kept for hangar.js (it calls it after each tab render).
export function onHangarTabShown() {}

function setPartner(name, aircraft, locked = false) {
  const tag = $('mp-p2-name');
  if (tag) tag.textContent = name;
  const img = $('mp-p2-plane');
  if (img) {
    img.src = `/assets/hangar/${aircraft || 'f18'}.webp`;
    img.classList.toggle('is-locked', locked);
  }
}

function hideSheet() {
  $('mp-sheet')?.classList.add('hidden');
}

function openSheet(html, { closable = true } = {}) {
  const sheet = $('mp-sheet');
  if (!sheet) return null;
  sheet.innerHTML = `<div class="mp-card">${html}</div>`;
  sheet.classList.remove('hidden');
  sheet.onclick = e => { if (closable && e.target === sheet) hideSheet(); };
  return sheet;
}

// Step 1: a bot or a real player.
function showChoices() {
  const f = fr();
  const wins = duelWins();
  const sheet = openSheet(`
    <div class="mp-title">DUEL</div>
    <div class="mp-sub">${f
      ? `Face à face en ${DUEL.roundsToWin * 2 - 1} rounds. ${DUEL.lives} cœurs chacun par round : une bonne réponse = un missile!`
      : `Face to face in ${DUEL.roundsToWin * 2 - 1} rounds. ${DUEL.lives} hearts each per round: a right answer = a missile!`}</div>
    <button class="mp-choice" type="button" data-mp="bot">
      <span class="mp-ico"><img src="/assets/hangar/t6.webp" alt=""><i class="mp-ico-tag">BOT</i></span>
      <span><b>${f ? 'CONTRE UN BOT' : 'AGAINST A BOT'}</b><small>${f ? 'Un bot de ton niveau' : 'A bot of your level'}</small></span>
    </button>
    <button class="mp-choice" type="button" data-mp="real">
      <span class="mp-ico mp-ico-duo"><img src="/assets/hangar/t6.webp" alt=""><img src="/assets/hangar/f18.webp" alt=""></span>
      <span><b>${f ? 'CONTRE UN VRAI JOUEUR' : 'AGAINST A REAL PLAYER'}</b><small>${f ? 'Ton ami te rejoint avec un code' : 'Your friend joins with a code'}</small></span>
    </button>
    <button class="mp-rules-btn" type="button" data-mp="rules">${f ? 'RÈGLES DU DUEL' : 'DUEL RULES'}</button>
    <div class="mp-build">${f ? `Duels gagnés : ${wins.toLocaleString(numLocale())}` : `Duels won: ${wins.toLocaleString(numLocale())}`}</div>
    <button class="mp-cancel" type="button">${f ? 'Annuler' : 'Cancel'}</button>`);
  sheet.querySelector('[data-mp="rules"]').onclick = showRules;
  sheet.querySelector('[data-mp="bot"]').onclick = () => showLevelPicker(startWithBot, showChoices);
  sheet.querySelector('[data-mp="real"]').onclick = showRealPlayer;
  sheet.querySelector('.mp-cancel').onclick = hideSheet;
}

// The bot flies a random plane (no BOT tab any more: everything is the base
// of the base in a duel anyway).
function randomBotPlane() {
  const ids = Object.keys(AIRCRAFT).filter(id => !AIRCRAFT[id].secret);
  return ids[Math.floor(Math.random() * ids.length)] || 't6';
}

function startWithBot(level) {
  hideSheet();
  const aircraft = randomBotPlane();
  G.duelSession = {
    mode: 'bot', role: 'host', myLevel: level,
    foeName: 'BOT', foeAircraft: aircraft, foeLevel: level,
  };
  _nav.toDuel(level);
}

// Pick the level on the solo level map (same worlds, same unlocked levels).
// Back returns to the DUEL lobby with the given sheet reopened.
function showLevelPicker(onPick, onBack) {
  hideSheet();
  _nav.toMapPicker(onPick, () => { _nav.toMulti(); onBack?.(); });
}

// Step 2: create a duel (get a code) or join with a code.
function showRealPlayer() {
  const f = fr();
  const sheet = openSheet(`
    <div class="mp-title">${f ? 'VRAI JOUEUR' : 'REAL PLAYER'}</div>
    <button class="mp-choice" type="button" data-mp="host">
      <span class="mp-ico mp-ico-plus" aria-hidden="true"></span>
      <span><b>${f ? 'CRÉER UN DUEL' : 'CREATE A DUEL'}</b><small>${f ? 'Tu reçois un code à donner à ton ami' : 'You get a code to give your friend'}</small></span>
    </button>
    <div class="mp-join">
      <label for="mp-code">${f ? 'REJOINDRE AVEC UN CODE' : 'JOIN WITH A CODE'}</label>
      <div class="mp-join-row">
        <input id="mp-code" class="mp-code" type="text" autocomplete="off" autocapitalize="characters"
          spellcheck="false" maxlength="${CODE_MAX}" placeholder="4KNDJW">
        <button class="mp-go" type="button" disabled>${f ? 'REJOINDRE' : 'JOIN'}</button>
      </div>
      <small class="mp-hint">${f ? `Code de ${CODE_MIN} à ${CODE_MAX} caractères, puis choisis ton niveau` : `${CODE_MIN} to ${CODE_MAX} characters, then pick your level`}</small>
    </div>
    <button class="mp-cancel" type="button">${f ? '← Retour' : '← Back'}</button>`);
  const input = sheet.querySelector('#mp-code');
  const go = sheet.querySelector('.mp-go');
  const valid = () => input.value.length >= CODE_MIN && input.value.length <= CODE_MAX;
  input.addEventListener('input', () => {
    input.value = input.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, CODE_MAX);
    go.disabled = !valid();
  });
  // Each pilot plays their own level: the one who joins picks it now.
  const join = () => {
    if (!valid()) return;
    const code = input.value;
    showLevelPicker(level => joinGame(code, level), showRealPlayer);
  };
  go.onclick = join;
  input.addEventListener('keydown', e => { if (e.key === 'Enter') join(); });
  sheet.querySelector('[data-mp="host"]').onclick = () => showLevelPicker(createGame, showRealPlayer);
  sheet.querySelector('.mp-cancel').onclick = showChoices;
}

/* global __BUILD_ID__ */
const BUILD_ID = typeof __BUILD_ID__ !== 'undefined' ? __BUILD_ID__ : 'dev';

// Live connection status under the waiting text (coop-realtime.js steps).
function coopStatusText(step, info = {}) {
  const f = fr();
  switch (step) {
    case 'connecting': return f ? 'Connexion au réseau…' : 'Connecting…';
    case 'connected': return f ? 'Connecté ✓' : 'Connected ✓';
    case 'searching': return f
      ? `Connecté ✓ · duel pas encore trouvé (${info.seconds} s)`
      : `Connected ✓ · duel not found yet (${info.seconds}s)`;
    case 'host_seen': return f
      ? `Duel trouvé ✓ · en attente de la réponse de ton ami (${info.seconds} s)`
      : `Duel found ✓ · waiting for your friend to answer (${info.seconds}s)`;
    case 'join_request': return f ? `${info.name} essaie de te rejoindre…` : `${info.name} is trying to join…`;
    default: return '';
  }
}

function showWaiting(title, text, code = '') {
  const f = fr();
  const sheet = openSheet(`
    <div class="mp-title">${title}</div>
    ${code ? `<div class="mp-bigcode">${code}</div>` : ''}
    <div class="mp-wait"><span class="mp-dots"><i></i><i></i><i></i></span>${text}</div>
    <div class="mp-status" aria-live="polite">${_lastStatus}</div>
    <div class="mp-build">v ${BUILD_ID}</div>
    <button class="mp-cancel" type="button">${f ? 'Annuler' : 'Cancel'}</button>`, { closable: false });
  sheet.querySelector('.mp-cancel').onclick = () => { cancelWaiting(); showRealPlayer(); };
}

function showHostCode() {
  showWaiting(fr() ? 'TON CODE' : 'YOUR CODE',
    fr() ? `Ton niveau : ${_hostLevel}. Donne ce code à ton ami, puis reviens ici : garde JexonGo ouvert à l’écran. En attente de ton adversaire...`
      : `Your level: ${_hostLevel}. Give this code to your friend, then come back here: keep JexonGo open on screen. Waiting for your opponent...`, _hostCode);
}

function showError(text) {
  const f = fr();
  const sheet = openSheet(`
    <div class="mp-title">${f ? 'OUPS!' : 'OOPS!'}</div>
    <div class="mp-error">${text}</div>
    <button class="mp-choice mp-choice-small" type="button">${f ? 'RÉESSAYER' : 'TRY AGAIN'}</button>`);
  sheet.querySelector('.mp-choice').onclick = showRealPlayer;
}

let _lastStatus = '';
function ensureHandlers() {
  if (_handlersReady) return;
  _handlersReady = true;
  wsOn('coop_progress', ({ step, ...info }) => {
    if (!_waiting) return;
    _lastStatus = coopStatusText(step, info);
    const el = document.querySelector('#mp-sheet .mp-status');
    if (el) el.textContent = _lastStatus;
  });
  wsOn('coop_created', ({ code }) => {
    if (!_waiting) return;
    _hostCode = code;
    showHostCode();
  });
  // Supabase Realtime could not be reached (offline, blocked network).
  wsOn('coop_unavailable', () => {
    if (!_waiting) return;
    _waiting = false;
    showError(fr() ? 'Connexion impossible. Vérifie Internet et réessaie.' : 'Could not connect. Check your Internet and try again.');
  });
  // The two phones run different versions of the game.
  wsOn('coop_version', ({ name }) => {
    if (!_waiting) return;
    _waiting = false;
    wsDisconnect();
    showError(fr()
      ? `${name || 'Ton ami'} et toi n'avez pas la même version du jeu. Fermez JexonGo et rouvrez-le sur les 2 appareils (le numéro « v » sous le code doit être le même), puis recommencez.`
      : `${name || 'Your friend'} and you don't have the same version of the game. Close JexonGo and open it again on both devices (the "v" number under the code must match), then try again.`);
  });
  wsOn('coop_invalid', () => {
    if (!_waiting) return;
    _waiting = false;
    wsDisconnect();
    showError(fr()
      ? 'Aucun duel trouvé avec ce code. Vérifie chaque caractère, et que ton ami a JexonGo ouvert sur l’écran du code.'
      : 'No duel found with this code. Check each character, and that your friend has JexonGo open on the code screen.');
  });
  wsOn('coop_start', msg => {
    if (!_waiting) return;
    _waiting = false;
    const myLevel = Math.max(1, Number(msg.level) || 1);
    setPartner(msg.partnerName || 'PILOTE', msg.partnerAircraft);
    G.duelSession = {
      mode: 'online', role: coopRole() || 'host', myLevel,
      foeName: msg.partnerName, foeAircraft: msg.partnerAircraft, foeLevel: Number(msg.partnerLevel) || 1,
    };
    showWaiting(fr() ? 'EN GARDE!' : 'EN GARDE!',
      fr() ? `Duel contre ${msg.partnerName} (niveau ${G.duelSession.foeLevel})!` : `Duel against ${msg.partnerName} (level ${G.duelSession.foeLevel})!`);
    setTimeout(() => { hideSheet(); _nav.toDuel(myLevel); }, 1400);
  });
}

async function connect() {
  ensureHandlers();
  try {
    await wsConnect();
    return true;
  } catch (_) {
    _waiting = false;
    showError(fr() ? 'Serveur indisponible. Réessaie plus tard.' : 'Server unavailable. Try again later.');
    return false;
  }
}

async function createGame(level) {
  _lastStatus = '';
  _hostLevel = level;
  _hostCode = '';
  if ($('s-menu')?.classList.contains('hidden')) _nav.toMulti();   // back from the level map
  _waiting = true;
  showWaiting(fr() ? 'CRÉATION...' : 'CREATING...', fr() ? 'Connexion au serveur' : 'Connecting to the server');
  if (!(await connect()) || !_waiting) return;
  wsSend({ type: 'coop_create', name: publicPilotName(G.playerName, 20), aircraft: G.activeAircraft, level: _hostLevel, hearts: startingLives() });
}

async function joinGame(code, level) {
  _lastStatus = '';
  _joinLevel = level;
  if ($('s-menu')?.classList.contains('hidden')) _nav.toMulti();   // back from the level map
  _waiting = true;
  showWaiting(fr() ? 'CONNEXION...' : 'JOINING...', fr()
    ? `Ton niveau : ${_joinLevel}. Recherche du duel. Ton ami doit avoir JexonGo ouvert à l’écran.`
    : `Your level: ${_joinLevel}. Looking for the duel. Your friend must have JexonGo open on screen.`);
  if (!(await connect()) || !_waiting) return;
  wsSend({ type: 'coop_join', code, name: publicPilotName(G.playerName, 20), aircraft: G.activeAircraft,
    maxLevel: maxUnlockedLevel(), level: _joinLevel, hearts: startingLives() });
}

function cancelWaiting() {
  if (!_waiting) return;
  _waiting = false;
  wsSend({ type: 'coop_leave' });
  wsDisconnect();
}

// After a duel (main.js toDuel): VICTOIRE / DÉFAITE, the coins, the wins
// (real players only), REJOUER against the same bot, OK. The JexonGo look of
// the level win screen: yellow card, orange title band, pixel trophy, the two
// planes face to face with the round score, reward tiles, big buttons.
const PIXEL_COLORS = { k: '#7a3a00', y: '#FFC21A', h: '#FFF1A8', o: '#E67612', w: '#ffffff' };
const TROPHY = [
  '..kkkkkkkkkkkk..',
  'kkkhhyyyyyyyokkk',
  'k..khwyyyyyok..k',
  'k..khyyyyyyok..k',
  '.k.khyyyyyyok.k.',
  '..kkhyyyyyyokk..',
  '...khyyyyyyok...',
  '....khyyyyok....',
  '.....kkyykk.....',
  '......kyyk......',
  '......kyok......',
  '.....kkyokk.....',
  '....kyyyyyok....',
  '...kkkkkkkkkk...',
  '...kooooooook...',
  '...kkkkkkkkkk...',
];
const CROWN = [
  'k...k...k',
  'yk.kyk.ky',
  'yykyyykyy',
  'yyyyhyyyy',
  'ooooooooo',
];
// A pixel drawing (one letter = one pixel) as a crisp SVG.
function pixelSvg(rows, cls) {
  let rects = '';
  rows.forEach((row, y) => [...row].forEach((c, x) => {
    if (PIXEL_COLORS[c]) rects += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${PIXEL_COLORS[c]}"/>`;
  }));
  return `<svg class="${cls}" viewBox="0 0 ${rows[0].length} ${rows.length}" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
}

export function showDuelResult(result) {
  if (!result) return;
  const f = fr();
  const won = !!result.won;
  const last = G.lastDuelSession;
  const coins = Math.max(0, result.coins || 0);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const title = won ? (f ? 'VICTOIRE !' : 'VICTORY!') : (f ? 'DÉFAITE' : 'DEFEAT');
  const line = result.forfeit
    ? (f ? `${esc(result.foeName)} a quitté le duel.` : `${esc(result.foeName)} left the duel.`)
    : won ? (f ? `Tu as battu ${esc(result.foeName)} !` : `You beat ${esc(result.foeName)}!`)
      : (f ? `${esc(result.foeName)} a gagné cette fois. Réessaie !` : `${esc(result.foeName)} won this time. Try again!`);
  const bot = last?.mode === 'bot';
  const rounds = Array.isArray(result.rounds) && !result.forfeit ? result.rounds : null;
  const myPlane = G.activeAircraft || 't6';
  const foePlane = result.foeAircraft || last?.foeAircraft || 'f18';
  const pilot = (who, name, plane, winner) => `
    <div class="dr-pilot ${who} ${winner ? 'is-winner' : ''}">
      ${winner ? pixelSvg(CROWN, 'dr-crown') : ''}
      <img src="/assets/hangar/${esc(plane)}.webp" alt="" onerror="this.onerror=null;this.src='/assets/hangar/f18.webp'">
      <b>${who === 'is-me' ? (f ? 'TOI' : 'YOU') : bot ? 'BOT' : (f ? 'ADVERSAIRE' : 'OPPONENT')}</b>
      <small>${esc(name)}</small>
    </div>`;
  const confetti = won ? `<div class="dr-confetti" aria-hidden="true">${Array.from({ length: 16 }, (_, i) =>
    `<i style="--x:${(i * 6.3 + 2) % 100}%;--d:${(i * 0.37) % 2.4}s;--t:${2.4 + (i % 5) * 0.35}s;--c:${['#FFC21A', '#F5931E', '#37C6E8', '#34c35f', '#ffffff', '#ff5a5a'][i % 6]}"></i>`).join('')}</div>` : '';
  const sheet = openSheet(`
    ${confetti}
    <div class="dr-head">
      <i class="dr-spark dr-spark-1"></i><i class="dr-spark dr-spark-2"></i><i class="dr-spark dr-spark-3"></i>
      <div class="dr-title">${title}</div>
    </div>
    <div class="dr-body">
      <div class="dr-trophy">${pixelSvg(TROPHY, 'dr-trophy-img')}</div>
      <div class="dr-sub">${line}</div>
      <div class="dr-vs">
        ${pilot('is-me', publicPilotName(G.playerName, 14) || (f ? 'Pilote' : 'Pilot'), myPlane, won)}
        <div class="dr-score">
          ${rounds ? `<small>ROUNDS</small><b><span class="${won ? 'is-up' : ''}">${rounds[0]}</span><i>-</i><span class="${won ? '' : 'is-up'}">${rounds[1]}</span></b>` : '<b class="dr-vs-word">VS</b>'}
        </div>
        ${pilot('is-foe', bot ? (AIRCRAFT[foePlane]?.name || 'BOT') : (result.foeName || foeTag()), foePlane, !won)}
      </div>
      <div class="dr-rewards">
        <div class="dr-reward">${coinIcon('dr-reward-ico')}<b>+${coins.toLocaleString(numLocale())}</b><small>${f ? 'PIÈCES' : 'COINS'}</small></div>
        ${result.real ? `<div class="dr-reward dr-reward-wins">${pixelSvg(TROPHY, 'dr-reward-ico')}<b>${(result.wins || 0).toLocaleString(numLocale())}</b><small>${f ? 'DUELS GAGNÉS' : 'DUELS WON'}</small></div>` : ''}
      </div>
      ${result.real ? '' : `<div class="dr-note">${f ? 'Contre un bot : la victoire ne compte pas au podium.' : 'Against a bot: the win does not count on the podium.'}</div>`}
      <div class="dr-actions">
        ${bot ? `<button class="dr-btn dr-btn-go" type="button" data-mp="again">${f ? 'REJOUER' : 'PLAY AGAIN'}</button>` : ''}
        <button class="mp-cancel dr-btn dr-btn-alt" type="button">OK</button>
      </div>
    </div>`);
  sheet?.querySelector('.mp-card')?.classList.add('dr-card', won ? 'is-win' : 'is-loss');
  if (won) SFX.buy?.();
  setPartner(result.foeName || foeTag(), foePlane);
  sheet.querySelector('[data-mp="again"]')?.addEventListener('click', () => {
    hideSheet();
    G.duelSession = { ...last, foeAircraft: randomBotPlane() };
    _nav.toDuel(last.myLevel || 1);
  });
  sheet.querySelector('.mp-cancel').onclick = () => { hideSheet(); setPartner(foeTag(), 'f18'); };
}
