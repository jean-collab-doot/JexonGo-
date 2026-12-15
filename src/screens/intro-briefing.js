// "How to play" briefing, shown before level 1 (and again from Settings).
// Yellow full-screen design matching the new-player intro and questionnaire:
// one illustrated card per topic, slide transitions, dots, back / next,
// SKIP, swipe on touch and arrow keys / Enter on keyboard.
import { G } from '../state.js';
import { uiIcon } from '../utils/icons.js';
import { save } from '../utils/storage.js';
import { getLang } from '../i18n.js';
import { SFX } from '../audio/sound.js';
import { freeFlightChosen } from '../game/free-flight.js';

const IMG = {
  heart: '/assets/Image intro/05_Coeur.png',
  star: '/assets/Image intro/04_Etoile.png',
  coin: '/assets/fx/Caisse/JexonGo_Coin_frame_01.png',
  crate: '/assets/fx/Parachut%20anime/JexonGo_Parachute_Crate_12_Frames/frames/plan_01.png',
  fuel: '/assets/fx/Fuel/bidon.png',
  box: '/assets/mystery/box.png',
  shield: '/assets/mystery/shield.png',
  laser: '/assets/mystery/laser.png',
};

/** Downloads the how-to-play pictures in advance (main.js), so they show at once. */
export function preloadBriefingImages() {
  Object.values(IMG).forEach(src => { new Image().src = src; });
}

// Free flight (the lobby's LIBRE / DROIT button: LIBRE, the default): the
// plane flies forward by itself and the player turns it; the shots aim by
// themselves. These pages replace MOVING and AIMING.
function freePages(fr) {
  return [
    {
      art: 'steer',
      title: fr ? 'PILOTAGE' : 'FLYING',
      tips: fr ? [
        ['plane', 'Ton avion avance tout seul, toujours.'],
        ['keyboard', 'Ordinateur : flèches gauche / droite, ou A / D (Q / D sur clavier français) pour tourner.'],
        ['touch', 'Téléphone : pose ton doigt sur l’écran et glisse-le vers où tu veux aller. L’avion tourne de ce côté.'],
        ['rotate', 'Tu peux faire le tour complet : les ennemis arrivent de tous les côtés (les flèches au bord de l’écran les montrent).'],
      ] : [
        ['plane', 'Your plane always flies forward by itself.'],
        ['keyboard', 'Computer: left / right arrows, or A / D, to turn.'],
        ['touch', 'Phone: put your finger on the screen and slide it the way you want to go. The plane turns that way.'],
        ['rotate', 'You can turn all the way around: enemies come from every side (the arrows on the screen edge show them).'],
      ],
    },
    {
      art: 'autoaim',
      title: fr ? 'TIR AUTOMATIQUE' : 'AUTO-AIM',
      tips: fr ? [
        ['check', 'Bonne réponse : ton missile part tout seul.'],
        ['target', 'Il vise l’ennemi devant ton avion (sinon le plus proche).'],
        ['move', 'Tourne vers un ennemi pour le viser, et évite leurs tirs.'],
        ['clock', 'Pendant une question, le jeu ralentit : prends le temps de répondre.'],
        ['gear', 'Pour voler tout droit : le bouton LIBRE / DROIT du menu, à droite.'],
      ] : [
        ['check', 'Right answer: your missile leaves by itself.'],
        ['target', 'It aims at the enemy in front of your plane (else the nearest one).'],
        ['move', 'Turn toward an enemy to aim at it, and dodge their fire.'],
        ['clock', 'During a question, the game slows down: take your time to answer.'],
        ['gear', 'To fly straight: the FREE / STRAIGHT button of the menu, on the right.'],
      ],
    },
  ];
}

