import { G } from '../state.js';
import { save, load } from '../utils/storage.js';
import { getLang, setLang } from '../i18n.js';
import { SFX } from '../audio/sound.js';
import { schoolYearOfLevel as yearOfLevel, topicFromSchoolYear, numberRangeMaxForYear } from '../systems/school-questions.js';
import { readDirectLink, clearDirectLink } from '../systems/direct-link.js';
import { showExercisePicker } from './exercise-picker.js';
import { trackChoices } from '../systems/exercise-choice.js';
import { setFlightMode } from './settings.js';

// The two ways to fly (the step 'flightMode'): an animated picture each.
const FLIGHT_ART = {
  free: `<span class="obf-art obf-free" aria-hidden="true"><span class="obf-map"></span><span class="obf-path"></span><span class="obf-enemy obf-enemy-a"></span><span class="obf-enemy obf-enemy-b"></span><span class="obf-plane"></span></span>`,
  straight: `<span class="obf-art obf-straight" aria-hidden="true"><span class="obf-map"></span><span class="obf-enemy obf-enemy-c"></span><span class="obf-shot"></span><span class="obf-plane"></span><span class="obf-arrows">◀ ▶</span></span>`,
};

function introLang() {
  return getLang();
}

// Onboarding questions (yellow full-screen design). A step either lists
// `choices`, or groups them in titled `sections` (the answer index runs across
// all sections). `multi` steps need the CONTINUE button; single-choice steps
// move on as soon as an answer is tapped. Steps with `onboarding: false` are
// only used by the equation settings (showEquationConfig).
// Real school levels per country. `grade` is the game difficulty (1-6, by
// age: Quebec 1re annee = France CP = US 1st grade); questions stop at grade 6
// for now. `level` is the exact class, saved as G.schoolLevel.
const lvl = (label, level, grade) => ({ label, level, grade: Math.min(6, grade), schoolYear: grade });
function schoolSections(country, fr) {
  if (country === 'france') {
    return [
      { title: fr ? 'PRIMAIRE' : 'PRIMARY', choices: [
        lvl('CP', 'fr-cp', 1), lvl('CE1', 'fr-ce1', 2), lvl('CE2', 'fr-ce2', 3),
        lvl('CM1', 'fr-cm1', 4), lvl('CM2', 'fr-cm2', 5),
      ] },
      { title: fr ? 'COLLÈGE' : 'MIDDLE SCHOOL', choices: [
        lvl('6e', 'fr-6e', 6), lvl('5e', 'fr-5e', 7), lvl('4e', 'fr-4e', 8), lvl('3e', 'fr-3e', 9),
      ] },
      { title: fr ? 'LYCÉE' : 'HIGH SCHOOL', choices: [
        lvl('Seconde', 'fr-2nde', 10), lvl('Première', 'fr-1re', 11), lvl('Terminale', 'fr-term', 12),
      ] },
    ];
  }
  if (country === 'usa') {
    const us = n => lvl(`${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'} grade`, `us-${n}`, n);
    return [
      { title: 'ELEMENTARY SCHOOL', choices: [1, 2, 3, 4, 5].map(us) },
      { title: 'MIDDLE SCHOOL', choices: [6, 7, 8].map(us) },
      { title: 'HIGH SCHOOL', choices: [9, 10, 11, 12].map(us) },
    ];
  }
  // "Other": years 1 to 12 numbered like the US grades, with the age beside
  // each one so everyone finds theirs; year n gives the same questions as
  // the same age elsewhere (1re année = CP = 1st grade ... 12e année =
  // Terminale = 12th grade).
  if (country === 'other') {
    const year = n => ({
      ...lvl(fr ? `${n}${n === 1 ? 're' : 'e'} année` : `Grade ${n}`, `intl-${n}`, n),
      sub: fr ? `(${n + 5}-${n + 6} ans)` : `(${n + 5}-${n + 6} y/o)`,
    });
    return [
      { title: fr ? 'ANNÉES 1 À 6' : 'GRADES 1–6', choices: [1, 2, 3, 4, 5, 6].map(year) },
      { title: fr ? 'ANNÉES 7 À 12' : 'GRADES 7–12', choices: [7, 8, 9, 10, 11, 12].map(year) },
    ];
  }
  // Quebec: primaire 1-6, secondaire 1-5.
  return [
    { title: fr ? 'PRIMAIRE' : 'PRIMARY', choices: [1, 2, 3, 4, 5, 6].map(n =>
      lvl(fr ? `${n}${n === 1 ? 're' : 'e'} année` : `Grade ${n}`, `qc-prim${n}`, n)) },
    { title: fr ? 'SECONDAIRE' : 'SECONDARY', choices: [1, 2, 3, 4, 5].map(n =>
      lvl(fr ? `Secondaire ${n}` : `Secondary ${n}`, `qc-sec${n}`, 6 + n)) },
  ];
}
// "Which numbers" step: smallest number for the AUTRE field (the biggest
// depends on the class, see numberRangeMaxForYear).
const RANGE_MIN = 5;
const RANGE_PRESETS = [10, 20, 50, 100];

