const STRINGS = {
  en: {
    // Menu
    subtitle:        'AERIAL MATH COMBAT',
    play:            '▶︎ PLAY',
    hangar:          'HANGAR',
    shop:            'SHOP',
    shopTitle:       'STORE',
    shopSearch:      'Search store...',
    shopFilter:      'FILTER',
    shopTabFeatured: 'SHOTS',
    shopTabPlanes:   'PLANES',
    shopTabRewards:  'MISSILES',
    shopEmptyTitle:  'STORE READY',
    shopEmptyText:   'Items will be added in the next step.',
    shopComingSoon:  'SHOP COMING SOON',
    practice:        'PRACTICE',
    missions:        'MISSIONS',
    ranked:          'RANKED',
    classroom:       '# CLASSROOM',
    signIn:          '— SIGN IN —',
    signInGame:      'CONNECT WITH JEXONGO',
    signInGoogle:    'SIGN IN WITH GOOGLE',
    signInEmail:     'SIGN IN WITH E-MAIL',
    signInApple:     'SIGN IN WITH APPLE',
    signOut:         '× SIGN OUT',
    signUp:          'SIGN UP',
    logIn:           '▶︎ LOG IN',

    // Briefing
    briefingTitle:   'MISSION BRIEFING',
    fly:             'FLY!',
    timeLimit:       'TIME LIMIT',
    mathType:        'MATH TYPE',
    secPerQ:         's per question',
    briefingLocation: 'LOCATION',
    briefingWeather:  'WEATHER',
    briefingExample:  'SAMPLE QUESTION',
    briefingStarComplete: 'Complete the level',
    briefingStarAccuracy: '70%+ correct answers',
    briefingStarPerfect:  '100% correct + never hit',
    pilotTierDesc_cadet: 'Training begins...',
    pilotTierDesc_pilot: 'First solo flight!',
    pilotTierDesc_ace: 'A force to reckon with.',
    pilotTierDesc_general: 'Leading the squadron.',
    pilotTierDesc_commander: 'Sky legend.',
    ops: {
      '+': 'Addition',
      '-': 'Subtraction',
      '*': 'Multiplication',
      '/': 'Division',
      '^': 'Exponent',
      alg: 'Algebra',
      frac: 'Fractions',
      pct: 'Percentages',
      dec: 'Decimals',
      chain: '3-number calculations',
      prio: 'Order of operations',
      round: 'Rounding',
      conv: 'Unit conversions',
      mean: 'Averages',
      place: 'Reading numbers',
      groups: 'Groups and sharing',
      pic: 'Fraction of a shape',
      solids: 'Solids',
      shapes: 'Plane figures',
      pattern: 'Patterns',
      locate: 'Finding a place',
      time: 'Time',
      temp: 'Temperature',
      ruler: 'Measuring',
      chart: 'Tables and graphs',
      order: 'Ordering numbers', primes: 'Primes and factors', gcd: 'GCF and LCM', divis: 'Divisibility', write: 'Fraction, decimal, %', irr: 'Rational and irrational',
      props: 'Properties of operations', tax: 'Tax and discounts', rate: 'Ratios and rates', inverse: 'Inverse proportion', reduce: 'Simplifying', seq: 'Sequences',
      factor: 'Factoring', ineq: 'Inequalities', system: 'Systems of equations', invvar: 'Inverse variation', quad: 'Quadratic functions', expo: 'Exponential functions',
      step: 'Step functions', piece: 'Piecewise and periodic', optim: 'Optimization', compose: 'Operations on functions', eqs: 'Exponential and other equations',
      fgraph: 'Recognizing functions', cubes: 'Cubes and cube roots', fracexp: 'Fractional exponents', log: 'Logarithms', count: 'Counting', venn: 'Venn diagrams',
      spread: 'Median, mode, range', pgeo: 'Geometric probability', perm: 'Permutations', scatter: 'Scatter plots', centile: 'Percentile rank', odds: 'Odds and expected value',
      poly: 'Polygons', areas: 'Areas of quadrilaterals', lines: 'Angles and parallels', surf: 'Surface area', vol3: 'Volume of solids', similar: 'Similar figures',
      metric: 'Triangles and metric relations', equifig: 'Equivalent figures', analytic: 'Distance, midpoint, slope', trig: 'Trigonometry', halfplane: 'Half-planes',
      trigc: 'Unit circle', vector: 'Vectors', conic: 'Conics', interest: 'Interest', graph: 'Graphs',
      func: 'Functions',
      blanks: 'Fill the boxes',
      riddle: 'Plane riddles',
      compare: 'Compare and reason',
      geo: 'Perimeter, area and volume',
      angle: 'Angles',
      pyth: 'Pythagoras',
      proba: 'Probability',
      word: 'Word problems',
      prop: 'Proportions',
    },

    // Game HUD
    lives:           'LIVES',
    streak:          'STREAK',
    level:           'LEVEL',
    score:           'SCORE',
    practice_label:  'PRACTICE',
    bossLevel:       'BOSS LV',
    loading:         'LOADING...',
    wrongReveal:     'Wrong — let\'s see how to solve it',
    answerReveal:    'Answer:',
    explainAdd:      'Start at {a}, then add {b}  →  {a} + {b} = {answer}',
    explainSub:      'Start at {a}, then subtract {b}  →  {a} − {b} = {answer}',
    explainMul:      '{a} groups of {b}  →  {a} × {b} = {answer}',
    explainDiv:      'How many {b}s fit in {a}?  →  {a} ÷ {b} = {answer}',
    quit:            'QUIT',

    // Result screen
    missionComplete: 'MISSION COMPLETE',
    practiceComplete:'PRACTICE COMPLETE',
    noXpPractice:    'No XP in practice',
    correct:         'correct',
    continueBtn:     'CONTINUE',
    playAgain:       'PLAY AGAIN',
    retry:           'RETRY',

    // Game over screen
    keepGoing:       'KEEP GOING!',
    youCanDoIt:      'YOU CAN DO IT!',
    almostThere:     'ALMOST THERE!',
    neverGiveUp:     'NEVER GIVE UP!',
    tryAgain:        'TRY AGAIN!',
    believeInYourself: 'BELIEVE IN YOURSELF!',
    correctKeepPracticing: 'correct — keep practising!',
    gameOver:        'GAME OVER',
    backToMenu:      'LOBBY',

    // Level map
    selectMission:   'SELECT MISSION',
    locked:          'LOCKED',
    completed:       'COMPLETED',
    boss:            'BOSS',

    // Hangar
    hangarTitle:     'HANGAR',
    starter:         'STARTER',
    active:          'ACTIVE',
    unlock:          'UNLOCK',
    planeInfoTitle:  'INFORMATION',
    planeInfoAbility:'ABILITY',
    planeInfoSpecs:  'SPECIFICATIONS',

    // Chest rewards
    chestBronze:     'BRONZE',
    chestSilver:     'SILVER',
    chestGold:       'GOLD',
    chestLegendary:  'LEGENDARY',
    chestDescBronze: 'Common\ndrops',
    chestDescSilver: 'Rare\ndrops',
    chestDescGold:   'Epic\nchance',
    chestDescLegend: 'Best\ndrops',

    // SR-71 challenge card
    challengeReward: 'CHALLENGE REWARD',
    sr71Sub:         'Full aircraft + Exclusive Skin',
    sr71Cond:        'Answer all questions correctly on level 30',
    claimFree:       '▶︎ CLAIM FREE',
    notYetEarned:    '— NOT YET EARNED',
    sr71Owned:       'UNLOCKED',

    // Blueprint section
    blueprintParts:  'BLUEPRINT PARTS',
    unlockedShort:   'UNLOCKED',
    needPlane:       'Need {name}',
    unlockToEquip:   'Unlock {name} to equip',

    // Chest screen
    chestReward:     'CHEST REWARD',
    chestSuffix:     'CHEST',
    openChest:       'OPEN CHEST',
    convertedToCoins:'CONVERTED TO COINS',
    duplicate:       'DUPLICATE',
    unlocked:        'UNLOCKED:',

    // Settings
    settings:        'SETTINGS',
    volume:          'VOLUME',
    effects:         'EFFECTS',
    controls:        'CONTROLS',
    move:            'MOVE',
    on:              'ON',
    off:             'OFF',

    // Practice panel
    chooseOps:       'CHOOSE OPERATIONS',
    add:             'ADD',
    sub:             'SUB',
    mul:             'MUL',
    div:             'DIV',
    expo:            'EXPONENT',
    algebra:         'ALGEBRA',
    fractions:       'FRACTIONS',
    percentages:     'PERCENTAGES',
    decimals:        'DECIMALS',
    jxEditLevel:     'EDIT MY LEVEL AND EXERCISES',
    selectAll:       'SELECT ALL',
    heartsLives:     'LIVES',
    practiceDifficulty: 'DIFFICULTY',
    diffEasy:        'EASY',
    diffNormal:      'NORMAL',
    diffHard:        'HARD',
    practiceBiome:   'BIOME',
    practiceWeather: 'WEATHER',
    weatherAuto:     'AUTO',
    start:           '▶︎ START',

    // Missions panel (in menu.js)
    dailyMissions:   'DAILY MISSIONS',
    yourMissions:    'YOUR MISSIONS',
    claim:           'CLAIM',
    claimed:         'CLAIMED',
    resetsIn:        'RESETS IN',

    // Daily reward popup
    dailyReward:     'DAILY REWARD',
    claimReward:     'CLAIM REWARD',
    todayReward:     'TODAY\'S REWARD',

    // Ranked
    lobby:           'LOBBY',

    // Duel HUD

    // Classroom
    classroomTitle:  '# CLASSROOM',
    joinYourClass:   'JOIN YOUR CLASS',
    joinClass:       'JOIN CLASS',
    createClass:     'CREATE CLASSROOM',
    leaveClass:      'LEAVE CLASS',
    enterCode:       'ENTER CODE',
    teacherName:     'TEACHER NAME',
    classCode:       'CLASS CODE',
    myClassrooms:    'MY CLASSROOMS',
    noStudents:      'NO STUDENTS YET',

    // Grade selection
    gradeSelectTitle:  'WELCOME, PILOT!',
    gradeSelectSub:    'SELECT YOUR SCHOOL GRADE',
    gradeSelectHint:   'Math difficulty adapts to your grade',
    gradeLabel:        'GRADE',

    // Pilot grades
    pilotCadet:        'CADET',
    pilot2ndLt:        '2ND LIEUTENANT',
    pilotLt:           'LIEUTENANT',
    pilotCaptain:      'CAPTAIN',
    pilotMajor:        'MAJOR',
    pilotColonel:      'COLONEL',
    pilotGeneral:      'GENERAL',
    pilotAirAce:       'AIR ACE',

    // Registration screen

    // Login toasts & alerts
    welcomeBack:       'WELCOME BACK, {name}!',
    welcomeNew:        'WELCOME, {name}! You start from zero — good luck!',
    syncOffline:       'Account connected - cloud backup is not ready, progress saves on this device.',
    syncOk:            'Progress synced from your account.',
    signInToUnlock:    'Sign in to unlock',
    offlineBanner:     'Sign in with your JexonGo account to save your progress',
    sr71Unlocked:      'SR-71 BLACKBIRD UNLOCKED!',
    promoted:          'PROMOTED',
    googleNotAvail:    'Google not available',
    googleNotLoaded:   'Sign-In not loaded — try refreshing',
    openInBrowser:     'Open in Safari or Chrome to use Google Sign-In',

    // Account deletion
    deleteAccount:      'DELETE ACCOUNT',
    // Age check before the first Google sign-in
    ageGateTitle:      'BEFORE SIGNING IN',
    ageGateQuestion:   'HOW OLD ARE YOU?',
    ageGatePick:       '-- CHOOSE YOUR AGE --',
    ageGateParent:     'MY PARENT OR GUARDIAN HAS READ THE PRIVACY POLICY AND AGREES THAT I CREATE AN ACCOUNT.',
    ageGateReadPolicy: 'READ THE PRIVACY POLICY',
    ageGateErrAge:     'CHOOSE YOUR AGE',
    ageGateErrParent:  'UNDER 13: A PARENT MUST AGREE',
    ageGateCancel:     'CANCEL',
    ageGateContinue:   'CONTINUE',
    deleteAccountTitle: 'DELETE ACCOUNT',
    deleteAccountWarning: 'This permanently deletes your JexonGo cloud save from this account.',
    deleteReasonLabel:  'WHY ARE YOU DELETING?',
    deleteReasonChoose: 'CHOOSE A REASON',
    deleteReasonPrivacy:'PRIVACY CONCERN',
    deleteReasonBug:    'BUG OR TECHNICAL PROBLEM',
    deleteReasonTooHard:'GAME IS TOO HARD',
    deleteReasonNotFun: 'I DO NOT PLAY ANYMORE',
    deleteReasonOther:  'OTHER',
    deleteImproveLabel: 'WHAT COULD WE IMPROVE?',
    deleteImprovePlaceholder: 'OPTIONAL MESSAGE',
    deleteAccountUnderstand: 'I understand this cannot be undone.',
    deleteTypeDelete:   'TYPE DELETE',
    deleteAccountCancel:'CANCEL',
    deleteAccountConfirm: 'DELETE FOREVER',
    deleteAccountDeleting: 'DELETING...',
    deleteAccountMissingReason: 'CHOOSE A REASON',
    deleteAccountNeedConfirm: 'CHECK THE CONFIRMATION BOX',
    deleteAccountTypeError: 'TYPE DELETE TO CONFIRM',
    deleteAccountFailed: 'DELETE FAILED - CHECK CONNECTION',
    deleteAccountForbidden: 'SECURE SESSION MISSING - SIGN IN WITH JEXONGO',
    deleteAccountDbPolicy: 'DATABASE DELETE POLICY MISSING',
    deleteAccountAuthSkipped: 'GAME DATA DELETED - AUTH DELETE KEY MISSING',

    // Feedback
    feedbackTitle:     'HOW DO YOU LIKE JEXONGO?',
    feedbackSub:       'DAILY FEEDBACK',
    feedbackCommentPh: 'YOUR COMMENT (OPTIONAL)...',
    feedbackSubmit:    '▶︎ SEND FEEDBACK',
    feedbackSending:   'SENDING...',
    feedbackSkip:      'SKIP',
    feedbackThanks:    'THANK YOU, PILOT!\nYOUR FEEDBACK HELPS US FLY HIGHER.',
    feedbackErrRating: 'PLEASE SELECT A STAR RATING',
    feedbackErrConn:   'SEND FAILED — CHECK CONNECTION',
    feedbackBtn:       'FEEDBACK',

    // Lobby redesign
    jxPlay:            'PLAY',
    jxShopTitle:       'STORE',
    jxTraining:        'TRAINING',
    jxPractice:        'PRACTICE',
    jxSettings:        'SETTINGS',
    jxConnect:         'SIGN IN',
    jxCredits:         'CREDITS',
    jxCreditsMusic:    'MUSIC',
    jxCreditsSounds:   'SOUNDS',
    jxHangarSheet:     'HANGAR',
    jxFireTypeSheet:   'Shot type',
    jxEquationSheet:   'Equations',
    jxMission:         'MISSION',
    jxAircraftTab:     'PLANES',
    jxMissileTab:      'MISSILE SHOT',
    jxUpgradeTab:      'UPGRADE',
    jxPolicyUser:      'Privacy Policy',
    jxTermsOfService:  'Terms of Service',
    legalBackHome:     "← BACK TO HOME",
    privacyPolicyTitle: 'Privacy Policy',
    termsOfServiceTitle: 'Terms of Service',
    legalLastUpdated:  'Last updated: September 29, 2026',
    jxReview:          'REVIEW',
    jxBriefingShort:   'HOW TO PLAY',
    jxShareGame:       'GAME LINK',
    jxFollowMe:        'FOLLOW ME',
    jxLangName:        'ENGLISH',
    jxVolume:          'VOLUME',
    jxMusic:           'MUSIC',
    jxChangeEquations: 'CHANGE THE EQUATIONS',
    jxControls:        'CONTROLS',
    aimSensitivity:    'AIM',
    moveSensitivity:   'PLANE',
    aimPadSide:        'AIM JOYSTICK',
    flightMode:        'FLIGHT',
    flightFree:        'FREE',
    flightStraight:    'STRAIGHT',
    sideLeft:          'LEFT',
    sideRight:         'RIGHT',
    jxBadges:          'BADGES',
    weekTrackerTitle:  'PLAY TIME',
    jxProfile:         'PROFILE',
  },

  fr: {
    // Menu
    subtitle:        'COMBAT MATHÉMATIQUE AÉRIEN',
    play:            '▶︎ JOUER',
    hangar:          'HANGAR',
    shop:            'BOUTIQUE',
    shopTitle:       'BOUTIQUE',
    shopSearch:      'Rechercher...',
    shopFilter:      'FILTRE',
    shopTabFeatured: 'TIRS',
    shopTabPlanes:   'AVIONS',
    shopTabRewards:  'MISSILES',
    shopEmptyTitle:  'BOUTIQUE PRÊTE',
    shopEmptyText:   'Les objets seront ajoutés à la prochaine étape.',
    shopComingSoon:  'BOUTIQUE BIENTÔT DISPONIBLE',
    practice:        'ENTRAÎNEMENT',
    missions:        'MISSIONS',
    ranked:          'CLASSÉ',
    classroom:       '# CLASSE',
    signIn:          '— CONNEXION —',
    signInGame:      'SE CONNECTER AVEC JEXONGO',
    signInGoogle:    'SE CONNECTER AVEC GOOGLE',
    signInEmail:     'SE CONNECTER AVEC UN COURRIEL',
    signInApple:     'SE CONNECTER AVEC APPLE',
    signOut:         '× DÉCONNEXION',
    signUp:          'S\'INSCRIRE',
    logIn:           '▶︎ SE CONNECTER',

    // Briefing
    briefingTitle:   'BRIEFING DE MISSION',
    fly:             'DÉCOLLER !',
    timeLimit:       'LIMITE DE TEMPS',
    mathType:        'TYPE DE CALCUL',
    secPerQ:         's par question',
    briefingLocation: 'LIEU',
    briefingWeather:  'MÉTÉO',
    briefingExample:  'EXEMPLE DE QUESTION',
    briefingStarComplete: 'Terminer le niveau',
    briefingStarAccuracy: '70 %+ de bonnes réponses',
    briefingStarPerfect:  '100 % juste, sans être touché',
    pilotTierDesc_cadet: "L'entraînement commence...",
    pilotTierDesc_pilot: 'Premier vol en solo !',
    pilotTierDesc_ace: 'Une force redoutable.',
    pilotTierDesc_general: "Chef de l'escadron.",
    pilotTierDesc_commander: 'Légende du ciel.',
    ops: {
      '+': 'Addition',
      '-': 'Soustraction',
      '*': 'Multiplication',
      '/': 'Division',
      '^': 'Exposant',
      alg: 'Algèbre',
      frac: 'Fractions',
      pct: 'Pourcentages',
      dec: 'Nombres à virgule',
      chain: 'Calculs à 3 nombres',
      prio: 'Priorité des opérations',
      round: 'Arrondis',
      conv: 'Conversions d’unités',
      mean: 'Moyennes',
      place: 'Lire les nombres',
      groups: 'Groupes et partages',
      pic: 'Fraction d’une figure',
      solids: 'Solides',
      shapes: 'Figures planes',
      pattern: 'Frises',
      locate: 'Repérage',
      time: 'Le temps',
      temp: 'La température',
      ruler: 'Mesurer',
      chart: 'Tableaux et diagrammes',
      order: 'Ordonner des nombres', primes: 'Nombres premiers', gcd: 'PGCD et PPCM', divis: 'Divisibilité', write: 'Fraction, décimal, %', irr: 'Rationnels et irrationnels',
      props: 'Propriétés des opérations', tax: 'Taxes et rabais', rate: 'Rapports et taux', inverse: 'Proportionnalité inverse', reduce: 'Réduire', seq: 'Suites',
      factor: 'Factorisation', ineq: 'Inéquations', system: 'Systèmes d’équations', invvar: 'Variation inverse', quad: 'Fonction de degré 2', expo: 'Fonction exponentielle',
      step: 'Fonction en escalier', piece: 'Par parties et périodiques', optim: 'Optimisation', compose: 'Opérations sur les fonctions', eqs: 'Équations exponentielles',
      fgraph: 'Reconnaître une fonction', cubes: 'Cubes et racines cubiques', fracexp: 'Exposants fractionnaires', log: 'Logarithmes', count: 'Dénombrement', venn: 'Diagrammes de Venn',
      spread: 'Médiane, mode, étendue', pgeo: 'Probabilité géométrique', perm: 'Permutations', scatter: 'Nuage de points', centile: 'Rang centile', odds: 'Chances et espérance',
      poly: 'Polygones', areas: 'Aires des quadrilatères', lines: 'Angles et parallèles', surf: 'Aire des solides', vol3: 'Volume des solides', similar: 'Figures semblables',
      metric: 'Triangles et relations métriques', equifig: 'Figures équivalentes', analytic: 'Distance, milieu, pente', trig: 'Trigonométrie', halfplane: 'Demi-plans',
      trigc: 'Cercle trigonométrique', vector: 'Vecteurs', conic: 'Coniques', interest: 'Intérêt', graph: 'Graphes',
      func: 'Fonctions',
      blanks: 'Équations à trous',
      riddle: 'Énigmes d’avions',
      compare: 'Comparer et raisonner',
      geo: 'Périmètre, aire et volume',
      angle: 'Angles',
      pyth: 'Pythagore',
      proba: 'Probabilités',
      word: 'Petits problèmes',
      prop: 'Proportions',
    },

    // Game HUD
    lives:           'VIES',
    streak:          'SÉRIE',
    level:           'NIVEAU',
    score:           'SCORE',
    practice_label:  'ENTRAÎNEMENT',
    bossLevel:       'BOSS NIV.',
    loading:         'CHARGEMENT...',
    wrongReveal:     'Faux — voyons comment résoudre',
    answerReveal:    'Réponse :',
    explainAdd:      'Part de {a}, ajoute {b}  →  {a} + {b} = {answer}',
    explainSub:      'Part de {a}, enlève {b}  →  {a} − {b} = {answer}',
    explainMul:      '{a} groupes de {b}  →  {a} × {b} = {answer}',
    explainDiv:      'Combien de {b} dans {a} ?  →  {a} ÷ {b} = {answer}',
    quit:            'QUITTER',

    // Result screen
    missionComplete: 'MISSION ACCOMPLIE',
    practiceComplete:'ENTRAÎNEMENT TERMINÉ',
    noXpPractice:    'Pas d\'XP en entraînement',
    correct:         'correctes',
    continueBtn:     'CONTINUER',
    playAgain:       'REJOUER',
    retry:           'RÉESSAYER',

    // Game over screen
    keepGoing:       'CONTINUE !',
    youCanDoIt:      'TU PEUX LE FAIRE !',
    almostThere:     'PRESQUE !',
    neverGiveUp:     'NE LÂCHE PAS !',
    tryAgain:        'RÉESSAIE !',
    believeInYourself: 'CROIS EN TOI !',
    correctKeepPracticing: "correctes — continue à t'entraîner !",
    gameOver:        'PARTIE TERMINÉE',
    backToMenu:      'ACCUEIL',

    // Level map
    selectMission:   'CHOISIR UNE MISSION',
    locked:          'VERROUILLÉ',
    completed:       'TERMINÉ',
    boss:            'BOSS',

    // Hangar
    hangarTitle:     'HANGAR',
    starter:         'DÉBUTANT',
    active:          'ACTIF',
    unlock:          'DÉBLOQUER',
    planeInfoTitle:  'INFORMATION',
    planeInfoAbility:'CAPACITÉ',
    planeInfoSpecs:  'FICHE TECHNIQUE',

    // Chest rewards
    chestBronze:     'BRONZE',
    chestSilver:     'ARGENT',
    chestGold:       'OR',
    chestLegendary:  'LÉGENDAIRE',
    chestDescBronze: 'Récompenses\ncourantes',
    chestDescSilver: 'Récompenses\nrares',
    chestDescGold:   'Chance\nÉpique',
    chestDescLegend: 'Meilleures\nrécomp.',

    // SR-71 challenge card
    challengeReward: 'RÉCOMPENSE DU DÉFI',
    sr71Sub:         'Avion complet + Skin Exclusif',
    sr71Cond:        'Toutes les questions du niveau 30 sans faute',
    claimFree:       '▶︎ OBTENIR GRATUITEMENT',
    notYetEarned:    '— PAS ENCORE GAGNÉ',
    sr71Owned:       'DÉBLOQUÉ',

    // Blueprint section
    blueprintParts:  'PIÈCES AVION',
    unlockedShort:   'DÉBLOQUÉ',
    needPlane:       'Besoin de {name}',
    unlockToEquip:   "Débloque {name} pour l'équiper",

    // Chest screen
    chestReward:     'RÉCOMPENSE DU COFFRE',
    chestSuffix:     'COFFRE',
    openChest:       'OUVRIR LE COFFRE',
    convertedToCoins:'CONVERTI EN PIÈCES',
    duplicate:       'DOUBLON',
    unlocked:        'DÉBLOQUÉ :',

    // Settings
    settings:        'PARAMÈTRES',
    volume:          'VOLUME',
    effects:         'EFFETS',
    controls:        'CONTRÔLES',
    move:            'DÉPLACER',
    on:              'ACT.',
    off:             'DÉS.',

    // Practice panel
    chooseOps:       'CHOISIR LES OPÉRATIONS',
    add:             'ADD',
    sub:             'SOUS',
    mul:             'MUL',
    div:             'DIV',
    expo:            'EXPOSANT',
    algebra:         'ALGÈBRE',
    fractions:       'FRACTIONS',
    percentages:     'POURCENTAGES',
    decimals:        'NOMBRES À VIRGULE',
    jxEditLevel:     'MODIFIER MON NIVEAU ET MES EXERCICES',
    selectAll:       'TOUT SÉLECTIONNER',
    heartsLives:     'VIES',
    practiceDifficulty: 'DIFFICULTÉ',
    diffEasy:        'FACILE',
    diffNormal:      'NORMAL',
    diffHard:        'DIFFICILE',
    practiceBiome:   'BIOME',
    practiceWeather: 'MÉTÉO',
    weatherAuto:     'AUTO',
    start:           '▶︎ DÉMARRER',

    // Missions panel (in menu.js)
    dailyMissions:   'MISSIONS DU JOUR',
    yourMissions:    'TES MISSIONS',
    claim:           'RÉCLAMER',
    claimed:         'RÉCLAMÉ',
    resetsIn:        'RÉINITIALISE DANS',

    // Daily reward popup
    dailyReward:     'RÉCOMPENSE QUOTIDIENNE',
    claimReward:     'RÉCLAMER LA RÉCOMPENSE',
    todayReward:     'RÉCOMPENSE DU JOUR',

    // Ranked
    lobby:           'ACCUEIL',

    // Duel HUD

    // Classroom
    classroomTitle:  '# CLASSE',
    joinYourClass:   'REJOINDRE MA CLASSE',
    joinClass:       'REJOINDRE',
    createClass:     'CRÉER UNE CLASSE',
    leaveClass:      'QUITTER LA CLASSE',
    enterCode:       'ENTRER LE CODE',
    teacherName:     'NOM DU PROF',
    classCode:       'CODE DE CLASSE',
    myClassrooms:    'MES CLASSES',
    noStudents:      'AUCUN ÉLÈVE',

    // Grade selection
    gradeSelectTitle:  'BIENVENUE, PILOTE !',
    gradeSelectSub:    'CHOISIS TON NIVEAU SCOLAIRE',
    gradeSelectHint:   'La difficulté s\'adapte à ton niveau',
    gradeLabel:        'NIVEAU',

    // Pilot grades
    pilotCadet:        'CADET',
    pilot2ndLt:        '2E LIEUTENANT',
    pilotLt:           'LIEUTENANT',
    pilotCaptain:      'CAPITAINE',
    pilotMajor:        'COMMANDANT',
    pilotColonel:      'COLONEL',
    pilotGeneral:      'GÉNÉRAL',
    pilotAirAce:       'AS DE L\'AIR',

    // Registration screen

    // Login toasts & alerts
    welcomeBack:       'BIENVENUE, {name} !',
    welcomeNew:        'BIENVENUE, {name} ! Tu pars de zéro — bonne chance !',
    syncOffline:       'Compte connecté - sauvegarde en ligne pas prête, progression gardée sur cet appareil.',
    syncOk:            'Progression synchronisée depuis ton compte.',
    signInToUnlock:    'Connecte-toi pour débloquer',
    offlineBanner:     'Connecte-toi avec ton compte JexonGo pour sauvegarder ta progression',
    sr71Unlocked:      'SR-71 BLACKBIRD DÉBLOQUÉ !',
    promoted:          'PROMU',
    googleNotAvail:    'Google non disponible',
    googleNotLoaded:   'Connexion non chargée — actualise la page',
    openInBrowser:     'Ouvre le jeu dans Safari ou Chrome pour te connecter',

    // Account deletion
    deleteAccount:      'SUPPRIMER LE COMPTE',
    // Vérification de l'âge avant la première connexion Google
    ageGateTitle:      'AVANT DE TE CONNECTER',
    ageGateQuestion:   'QUEL ÂGE AS-TU ?',
    ageGatePick:       '-- CHOISIS TON ÂGE --',
    ageGateParent:     'MON PARENT OU TUTEUR A LU LA POLITIQUE DE CONFIDENTIALITÉ ET ACCEPTE QUE JE CRÉE UN COMPTE.',
    ageGateReadPolicy: 'LIRE LA POLITIQUE DE CONFIDENTIALITÉ',
    ageGateErrAge:     'CHOISIS TON ÂGE',
    ageGateErrParent:  'MOINS DE 13 ANS : UN PARENT DOIT ACCEPTER',
    ageGateCancel:     'ANNULER',
    ageGateContinue:   'CONTINUER',
    deleteAccountTitle: 'SUPPRIMER LE COMPTE',
    deleteAccountWarning: 'Cela supprime définitivement la sauvegarde en ligne JexonGo de ce compte.',
    deleteReasonLabel:  'POURQUOI SUPPRIMES-TU TON COMPTE ?',
    deleteReasonChoose: 'CHOISIR UNE RAISON',
    deleteReasonPrivacy:'CONFIDENTIALITÉ',
    deleteReasonBug:    'BUG OU PROBLÈME TECHNIQUE',
    deleteReasonTooHard:'JEU TROP DIFFICILE',
    deleteReasonNotFun: 'JE NE JOUE PLUS',
    deleteReasonOther:  'AUTRE',
    deleteImproveLabel: 'QUE PEUT-ON AMÉLIORER ?',
    deleteImprovePlaceholder: 'MESSAGE FACULTATIF',
    deleteAccountUnderstand: 'Je comprends que cette action est définitive.',
    deleteTypeDelete:   'ÉCRIS DELETE',
    deleteAccountCancel:'ANNULER',
    deleteAccountConfirm: 'SUPPRIMER DÉFINITIVEMENT',
    deleteAccountDeleting: 'SUPPRESSION...',
    deleteAccountMissingReason: 'CHOISIS UNE RAISON',
    deleteAccountNeedConfirm: 'COCHE LA CONFIRMATION',
    deleteAccountTypeError: 'ÉCRIS DELETE POUR CONFIRMER',
    deleteAccountFailed: 'SUPPRESSION IMPOSSIBLE - VÉRIFIE LA CONNEXION',
    deleteAccountForbidden: 'SESSION SÉCURISÉE MANQUANTE - RECONNECTE-TOI À JEXONGO',
    deleteAccountDbPolicy: 'RÈGLE DE SUPPRESSION MANQUANTE DANS LA BASE',
    deleteAccountAuthSkipped: 'DONNÉES SUPPRIMÉES - CLÉ AUTH MANQUANTE',

    // Feedback
    feedbackTitle:     'COMMENT TROUVES-TU JEXONGO ?',
    feedbackSub:       'AVIS QUOTIDIEN',
    feedbackCommentPh: 'TON COMMENTAIRE (FACULTATIF)...',
    feedbackSubmit:    '▶︎ ENVOYER',
    feedbackSending:   'ENVOI...',
    feedbackSkip:      'PASSER',
    feedbackThanks:    'MERCI, PILOTE !\nTON AVIS NOUS AIDE À NOUS AMÉLIORER.',
    feedbackErrRating: 'CHOISIS UNE NOTE',
    feedbackErrConn:   'ÉCHEC D\'ENVOI — VÉRIFIE LA CONNEXION',
    feedbackBtn:       'AVIS',

    // Lobby redesign
    jxPlay:            'JOUER',
    jxShopTitle:       'MAGASIN',
    jxTraining:        'ENTRAÎNEMENT',
    jxPractice:        'PRATIQUE',
    jxSettings:        'RÉGLAGE',
    jxConnect:         'SE CONNECTER',
    jxCredits:         'CRÉDITS',
    jxCreditsMusic:    'MUSIQUES',
    jxCreditsSounds:   'SONS',
    jxHangarSheet:     'HANGAR',
    jxFireTypeSheet:   'Type de tir',
    jxEquationSheet:   'Équations',
    jxMission:         'MISSION',
    jxAircraftTab:     'AVIONS',
    jxMissileTab:      'TIR DE MISSILE',
    jxUpgradeTab:      'AMÉLIORER',
    jxPolicyUser:      'Politique de confidentialité',
    jxTermsOfService:  "Conditions d'utilisation",
    legalBackHome:     "← RETOUR À L'ACCUEIL",
    privacyPolicyTitle: 'Politique de confidentialité',
    termsOfServiceTitle: "Conditions d'utilisation",
    legalLastUpdated:  'Dernière mise à jour : 29 septembre 2026',
    jxReview:          'AVIS',
    jxBriefingShort:   'COMMENT JOUER',
    jxShareGame:       'LIEN DU JEU',
    jxFollowMe:        'SUIS-MOI',
    jxLangName:        'FRANÇAIS',
    jxVolume:          'VOLUME',
    jxMusic:           'MUSIQUE',
    jxChangeEquations: 'CHANGER LES ÉQUATIONS',
    jxControls:        'CONTRÔLES',
    aimSensitivity:    'VISEUR',
    moveSensitivity:   'AVION',
    aimPadSide:        'JOYSTICK DE TIR',
    flightMode:        'PILOTAGE',
    flightFree:        'LIBRE',
    flightStraight:    'TOUT DROIT',
    sideLeft:          'GAUCHE',
    sideRight:         'DROITE',
    jxBadges:          'BADGES',
    weekTrackerTitle:  'TEMPS DE JEU',
    jxProfile:         'PROFIL',
  },
};