// Each page: illustration kind, title, and short tips (icon + text).
function pages(fr) {
  const list = basePages(fr);
  if (!freeFlightChosen()) return list;
  // Free flight: its two pages instead of MOVING and AIMING; the box opens
  // when the plane flies into it too.
  const out = [];
  for (const page of list) {
    if (page.art === 'controls') out.push(...freePages(fr));
    else if (page.art === 'aim') continue;
    else if (page.art === 'mystery') {
      out.push({ ...page, tips: page.tips.map((tip, i) => (i === 0 ? [tip[0], fr
        ? 'Une boîte mystère apparaît parfois : fonce dessus ou tire dessus!'
        : 'A mystery box sometimes appears: fly into it or shoot it!'] : tip)) });
    } else out.push(page);
  }
  return out;
}

function basePages(fr) {
  return [
    {
      art: 'mission',
      title: fr ? 'TA MISSION' : 'YOUR MISSION',
      tips: fr ? [
        ['help', 'Une question de maths apparaît.'],
        ['clock', 'Réponds avant la fin du temps : il dépend du niveau.'],
        ['check', 'Bonne réponse : ton avion tire sur les ennemis.'],
        ['plane', 'Détruis les avions ennemis!'],
      ] : [
        ['help', 'A math question appears.'],
        ['clock', 'Answer before time runs out: it depends on the level.'],
        ['check', 'Right answer: your plane fires at the enemies.'],
        ['plane', 'Destroy the enemy planes!'],
      ],
    },
    {
      art: 'controls',
      title: fr ? 'DÉPLACEMENT' : 'MOVING',
      tips: fr ? [
        ['keyboard', 'Ordinateur : flèches du clavier, W A S D ou Z Q S D (clavier français).'],
        ['touch', 'Téléphone : glisse ton doigt sur l’écran.'],
        ['move', 'Bouge pour éviter les tirs ennemis.'],
      ] : [
        ['keyboard', 'Computer: arrow keys, W A S D or Z Q S D (French keyboard).'],
        ['touch', 'Phone: slide your finger on the screen.'],
        ['move', 'Move to dodge enemy fire.'],
      ],
    },
    {
      // Manual aim (game.js MANUAL AIM): only while the plane fires.
      art: 'aim',
      title: fr ? 'VISER TES TIRS' : 'AIMING YOUR SHOTS',
      tips: fr ? [
        ['touch', 'Joue avec tes 2 pouces : un pour bouger, un pour viser.'],
        ['target', 'Ordinateur : la souris dirige tes tirs (sans cliquer).'],
        ['touch', 'Téléphone : pouce droit sur le curseur orange VISER.'],
        ['move', 'La ligne pointillée montre où ils vont.'],
        ['gear', 'Réglages : RÉGLAGE > CONTRÔLES.'],
      ] : [
        ['touch', 'Play with both thumbs: one to move, one to aim.'],
        ['target', 'Computer: the mouse steers your shots (no click).'],
        ['touch', 'Phone: right thumb on the orange AIM cursor.'],
        ['move', 'The dotted line shows where they go.'],
        ['gear', 'Settings: SETTINGS > CONTROLS.'],
      ],
    },
    {
      art: 'lives',
      title: fr ? 'TES VIES' : 'YOUR LIVES',
      tips: fr ? [
        ['heart', 'Tu commences avec 3 vies.'],
        ['x', 'Mauvaise réponse ou tir ennemi : -1 vie.'],
        ['warning', 'Plus de vies = mission ratée.'],
      ] : [
        ['heart', 'You start with 3 lives.'],
        ['x', 'Wrong answer or enemy hit: -1 life.'],
        ['warning', 'No lives left = mission failed.'],
      ],
    },
    {
      // Fuel (game/fuel.js): the gauge empties while flying, cans refill it.
      art: 'fuel',
      title: fr ? 'TON ESSENCE' : 'YOUR FUEL',
      tips: fr ? [
        ['plane', 'Ton avion consomme de l’essence en volant (pas pendant les questions).'],
        ['crate', 'Certains avions ennemis abattus lâchent un bidon : passe dessus pour faire le plein!'],
        ['warning', 'Jauge à zéro : le moteur s’arrête et tu perds une vie.'],
      ] : [
        ['plane', 'Your plane burns fuel while flying (not during the questions).'],
        ['crate', 'Some enemy planes you shoot down drop a fuel can: fly over it to refuel!'],
        ['warning', 'Empty gauge: the engine stops and you lose a life.'],
      ],
    },
    {
      art: 'bonus',
      title: fr ? 'PIÈCES ET BONUS' : 'COINS & BONUSES',
      tips: fr ? [
        ['coin', 'Les bonnes réponses font tomber des pièces : ramasse-les!'],
        ['crate', 'Attrape les caisses airdrop pour des bonus surprises.'],
        ['upgrade', 'Tes pièces achètent des avions et des améliorations.'],
      ] : [
        ['coin', 'Right answers drop coins: collect them!'],
        ['crate', 'Catch airdrop crates for surprise bonuses.'],
        ['upgrade', 'Coins buy new planes and upgrades.'],
      ],
    },
    {
      // Mystery boxes (game/mystery.js): shoot the box, pick up the item.
      art: 'mystery',
      title: fr ? 'BOÎTES MYSTÈRES' : 'MYSTERY BOXES',
      tips: fr ? [
        ['crate', 'Une boîte mystère descend parfois du ciel : vise-la et tire dessus!'],
        ['plane', 'Un objet en sort : vole dessus pour le ramasser.'],
        ['sparkle', 'Bouclier, laser, éclair, lance-flammes... Chaque objet t’aide un moment.'],
      ] : [
        ['crate', 'A mystery box sometimes comes down from the sky: aim and shoot it!'],
        ['plane', 'An item comes out: fly into it to pick it up.'],
        ['sparkle', 'Shield, laser, lightning, blowtorch... Each item helps you for a while.'],
      ],
    },
    {
      art: 'stars',
      title: fr ? 'LES ÉTOILES' : 'STARS',
      tips: fr ? [
        ['star', '3 étoiles : tout bon sans te faire toucher.'],
        ['star', '2 étoiles : au moins 70 % de bonnes réponses.'],
        ['chevron', 'Gagne de l’XP pour monter de niveau. Bonne chance, pilote!'],
      ] : [
        ['star', '3 stars: all right and never hit.'],
        ['star', '2 stars: at least 70% right answers.'],
        ['chevron', 'Earn XP to level up. Good luck, pilot!'],
      ],
    },
  ];
}