// Topics kept only from their school year (school-questions.js): × ÷ from
// CE2, algebra from 5e... Their button is hidden before, and a choice is
// dropped when the class goes lower.
function topicTaught(value, year) {
  return year >= topicFromSchoolYear(value);
}

function topicSections(answers, fr) {
  const year = answers.ageGroup_schoolYear || 0;
  // Fractions / percentages / decimals two by two; the one left alone takes
  // the row.
  const newTopics = [
    { label: 'Fractions', value: 'fractions' },
    { label: fr ? 'Pourcentages' : 'Percentages', value: 'percentages' },
    { label: fr ? 'Nombres à virgule' : 'Decimals', value: 'decimals' },
  ].filter(c => topicTaught(c.value, year)).map((choice, i, all) => (all.length % 2 === 1 && i === all.length - 1 ? { ...choice, wide: true } : choice));
  const sections = [{
    title: fr ? 'PRIMAIRE' : 'PRIMARY',
    choices: [
      { label: '+', value: '+', symbol: true },
      { label: '−', value: '-', symbol: true },
      { label: '×', value: '*', symbol: true },
      { label: '÷', value: '/', symbol: true },
      ...newTopics,
      { label: fr ? 'Exposant' : 'Exponent', value: 'exponent', wide: true },
    ].filter(c => topicTaught(c.value, year)),
  }];
  if (topicTaught('algebra', year)) {
    const country = COUNTRY_VALUES[answers.country];
    sections.push({
      title: country === 'france' ? (fr ? 'COLLÈGE / LYCÉE' : 'MIDDLE / HIGH SCHOOL')
        : country === 'usa' ? 'MIDDLE / HIGH SCHOOL'
        : (fr ? 'SECONDAIRE' : 'SECONDARY'),
      choices: [{ label: fr ? 'Algèbre' : 'Algebra', value: 'algebra', wide: true }],
    });
  }
  return sections;
}

// "Which numbers" buttons: only the ranges of the class (CP up to 20, CE1
// up to 100), then AUTRE.
function rangeChoices(answers, fr) {
  const max = numberRangeMaxForYear(answers.ageGroup_schoolYear || 0);
  return [
    ...RANGE_PRESETS.filter(n => n <= max).map(n => ({ label: `0 - ${n}`, value: n })),
    { label: fr ? 'AUTRE' : 'OTHER', custom: true },
  ];
}
const COUNTRY_VALUES = ['quebec', 'france', 'usa', 'other'];

// Small inline SVG flags for the country buttons (emoji flags do not show on
// Windows). 3:2 ratio; "other" is a globe.
const FLEUR = 'M0 -5c1.3 1.2 1.6 2.6 .9 4.2h1.9c.3-1 1.1-1.5 1.9-1.1.8.5.6 1.7-.4 2.1-.8.3-1.7.1-2.3-.3l-.2.9c.9.3 1.3 1 1 1.8H-2.8c-.3-.8.1-1.5 1-1.8l-.2-.9c-.6.4-1.5.6-2.3.3-1-.4-1.2-1.6-.4-2.1.8-.4 1.6.1 1.9 1.1h1.9C-1.6 -2.4-1.3-3.8 0-5z';
const FLAG_SVG = {
  quebec: `<svg viewBox="0 0 30 20"><rect width="30" height="20" fill="#003da5"/><rect x="13" width="4" height="20" fill="#fff"/><rect y="8" width="30" height="4" fill="#fff"/>${[[6.5, 4.4], [23.5, 4.4], [6.5, 15.6], [23.5, 15.6]].map(([x, y]) => `<path d="${FLEUR}" fill="#fff" transform="translate(${x} ${y}) scale(.62)"/>`).join('')}</svg>`,
  france: '<svg viewBox="0 0 30 20"><rect width="10" height="20" fill="#0055a4"/><rect x="10" width="10" height="20" fill="#fff"/><rect x="20" width="10" height="20" fill="#ef4135"/></svg>',
  usa: `<svg viewBox="0 0 30 20"><rect width="30" height="20" fill="#fff"/>${[0, 2, 4, 6, 8, 10, 12].map(i => `<rect y="${i * 20 / 13}" width="30" height="${20 / 13}" fill="#b22234"/>`).join('')}<rect width="13" height="${20 * 7 / 13}" fill="#3c3b6e"/>${[1.6, 4.2, 6.8, 9.4].flatMap(y => [1.8, 4.6, 7.4, 10.2].map(x => `<circle cx="${x}" cy="${y}" r=".55" fill="#fff"/>`)).join('')}</svg>`,
  other: '<svg viewBox="0 0 30 20"><rect width="30" height="20" fill="#0ea5e9"/><circle cx="15" cy="10" r="7" fill="#22c55e" stroke="#fff" stroke-width="1.2"/><path d="M8 10h14M15 3c-3 3.8-3 10.2 0 14M15 3c3 3.8 3 10.2 0 14" fill="none" stroke="#fff" stroke-width="1"/></svg>',
};

