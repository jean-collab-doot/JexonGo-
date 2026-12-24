import { $ } from '../utils/dom.js';
import { uiIcon } from '../utils/icons.js';
import { G } from '../state.js';
import { applyI18n, t, getLang, numLocale } from '../i18n.js';
import { save, load } from '../utils/storage.js';
import { updateSelectedPlaneShowcase, lobbyPlanes } from './menu.js';
import { AIRCRAFT } from '../data/aircraft.js';
import { makeBottomSheet } from '../utils/bottomsheet.js';
import { BIOMES, BIOME_META } from '../data/levels.js';
import { weatherOptionsForBiome } from '../data/weather.js';
import { schoolYearOfLevel, topicFromSchoolYear, numberRangeMaxForYear } from '../systems/school-questions.js';
import { decimalSettings } from '../game/decimals.js';
import { getExerciseChoice, choiceLabel, categoryName } from '../systems/exercise-choice.js';
import { showExercisePicker } from './exercise-picker.js';

// Same 4 operations/colors the old standalone "PRATIQUE" popup
// (#practice-select in index.html, now retired) used to show.
// Practice "numbers from 1 to N" field limits.
const PRACTICE_NUMBER_MIN = 5;
const PRACTICE_NUMBER_MAX = 1000;
const GUEST_NUMBER_MAX = 10;   // practice without an account (same as main.js)
let _guestRangeSet = false;    // G.practiceNumberMax holds the guest's 10, not the saved range

const PRACTICE_OPS = [
  { op: '+', symbol: '+', color: '#00e84b', labelKey: 'add' },
  { op: '-', symbol: '−', color: '#60a5fa', labelKey: 'sub' },
  { op: '*', symbol: '×', color: '#ff8c00', labelKey: 'mul' },
  { op: '/', symbol: '÷', color: '#a855f7', labelKey: 'div' },
  // Fractions / percentages: questions of the player's school year
  // (game/fractions.js, game/percentages.js), same order as the topic screen.
  { op: 'frac', symbol: '1/2', color: '#eab308', labelKey: 'fractions' },
  { op: 'pct', symbol: '%', color: '#ec4899', labelKey: 'percentages' },
  // Decimal numbers (game/decimals.js), from CM2 / 5e année: their own
  // settings open under the grid when ticked (renderDecimalPanel).
  { op: 'dec', symbol: '3,5', color: '#22d3ee', labelKey: 'decimals' },
  { op: '^', symbol: 'x²', color: '#f43f5e', labelKey: 'expo' },
  { op: 'alg', symbol: 'x=?', color: '#14b8a6', labelKey: 'algebra' },
];

// Difficulty picks which level of the chosen world practice plays: early,
// middle or late (enemy speed/count/fire rate scale with the level). Boss
// levels (x0) are skipped.
const PRACTICE_DIFFICULTIES = [
  { id: 'easy',   labelKey: 'diffEasy',   levelOffset: 1 },
  { id: 'normal', labelKey: 'diffNormal', levelOffset: 5 },
  { id: 'hard',   labelKey: 'diffHard',   levelOffset: 9 },
];

export function practiceLevelNumber() {
  const biomeIdx = Math.max(0, BIOMES.indexOf(G.practiceBiome));
  const diff = PRACTICE_DIFFICULTIES.find(d => d.id === G.practiceDifficulty) || PRACTICE_DIFFICULTIES[1];
  return biomeIdx * 10 + diff.levelOffset;
}

let _nav = null;

// Training ◀︎ ▶︎: every plane, like the lobby. An owned plane becomes the
// active one; a plane not owned yet is only shown (grey) with a note that it
// is bought in the lobby. Practice always flies G.activeAircraft.
let _trainingPreview = null;