function artHtml(kind) {
  switch (kind) {
    case 'mission':
      // Animated scene: the T-6 fires a rocket at an F-15, which explodes (loop).
      return `<div class="ht-scene">
        <div class="ht-f15"></div>
        <div class="ht-boom"></div>
        <div class="ht-rocket"></div>
        <div class="ht-t6"></div>
      </div>`;
    case 'controls':
      // Two animated panels: arrow keys lighting up as the T-6 slides left /
      // right, and a finger dragging the T-6 on a phone screen (same path).
      return `<div class="ht-ctrl">
        <div class="ht-pc">
          <div class="ht-pc-sky"><div class="ht-mini-t6"></div></div>
          <div class="ht-keys">
            <span class="ht-key ht-key-up">▲</span>
            <span class="ht-key ht-key-left">◀︎</span><span class="ht-key">▼</span><span class="ht-key ht-key-right">▶︎</span>
          </div>
          <div class="ht-keys-alt">W A S D · Z Q S D</div>
        </div>
        <div class="ht-phone">
          <div class="ht-phone-screen">
            <div class="ht-mini-t6"></div>
            <div class="ht-finger"></div>
          </div>
        </div>
      </div>`;
    case 'aim':
      // Computer: the cursor slides left / right and the dotted aim line
      // follows. Phone: the aim joystick's knob does the same.
      return `<div class="ht-ctrl ht-aim">
        <div class="ht-pc">
          <div class="ht-pc-sky">
            <div class="ht-aim-line"></div>
            <div class="ht-mini-t6 ht-still"></div>
            <div class="ht-aim-cursor"></div>
          </div>
        </div>
        <div class="ht-phone">
          <div class="ht-phone-screen">
            <div class="ht-aim-line"></div>
            <div class="ht-mini-t6 ht-still"></div>
            <div class="ht-aim-pad"><i></i></div>
          </div>
        </div>
      </div>`;
    case 'steer':
      // The plane turns left then back right while the ◀ then ▶ key is held
      // (computer) or the finger slides left then right (phone).
      return `<div class="ht-ctrl ht-steer">
        <div class="ht-pc">
          <div class="ht-pc-sky"><div class="ht-mini-t6 ht-turn"></div></div>
          <div class="ht-keys ht-keys-free">
            <span class="ht-key ht-key-left">◀︎</span><span class="ht-key ht-key-right">▶︎</span>
          </div>
          <div class="ht-keys-alt">A / D · Q / D</div>
        </div>
        <div class="ht-phone">
          <div class="ht-phone-screen">
            <div class="ht-mini-t6 ht-turn"></div>
            <span class="ht-stick"><i></i></span>
          </div>
        </div>
      </div>`;
    case 'autoaim':
      // The plane turned toward an enemy in its cone; the missile flies to it.
      return `<div class="ht-scene ht-autoaim">
        <div class="ht-cone"></div>
        <div class="ht-f15 ht-aa-enemy"></div>
        <div class="ht-aa-ring"></div>
        <div class="ht-rocket ht-aa-rocket"></div>
        <div class="ht-mini-t6 ht-aa-t6"></div>
      </div>`;
    case 'lives':
      return `<div class="ht-art-row">${[0, 1, 2].map(i => `<img class="ht-bounce" style="--i:${i}" src="${IMG.heart}" alt="">`).join('')}</div>`;
    case 'mystery':
      return `<div class="ht-art-row ht-mystery-art">${['shield', 'box', 'laser'].map((k, i) => `<span class="ht-bounce ht-mys${k === 'box' ? ' is-box' : ''}" style="--i:${i};background-image:url('${IMG[k]}')"></span>`).join('')}</div>`;
    case 'fuel':
      // The gauge emptying then refilling, and the can bouncing beside it.
      return `<div class="ht-art-row ht-fuel-art"><img class="ht-bounce ht-fuel-can" style="--i:0" src="${IMG.fuel}" alt=""><span class="ht-fuel-bar"><i></i></span></div>`;
    case 'bonus':
      return `<div class="ht-art-row"><img class="ht-bounce ht-coin" style="--i:0" src="${IMG.coin}" alt=""><div class="ht-bounce ht-crate" style="--i:1;background-image:url('${IMG.crate}')"></div><img class="ht-bounce ht-coin" style="--i:2" src="${IMG.coin}" alt=""></div>`;
    default:
      return `<div class="ht-art-row">${[0, 1, 2].map(i => `<img class="ht-bounce ht-star" style="--i:${i}" src="${IMG.star}" alt="">`).join('')}</div>`;
  }
}