function buildCopy(lang) {
  const fr = lang === 'fr';
  return {
    welcome: fr ? 'Bienvenue dans' : 'Welcome to',
    start: fr ? 'Cliquer commencer!' : 'Click to start!',
    continue: fr ? 'CONTINUER' : 'CONTINUE',
    rangeFrom: fr ? 'De 0 à' : 'From 0 to',
    hudReady: fr ? 'PRÊT' : 'READY',
    pilotSetup: fr ? 'CONFIG PILOTE' : 'PILOT SETUP',
    steps: [
      {
        key: 'language',
        question: fr ? 'Quelle langue préfères-tu?' : 'Which language do you prefer?',
        choices: fr ? ['FRANÇAIS', 'ANGLAIS'] : ['FRENCH', 'ENGLISH'],
      },
      {
        key: 'country',
        // Where the player goes to school: it picks the school system (grades,
        // programme) of the questions; the answer choices stay the same.
        question: fr ? 'Où vas-tu à l’école ?' : 'Where do you go to school?',
        choices: (fr ? ['QUÉBEC', 'FRANCE', 'USA', 'AUTRES'] : ['QUEBEC', 'FRANCE', 'USA', 'OTHER'])
          .map((label, i) => ({ label, flag: COUNTRY_VALUES[i] })),
      },
      {
        key: 'ageGroup',
        question: fr ? 'Ton niveau scolaire?' : 'Your school level?',
        grid: true,
        // Built from the country answer (see schoolSections).
        sectionsFor: answers => schoolSections(COUNTRY_VALUES[answers.country], fr),
      },
      {
        // Secondaire 4-5 (CST / SN), France 1re / Terminale (spécialité),
        // USA Grade 8-12 (the math course): skipped for the other classes.
        key: 'track',
        question: fr ? 'Quelles maths fais-tu cette année ?' : 'Which math do you take this year?',
        grid: true,
        skipIf: answers => !trackChoices(answers.ageGroup_level || '', fr).length,
        sectionsFor: answers => [{ choices: trackChoices(answers.ageGroup_level || '', fr) }],
      },
      {
        key: 'hardTopic',
        // Replaced by the "Mes exercices" chooser (screens/exercise-picker.js),
        // shown after the questionnaire; kept for direct links / old flows.
        onboarding: false,
        question: fr ? 'Dans quoi veux-tu travailler le plus?' : 'What do you want to work on the most?',
        multi: true,
        grid: true,
        // Algebra only appears for secondary-school levels (see topicSections).
        sectionsFor: answers => topicSections(answers, fr),
      },
      {
        key: 'numberRange',
        onboarding: false,
        question: fr ? 'Avec quels nombres veux-tu travailler?' : 'Which numbers do you want to work with?',
        // Built from the class (see rangeChoices).
        sectionsFor: answers => [{ choices: rangeChoices(answers, fr) }],
      },
      {
        key: 'startMode',
        onboarding: false,
        question: fr ? 'Tu veux commencer où?' : 'Where do you want to start?',
        choices: fr ? ['LES BASES', 'VOIR MON NIVEAU'] : ['THE BASICS', 'SEE MY LEVEL'],
      },
      {
        // Free flight or the straight mode (also the lobby's LIBRE / DROIT
        // button). How to play and the first practice follow the choice.
        key: 'flightMode',
        question: fr ? 'Comment veux-tu piloter ton avion ?' : 'How do you want to fly your plane?',
        flight: true,
        choices: [
          {
            label: fr ? 'VOL LIBRE' : 'FREE FLIGHT', art: FLIGHT_ART.free,
            text: fr ? 'Ton avion avance tout seul. Tu le fais tourner dans toutes les directions. Les ennemis arrivent de partout et tes missiles visent tout seuls.'
              : 'Your plane flies forward by itself. You turn it in every direction. Enemies come from everywhere and your missiles aim by themselves.',
          },
          {
            label: fr ? 'TOUT DROIT' : 'STRAIGHT', art: FLIGHT_ART.straight,
            text: fr ? 'Ton avion vole vers le haut. Tu le déplaces sur l’écran pour éviter les tirs et tu vises toi-même. Les ennemis arrivent d’en haut.'
              : 'Your plane flies up the screen. You move it around to dodge the fire and you aim yourself. Enemies come from the top.',
          },
        ],
      },
      {
        key: 'dailyGoal',
        question: fr ? 'Combien de temps par jour veux-tu passer dans le jeu?' : 'How much time per day do you want to spend in the game?',
        choices: ['1 min', '5 mins', '+10 mins'],
      },
    ],
  };
}

const INTRO_COPY = { fr: buildCopy('fr'), en: buildCopy('en') };

function introCopy() {
  return INTRO_COPY[introLang()];
}