function renderTrainingPlane() {
  const img = $('training-selected-plane');
  if (_trainingPreview && G.unlockedAircraft.includes(_trainingPreview)) _trainingPreview = null;
  if (!_trainingPreview) updateSelectedPlaneShowcase(img, null);
  else if (img) {
    img.src = `/assets/hangar/${_trainingPreview}.webp`;
    img.dataset.plane = _trainingPreview;
  }
  img?.classList.toggle('is-locked', !!_trainingPreview);
  let note = $('training-plane-note');
  if (!note && img) {
    note = document.createElement('div');
    note.id = 'training-plane-note';
    note.className = 'jx-plane-note';
    img.parentElement.appendChild(note);
  }
  if (!note) return;
  note.classList.toggle('hidden', !_trainingPreview);
  if (_trainingPreview) {
    const fr = getLang() === 'fr';
    note.innerHTML = `<b>${AIRCRAFT[_trainingPreview].name.toUpperCase()}</b><span>${fr ? 'À acheter dans le lobby' : 'Buy it in the lobby'}</span>`;
  }
}

function cycleTrainingPlane(dir) {
  const list = lobbyPlanes();
  const cur = list.indexOf(_trainingPreview || G.activeAircraft);
  const next = list[((cur === -1 ? 0 : cur) + dir + list.length) % list.length];
  if (G.unlockedAircraft.includes(next)) {
    G.activeAircraft = next;
    save('activeAircraft', next);
    _trainingPreview = null;
    updateSelectedPlaneShowcase($('menu-selected-plane'), null);
  } else {
    _trainingPreview = next;
  }
  renderTrainingPlane();
}

export function initTraining(nav) {
  _nav = nav;

  const sheet = $('training-sheet');
  const sheetApi = sheet ? makeBottomSheet(sheet, { onOpen: renderTrainingSheet }) : null;
  // The drawer's own grip is an invisible hit-area (see the lobby/shop
  // drawers' grip treatment), so this button is the one visible, discoverable
  // way to reach practice setup - it just opens the drawer now instead of
  // the old separate full-screen popup.
  $('btn-training-practice')?.addEventListener('click', () => sheetApi?.open());

  // Carousel: Lobby › Shop › Training — Training is the end of the line now,
  // no forward arrow into Hangar (Hangar is still reachable via the lobby's
  // pull-up drawer).
  $('btn-training-page-left')?.addEventListener('click', () => nav.toShop('prev'));

  $('btn-training-plane-prev')?.addEventListener('click', () => cycleTrainingPlane(-1));
  $('btn-training-plane-next')?.addEventListener('click', () => cycleTrainingPlane(1));
}