let briefingSessionId = 0;

export function shouldShowIntroBriefing(levelNum) {
  return levelNum === 1 && !G.hasSeenBriefing;
}

export function resetIntroBriefing() {
  G.hasSeenBriefing = false;
  save('hasSeenBriefing', false);
}

// replay: opened again from RÉGLAGE > COMMENT JOUER (the ◀︎ button is hidden
// on the first page: there is nothing before it).
export function showIntroBriefing(onDone, { replay = false } = {}) {
  const sessionId = ++briefingSessionId;
  const fr = getLang() === 'fr';
  const list = pages(fr);
  document.getElementById('brief-overlay')?.remove();
  SFX.stopMusic();   // no music during the briefing; the level brings its own

  const overlay = document.createElement('div');
  overlay.id = 'brief-overlay';
  overlay.className = 'ht';
  overlay.innerHTML = `
    <div class="ht-head">
      <div class="ht-heading">${fr ? 'COMMENT JOUER' : 'HOW TO PLAY'}</div>
      <button class="ht-skip" type="button">${fr ? 'PASSER' : 'SKIP'}</button>
    </div>
    <div class="ht-stage"></div>
    <div class="ht-foot">
      <button class="ht-nav ht-back" type="button" aria-label="${fr ? 'Précédent' : 'Back'}">◀︎</button>
      <div class="ht-dots">${list.map(() => '<span></span>').join('')}</div>
      <button class="ht-nav ht-next" type="button"></button>
    </div>`;
  document.body.appendChild(overlay);

  const stage = overlay.querySelector('.ht-stage');
  const back = overlay.querySelector('.ht-back');
  const nextBtn = overlay.querySelector('.ht-next');
  const dots = [...overlay.querySelectorAll('.ht-dots span')];
  let index = -1;
  let finished = false;

  const render = (to, direction) => {
    const page = list[to];
    const card = document.createElement('div');
    card.className = `ht-card ht-in-${direction}`;
    card.innerHTML = `
      <div class="ht-art ht-art-${page.art}">${artHtml(page.art)}</div>
      <h2 class="ht-title">${page.title}</h2>
      <ul class="ht-tips">
        ${page.tips.map(([icon, text], i) => `<li style="--i:${i}"><span class="ht-icon">${uiIcon(icon)}</span><span>${text}</span></li>`).join('')}
      </ul>`;
    const old = stage.querySelector('.ht-card:not(.ht-leaving)');
    if (old) {
      old.classList.add('ht-leaving', `ht-out-${direction}`);
      setTimeout(() => old.remove(), 380);
    }
    stage.appendChild(card);
    index = to;
    dots.forEach((dot, i) => dot.classList.toggle('on', i === index));
    back.disabled = index === 0;
    back.style.visibility = replay && index === 0 ? 'hidden' : '';
    const last = index === list.length - 1;
    nextBtn.textContent = last ? (fr ? 'DÉCOLLER!' : 'TAKE OFF!') : (fr ? 'SUIVANT ▶︎' : 'NEXT ▶︎');
    nextBtn.classList.toggle('ht-go', last);
  };

  const finish = () => {
    if (finished) return;
    finished = true;
    window.removeEventListener('keydown', onKey);
    G.hasSeenBriefing = true;
    save('hasSeenBriefing', true);
    // The card fades but the yellow stays on top while the level loads
    // underneath; it disappears the moment the 3-2-1 countdown starts
    // (game.js fires 'jexongo:countdown'), so DÉCOLLER leads straight to it.
    overlay.classList.add('ht-leaving-cards');
    const remove = () => overlay.remove();
    window.addEventListener('jexongo:countdown', remove, { once: true });
    setTimeout(remove, 12000);   // safety: never stay stuck on top
    setTimeout(() => {
      if (sessionId !== briefingSessionId) { remove(); return; }
      onDone?.();
    }, 260);
  };
  const goNext = () => (index >= list.length - 1 ? finish() : render(index + 1, 'next'));
  const goBack = () => { if (index > 0) render(index - 1, 'back'); };
  const onKey = (e) => {
    if (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goNext(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); goBack(); }
  };

  nextBtn.addEventListener('click', goNext);
  back.addEventListener('click', goBack);
  overlay.querySelector('.ht-skip').addEventListener('click', finish);
  window.addEventListener('keydown', onKey);

  // Swipe left / right on touch screens.
  let touchX = null;
  stage.addEventListener('touchstart', e => { touchX = e.touches[0].clientX; }, { passive: true });
  stage.addEventListener('touchend', e => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    touchX = null;
    if (dx < -50) goNext();
    else if (dx > 50) goBack();
  });

  render(0, 'next');
}