// Direct link (?niveau=5e&theme=fractions, systems/direct-link.js): only for
// a player who had not done the questionnaire when the page opened, and
// only once. A player who already did it keeps their class and topics.
let _directLink = load('hasSeenOnboarding', false) ? null : readDirectLink();

// keys: only these questions (main.js: the account questionnaire).
export function showOnboarding(onComplete, { skipWelcome = false, keys = null } = {}) {
  const link = _directLink?.level || _directLink?.topics.length ? _directLink : null;
  _directLink = null;
  // Then "Mes exercices": the category and the kinds of calculation.
  const done = () => {
    if (link) clearDirectLink();
    showExercisePicker({ required: true, onDone: () => onComplete?.() });
  };
  if (skipWelcome) showQuestionSteps(done, { link, keys });
  else showWelcome(() => showQuestionSteps(done, { link, keys }));
}

// The class of the link answers the country and class screens.
function linkClassAnswers(link) {
  if (!link?.level) return {};
  const levels = schoolSections(link.country, introLang() === 'fr').flatMap(sec => sec.choices);
  const index = levels.findIndex(choice => choice.level === link.level);
  if (index < 0) return {};
  const choice = levels[index];
  return {
    country: COUNTRY_VALUES.indexOf(link.country), country_value: link.country.toUpperCase(),
    ageGroup: index, ageGroup_value: choice.label, ageGroup_level: choice.level,
    ageGroup_grade: choice.grade, ageGroup_schoolYear: choice.schoolYear,
  };
}

// True when the link already answers this screen (so it is skipped). The
// topics only count once the class is known and teaches them (no × in CP);
// they are then written in the answers.
function answeredByLink(link, key, answers) {
  if (!link) return false;
  if (key === 'country' || key === 'ageGroup') return !!link.level && answers.ageGroup_level === link.level;
  if (key !== 'hardTopic') return false;
  const year = answers.ageGroup_schoolYear || 0;
  const topics = link.topics.filter(v => topicTaught(v, year));
  if (!topics.length) return false;
  answers.hardTopic_values = topics;
  return true;
}

// CHANGER LES ÉQUATIONS (RÉGLAGE): the "Mes exercices" chooser.
export function showEquationConfig(onComplete) {
  showExercisePicker({ onDone: () => onComplete?.() });
}

// BRIFING button: change the equations first (topics + number range, same
// yellow screens as the questionnaire), then main.js shows the briefing and
// the beginner practice.
function schoolYearOfLevel(level = G.schoolLevel || '') {
  return yearOfLevel(level);
}

export function showBriefingEquationOptions(onComplete) {
  // Country / territory pre-selected (the questionnaire's saved answer).
  const savedCountry = COUNTRY_VALUES.indexOf(G.playerCountry);
  const answers = {
    country: Math.max(0, savedCountry),
    ageGroup_schoolYear: schoolYearOfLevel(),
    // saved sequence / course pre-selected
    ...(G.mathTrack ? { track_max: G.mathTrack } : {}),
  };
  // Pre-select the saved school level in the list for the player's country.
  const levels = schoolSections(COUNTRY_VALUES[answers.country], getLang() === 'fr').flatMap(sec => sec.choices);
  let levelIndex = levels.findIndex(choice => choice.level === G.schoolLevel);
  // A class saved in another system (an "other" player from before the
  // 1-12 list, with a Quebec class): the year of the same age.
  if (levelIndex < 0 && answers.ageGroup_schoolYear) {
    levelIndex = levels.findIndex(choice => choice.schoolYear === answers.ageGroup_schoolYear);
  }
  if (levelIndex >= 0) {
    answers.ageGroup = levelIndex;
    answers.ageGroup_level = levels[levelIndex].level;
    answers.ageGroup_grade = levels[levelIndex].grade;
  }
  const topics = (G.focusTopics?.length ? G.focusTopics : (G.focusOperations || []));
  // Indexes in the buttons really shown for this school year.
  const topicChoices = topicSections(answers, getLang() === 'fr').flatMap(sec => sec.choices);
  answers.hardTopic = topics.map(v => topicChoices.findIndex(c => c.value === v)).filter(i => i >= 0);
  // Saved range pre-selected by value (its button depends on the class).
  if (RANGE_PRESETS.includes(G.numberRangeMax)) answers.numberRange_max = G.numberRangeMax;
  // School, class, then "Mes exercices" (screens/exercise-picker.js).
  showQuestionSteps(() => showExercisePicker({ onDone: () => onComplete?.() }), {
    keys: ['country', 'ageGroup', 'track'],
    initialAnswers: answers,
    apply: applyBriefingEquationAnswers,
  });
}