// Full practice-session setup (operations, difficulty, biome, weather,
// lives, timer, start) lives right
// in this drawer - the standalone "PRATIQUE" button + its full-screen
// popup were retired in favor of this single spot, so there's only one
// place to configure and launch a practice session instead of two.
function renderTrainingSheet() {
  const body = $('training-sheet-body');
  if (!body) return;
  // Only the topics and numbers of the player's class (school-questions.js:
  // no × ÷ before CE2, up to 20 in CP...); unknown class: everything.
  const year = schoolYearOfLevel(G.schoolLevel || '') || Number(G.playerGrade) || 0;
  const ops = PRACTICE_OPS.filter(({ op }) => !year || year >= topicFromSchoolYear(op));
  const numberMax = year ? numberRangeMaxForYear(year) : PRACTICE_NUMBER_MAX;
  G.practiceOps = (G.practiceOps || []).filter(op => ops.some(item => item.op === op));
  if (!G.practiceOps.length) G.practiceOps = ops.filter(item => ['+', '-', '*', '/'].includes(item.op)).map(item => item.op);
  if (G.practiceNumberMax > numberMax) {
    G.practiceNumberMax = numberMax;
    save('practiceNumberMax', numberMax);
  }

  // "Tout mélanger": the practice operations of the class (as before).
  const exChoice = getExerciseChoice();
  // Without an account: very easy + and - up to 10, nothing to choose (the
  // level and exercises are chosen in the questionnaire, once signed in).
  const guest = !G.playerRegistered;
  const fr = getLang() === 'fr';
  const exLabel = guest ? (fr ? 'Additions et soustractions faciles' : 'Easy additions and subtractions')
    : choiceLabel(exChoice, fr) || categoryName('mix', fr);
  if (exChoice.cat === 'mix') G.practiceOps = ops.map(item => item.op);
  if (guest) G.practiceOps = ['+', '-'];
  // Signed in since: the player's own saved range again.
  else if (_guestRangeSet) { _guestRangeSet = false; G.practiceNumberMax = load('practiceNumberMax', 0); }
  body.innerHTML = `
    <div class="practice-subtitle">${getLang() === 'fr' ? 'MES EXERCICES' : 'MY EXERCISES'}</div>
    <div class="practice-ex-row">
      <span class="practice-ex-label">${exLabel}</span>
      <button id="btn-training-exercises" class="practice-timer-btn ptb-active" type="button">${guest ? `${uiIcon('lock')} ${fr ? 'COMPTE' : 'ACCOUNT'}` : (fr ? 'CHANGER' : 'CHANGE')}</button>
    </div>

    <div class="practice-hearts-row">
      <span class="practice-hearts-label">${t('heartsLives')}</span>
      <button id="btn-training-hearts" class="practice-hearts-btn" type="button"></button>
    </div>

    <div class="practice-timer-row">
      <span class="practice-timer-label">${getLang() === 'fr' ? 'PLEIN D’ESSENCE' : 'FULL TANK'}</span>
      <div class="practice-timer-btns" id="training-fuel-btns">
        <button class="practice-timer-btn" type="button" data-full-fuel="1">${getLang() === 'fr' ? 'OUI' : 'YES'}</button>
        <button class="practice-timer-btn" type="button" data-full-fuel="0">${getLang() === 'fr' ? 'NON' : 'NO'}</button>
      </div>
    </div>

    <div class="practice-timer-row">
      <span class="practice-timer-label">${t('practiceDifficulty')}</span>
      <div class="practice-timer-btns" id="training-diff-btns">
        ${PRACTICE_DIFFICULTIES.map(d => `<button class="practice-timer-btn" type="button" data-value="${d.id}">${t(d.labelKey)}</button>`).join('')}
      </div>
    </div>

    <div class="practice-timer-row"${exChoice.cat === 'mix' && !guest ? '' : ' hidden'}>
      <span class="practice-timer-label">${getLang() === 'fr' ? 'NOMBRES' : 'NUMBERS'}</span>
      <label class="practice-number-field">
        <span>${getLang() === 'fr' ? 'de 0 à' : 'from 0 to'}</span>
        <input id="training-number-max" class="practice-number-input" type="number" inputmode="numeric"
          min="${PRACTICE_NUMBER_MIN}" max="${numberMax}" placeholder="?"
          value="${G.practiceNumberMax || ''}">
      </label>
    </div>

    <div class="practice-timer-row">
      <span class="practice-timer-label">${t('practiceBiome')}</span>
      <div class="practice-timer-btns" id="training-biome-btns">
        ${BIOMES.map(b => `<button class="practice-timer-btn" type="button" data-value="${b}">${getLang() === 'fr' ? BIOME_META[b].labelFr : BIOME_META[b].label}</button>`).join('')}
      </div>
    </div>

    <div class="practice-timer-row">
      <span class="practice-timer-label">${t('practiceWeather')}</span>
      <div class="practice-timer-btns" id="training-weather-btns"></div>
    </div>

    <div class="practice-timer-row">
      <span class="practice-timer-label">${uiIcon('clock')} ${getLang() === 'fr' ? 'CHRONO' : 'TIMER'}</span>
      <div class="practice-timer-btns" id="training-timer-btns">
        ${[5, 10, 15, 30, 0].map(s => `<button class="practice-timer-btn" type="button" data-time="${s}">${s === 0 ? '∞' : s + 's'}</button>`).join('')}
      </div>
    </div>

    <button id="btn-training-start" class="btn btn-primary practice-start-btn" type="button">${t('start')}</button>
  `;

  // MES EXERCICES: what practice asks (screens/exercise-picker.js).
  body.querySelector('#btn-training-exercises').addEventListener('click', () => {
    if (guest) { window._openConnectPrompt?.('level'); return; }
    showExercisePicker({ onDone: () => renderTrainingSheet() });
  });

  const heartsBtn = body.querySelector('#btn-training-hearts');
  const syncHearts = () => {
    heartsBtn.textContent = G.practiceHearts ? t('on') : t('off');
    heartsBtn.classList.toggle('poh-active', G.practiceHearts);
    heartsBtn.classList.toggle('poh-inactive', !G.practiceHearts);
  };
  syncHearts();
  heartsBtn.addEventListener('click', () => { G.practiceHearts = !G.practiceHearts; syncHearts(); });

  // PLEIN D'ESSENCE: OUI = the tank never empties (no gauge, as before);
  // NON = the fuel works as in the levels (gauge, cans, leaks, tanker).
  if (G.practiceFullFuel === undefined) G.practiceFullFuel = load('practiceFullFuel', true) !== false;
  const fuelBtns = [...body.querySelectorAll('[data-full-fuel]')];
  const syncFuel = () => fuelBtns.forEach(b => b.classList.toggle('ptb-active', (b.dataset.fullFuel === '1') === G.practiceFullFuel));
  syncFuel();
  fuelBtns.forEach(b => b.addEventListener('click', () => {
    G.practiceFullFuel = b.dataset.fullFuel === '1';
    save('practiceFullFuel', G.practiceFullFuel);
    syncFuel();
  }));

  const timerBtns = [...body.querySelectorAll('#training-timer-btns .practice-timer-btn')];
  const syncTimerBtns = () => {
    timerBtns.forEach(btn => {
      const val = btn.dataset.time === '0' ? null : Number(btn.dataset.time);
      btn.classList.toggle('ptb-active', val === G.practiceTimeLimit);
    });
  };
  syncTimerBtns();
  timerBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      G.practiceTimeLimit = btn.dataset.time === '0' ? null : Number(btn.dataset.time);
      save('practiceTimeLimit', G.practiceTimeLimit);
      syncTimerBtns();
    });
  });

  // Difficulty / biome / weather: one active button per row.
  const bindChoiceRow = (rowId, getValue, setValue) => {
    const row = body.querySelector(rowId);
    const sync = () => row.querySelectorAll('.practice-timer-btn').forEach(btn => {
      btn.classList.toggle('ptb-active', btn.dataset.value === String(getValue() ?? ''));
    });
    row.onclick = e => {
      const btn = e.target.closest('.practice-timer-btn');
      if (!btn) return;
      setValue(btn.dataset.value || null);
      sync();
    };
    sync();
  };

  bindChoiceRow('#training-diff-btns', () => G.practiceDifficulty, v => {
    G.practiceDifficulty = v;
    save('practiceDifficulty', v);
  });

  const renderWeatherBtns = () => {
    const options = weatherOptionsForBiome(G.practiceBiome);
    // A weather picked for another biome falls back to AUTO.
    if (G.practiceWeather && !options.some(w => w.id === G.practiceWeather)) {
      G.practiceWeather = null;
      save('practiceWeather', null);
    }
    const fr = getLang() === 'fr';
    body.querySelector('#training-weather-btns').innerHTML =
      `<button class="practice-timer-btn" type="button" data-value="">${t('weatherAuto')}</button>`
      + options.map(w => `<button class="practice-timer-btn" type="button" data-value="${w.id}">${uiIcon(w.icon)} ${fr ? w.labelFr : w.label}</button>`).join('');
    bindChoiceRow('#training-weather-btns', () => G.practiceWeather, v => {
      G.practiceWeather = v;
      save('practiceWeather', v);
    });
  };

  bindChoiceRow('#training-biome-btns', () => G.practiceBiome, v => {
    G.practiceBiome = v;
    save('practiceBiome', v);
    renderWeatherBtns();
  });
  renderWeatherBtns();

  // Typed number range: empty = the difficulty's usual numbers; otherwise
  // whole numbers from 5 to the class maximum (anything else blocks START
  // until fixed).
  const numberInput = body.querySelector('#training-number-max');
  const readNumberMax = () => {
    const raw = numberInput.value.trim();
    if (!raw) return 0;
    const n = Number(raw);
    return Number.isInteger(n) && n >= PRACTICE_NUMBER_MIN && n <= numberMax ? n : null;
  };
  numberInput.addEventListener('input', () => {
    const n = readNumberMax();
    numberInput.classList.toggle('pni-invalid', n === null);
    if (n === null) return;
    G.practiceNumberMax = n;
    save('practiceNumberMax', n);
  });

  body.querySelector('#btn-training-start').addEventListener('click', () => {
    if (G.practiceOps.length === 0) return;
    if (guest) {
      // Only for this game (not saved): the player's own range stays as it was.
      G.practiceOps = ['+', '-'];
      _guestRangeSet = true;
      G.practiceNumberMax = GUEST_NUMBER_MAX;
      _nav?.toGame(practiceLevelNumber(), true);
      return;
    }
    if (readNumberMax() === null) {
      numberInput.classList.add('pni-invalid');
      numberInput.focus();
      return;
    }
    _nav?.toGame(practiceLevelNumber(), true);
  });
}

