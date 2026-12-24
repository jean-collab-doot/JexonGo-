import { SFX } from '../audio/sound.js';
import { G } from '../state.js';
import { t, getLang, setLang, applyI18n } from '../i18n.js';
import { resetIntroBriefing } from './intro-briefing.js';
import { showEquationConfig } from './onboarding.js';
import { openShareGame } from './share-game.js';
import { updateDrawerProfile } from './menu.js';
import { openCreditsPage } from './credits-page.js';

const KEY = 'jexongo_settings';

export const settings = {
  volume:  80,   // 0-100 SFX
  music:   45,   // 0-100 music
  effects: true,
  aimSens:  5,   // 1-10 how fast the aim follows the cursor / aim joystick (game.js)
  moveSens: 5,   // 1-10 how fast the plane moves (game.js)
  aimPadSide: 'right',   // phones / tablets: aim joystick 'right' or 'left' (game.js)
  flightMode: 'free',    // 'free' (turn 360°) or 'straight' (the old mode), game.js
};

export function loadSettings() {
  try {
    const s = localStorage.getItem(KEY);
    if (s) Object.assign(settings, JSON.parse(s));
  } catch (_) {}
  _apply();
}

function _save()  { localStorage.setItem(KEY, JSON.stringify(settings)); }

/** Free flight ('free') or the straight mode ('straight'), saved in
 * jexongo_settings.flightMode (lobby button, new-player intro). */
export function setFlightMode(mode) {
  settings.flightMode = mode === 'straight' ? 'straight' : 'free';
  _save();
  updateFlightButton();
}

// Pictures of the two modes: a plane on a looping arrow (free) or on a
// straight arrow (straight).
// Arrows of each mode around the game's T-6 (first frame of its flight sheet).
const T6_ICON = '<span class="jx-flight-plane" aria-hidden="true"></span>';
const FLIGHT_ICON = {
  free: `<svg viewBox="0 0 40 36"><path d="M20 4a14 14 0 1 1-13.3 9.6" fill="none" stroke="#3a1d00" stroke-width="5" stroke-linecap="round"/><path d="M20 4a14 14 0 1 1-13.3 9.6" fill="none" stroke="#fff3dc" stroke-width="2.6" stroke-linecap="round"/><path d="M2.6 12.6l4.3 4.6 3.6-5.3z" fill="#fff3dc" stroke="#3a1d00" stroke-width="1.4" stroke-linejoin="round"/></svg>${T6_ICON}`,
  straight: `<svg viewBox="0 0 40 36"><path d="M20 34V8" stroke="#3a1d00" stroke-width="5" stroke-linecap="round"/><path d="M20 34V8" stroke="#fff3dc" stroke-width="2.6" stroke-linecap="round"/><path d="M13 10l7-8 7 8z" fill="#fff3dc" stroke="#3a1d00" stroke-width="1.4" stroke-linejoin="round"/></svg>${T6_ICON}`,
};

/** The lobby's PILOTAGE button: the chosen mode's picture and name. */
export function updateFlightButton() {
  const free = settings.flightMode !== 'straight';
  const fr = getLang() === 'fr';
  const label = document.getElementById('jx-flight-label');
  if (label) label.textContent = free ? (fr ? 'LIBRE' : 'FREE') : (fr ? 'DROIT' : 'STRAIGHT');
  const ico = document.getElementById('jx-flight-ico');
  if (ico && ico.dataset.mode !== (free ? 'free' : 'straight')) {
    ico.dataset.mode = free ? 'free' : 'straight';
    ico.innerHTML = FLIGHT_ICON[ico.dataset.mode];
  }
  document.getElementById('btn-lobby-flight')?.classList.toggle('is-straight', !free);
}
function _apply() {
  SFX.setVolume(settings.effects ? settings.volume / 100 : 0);
  SFX.setMusicVolume(settings.music / 100);
}