function applyBriefingEquationAnswers(answers) {
  // Country / territory (saved).
  if (COUNTRY_VALUES[answers.country]) {
    G.playerCountry = COUNTRY_VALUES[answers.country];
    save('playerCountry', G.playerCountry);
  }
  // School level (saved): exact class + the game grade it gives.
  if (answers.ageGroup_level) {
    const grade = Math.min(6, Math.max(1, answers.ageGroup_grade || 1));
    G.schoolLevel = answers.ageGroup_level;
    G.playerGrade = grade;
    G.onboardingGrade = grade;
    G.onboardingAgeGroup = grade <= 2 ? 0 : grade <= 4 ? 1 : 2;
    save('schoolLevel', G.schoolLevel);
    save('playerGrade', G.playerGrade);
    save('onboardingGrade', G.onboardingGrade);
    save('onboardingAgeGroup', G.onboardingAgeGroup);
  }
  saveTrack(answers);
  if (answers.hardTopic_values) {
    G.focusTopics = answers.hardTopic_values;
  } else if (Array.isArray(answers.hardTopic)) {
    const topicChoices = topicSections(answers, getLang() === 'fr').flatMap(sec => sec.choices);
    G.focusTopics = answers.hardTopic.map(i => topicChoices[i]?.value).filter(Boolean);
  }
  // × ÷, exponent, fractions, percentages and algebra only stay from their
  // school year.
  const year = schoolYearOfLevel();
  G.focusTopics = (G.focusTopics || []).filter(v => topicTaught(v, year));
  G.focusOperations = (G.focusTopics || []).filter(v => ['+', '-', '*', '/'].includes(v));
  G.focusOperation = G.focusOperations[0] ?? null;
  if (answers.numberRange_max) G.numberRangeMax = answers.numberRange_max;
  save('focusTopics', G.focusTopics || []);
  save('focusOperations', G.focusOperations);
  save('focusOperation', G.focusOperation ?? '');
  save('numberRangeMax', G.numberRangeMax || 0);
  if (G.playerRegistered) {
    import('../systems/cloud-save.js').then(m => m.pushCloudSave()).catch(() => {});
  }
}

function showWelcome(onNext) {
  const copy = introCopy();
  const overlay = createOverlay();
  overlay.innerHTML = `
    <div class="ob-welcome ob-step">
      <div class="ob-panel ob-welcome-panel">
        <div class="ob-hud">
          <span>${copy.pilotSetup}</span>
          <span>${copy.hudReady}</span>
        </div>
        <img class="ob-welcome-jet" src="/assets/ships/player/f18.webp" alt="">
        <p>${copy.welcome}</p>
        <div class="ob-logo">JEXONGO</div>
        <button class="ob-btn ob-start" id="ob-start" type="button">
          <span class="ob-btn-label">${copy.start}</span>
        </button>
      </div>
    </div>
  `;
  requestAnimationFrame(() => overlay.querySelector('.ob-step')?.classList.add('ob-step-visible'));
  document.getElementById('ob-start')?.addEventListener('click', () => {
    exitCurrentStep(overlay, () => {
      overlay.remove();
      onNext();
    });
  });
}

function stepSections(step, answers) {
  return step.sectionsFor ? step.sectionsFor(answers) : step.sections;
}

function stepChoices(step, answers) {
  const sections = stepSections(step, answers);
  return sections ? sections.flatMap(section => section.choices) : step.choices;
}

function choiceLabel(choice) {
  return typeof choice === 'object' ? choice.label : choice;
}