export function renderTraining() {
  const coinsEl = $('training-coins');
  const xpEl = $('training-xp');
  if (coinsEl) coinsEl.textContent = (G.coins || 0).toLocaleString(numLocale());
  if (xpEl) xpEl.textContent = (G.xp || 0).toLocaleString(numLocale());
  _trainingPreview = null;
  renderTrainingPlane();
  const sheet = $('training-sheet');
  if (sheet) { sheet.style.transform = ''; sheet.classList.add('is-collapsed'); sheet.classList.remove('is-open'); }
  applyI18n();
}

// Decimal-number settings (game/decimals.js), shown while "Nombres à
// virgule" is ticked: operations (one or more), digits after the point
// (1 or 2) and size (up to 10 or 100). Saved (G.decimalSettings) and used
// in the levels too.
function renderDecimalPanel() {
  const panel = $('training-dec-panel');
  if (!panel) return;
  const on = (G.practiceOps || []).includes('dec');
  panel.hidden = !on;
  if (!on) return;
  const fr = getLang() === 'fr';
  const s = decimalSettings(G.decimalSettings);
  const opBtn = (op, sym) => `<button type="button" class="practice-timer-btn${s.ops.includes(op) ? ' ptb-active' : ''}" data-dec-op="${op}">${sym}</button>`;
  const oneBtn = (key, val, label) => `<button type="button" class="practice-timer-btn${s[key] === val ? ' ptb-active' : ''}" data-dec-${key}="${val}">${label}</button>`;
  panel.innerHTML = `
    <div class="practice-dec-title">${fr ? 'NOMBRES À VIRGULE' : 'DECIMALS'}</div>
    <div class="practice-timer-row">
      <span class="practice-timer-label">${fr ? 'OPÉRATIONS' : 'OPERATIONS'}</span>
      <div class="practice-timer-btns">${opBtn('+', '+')}${opBtn('-', '−')}${opBtn('*', '×')}${opBtn('/', '÷')}</div>
    </div>
    <div class="practice-timer-row">
      <span class="practice-timer-label">${fr ? 'APRÈS LA VIRGULE' : 'AFTER THE POINT'}</span>
      <div class="practice-timer-btns">${oneBtn('places', 1, fr ? '1 chiffre (3,5)' : '1 digit (3.5)')}${oneBtn('places', 2, fr ? '2 chiffres (3,25)' : '2 digits (3.25)')}</div>
    </div>
    <div class="practice-timer-row">
      <span class="practice-timer-label">${fr ? 'TAILLE' : 'SIZE'}</span>
      <div class="practice-timer-btns">${oneBtn('max', 10, fr ? 'jusqu’à 10' : 'up to 10')}${oneBtn('max', 100, fr ? 'jusqu’à 100' : 'up to 100')}</div>
    </div>`;
  const store = next => {
    G.decimalSettings = decimalSettings(next);
    save('decimalSettings', G.decimalSettings);
    renderDecimalPanel();
  };
  panel.querySelectorAll('[data-dec-op]').forEach(b => b.addEventListener('click', () => {
    const op = b.dataset.decOp;
    const ops = s.ops.includes(op) ? s.ops.filter(o => o !== op) : [...s.ops, op];
    if (!ops.length) return;   // at least one operation stays ticked
    store({ ...s, ops });
  }));
  panel.querySelectorAll('[data-dec-places]').forEach(b => b.addEventListener('click', () => store({ ...s, places: Number(b.dataset.decPlaces) })));
  panel.querySelectorAll('[data-dec-max]').forEach(b => b.addEventListener('click', () => store({ ...s, max: Number(b.dataset.decMax) })));
}