function _refresh() {
  const sfxSlider = document.getElementById('sett-volume-slider');
  if (sfxSlider) {
    sfxSlider.value = settings.volume;
    sfxSlider.style.setProperty('--pct', settings.volume + '%');
  }
  const sfxVal = document.getElementById('sett-volume-val');
  if (sfxVal) sfxVal.textContent = settings.volume + '%';

  const musicSlider = document.getElementById('sett-music-slider');
  if (musicSlider) {
    musicSlider.value = settings.music;
    musicSlider.style.setProperty('--pct', settings.music + '%');
  }
  const musicVal = document.getElementById('sett-music-val');
  if (musicVal) musicVal.textContent = settings.music + '%';

  updateFlightButton();

  const side = document.getElementById('sett-aim-side');
  if (side) side.textContent = settings.aimPadSide === 'left' ? t('sideLeft') : t('sideRight');

  for (const [key, id] of [['aimSens', 'aim'], ['moveSens', 'move']]) {
    const slider = document.getElementById(`sett-${id}-slider`);
    if (slider) {
      slider.value = settings[key];
      slider.style.setProperty('--pct', ((settings[key] - 1) / 9 * 100) + '%');
    }
    const val = document.getElementById(`sett-${id}-val`);
    if (val) val.textContent = settings[key];
  }

  const eff = document.getElementById('sett-effects');
  if (eff) {
    eff.textContent = settings.effects ? t('on') : t('off');
    eff.classList.toggle('sett-on',  settings.effects);
    eff.classList.toggle('sett-off', !settings.effects);
  }

  const langBtn = document.getElementById('btn-jx-lang');
  if (langBtn) langBtn.textContent = t('jxLangName');
}

function _openDrawer() {
  const panel = document.getElementById('settings-panel');
  if (!panel) return;
  _refresh();
  updateDrawerProfile();
  panel.classList.remove('hidden');
}
function _closeDrawer() {
  const panel = document.getElementById('settings-panel');
  const drawer = panel?.querySelector('.jx-drawer');
  if (drawer) {
    drawer.classList.remove('is-swiping');
    drawer.classList.add('is-closing');
    drawer.style.transform = '';
    setTimeout(() => {
      panel.classList.add('hidden');
      drawer.classList.remove('is-closing');
    }, 200);
  } else {
    panel?.classList.add('hidden');
  }
}

// Swipe the drawer to the right to dismiss it.
function _bindSwipeToClose(drawer) {
  let startX = 0, startY = 0, dx = 0, active = false;
  const REST = 'rotate(-4deg) translateX(6%)';

  drawer.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.target.closest('input, textarea, select, .jx-sub')) return;   // don't fight sliders
    startX = e.clientX; startY = e.clientY; dx = 0; active = true;
  });
  drawer.addEventListener('pointermove', e => {
    if (!active) return;
    const mx = e.clientX - startX;
    const my = e.clientY - startY;
    if (!drawer.classList.contains('is-swiping')) {
      if (Math.abs(mx) < 8 || Math.abs(my) > Math.abs(mx)) return;   // let vertical scroll win
      drawer.classList.add('is-swiping');
    }
    dx = Math.max(0, mx);
    drawer.style.transform = `${REST} translateX(${dx}px)`;
  });
  const end = () => {
    if (!active) return;
    active = false;
    drawer.classList.remove('is-swiping');
    if (dx > 90) { _closeDrawer(); return; }
    drawer.style.transition = 'transform .18s ease-out';
    drawer.style.transform = REST;
    setTimeout(() => { drawer.style.transition = ''; drawer.style.transform = ''; }, 200);
  };
  drawer.addEventListener('pointerup', end);
  drawer.addEventListener('pointercancel', end);
}

