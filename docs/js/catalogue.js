export const CATEGORIES = {
  bases: 'Fondamentaux', notation: 'Lecture et notation', rythme: 'Rythme et métrique',
  intervalles: 'Intervalles', gammes: 'Gammes et modes', accords: 'Accords et arpèges',
  harmonie: 'Harmonie et progressions', melodie: 'Composition et mélodie', basse: 'Théorie appliquée à la basse',
  styles: 'Écrire du pop-punk', oreille: 'Formation auditive',
};

// Tous les extraits sont originaux. Les nombres des exemples sont des demi-tons relatifs à la Root.
function lesson(id, category, title, english, terms, definition, explanation, bass, pitfall, related, options, extra = {}) {
  const [ask, answer, ...distractors] = options;
  return { id, check: CHECKS[id], category, title, english, terms, definition, explanation, bass, pitfall, related,
    question: { ask, answer, distractors }, level: 1, ...extra };
}

const CHECKS = {
  'notes': [
    'Où jouer le même A1 sur deux cordes différentes ?',
    'Sur la corde A à vide et à la case 5 de la corde E. La hauteur est identique, mais la corde plus épaisse peut donner un timbre différent.',
  ],
  'demi-tons': [
    'Sur la corde E, combien de cases séparent G de B ?',
    'G est à la case 3 et B à la case 7. Entre eux, G–A et A–B valent chacun deux demi-tons. On obtient quatre demi-tons.',
  ],
  'enharmonie': [
    'Pourquoi écrire C–G♭ plutôt que C–F♯ pour une Diminished Fifth ?',
    'De C à G, on compte cinq lettres, de C à F seulement quatre. Les deux distances valent six demi-tons, mais C–F♯ s’écrit comme une Augmented Fourth.',
  ],
  'octave': [
    'Comment doubler le G de la corde E, case 3, une octave plus haut ?',
    'Joue la corde D à la case 5 ou la corde E à la case 15. Tu obtiens G2 dans les deux cas. Compare aussi avec G à vide.',
  ],
  'intervalles': [
    'Que devient la distance E–G♯ si les deux notes sont jouées ensemble ?',
    'Elle reste de quatre demi-tons. Seul le mode de présentation change. La distance est entendue en harmonie au lieu d’être parcourue en mélodie.',
  ],
  'quinte-juste': [
    'Comment retrouver la Perfect Fifth de G1 sans quitter la zone des cases 3 à 5 ?',
    'Pars de G1 sur la corde E, case 3. Passe à la corde A et avance jusqu’à la case 5. Tu obtiens D2. Ce déplacement vaut cinq demi-tons pour la corde et deux pour les cases.',
  ],
  'tierces': [
    'Une guitare tient A et E. Comment la basse peut-elle préciser l’accord ?',
    'Joue d’abord A pour ancrer la Root. Place ensuite C pour suggérer Am ou C♯ pour suggérer A. Compare les deux versions en gardant le même rythme.',
  ],
  'valeurs': [
    'Comment jouer une croche pointée suivie d’une double croche ?',
    'Compte « 1 e et a ». Attaque sur 1, tiens pendant « e » et « et », puis rejoue sur a. La pulsation suivante arrive immédiatement après cette deuxième attaque.',
  ],
  'tablature': [
    'Pourquoi la même TAB peut-elle sonner différemment en Drop D ?',
    'La corde normalement accordée en E descend d’un ton. À la case 3, elle produit F au lieu de G. Pour retrouver G sur cette corde, avance jusqu’à la case 5.',
  ],
  'mesure': [
    'Combien de temps dure une mesure si le métronome marque 120 pulsations par minute ?',
    'Une pulsation dure 60 ÷ 120, soit 0,5 seconde. En 4/4 avec un clic par noire, la mesure dure deux secondes. En 6/8 avec un clic par noire pointée, elle dure une seconde.',
  ],
  'syncopes': [
    'Comment distinguer une attaque avancée d’une accélération ?',
    'Garde le pied sur 1, 2, 3 et 4. Avance seulement l’attaque du temps 3 d’une croche. Si le 4 retombe avec le clic, tu as déplacé une attaque sans accélérer.',
  ],
  'gamme-majeure': [
    'Comment transposer le motif C–D–E–G de C Major à D Major ?',
    'Conserve les degrés 1–2–3–5. Le résultat est D–E–F♯–A. Avec F naturel, tu aurais abaissé la Third d’un demi-ton.',
  ],
  'mineures': [
    'Pourquoi jouer G♯ sur E7 avant de revenir à Am ?',
    'E7 contient E–G♯–B–D. G♯ est sa Major Third et se trouve un demi-ton sous A. Essaie G–A, puis G♯–A pour comparer l’effet de résolution.',
  ],
  'pentatoniques-blues': [
    'Quelles cases font entendre la Blue Note de E Minor Blues ?',
    'Sur la corde E, joue A–B♭–B aux cases 5–6–7. Tiens B plus longtemps que B♭, puis inverse les durées pour entendre la tension de la note centrale.',
  ],
  'modes': [
    'Toutes les notes de D Dorian appartiennent à C Major. Comment faire entendre D comme centre ?',
    'Tiens un D grave, joue D–F–A–B puis reviens sur D. Le B naturel contraste avec B♭ de D Natural Minor. Une phrase qui se résout sur C peut suggérer une autre lecture.',
  ],
  'triades': [
    'Comment transformer C Major en C Diminished en deux mouvements ?',
    'Abaisse E en E♭ pour obtenir C Minor, puis G en G♭. C–E♭–G♭ contient maintenant deux Minor Thirds successives.',
  ],
  'arpeges': [
    'Comment faire entendre la résolution de G7 vers C avec deux notes ?',
    'Joue F sur le dernier temps de G7, puis E sur le premier temps de C. Sur la corde D, passe de la case 3 à la case 2. F est la septième de G7 et E la tierce de C.',
  ],
  'renversements': [
    'Quelle ligne jouer sur C–G/B–Am ?',
    'Joue C–B–A aux cases 3–2–0 de la corde A. La basse descend par petits pas pendant que les Roots suivent C–G–A.',
  ],
  'tonique-root': [
    'Sur D7/F♯ dans G Major, quels sont les deux rôles de F♯ ?',
    'F♯ est la Major Third de D7 et le degré 7 de G Major. Joue F♯ puis G sur la corde E aux cases 2 et 3 pour entendre la résolution.',
  ],
  'progressions': [
    'Que devient I–V–vi–IV en G Major ?',
    'Pars des degrés G, D, E et C. Le degré vi porte un accord mineur, ce qui donne G–D–Em–C. Joue une Root par mesure avant d’ajouter les autres notes.',
  ],
  'notes-de-passage': [
    'Où placer la note d’approche pour tomber sur E au temps 3 ?',
    'Tiens C jusqu’au « et » de 2. Joue D ou D♯ sur ce « et », puis E sur 3. Sur la corde A, compare les cases 3–5–7 et 3–6–7.',
  ],
  'ligne-root-fifth': [
    'Peut-on garder systématiquement la même forme de Fifth ?',
    'Sur Bdim, la Fifth de l’accord est F, six demi-tons au-dessus de B. Utiliser F♯ donnerait une Perfect Fifth et changerait l’harmonie.',
  ],
  'groove': [
    'Comment raccourcir les notes sans avancer l’attaque suivante ?',
    'À 80 BPM, joue sur chaque chiffre et pose un doigt sur la corde à chaque « et ». Laisse le métronome décider de la prochaine attaque. Sur une corde à vide, le simple relâchement de la main gauche ne suffit pas.',
  ],
  'pop-punk': [
    'Comment donner plus d’élan au refrain sans accélérer ?',
    'Joue le couplet en quatre noires par mesure, puis passe aux huit croches du lecteur. Garde les mêmes Roots et le même tempo. Enregistre les deux versions et compare la place laissée au chant.',
  ],
  'punk-riff': [
    'Comment synchroniser la coupure du riff ?',
    'Compte « 1 et 2 et ». Les deux instruments attaquent les trois premières croches et coupent ensemble sur la quatrième. Répète ces deux temps seuls avant de réintroduire la tenue du temps 3.',
  ],
  'punk-melodie': [
    'Quelles notes du Hook peux-tu changer sans perdre son identité ?',
    'Garde les quatre premières attaques et leur rythme. Sur C5, essaie de terminer par G1–B1 au lieu de C2–B1 avant de rejoindre A1. Compare en chantant les deux fins. B prépare toujours A, mais le contour mélodique change.',
  ],
  'punk-harmonie': [
    'Comment isoler l’effet du renversement ?',
    'Sur la deuxième mesure, garde G et D à la guitare. Joue B1 puis, au passage suivant, G1. En revenant à G, tu perds la descente C–B–A et la seule Third qui précisait la couleur majeure de cet accord.',
  ],
  'punk-contrechant': [
    'Comment garder la réponse de basse si la voix reprend dès le temps 4 ?',
    'Sur C, remplace G–E–D–C par G–C sur 3 et le « et » de 3. Coupe sur 4. Sur Am, essaie E–A au même endroit. Tu conserves la réponse et tu rends au chant le dernier temps.',
  ],
  'oreille-relative': [
    'Pourquoi G suivi de C peut-il donner deux intervalles différents ?',
    'De G1 vers C2, tu montes de cinq demi-tons, une Perfect Fourth. De G1 vers C1, tu descends de sept demi-tons, une Perfect Fifth. Vérifie toujours le registre de la deuxième note.',
  ],
};

