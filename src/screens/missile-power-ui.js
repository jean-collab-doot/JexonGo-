// Shop windows of the missile powers (rules and icons in game/missile-powers.js):
//  - the DEMO window, opened by the small power chip under each missile
//    (works before buying too);
//  - the window shown right after a purchase: the missile, its icon, its
//    power and a button to equip it now (or later).
// Styles: screens/missile-powers.css.
import { getLang } from '../i18n.js';
import { SFX } from '../audio/sound.js';
import { POWER_INFO, ENDLESS_NOTE, powerIconImg, powerReady, playPowerDemo } from '../game/missile-powers.js';

const fr = () => getLang() === 'fr';
const L = obj => obj?.[fr() ? 'fr' : 'en'] || '';

let _stopDemo = null;

function closeWindow(box) {
  if (_stopDemo) { _stopDemo(); _stopDemo = null; }
  box?.remove();
}

// A window: icon + title, the demo (or a "coming soon" picture), the power
// text, the Endless note, and the buttons given.
function openWindow(id, { head = '', buttons = [] } = {}) {
  document.querySelector('.mpw')?.remove();
  const info = POWER_INFO[id];
  if (!info) return null;
  const ready = powerReady(id);
  const box = document.createElement('div');
  box.className = 'mpw';
  box.innerHTML = `
    <div class="mpw-card" role="dialog" aria-modal="true">
      ${head ? `<div class="mpw-head">${head}</div>` : ''}
      <div class="mpw-title">${powerIconImg(id, 30, 'mpw-icon')}<span>${L(info.title)}</span></div>
      <div class="mpw-screen">
        ${ready
          ? '<canvas class="mpw-demo" width="288" height="168"></canvas>'
          : `<div class="mpw-soon">${powerIconImg(id, 64, 'mpw-soon-icon')}<span>${fr() ? 'POUVOIR BIENTÔT DANS LE JEU' : 'POWER COMING SOON'}</span></div>`}
      </div>
      <div class="mpw-line">${L(info.line)}</div>
      <p class="mpw-detail">${L(info.detail)}</p>
      <p class="mpw-note">${L(ENDLESS_NOTE)}</p>
      <div class="mpw-btns">${buttons.map((b, i) =>
        `<button type="button" class="mpw-btn ${b.main ? 'is-main' : ''}" data-mpw-btn="${i}">${b.label}</button>`).join('')}</div>
    </div>`;
  document.body.appendChild(box);
  const canvas = box.querySelector('.mpw-demo');
  if (canvas) _stopDemo = playPowerDemo(canvas, id);
  box.addEventListener('click', e => { if (e.target === box) { SFX.click?.(); closeWindow(box); } });
  box.querySelectorAll('[data-mpw-btn]').forEach(btn => btn.addEventListener('click', () => {
    SFX.click?.();
    const b = buttons[Number(btn.dataset.mpwBtn)];
    closeWindow(box);
    b?.onClick?.();
  }));
  return box;
}

/** The demo of a missile's power (tap on its chip in the shop). */
export function openPowerDemo(id) {
  openWindow(id, { buttons: [{ label: fr() ? 'FERMER' : 'CLOSE', main: true }] });
}

/** Right after buying a missile: equip it now or later. */
export function openPurchasedWindow(id, onEquip) {
  openWindow(id, {
    head: fr() ? 'NOUVEAU MISSILE !' : 'NEW MISSILE!',
    buttons: [
      { label: fr() ? 'PLUS TARD' : 'LATER' },
      { label: fr() ? 'ÉQUIPER' : 'EQUIP', main: true, onClick: onEquip },
    ],
  });
}

/** Small chip under a missile: its icon and short power line. */
export function powerChip(id) {
  const info = POWER_INFO[id];
  if (!info) return '';
  return `${powerIconImg(id, 18, 'jx-power-chip-icon')}<span>${L(info.line)}</span>`;
}