export function initSettings() {
  const panel = document.getElementById('settings-panel');

  document.querySelectorAll('.jx-burger').forEach(btn => btn.addEventListener('click', _openDrawer));
  document.getElementById('btn-settings-close')?.addEventListener('click', _closeDrawer);
  panel?.addEventListener('click', e => { if (e.target === panel) _closeDrawer(); });

  const drawer = panel?.querySelector('.jx-drawer');
  if (drawer) _bindSwipeToClose(drawer);

  // Collapsible sub-sections (VOLUME, PROFIL)
  document.querySelectorAll('#settings-panel [data-jx-sub]').forEach(btn => {
    btn.addEventListener('click', () => {
      const sub = document.getElementById(btn.dataset.jxSub);
      sub?.classList.toggle('is-open');
    });
  });

  // CRÉDITS and SE CONNECTER open their own page (the drawer closes).
  document.getElementById('btn-jx-credits')?.addEventListener('click', () => { _closeDrawer(); openCreditsPage(); });
  document.getElementById('btn-jx-connect')?.addEventListener('click', () => { _closeDrawer(); window._openConnectPrompt?.('signin'); });

  // Language
  document.getElementById('btn-jx-lang')?.addEventListener('click', () => {
    setLang(getLang() === 'en' ? 'fr' : 'en');   // setLang calls applyI18n()
    _refresh();
    _refreshVisibleScreen();
  });

  // SFX volume slider
  document.getElementById('sett-volume-slider')?.addEventListener('input', e => {
    settings.volume = Number(e.target.value);
    document.getElementById('sett-volume-val').textContent = settings.volume + '%';
    e.target.style.setProperty('--pct', settings.volume + '%');
    _save(); _apply();
  });
  // Music volume slider
  document.getElementById('sett-music-slider')?.addEventListener('input', e => {
    settings.music = Number(e.target.value);
    document.getElementById('sett-music-val').textContent = settings.music + '%';
    e.target.style.setProperty('--pct', settings.music + '%');
    _save(); _apply();
  });
  // PILOTAGE (the square button in the lobby, under ∞ INFINI): free flight
  // or the straight mode, from the next game. One tap switches.
  document.getElementById('btn-lobby-flight')?.addEventListener('click', () => {
    SFX.click?.();
    setFlightMode(settings.flightMode === 'straight' ? 'free' : 'straight');
  });
  // Aim joystick side (phones / tablets).
  document.getElementById('sett-aim-side')?.addEventListener('click', () => {
    settings.aimPadSide = settings.aimPadSide === 'left' ? 'right' : 'left';
    _save(); _refresh();
  });
  // Control sensitivity sliders (aim and plane), 1-10.
  for (const [key, id] of [['aimSens', 'aim'], ['moveSens', 'move']]) {
    document.getElementById(`sett-${id}-slider`)?.addEventListener('input', e => {
      settings[key] = Number(e.target.value);
      document.getElementById(`sett-${id}-val`).textContent = settings[key];
      e.target.style.setProperty('--pct', ((settings[key] - 1) / 9 * 100) + '%');
      _save();
    });
  }
  document.getElementById('sett-volume-slider')?.addEventListener('change', () => { _save(); _apply(); _refresh(); });
  document.getElementById('sett-music-slider')?.addEventListener('change', () => { _save(); _apply(); _refresh(); });

  // Effects toggle
  document.getElementById('sett-effects')?.addEventListener('click', () => {
    settings.effects = !settings.effects;
    _save(); _refresh(); _apply();
  });

  // BRIFING button: the "how to play" briefing right away, then the same
  // beginner practice as new players (main.js window._startBriefingPractice).
  document.getElementById('btn-replay-briefing')?.addEventListener('click', () => {
    _closeDrawer();
    if (window._startBriefingPractice) window._startBriefingPractice();
    else {
      resetIntroBriefing();
      window._showToast?.(getLang() === 'fr' ? 'Le briefing reviendra au niveau 1.' : 'Briefing will replay on Level 1.');
    }
  });

  // MODIFIER MON NIVEAU ET MES EXERCICES: country, class, exercises and
  // numbers (same screens as the questionnaire), saved in the account, then
  // back to the lobby (main.js window._editLevelAndExercises).
  // Without an account the level and exercises cannot be chosen (the
  // questionnaire comes once an account exists): the sign-in invitation.
  document.getElementById('btn-edit-level')?.addEventListener('click', () => {
    _closeDrawer();
    if (!G.playerRegistered) { window._openConnectPrompt?.('level'); return; }
    window._editLevelAndExercises?.();
  });

  // LIEN DU JEU: the game's address to copy or share (share-game.js).
  document.getElementById('btn-share-game')?.addEventListener('click', () => {
    _closeDrawer();
    openShareGame();
  });

  document.getElementById('btn-change-equations')?.addEventListener('click', () => {
    _closeDrawer();
    if (!G.playerRegistered) { window._openConnectPrompt?.('level'); return; }
    showEquationConfig(() => {
      SFX.playMusic('menu');   // back to the lobby after the (silent) questionnaire
      window._showToast?.(getLang() === 'fr' ? 'Équations enregistrées.' : 'Equations saved.');
    });
  });

  document.getElementById('btn-feedback-menu')?.addEventListener('click', () => {
    _closeDrawer();
    window._showFeedbackPopup?.();
  });

  // Privacy / terms — main.js switches the screen; just close the drawer here.
  document.getElementById('btn-menu-privacy')?.addEventListener('click', _closeDrawer);
  document.getElementById('btn-menu-terms')?.addEventListener('click', _closeDrawer);

  applyI18n();
}

function _refreshVisibleScreen() {
  const visible = id => document.getElementById(id) && !document.getElementById(id).classList.contains('hidden');
  import('./menu.js').then(m => { if (visible('s-menu')) m.renderMenu(); });
  import('./shop.js').then(m => { if (visible('s-shop')) m.renderShop(); });
  import('./hangar.js').then(m => { if (visible('s-hangar')) m.renderHangar(); });
  import('./training.js').then(m => { if (visible('s-training')) m.renderTraining(); });
}