function showQuestionSteps(onComplete, options = {}) {
  let copy = introCopy();
  const answers = { ...(options.initialAnswers || {}), ...linkClassAnswers(options.link) };
  // Screens already answered by a direct link are left out.
  const linked = step => answeredByLink(options.link, step.key, answers);
  // A step with nothing to ask for this class (the CST / SN choice in
  // primary school...) is passed.
  const skipped = step => (step.skipIf ? step.skipIf(answers) : false) || linked(step);
  const pickSteps = () => (options.keys?.length
    ? copy.steps.filter(s => options.keys.includes(s.key))
    : copy.steps.filter(s => s.onboarding !== false && !linked(s)));
  let steps = pickSteps();
  const overlay = createOverlay();
  overlay.classList.add('obn');
  let step = 0;
  let busy = false;

  const next = () => {
    step++;
    // Topics of the link: known once the class has been chosen.
    while (step < steps.length && skipped(steps[step])) step++;
    if (step >= steps.length) {
      (options.apply || applyOnboardingAnswers)(answers);
      exitCurrentStep(overlay, () => {
        overlay.remove();
        onComplete?.();
      });
    } else {
      exitCurrentStep(overlay, render);
    }
  };

  function render() {
    busy = false;
    const current = steps[step];
    const all = stepChoices(current, answers);
    // Topics depend on the class (fractions, algebra...): after going back to
    // change it, the chosen topics are found again by value in the new list.
    const chosenValues = answers[`${current.key}_values`];
    if (current.multi && Array.isArray(chosenValues)) {
      answers[current.key] = chosenValues.map(v => all.findIndex(c => c?.value === v)).filter(i => i >= 0);
      answers[`${current.key}_values`] = answers[current.key].map(i => all[i].value);
      answers[`${current.key}_value`] = answers[current.key].map(i => choiceLabel(all[i]));
    }
    // Same for the number range: no button selected when it is too big for
    // the class.
    const chosenMax = answers[`${current.key}_max`];
    if (!current.multi && chosenMax !== undefined) {
      const i = all.findIndex(c => c?.value === chosenMax);
      if (i >= 0) answers[current.key] = i;
      else delete answers[current.key];
    }
    overlay.innerHTML = '';
    const stepWrap = document.createElement('div');
    stepWrap.className = 'ob-step obn-step';
    stepWrap.innerHTML = `
      <div class="obn-progress" aria-hidden="true">
        ${steps.map((_, i) => `<span class="${i <= step ? 'on' : ''}"></span>`).join('')}
      </div>
      <h2 class="obn-question">${current.question}</h2>`;

    const body = document.createElement('div');
    body.className = 'obn-body';
    const continuer = document.createElement('button');
    continuer.type = 'button';
    continuer.className = 'obn-btn obn-continue';
    continuer.textContent = copy.continue;
    const refreshContinue = () => {
      continuer.disabled = !(answers[current.key]?.length);
    };

    const makeButton = (choice, index) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'obn-btn';
      if (typeof choice === 'object' && choice.symbol) btn.classList.add('obn-symbol');
      if (typeof choice === 'object' && choice.wide) btn.classList.add('obn-wide');
      btn.style.setProperty('--i', index);
      const selected = current.multi ? answers[current.key]?.includes(index) : answers[current.key] === index;
      if (selected) btn.classList.add('obn-selected');
      btn.textContent = choiceLabel(choice);
      if (typeof choice === 'object' && choice.sub) {
        // "Other" country classes: the year, and the age under it.
        btn.classList.add('obn-has-sub');
        btn.innerHTML = `<span class="obn-btn-text">${choiceLabel(choice)}</span><small class="obn-sub">${choice.sub}</small>`;
      }
      if (typeof choice === 'object' && choice.art) {
        // A way to fly: its animated picture, its name and what it means.
        btn.classList.add('obn-flight');
        btn.innerHTML = `${choice.art}<span class="obf-text"><span class="obn-btn-text">${choiceLabel(choice)}</span><small class="obf-sub">${choice.text}</small></span>`;
      }
      if (typeof choice === 'object' && choice.flag) {
        // Country: the flag on both sides of the name.
        const flag = `<span class="obn-flag">${FLAG_SVG[choice.flag]}</span>`;
        btn.classList.add('obn-has-flags');
        btn.innerHTML = `${flag}<span class="obn-btn-text">${choiceLabel(choice)}</span>${flag}`;
      }
      btn.addEventListener('click', () => {
        if (busy) return;
        btn.classList.remove('obn-pop');
        void btn.offsetWidth;
        btn.classList.add('obn-pop');
        if (current.multi) {
          const set = new Set(answers[current.key] || []);
          if (set.has(index)) set.delete(index); else set.add(index);
          answers[current.key] = [...set].sort((a, b) => a - b);
          answers[`${current.key}_value`] = answers[current.key].map(i => choiceLabel(all[i]));
          answers[`${current.key}_values`] = answers[current.key].map(i => all[i]?.value).filter(Boolean);
          btn.classList.toggle('obn-selected', set.has(index));
          refreshContinue();
          return;
        }
        if (typeof choice === 'object' && choice.custom) {
          body.querySelectorAll('.obn-btn').forEach(b => b.classList.remove('obn-selected'));
          btn.classList.add('obn-selected');
          showCustomRange(index);
          return;
        }
        // A different country has other school levels: forget the old class.
        if (current.key === 'country' && answers.country !== index) {
          ['ageGroup', 'ageGroup_value', 'ageGroup_level', 'ageGroup_grade', 'ageGroup_schoolYear']
            .forEach(key => delete answers[key]);
        }
        answers[current.key] = index;
        answers[`${current.key}_value`] = choiceLabel(choice);
        if (typeof choice === 'object' && choice.value !== undefined && !current.multi) {
          answers[`${current.key}_max`] = choice.value;
        }
        if (typeof choice === 'object' && choice.level) {
          answers[`${current.key}_level`] = choice.level;
          answers[`${current.key}_grade`] = choice.grade;
          answers[`${current.key}_schoolYear`] = choice.schoolYear;
        }
        body.querySelectorAll('.obn-btn').forEach(b => b.classList.remove('obn-selected'));
        btn.classList.add('obn-selected');
        if (current.key === 'language') {
          setLang(index === 0 ? 'fr' : 'en');
          copy = introCopy();
          steps = pickSteps();
        }
        busy = true;
        setTimeout(next, 380);
      });
      return btn;
    };

    // AUTRE: the player types the biggest number (5 to 20 in CP, 100 in
    // CE1, 1000 after).
    const showCustomRange = (index) => {
      const rangeMax = numberRangeMaxForYear(answers.ageGroup_schoolYear || 0);
      body.querySelector('.obn-custom')?.remove();
      const row = document.createElement('div');
      row.className = 'obn-custom';
      row.innerHTML = `
        <label class="obn-custom-label">${copy.rangeFrom}
          <input class="obn-custom-input" type="number" inputmode="numeric" min="${RANGE_MIN}" max="${rangeMax}" placeholder="${rangeMax < 30 ? 15 : 30}">
        </label>
        <button type="button" class="obn-btn obn-custom-ok">OK</button>`;
      body.appendChild(row);
      const input = row.querySelector('input');
      const ok = row.querySelector('button');
      const refresh = () => {
        const n = Number(input.value);
        ok.disabled = !(Number.isInteger(n) && n >= RANGE_MIN && n <= rangeMax);
      };
      refresh();
      input.addEventListener('input', refresh);
      const submit = () => {
        if (busy || ok.disabled) return;
        answers[current.key] = index;
        answers[`${current.key}_max`] = Number(input.value);
        answers[`${current.key}_value`] = `0 - ${input.value}`;
        busy = true;
        next();
      };
      ok.addEventListener('click', submit);
      input.addEventListener('keydown', e => { if (e.key === 'Enter') submit(); });
      setTimeout(() => input.focus(), 50);
    };

    let index = 0;
    const groups = stepSections(current, answers) || [{ choices: current.choices }];
    for (const section of groups) {
      if (section.title) {
        const title = document.createElement('div');
        title.className = 'obn-section';
        title.textContent = section.title;
        body.appendChild(title);
      }
      const list = document.createElement('div');
      list.className = current.grid ? 'obn-grid' : 'obn-list';
      for (const choice of section.choices) list.appendChild(makeButton(choice, index++));
      body.appendChild(list);
    }
    stepWrap.appendChild(body);
    if (current.multi) {
      refreshContinue();
      continuer.addEventListener('click', () => {
        if (busy || !(answers[current.key]?.length)) return;
        busy = true;
        next();
      });
      stepWrap.appendChild(continuer);
    }
    overlay.appendChild(stepWrap);
    requestAnimationFrame(() => stepWrap.classList.add('ob-step-visible'));
  }

  render();
}