export const LESSONS = [
  lesson('notes', 'bases', 'Nommer les notes', 'Note Names', ['notation internationale', 'ABC', 'hauteur'],
    'Le nom de note indique une classe de hauteur. Le numéro d’octave permet de préciser la hauteur réelle.',
    'En Standard, les cordes à vide donnent B0–E1–A1–D2–G2 du grave vers l’aigu. Sur quatre cordes, commence à E1. Le numéro d’octave augmente en passant de B à C. Tu peux donc jouer B1 et C2 sur deux cases voisines.',
    'Nomme chaque corde à vide de la plus grave à la plus aiguë. Joue ensuite sa case 12 et redonne le même nom de note.',
    'Une lettre sans numéro identifie la famille de notes. Elle ne suffit pas pour donner un doigté unique.',
    ['octave', 'demi-tons'], ['Quel signe ajoute l’information d’octave ?', 'Le chiffre de E2', 'La lettre E', 'Le symbole ♯', 'La barre de mesure'], { examples: [['Note et octave', [0, 12]]] }),

  lesson('demi-tons', 'bases', 'Tons et demi-tons', 'Whole Steps and Semitones', ['half step', 'chromatique', 'ton'],
    'Un demi-ton est l’écart entre deux cases voisines d’une même corde. Un ton vaut deux demi-tons.',
    'Un Half Step correspond à une case et un Whole Step à deux. Pour mesurer la distance, compte les déplacements. De la case 2 à la case 5, tu fais trois pas. Les paires E–F et B–C sont séparées par un seul Half Step.',
    'En Standard, joue E–F–F♯ sur la corde E aux cases 0, 1 et 2. Compare E–F et E–F♯.',
    'Changer de corde ne compte pas comme une case. Il faut tenir compte de l’accordage.',
    ['notes', 'intervalles'], ['Sur la même corde, un ton correspond à…', 'Deux cases', 'Une case', 'Trois cases', 'Douze cases'], { examples: [['Demi-tons successifs', [0, 1, 2]]] }),

  lesson('enharmonie', 'bases', 'Enharmonie', 'Enharmonic Spelling', ['dieses', 'bemols', 'C#', 'Db'],
    'Deux noms enharmoniques peuvent désigner la même hauteur tout en portant des fonctions différentes.',
    'Dans D Major, la suite D–E–F♯–G utilise chaque lettre une fois. Dans D♭ Major, D♭–E♭–F–G♭ suit la même règle. La même case peut donc représenter le troisième degré d’une gamme ou le quatrième d’une autre.',
    'En Standard, joue E–F♯–G puis F–G♭–A♭ sur la corde E. Écoute la note de la case 2 dans les deux phrases.',
    'L’égalité des hauteurs ne rend pas les orthographes interchangeables dans une analyse.',
    ['demi-tons', 'intervalles'], ['C–G♭ est orthographié comme…', 'Une quinte diminuée', 'Une quarte augmentée', 'Une quinte juste', 'Une sixte mineure'], { level: 2, examples: [['Même hauteur, deux noms possibles', [0, 6, 6, 0]]] }),

  lesson('octave', 'intervalles', 'Octave', 'Octave · P8', ['8ve', '8va', 'douze demi-tons'],
    'Une octave ascendante double la fréquence et garde la même classe de hauteur.',
    'Douze cases séparent deux notes à l’Octave sur une même corde. En Standard, changer de corde vers l’aigu ajoute cinq demi-tons. Deux changements de corde en donnent dix. Avance encore de deux cases pour atteindre douze.',
    'Compare E à vide, E case 12 et D case 2. Les deux dernières positions produisent le même E2.',
    'La forme à deux cordes peut changer en Drop D. L’écart de douze demi-tons reste le critère.',
    ['notes', 'quinte-juste'], ['Quel déplacement est toujours une octave sur une même corde ?', '+12 cases', '+7 cases', '+5 cases', '+2 cases'], { examples: [['Octave mélodique', [0, 12]]], shape: 12 }),

  lesson('intervalles', 'intervalles', 'Construire un intervalle', 'Intervals', ['interval', 'mélodique', 'harmonique', 'inversion'],
    'Un intervalle décrit la distance entre deux notes. Il peut être mélodique, si les notes se suivent, ou harmonique, si elles sonnent ensemble.',
    'Pour nommer un Interval, compte les lettres, départ et arrivée compris. De E à G, tu comptes E–F–G, soit une Third. Mesure ensuite les demi-tons. E–G en compte trois et E–G♯ quatre. On distingue ainsi Minor Third et Major Third.',
    'Joue E, puis G. Compare avec E, puis G♯. G et G♯ donnent tous deux une tierce par leur lettre, mais la distance change.',
    'Le sens ascendant et descendant compte dans un exercice auditif. Pour comparer la taille, mesure la distance absolue.',
    ['demi-tons', 'quinte-juste', 'tierces'], ['Jouer deux notes simultanément produit un intervalle…', 'Harmonique', 'Mélodique', 'Enharmonique', 'Chromatique'], { examples: [['Tierce mélodique', [0, 4]], ['Tierce harmonique', [0, 4], true]], shape: 4 }),

  lesson('quinte-juste', 'intervalles', 'Quinte juste', 'Perfect Fifth · P5', ['quinte', 'fifth', 'perfect fifth', 'p5', 'root fifth'],
    'Une quinte juste ascendante sépare deux notes de sept demi-tons. De C à G, les cinq lettres C–D–E–F–G expliquent le nombre.',
    'Dans C–G, les cinq lettres C–D–E–F–G donnent le nom Fifth. Les sept demi-tons donnent sa qualité Perfect. C et G appartiennent à la fois à C Major et à C Minor. Pour les distinguer, écoute si la mélodie ou la guitare ajoute E ou E♭.',
    'En Standard, joue E à vide, puis B à la case 7 de cette même corde. Retrouve ensuite ce B sur la corde A, case 2. Ces deux B sont dans la même octave.',
    'La forme dépend de l’accordage. En Drop D, une quinte peut se trouver sur la même case.',
    ['intervalles', 'triades', 'ligne-root-fifth'], ['Combien de demi-tons contient une quinte juste ?', '7', '5', '6', '8'], { examples: [['Mélodique', [0, 7]], ['Harmonique', [0, 7], true]], shape: 7 }),

  lesson('tierces', 'intervalles', 'Tierces majeure et mineure', 'Major and Minor Third · M3 / m3', ['third', 'tierce', 'm3'],
    'La tierce majeure a quatre demi-tons. La tierce mineure en a trois.',
    'Une Major Third se trouve quatre demi-tons au-dessus de la Root et une Minor Third, trois. Sur A–C♯–E, descends C♯ d’une case sans toucher aux autres notes. Tu viens de transformer A Major en A Minor.',
    'Joue A–C–E, puis A–C♯–E. À la basse, garde A en place et laisse la tierce changer au-dessus.',
    'Lis attentivement le symbole. M3 indique une Major Third et m3 une Minor Third.',
    ['intervalles', 'triades'], ['Quelle note est la tierce mineure de A ?', 'C', 'C♯', 'B', 'E'], { examples: [['Tierce mineure', [0, 3]], ['Tierce majeure', [0, 4]]] }),

  lesson('valeurs', 'notation', 'Valeurs de notes et de silences', 'Note Values and Rests', ['noire', 'croche', 'soupir', 'quarter note', 'silence', '4/4'],
    'Les valeurs indiquent une durée relative. En 4/4, une noire tient un temps, une blanche en tient deux et deux croches remplissent un temps.',
    'En 4/4, une Quarter Note occupe un temps. Deux Eighth Notes ou quatre Sixteenth Notes remplissent le même espace. Un point ajoute la moitié de la valeur initiale. Une Eighth Note pointée vaut donc trois Sixteenth Notes. Un Rest demande de couper le son pendant toute sa durée.',
    'Compte à voix haute quatre temps et joue des noires. Garde le comptage quand tu remplaces le deuxième temps par un soupir.',
    'L’espace graphique entre deux symboles aide à lire. La valeur écrite reste la référence.',
    ['mesure', 'syncopes'], ['Une croche pointée suivie d’une double croche dure…', 'Une noire', 'Deux noires', 'Une croche', 'Trois noires'], { route: 'rythme' }),

  lesson('tablature', 'notation', 'Lire une tablature', 'Bass Tablature', ['tab', 'bass tab', 'case', 'corde'],
    'Une tablature indique quelle corde et quelle case utiliser.',
    'Lis la TAB de gauche à droite. Chaque ligne représente une corde. Deux chiffres alignés verticalement indiquent des notes jouées ensemble. Le nombre 12 indique une seule case. Les durées doivent être précisées par la notation rythmique ou par l’enregistrement.',
    'En Standard, lis la TAB de gauche à droite et joue une note par temps. Tu dois entendre E–G–A. Sur une basse à quatre cordes, ignore la ligne B.',
    'Le 0 se joue à vide. Un silence demande de couper le son. Sur une TAB sans indications rythmiques, écoute le morceau pour savoir quand arrêter chaque note.',
    ['notes', 'valeurs'], ['Que signifie 0 sur une ligne de tablature ?', 'Corde à vide', 'Premier doigt', 'Silence', 'Case 12'], { route: 'entrainement', examples: [['Motif de la TAB', [0, 3, 5]]] }),

  lesson('mesure', 'rythme', 'Pulsation, mesure et tempo', 'Beat, Meter and Tempo', ['bpm', 'tempo', '4/4', '6/8', 'temps'],
    'Le tempo fixe la vitesse de la pulsation. La mesure organise les pulsations et leurs subdivisions.',
    'Dans une Time Signature, le chiffre du haut indique combien de figures remplissent la mesure. Celui du bas désigne leur valeur, 4 pour une noire et 8 pour une croche. En 4/4, compte quatre noires. En 6/8, groupe souvent les six croches en deux pulsations de trois. Chaque pulsation vaut alors une noire pointée. Pour interpréter un nombre de BPM, vérifie quelle figure bat le métronome.',
    'Tape du pied sur les pulsations et joue des subdivisions. Compare un groupe 1-et / 2-et avec 1-la-li / 2-la-li.',
    'Le chiffre du haut en mesure composée ne donne pas toujours le nombre de pulsations ressenties.',
    ['valeurs', 'syncopes'], ['Le 6/8 est souvent ressenti comme…', 'Deux pulsations de trois croches', 'Trois pulsations de deux noires', 'Six pulsations de trois noires', 'Quatre pulsations de deux croches'], { route: 'tempo' }),

  lesson('syncopes', 'rythme', 'Contretemps et syncopes', 'Offbeats and Syncopation', ['groove', 'syncope', 'contretemps', 'upbeat'],
    'Une syncope déplace ou prolonge un accent au-delà de l’emplacement attendu dans la mesure.',
    'Un Offbeat tombe entre deux pulsations, par exemple sur le « et » de 2. Pour entendre une Syncopation, attaque sur ce « et » et prolonge la note sur le temps 3 sans la rejouer. Ton pied marque 3 pendant que la basse tient la note entamée plus tôt.',
    'Joue quatre E sur les temps, puis avance la troisième attaque sur le « et » de 2. Tiens-la sur 3. Rejoins le clic sur 4.',
    'Ne change ni le tempo ni la façon de compter pour dessiner l’accent. Le motif se déplace dans la même grille.',
    ['mesure', 'valeurs', 'groove'], ['Que faut-il garder stable pour sentir une syncope ?', 'La pulsation', 'La hauteur de toutes les notes', 'Le choix de la corde', 'Le volume de chaque syllabe'], {
      level: 2, examples: [['Sur les temps', [0, 0, 0, 0]], ['Accent décalé', [0, 0, 0, 0], false, [0, 480, 720, 1440], [440, 210, 690, 440]]],
    }),

  lesson('gamme-majeure', 'gammes', 'Gamme majeure et degrés', 'Major Scale and Scale Degrees', ['major', 'ionian', 'ionien', 'degrés'],
    'La gamme majeure suit le motif ton–ton–demi-ton–ton–ton–ton–demi-ton.',
    'Pars de C et avance de 2, 2, 1, 2, 2, 2 puis 1 case. Tu obtiens C–D–E–F–G–A–B–C. Les demi-tons relient les degrés 3 à 4 et 7 à 8. Répète ces distances depuis D et tu obtiendras D–E–F♯–G–A–B–C♯–D.',
    'Dans une position, joue 1–2–3–5. Déplace ensuite la tonique et conserve les mêmes degrés pour réutiliser le motif.',
    'La Root d’un accord peut être différente de la tonique de la tonalité.',
    ['demi-tons', 'progressions', 'tonique-root'], ['Quel est le cinquième degré de C Major ?', 'G', 'F', 'A', 'E'], { examples: [['Major Scale', [0, 2, 4, 5, 7, 9, 11, 12]]], route: 'scales/scales' }),

  lesson('mineures', 'gammes', 'Gammes mineures', 'Natural, Harmonic and Melodic Minor', ['aeolian', 'natural minor', 'harmonic minor', 'mineure harmonique'],
    'À tonique identique, Natural Minor abaisse les degrés 3, 6 et 7 d’un demi-ton par rapport à Major.',
    'A Natural Minor donne A–B–C–D–E–F–G. Pour A Harmonic Minor, remonte G à G♯, à une case de A. Pour A Melodic Minor ascendante, remonte aussi F à F♯. En classique, la descente reprend souvent la forme naturelle. En jazz, on utilise couramment la forme ascendante dans les deux sens.',
    'Compare A–G–A et A–G♯–A. Joue G♯ sur la dominante E7 pour entendre sa résolution vers A.',
    'La différence entre les formes mineures ne signifie pas qu’il faut changer de tonalité chaque fois que la sensible apparaît.',
    ['gamme-majeure', 'progressions'], ['Quel degré change entre la mineure naturelle et harmonique ?', 'Le 7', 'Le 3', 'Le 6 seulement', 'Le 4'], {
      level: 2, examples: [['Natural Minor', [0, 2, 3, 5, 7, 8, 10, 12]], ['Harmonic Minor', [0, 2, 3, 5, 7, 8, 11, 12]], ['Melodic Minor ↑', [0, 2, 3, 5, 7, 9, 11, 12]]], route: 'scales/scales',
    }),

  lesson('pentatoniques-blues', 'gammes', 'Pentatoniques et Blues', 'Pentatonic and Blues Scales', ['blues', 'blue note', 'minor pentatonic'],
    'Une pentatonique a cinq notes distinctes. La pentatonique mineure utilise 1–♭3–4–5–♭7.',
    'Minor Pentatonic utilise 1–♭3–4–5–♭7. Minor Blues intercale ♭5 entre 4 et 5. Major Pentatonic utilise 1–2–3–5–6. Major Blues y ajoute ♭3 entre 2 et 3. Sur une seule corde, ces deux passages chromatiques se jouent sur trois cases consécutives.',
    'Joue E–G–A–B♭–B–D. Rejoue sans B♭ et écoute ce qui change dans le passage A–B.',
    'Ne remplace pas la quinte par ♭5 partout. Dans le vocabulaire Blues, les deux peuvent coexister.',
    ['gamme-majeure', 'intervalles', 'notes-de-passage'], ['Quelle note est ajoutée pour former E Minor Blues ?', 'B♭', 'B', 'E♭', 'F♯'],
    { examples: [['Minor Pentatonic', [0, 3, 5, 7, 10]], ['Minor Blues', [0, 3, 5, 6, 7, 10]], ['Major Pentatonic', [0, 2, 4, 7, 9]], ['Major Blues', [0, 2, 3, 4, 7, 9]]], route: 'scales/boxes' }),

  lesson('modes', 'gammes', 'Modes et centre tonal', 'Modes · Dorian and Mixolydian', ['modes', 'dorien', 'mixolydien', 'locrien', 'lydien'],
    'Un mode se reconnaît à ses degrés par rapport à un centre tonal entendu.',
    'Compare deux modes depuis la même tonique. D Natural Minor et D Dorian partagent D–E–F–G–A et C. Le premier contient B♭ et le second B. Pour Mixolydian, pars de D Major et remplace C♯ par C. Le F♯ reste en place. L’accompagnement doit faire entendre D comme point de repos.',
    'Répète D dans le grave entre des fragments D–F–B. Le B naturel aide à distinguer D Dorian de D Natural Minor.',
    'Ne déduis pas le mode d’une seule note de départ. Écoute la note de repos et cherche le degré caractéristique.',
    ['gamme-majeure', 'mineures'], ['Quel degré distingue Dorian de Natural Minor ?', 'La sixte majeure', 'La tierce majeure', 'La quinte diminuée', 'La sensible'], { level: 2, examples: [['Dorian', [0, 2, 3, 5, 7, 9, 10, 12]], ['Natural Minor', [0, 2, 3, 5, 7, 8, 10, 12]], ['Mixolydian', [0, 2, 4, 5, 7, 9, 10, 12]]] }),

  lesson('triades', 'accords', 'Triades et qualités d’accord', 'Triads', ['triade majeure', 'minor chord', 'accord', 'sus2', 'dim'],
    'Une triade réunit une Root, une Third et une Fifth. Pour une même Root, les formes majeure et mineure partagent la quinte juste et se distinguent par leur tierce.',
    'Une Triad se construit en empilant deux Thirds. Les formules sont 1–3–5 pour Major, 1–♭3–5 pour Minor, 1–♭3–♭5 pour Diminished et 1–3–♯5 pour Augmented. Dans un accord sus2 ou sus4, la seconde ou la quarte prend la place de la tierce.',
    'Joue C sur la corde A, case 3, E sur D, case 2, puis G à vide. Reprends le motif en remplaçant E par E♭ sur D, case 1. Écoute le changement produit par cette seule case.',
    'Dans un accord suspendu, évite de supposer qu’une tierce est déjà présente. Écoute ce que jouent les autres instruments.',
    ['tierces', 'arpeges', 'renversements'], ['Quels degrés forment une triade mineure ?', '1–♭3–5', '1–3–5', '1–♭3–♭5', '1–4–5'],
    { examples: [['Major Triad', [0, 4, 7], true], ['Minor Triad', [0, 3, 7], true]], shape: ['major', 'minor'], route: 'scales/triads' }),

  lesson('arpeges', 'accords', 'Arpèges et accords de septième', 'Arpeggios and Seventh Chords', ['arpeggio', 'seventh chord', 'accord de dominante'],
    'Un arpège répartit dans le temps les notes d’un même accord. Dans G7, l’arpège fait entendre les quatre notes G, B, D et F.',
    'Un Seventh Chord ajoute une quatrième note à la triade. Sur G, compare G7, soit G–B–D–F, et Gmaj7, soit G–B–D–F♯. Le premier contient une Minor Seventh, le second une Major Seventh. Un Arpeggio fait entendre ces notes l’une après l’autre, dans l’ordre que tu choisis.',
    'Sur G7, essaie G–B–D–F. Quand l’accord revient à C, joue F–E pour entendre une résolution.',
    'L’ordre des notes d’un arpège peut changer. Il ne faut pas confondre notes de l’accord et notes d’approche.',
    ['triades', 'progressions'], ['Quel degré contient G7 au-delà de la triade ?', '♭7', '7', '♭5', '9'], { level: 2, examples: [['Dominant Seventh Arpeggio', [0, 4, 7, 10]], ['Major Seventh Arpeggio', [0, 4, 7, 11]]], route: 'scales/arpeggios' }),

  lesson('renversements', 'accords', 'Renversements et slash chords', 'Inversions and Slash Chords', ['inversion', 'bass note', 'C/E', 'first inversion'],
    'Un renversement change la note la plus grave d’un accord en plaçant un autre membre de l’accord à la basse.',
    'Dans C/E, C indique l’accord et E la note la plus grave. Comme E est sa Third, on entend une First Inversion. C/G place la Fifth à la basse et donne une Second Inversion. Dans C/D, D est extérieur à C–E–G. Cette écriture impose une basse sans désigner un renversement de la triade.',
    'Sur C–G/B–Am, suis C–B–A à la basse. Les Roots des accords sont C–G–A, tandis que la ligne grave descend par degrés conjoints.',
    'Le changement de note à la basse ne renomme pas à lui seul la fondamentale de l’accord.',
    ['triades', 'tonique-root'], ['Quelle note est à la basse dans C/E ?', 'E', 'C', 'G', 'D'], { level: 2, examples: [['Position fondamentale', [0, 4, 7], true], ['Premier renversement', [4, 7, 12], true]] }),

  lesson('tonique-root', 'harmonie', 'Tonique et fondamentale', 'Tonic and Chord Root', ['root', 'tonique', 'note basse', 'tonalité'],
    'La tonique est le centre d’une tonalité. La fondamentale est la note de référence d’un accord précis.',
    'La Tonic donne son nom à la tonalité. La Root sert de référence aux intervalles de l’accord en cours. Dans G Major, l’accord D7 contient D–F♯–A–C. Même si la basse joue F♯, D reste la Root de D7 et G reste la Tonic.',
    'Sur G–D/F♯–Em, joue G–F♯–E et nomme brièvement la fondamentale de chaque accord pour séparer les deux lectures.',
    'Assimiler la note la plus grave à la tonique donne des analyses incohérentes dès le premier renversement.',
    ['gamme-majeure', 'renversements'], ['Dans G Major, quelle est la fondamentale de D7 ?', 'D', 'G', 'F♯', 'C'], { level: 2 }),

  lesson('progressions', 'harmonie', 'Degrés, progressions et résolution', 'Chord Progressions and Resolution', ['cadence', 'I V vi IV', 'ii V I', 'roman numerals'],
    'Une progression organise les accords dans le temps. Les chiffres romains indiquent le degré sur lequel chaque accord est construit.',
    'En C Major, les triades construites sur les sept degrés sont C, Dm, Em, F, G, Am et Bdim. Dans I–V–vi–IV, les majuscules désignent ici les triades majeures et les minuscules les mineures. Tu obtiens C–G–Am–F. Sur G7–C, écoute B monter vers C et F descendre vers E.',
    'Compare G7–C à G7–Am. Joue d’abord les fondamentales et écoute si la fin a le même caractère.',
    'Une suite d’accords qui boucle peut avoir plusieurs interprétations. La mélodie, les accents et le point de repos aident à trancher.',
    ['gamme-majeure', 'tonique-root', 'pop-punk'], ['En C Major, quel accord est vi ?', 'Am', 'A', 'F', 'Dm'],
    { level: 2, examples: [['Basse de I–V–vi–IV', [0, 7, 9, 5]]] }),

  lesson('notes-de-passage', 'melodie', 'Notes de passage et notes cibles', 'Passing Tones and Target Notes', ['passing note', 'chromatique', 'approche'],
    'Une note de passage relie deux notes cibles par un déplacement conjoint.',
    'Sur un accord de C, relie C à E avec D. Ce Passing Tone avance par pas conjoints entre deux Chord Tones. Dans C–D♯–E, D♯ attire l’oreille vers E situé un demi-ton plus haut. On parle ici de Chromatic Approach. Le rythme et la destination de la phrase aident à entendre la différence.',
    'Sur C Major, place C et E sur des temps forts. Ajoute D ou D♯ avant E, puis compare l’élan obtenu.',
    'Toute note extérieure à l’accord n’est pas une erreur. Elle peut créer une tension si le mouvement et la résolution sont clairs.',
    ['triades', 'gamme-majeure', 'ligne-root-fifth'], ['Dans C–D–E sur C Major, quel rôle peut jouer D ?', 'Note de passage', 'Fondamentale', 'Tierce de C', 'Octave de C'],
    { level: 2, examples: [['Sans passage', [0, 4]], ['Passage diatonique', [0, 2, 4]], ['Approche chromatique', [0, 3, 4]]] }),

  lesson('ligne-root-fifth', 'basse', 'Lignes Root–Fifth et Root–Octave', 'Root–Fifth and Octave Bass Lines', ['fundamental fifth', 'bassline', 'root octave'],
    'La Root situe l’accord. La quinte et l’octave permettent de varier le mouvement tout en restant près de son socle harmonique.',
    'Sur une mesure de E puis une mesure de A, joue la Root sur 1 et 3, la Fifth sur 2 et 4. Cela donne E–B–E–B, puis A–E–A–E. Remplace la dernière Fifth par une Octave pour faire monter la fin de la phrase sans changer l’accord.',
    'Sur E–A, joue E–B puis A–E. Rejoue ensuite E–E aigu et A–A aigu avec le même rythme.',
    'Ne fixe pas le doigté avant de vérifier l’accordage et la disponibilité des cases. Une autre position peut donner exactement la même hauteur.',
    ['quinte-juste', 'octave', 'triades'], ['Sur un accord diminué, quel est l’intervalle Root–Fifth de l’accord ?', 'Une quinte diminuée', 'Une quinte juste', 'Une octave', 'Une tierce majeure'],
    { examples: [['Root–Fifth–Octave', [0, 7, 12]], ['Root maintenue', [0, 0, 0]]] }),

  lesson('groove', 'basse', 'Construire un groove basse–batterie', 'Bass and Drums Groove', ['groove', 'pocket', 'kick', 'silences'],
    'Un groove repose sur la façon dont les attaques, les durées et les silences s’articulent avec une pulsation partagée.',
    'Joue quatre attaques identiques sur E, une par temps. Fais durer chaque note jusqu’à la suivante, puis étouffe-la dès le « et ». Tes doigts attaquent aux mêmes instants, mais les silences libèrent de la place pour la caisse claire. Compare les deux versions à tempo constant.',
    'Fais deux mesures sur une seule note avec le métronome. Raccourcis certaines notes en gardant leurs attaques au même endroit.',
    'Jouer toutes les attaques de la grosse caisse est une possibilité. Le registre, la durée et le silence contribuent aussi au résultat.',
    ['mesure', 'syncopes'], ['Que peux-tu changer pour modifier un groove sans déplacer ses attaques ?', 'La durée des notes', 'Le nom de la tonalité uniquement', 'Le numéro de la mesure', 'La fréquence du diapason'],
    { examples: [['Attaques régulières', [0, 0, 0, 0]], ['Silence sur 3', [0, 0, 0], false, [0, 480, 1440]]] }),

  lesson('pop-punk', 'styles', 'Écrire une ligne pop-punk', 'Pop-punk Bass Writing', ['punk rock', 'power chords', 'pick', 'croches'],
    'Pose quatre mesures en C Major. Joue C, G, Am puis F. Chaque accord dure quatre temps. La basse joue huit croches régulières par mesure.',
    'Compte « 1 et 2 et 3 et 4 et ». Sur les chiffres, accentue légèrement la corde. Sur les « et », garde une attaque plus légère. La guitare laisse sonner un Power Chord par mesure. Écoute ce que les huit attaques de basse apportent au mouvement.',
    'En Standard, joue C sur la corde A case 3, G sur E case 3, A sur la corde A à vide et F sur E case 1. Commence à 90 BPM. Quand les changements tombent sur le 1, remplace la dernière attaque de chaque mesure par un silence.',
    'Un Power Chord ne contient pas de Third. Ici, le contexte de C Major suggère Am sur A5. Ajoute C à la basse pour préciser Am. Avec C♯, tu suggérerais A Major.',
    ['punk-riff', 'punk-melodie', 'progressions', 'groove'], ['Quelle note de basse pose la Root sous A5 ?', 'A', 'C', 'E', 'G'],
    { study: [
      ['C5', 'C2 C2 C2 C2 C2 C2 C2 C2', 'C3+G3 - - - - - - -'],
      ['G5', 'G1 G1 G1 G1 G1 G1 G1 G1', 'G2+D3 - - - - - - -'],
      ['A5', 'A1 A1 A1 A1 A1 A1 A1 A1', 'A2+E3 - - - - - - -'],
      ['F5', 'F1 F1 F1 F1 F1 F1 F1 F1', 'F2+C3 - - - - - - -'],
    ] }),

  lesson('punk-riff', 'styles', 'Construire un riff de guitare', 'Power Chords & Palm Muting', ['pop punk', 'guitar riff', 'guitare', 'accents'],
    'Crée un riff reconnaissable avec deux Power Chords et un silence. C5 associe C et G. F5 associe F et C.',
    'À la guitare en Standard, joue C5 sur A case 3 et D case 5. Pour F5, passe sur E case 1 et A case 3. Joue les trois premières attaques courtes avec un léger Palm Muting près du chevalet. Coupe sur le « et » de 2. Ouvre le son sur 3 et laisse vibrer.',
    'À la basse, reprends les trois attaques de C puis tiens le C du temps 3. Sur le « et » de 4, joue E pour rejoindre F un demi-ton plus haut. Compare avec une version où tu laisses le dernier demi-temps vide.',
    'Le lecteur illustre le placement et la durée. La pression de la paume se travaille sur la guitare. Si le silence se remplit de bruit, relâche la pression de la main gauche en gardant les doigts sur les cordes.',
    ['punk-melodie', 'quinte-juste', 'syncopes'], ['Dans cet exemple, quelle note prépare F par un Half Step ascendant ?', 'E', 'D', 'G', 'A'],
    { study: [
      ['C5', 'C2 C2 C2 . C2 - - E2', 'C3+G3 C3+G3 C3+G3 . C3+G3 - - -'],
      ['F5', 'F2 F2 F2 . F2 - - -', 'F2+C3 F2+C3 F2+C3 . F2+C3 - - -'],
    ] }),

  lesson('punk-melodie', 'styles', 'Créer un Hook mélodique à la basse', 'Bass Hook & Passing Tones', ['pop punk', 'mélodie', 'motif', 'basse', 'hook'],
    'Un Hook de basse se retient plus facilement si sa deuxième moitié rappelle la première. Chante C–E–G–E, puis réponds par A–C–E–C.',
    'Les deux groupes montent de la Root vers la Third et la Fifth, puis reviennent sur la Third. E donne la couleur Major à C5 et C donne la couleur Minor à A5. Dans la grille, ces quatre attaques forment le début du Hook. Deux notes supplémentaires ferment chaque mesure. La dernière, B1, descend vers A1 ou remonte vers C2 selon le sens de la boucle.',
    'Joue C2 sur A case 3, E2 sur D case 2 et G2 sur G à vide. Pour la réponse, pars de A à vide. À la fin de la première mesure, B1 sur le « et » de 4 relie C2 à A1. Rejoue sans B et compare le retour au début.',
    'Pour obtenir un refrain chantable, garde le rythme du Hook et modifie seulement les deux dernières notes. Vérifie que tu peux encore le fredonner sans la basse.',
    ['punk-harmonie', 'notes-de-passage', 'arpeges'], ['Sur A5, quelle note du Hook fait entendre la Minor Third ?', 'C', 'C♯', 'E', 'A'],
    { level: 2, study: [
      ['C5', 'C2 - E2 G2 - E2 C2 B1', 'C3+G3 - - - C3+G3 - - -'],
      ['A5', 'A1 - C2 E2 - C2 A1 B1', 'A2+E3 - - - A2+E3 - - -'],
    ] }),

  lesson('punk-harmonie', 'styles', 'Changer l’harmonie avec la basse', 'Bass Inversions & Voice Leading', ['pop punk', 'harmonies', 'slash chords', 'renversements'],
    'Transforme C–G–Am–F en C–G/B–Am–F. La guitare garde ses accords et la basse dessine C–B–A–F.',
    'Dans G/B, la lettre après la barre indique la note la plus grave. B est la Major Third de G. Sous les notes G et D de la guitare, elle complète le G Major et crée une First Inversion. Le mouvement C–B–A remplace deux sauts par deux pas descendants.',
    'Joue les trois premières mesures sur la corde A, cases 3, 2 puis 0. Termine sur la corde E case 1. Coupe ensuite la piste de basse et joue G1 au lieu de B1 dans la deuxième mesure. Écoute quelle version conduit le mieux à Am.',
    'Si la guitare joue un G plus grave que ton B, l’ensemble ne fait plus entendre G/B. Vérifie le registre réel de chaque instrument.',
    ['punk-contrechant', 'renversements', 'tierces'], ['Quelle note doit être la plus grave dans G/B ?', 'B', 'G', 'D', 'A'],
    { level: 2, study: [
      ['C', 'C2 - C2 - C2 - C2 -', 'C3+E3+G3 - - - - - - -'],
      ['G/B', 'B1 - B1 - B1 - B1 -', 'G2+D3 - - - - - - -'],
      ['Am', 'A1 - A1 - A1 - A1 -', 'A2+C3+E3 - - - - - - -'],
      ['F', 'F1 - F1 - F1 - F1 -', 'F2+A2+C3 - - - - - - -'],
    ] }),

  lesson('punk-contrechant', 'styles', 'Écrire une réponse de basse au refrain', 'Call and Response & Countermelody', ['pop punk', 'contrechant', 'mélodie', 'refrain', 'harmonie'],
    'Laisse la guitare poser une question sur les temps 1 et 2. Réponds à la basse sur 3 et 4, dans le silence laissé par le riff.',
    'La première mesure commence avec C tenu en bas et E–G–E en haut. Quand la guitare se tait, la basse répond par G–E–D–C. Dans la deuxième mesure, garde le rythme et adapte la réponse à Am avec E–C–B–A. Les deux phrases finissent sur la Root.',
    'Isole la guitare et chante ta réponse avant de jouer. Enregistre un couplet où tu tiens chaque Root toute la mesure, puis un refrain avec les réponses. Pour la dernière répétition, garde le silence sur le temps 4 afin de préparer la reprise.',
    'Si le chant occupe aussi les temps 3 et 4, raccourcis la réponse à deux notes ou reporte-la à la fin de la phrase vocale.',
    ['punk-melodie', 'punk-harmonie', 'groove'], ['Dans cet exemple, à quel temps commence la réponse mélodique de la basse ?', '3', '1', '2', '4'],
    { level: 2, study: [
      ['C', 'C2 - - - G2 E2 D2 C2', 'E3 G3 E3 - . . . .'],
      ['Am', 'A1 - - - E2 C2 B1 A1', 'C3 E3 C3 - . . . .'],
    ] }),

  lesson('oreille-relative', 'oreille', 'Écouter les distances', 'Relative Pitch', ['ear training', 'note référence', 'dictée', 'oreille'],
    'L’oreille relative reconnaît des relations de hauteur à partir d’une note ou d’un centre tonal entendu.',
    'Chante d’abord la note de départ, puis repère si la deuxième monte ou descend. Pour une Perfect Fifth ascendante, écoute C–G, puis D–A. La hauteur change, mais l’écart reste de sept demi-tons. Pour entendre la direction opposée, joue G puis le C situé plus bas.',
    'Écoute une note de référence, trouve-la sur le manche, puis retrouve la deuxième. Vérifie ta réponse sur une autre corde pour reconnaître la hauteur malgré le changement de timbre.',
    'Un timbre différent ou une octave différente peuvent détourner l’attention. Répète avec la même relation dans d’autres situations.',
    ['intervalles', 'octave'], ['Que doit rester identique quand on transpose un exercice d’intervalle ?', 'La distance en demi-tons', 'La fréquence de départ', 'La corde utilisée', 'Le timbre exact'], { examples: [['Quinte ascendante', [0, 7]], ['Quinte descendante', [7, 0]]] }),
];

export const PATHS = [
  { title: 'Connaître son manche', topics: ['notes', 'demi-tons', 'octave', 'intervalles', 'ligne-root-fifth'] },
  { title: 'Comprendre l’harmonie', topics: ['tierces', 'triades', 'gamme-majeure', 'tonique-root', 'progressions'] },
  { title: 'Écrire une ligne de basse', topics: ['mesure', 'groove', 'ligne-root-fifth', 'notes-de-passage', 'pop-punk'] },
  { title: 'Composer un refrain pop-punk', topics: ['pop-punk', 'punk-riff', 'punk-melodie', 'punk-harmonie', 'punk-contrechant'] },
  { title: 'Développer son oreille', topics: ['oreille-relative', 'intervalles', 'quinte-juste', 'renversements'] },
];

export const FUNDAMENTALS_REFERENCE = 'https://viva.pressbooks.pub/openmusictheory/part/fundamentals/';