// A brand-new visitor plays the practice before any question (the language
// is asked in the account questionnaire, and RÉGLAGE can change it): English
// until then, kept for the next visits (user asked, 2026-12-24). A player who
// already played on this device and never chose keeps French, as before.
const _savedLang = localStorage.getItem('jexongo_lang');
const _newVisitor = !_savedLang && !['hasSeenOnboarding', 'playerRegistered', 'highestLevel', 'playerName']
  .some(k => localStorage.getItem('jexongo_' + k) !== null);
let _lang = _savedLang || (_newVisitor ? 'en' : 'fr');
if (_newVisitor) localStorage.setItem('jexongo_lang', 'en');

export function getLang() { return _lang; }

// Numbers shown with the game language's separators: 1 500 in French, 1,500 in English.
export function numLocale() { return _lang === 'fr' ? 'fr-CA' : 'en-US'; }

export function setLang(lang) {
  _lang = lang;
  localStorage.setItem('jexongo_lang', lang);
  applyI18n();
}

export function t(key) {
  return (STRINGS[_lang] || STRINGS.en)[key] ?? (STRINGS.en[key] ?? key);
}

export function tOp(op) {
  return ((STRINGS[_lang] || STRINGS.en).ops || STRINGS.en.ops)[op] ?? op;
}

// Translates all elements with data-i18n or data-i18n-placeholder attributes
export function applyI18n() {
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.dataset.i18n;
    const val = t(key);
    if (val !== key) el.textContent = val;
  });
  // Full-document language variants (e.g. the Privacy Policy / Terms of
  // Service legal text) — each language's content sits in its own element,
  // and only the one matching the active language is shown.
  document.querySelectorAll('[data-i18n-lang]').forEach(el => {
    el.hidden = el.dataset.i18nLang !== _lang;
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
    const key = el.dataset.i18nPlaceholder;
    const val = t(key);
    if (val !== key) el.placeholder = val;
  });
}