function currentEquationConfigAnswers() {
  const topicIndex = { '+': 0, '-': 1, '*': 2, '/': 3 };
  // The topic buttons of the player's class (no × ÷ before CE2).
  const year = schoolYearOfLevel() || Number(G.playerGrade) || 0;
  const selected = (Array.isArray(G.focusOperations) && G.focusOperations.length
    ? G.focusOperations
    : G.focusOperation ? [G.focusOperation] : []).filter(op => topicTaught(op, year));
  return {
    ageGroup_schoolYear: year,
    hardTopic: selected.map(op => topicIndex[op]).filter(i => i !== undefined),
    startMode: G.onboardingStartMode === 'placement' || G.pendingPlacement ? 1 : 0,
  };
}

function createOverlay() {
  // No music during the questionnaire (sound effects stay).
  SFX.stopMusic();
  document.getElementById('onboarding-overlay')?.remove();
  const overlay = document.createElement('div');
  overlay.id = 'onboarding-overlay';
  document.body.appendChild(overlay);
  return overlay;
}

function showImpact(root, text) {
  let impact = root.querySelector('.ob-impact');
  if (!impact) {
    impact = document.createElement('div');
    impact.className = 'ob-impact';
    root.appendChild(impact);
  }
  impact.textContent = text;
  impact.classList.remove('ob-impact-show');
  requestAnimationFrame(() => impact.classList.add('ob-impact-show'));
}

function exitCurrentStep(root, done) {
  const current = root.querySelector('.ob-step');
  if (!current) {
    done();
    return;
  }
  current.classList.remove('ob-step-visible');
  current.classList.add('ob-step-leave');
  setTimeout(done, 260);
}

// The sequence / course (saved with the class, cloud-save PERSIST_KEYS):
// null for a class without the choice.
function saveTrack(answers) {
  const options = trackChoices(G.schoolLevel || '', true);
  const value = answers.track_max;
  G.mathTrack = options.length ? (options.some(o => o.value === value) ? value : 'both') : null;
  save('mathTrack', G.mathTrack);
}

function applyOnboardingAnswers(answers) {
  if (answers.flightMode !== undefined) setFlightMode(answers.flightMode === 1 ? 'straight' : 'free');
  if (answers.language !== undefined) {
    setLang(answers.language === 0 ? 'fr' : 'en');
    save('onboardingLanguage', answers.language === 0 ? 'fr' : 'en');
  }
  // School level: the real class for the player's country (qc-prim3, fr-ce2,
  // us-3...) and its game grade. Questions only go up to grade 6 for now, so
  // older players get grade-6 content.
  const grade = Math.min(6, Math.max(1, answers.ageGroup_grade || 1));
  G.schoolLevel = answers.ageGroup_level || `qc-prim${grade}`;
  G.playerCountry = COUNTRY_VALUES[answers.country] || '';
  save('schoolLevel', G.schoolLevel);
  save('playerCountry', G.playerCountry);
  saveTrack(answers);
  const placementMap = { 1: 1, 2: 4, 3: 7, 4: 10, 5: 13, 6: 16 };
  const wantsPlacement = answers.startMode === 1;
  G.onboardingAgeGroup = grade <= 2 ? 0 : grade <= 4 ? 1 : 2;
  G.onboardingGrade = grade;
  G.currentLevel = wantsPlacement ? (placementMap[grade] ?? 1) : 1;
  G.playerGrade = grade;

  // Every chosen topic is remembered (+ - * /, exponent, fractions,
  // percentages, algebra), each only from its school year.
  const year = answers.ageGroup_schoolYear || 0;
  G.focusTopics = (answers.hardTopic_values || []).filter(v => topicTaught(v, year));
  G.focusOperations = G.focusTopics.filter(v => ['+', '-', '*', '/'].includes(v));
  G.focusOperation = G.focusOperations[0] ?? null;
  save('focusTopics', G.focusTopics);

  // Biggest number used in + - questions (x / ÷ tables stop at 12).
  G.numberRangeMax = answers.numberRange_max || 0;
  save('numberRangeMax', G.numberRangeMax);

  // "Do you like math?" is no longer asked: normal timer.
  G.likesMath = answers.likesMath === undefined ? true : answers.likesMath === 0;
  G.practiceTimeLimit = G.likesMath ? 10 : 14;
  G.pendingPlacement = wantsPlacement;
  // New players learn in the beginner practice (main.js), so the old
  // training / placement rounds are no longer started on the real levels.
  G.tutorialMode = false;
  G.tutorialCompleted = true;
  G.onboardingStartMode = G.pendingPlacement ? 'placement' : 'bases';
  G.tutorialProgress = null;

  const goalMap = { 0: 1, 1: 5, 2: 10 };
  const lengthMap = { 0: 'short', 1: 'normal', 2: 'long' };
  G.dailyGoalMinutes = goalMap[answers.dailyGoal] ?? 5;
  G.onboardingLevelLength = lengthMap[answers.dailyGoal] ?? 'normal';
  G.hasSeenOnboarding = true;

  save('currentLevel', G.currentLevel);
  save('playerGrade', G.playerGrade);
  save('likesMath', !!G.likesMath);
  save('onboardingAgeGroup', G.onboardingAgeGroup);
  save('onboardingGrade', G.onboardingGrade);
  save('practiceTimeLimit', G.practiceTimeLimit);
  save('focusOperation', G.focusOperation ?? '');
  save('focusOperations', G.focusOperations ?? []);
  save('pendingPlacement', !!G.pendingPlacement);
  save('tutorialMode', !!G.tutorialMode);
  save('tutorialCompleted', true);
  save('tutorialProgress', G.tutorialProgress);
  save('onboardingStartMode', G.onboardingStartMode);
  save('dailyGoalMinutes', G.dailyGoalMinutes);
  save('onboardingLevelLength', G.onboardingLevelLength);
  save('hasSeenOnboarding', true);
  if (G.playerRegistered) {
    import('../systems/cloud-save.js').then(m => m.pushCloudSave()).catch(() => {});
  }
}

function applyEquationConfigAnswers(answers) {
  const grade = Math.min(6, Math.max(1, G.onboardingGrade || G.playerGrade || 1));
  const placementMap = { 1: 1, 2: 4, 3: 7, 4: 10, 5: 13, 6: 16 };
  const topicMap = { 0: '+', 1: '-', 2: '*', 3: '/' };
  const hardTopics = Array.isArray(answers.hardTopic) ? answers.hardTopic : [answers.hardTopic];
  const focusOperations = hardTopics.map(i => topicMap[i]).filter(Boolean);

  G.focusOperations = focusOperations.length ? focusOperations : ['+'];
  G.focusOperation = G.focusOperations[0] ?? null;
  G.pendingPlacement = answers.startMode === 1;
  G.onboardingStartMode = G.pendingPlacement ? 'placement' : 'bases';
  G.currentLevel = G.pendingPlacement ? (placementMap[grade] ?? 1) : 1;
  G.tutorialMode = G.pendingPlacement;
  G.tutorialCompleted = !G.pendingPlacement;
  G.tutorialProgress = G.pendingPlacement ? {
    active: true,
    round: 1,
    questionsAnswered: 0,
    correctAnswers: 0,
    stats: { total: 0, correct: 0, timeouts: 0, ops: {} },
    currentLevel: G.currentLevel,
  } : null;

  save('focusOperation', G.focusOperation ?? '');
  save('focusOperations', G.focusOperations ?? []);
  save('pendingPlacement', !!G.pendingPlacement);
  save('onboardingStartMode', G.onboardingStartMode);
  save('currentLevel', G.currentLevel);
  save('tutorialMode', !!G.tutorialMode);
  save('tutorialCompleted', !!G.tutorialCompleted);
  save('tutorialProgress', G.tutorialProgress);

  if (G.playerRegistered) {
    import('../systems/cloud-save.js').then(m => m.pushCloudSave()).catch(() => {});
  }
}
