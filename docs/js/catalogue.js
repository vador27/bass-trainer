export const CATEGORIES = {
  bases: 'Fondamentaux', notation: 'Lecture et notation', rythme: 'Rythme et métrique',
  intervalles: 'Intervalles', gammes: 'Gammes et modes', accords: 'Accords et arpèges',
  harmonie: 'Harmonie et progressions', melodie: 'Composition et mélodie', basse: 'Théorie appliquée à la basse',
  styles: 'Analyse stylistique', oreille: 'Formation auditive',
};

// Tous les extraits sont originaux. Les nombres des exemples sont des demi-tons relatifs à la Root.
function lesson(id, category, title, english, terms, definition, explanation, bass, pitfall, related, options, extra = {}) {
  const [ask, answer, ...distractors] = options;
  return { id, category, title, english, terms, definition, explanation, bass, pitfall, related,
    question: { ask, answer, distractors }, level: 1, ...extra };
}

export const LESSONS = [
  lesson('notes', 'bases', 'Nommer les notes', 'Note Names', ['notation internationale', 'ABC', 'hauteur'],
    'Le nom de note indique une classe de hauteur. Le numéro d’octave permet de préciser la hauteur réelle.',
    'La notation anglaise utilise C–D–E–F–G–A–B. E1 et E2 désignent deux E différents. Dans un accordage Standard, E1 est la corde E à vide et E2 se joue à sa douzième case.',
    'Nomme chaque corde à vide de la plus grave à la plus aiguë. Joue ensuite sa case 12 et redonne le même nom de note.',
    'Une lettre sans numéro identifie la famille de notes. Elle ne suffit pas pour donner un doigté unique.',
    ['octave', 'demi-tons'], ['Quel signe ajoute l’information d’octave ?', 'Le chiffre de E2', 'La lettre E', 'Le symbole ♯', 'La barre de mesure'], { examples: [['Un E et son octave', [0, 12]]] }),

  lesson('demi-tons', 'bases', 'Tons et demi-tons', 'Whole Steps and Semitones', ['half step', 'chromatique', 'ton'],
    'Un demi-ton est l’écart entre deux cases voisines d’une même corde. Un ton vaut deux demi-tons.',
    'En tempérament égal, une octave est divisée en douze demi-tons égaux en rapport de fréquence. Entre E et F comme entre B et C, il n’y a qu’un demi-ton malgré l’absence d’altération.',
    'Sur la même corde, joue E–F–F♯ aux cases 0, 1 et 2. Compare E–F et E–F♯.',
    'Changer de corde ne compte pas comme une case. Il faut tenir compte de l’accordage.',
    ['notes', 'intervalles'], ['Sur la même corde, un ton correspond à…', 'Deux cases', 'Une case', 'Trois cases', 'Douze cases'], { examples: [['Demi-tons successifs', [0, 1, 2]]] }),

  lesson('enharmonie', 'bases', 'Enharmonie', 'Enharmonic Spelling', ['dieses', 'bemols', 'C#', 'Db'],
    'Deux noms enharmoniques peuvent désigner la même hauteur tout en portant des fonctions différentes.',
    'En tempérament égal, F♯ et G♭ sonnent à la même fréquence dans la même octave. À partir de C, C–F♯ est une quarte augmentée parce que les lettres C–D–E–F forment quatre degrés. C–G♭ est une quinte diminuée.',
    'Sur ton manche, joue le même point comme F♯ dans D Major puis comme G♭ dans D♭ Major.',
    'L’égalité des hauteurs ne rend pas les orthographes interchangeables dans une analyse.',
    ['demi-tons', 'intervalles'], ['C–G♭ est orthographié comme…', 'Une quinte diminuée', 'Une quarte augmentée', 'Une quinte juste', 'Une sixte mineure'], { level: 2, examples: [['Même hauteur, deux noms possibles', [0, 6, 6, 0]]] }),

  lesson('octave', 'intervalles', 'Octave', 'Octave · P8', ['8ve', '8va', 'douze demi-tons'],
    'Une octave ascendante double la fréquence et garde la même classe de hauteur.',
    'Sur la même corde, la paire de cases 0–12 donne exactement une octave. En accordage Standard, deux cordes plus aiguës et deux cases plus haut donnent aussi douze demi-tons, si les cordes concernées existent.',
    'Compare E à vide, E case 12 et D case 2. Les deux dernières positions produisent le même E2.',
    'La forme à deux cordes peut changer en Drop D. L’écart de douze demi-tons reste le critère.',
    ['notes', 'quinte-juste'], ['Quel déplacement est toujours une octave sur une même corde ?', '+12 cases', '+7 cases', '+5 cases', '+2 cases'], { examples: [['Octave mélodique', [0, 12]]], shape: 12 }),

  lesson('intervalles', 'intervalles', 'Construire un intervalle', 'Intervals', ['interval', 'mélodique', 'harmonique', 'inversion'],
    'Un intervalle décrit la distance entre deux notes. Il peut être mélodique, si les notes se suivent, ou harmonique, si elles sonnent ensemble.',
    'Compte d’abord les lettres, extrémités incluses, pour trouver le nombre. Compare ensuite les demi-tons pour déterminer la qualité. Une tierce mineure vaut trois demi-tons et une tierce majeure en vaut quatre.',
    'Joue E, puis G. Compare avec E, puis G♯. G et G♯ donnent tous deux une tierce par leur lettre, mais la distance change.',
    'Le sens ascendant et descendant compte dans un exercice auditif. Pour comparer la taille, mesure la distance absolue.',
    ['demi-tons', 'quinte-juste', 'tierces'], ['Jouer deux notes simultanément produit un intervalle…', 'Harmonique', 'Mélodique', 'Enharmonique', 'Chromatique'], { examples: [['Tierce mélodique', [0, 4]], ['Tierce harmonique', [0, 4], true]], shape: 4 }),

  lesson('quinte-juste', 'intervalles', 'Quinte juste', 'Perfect Fifth · P5', ['quinte', 'fifth', 'perfect fifth', 'p5', 'root fifth'],
    'Une quinte juste ascendante sépare deux notes de sept demi-tons. De C à G, les cinq lettres C–D–E–F–G expliquent le nombre.',
    'Joue la Root, puis la quinte. Tu peux ensuite jouer les deux ensemble. La paire définit une distance stable, mais elle ne révèle pas si l’accord est majeur ou mineur : cette information vient de la tierce.',
    'Sur E à vide, joue B case 7. Essaie ensuite B case 2 de la corde A en Standard. Ces deux B sont dans la même octave.',
    'Un déplacement géométrique de deux cases sur la corde suivante dépend de l’accordage. En Drop D, une quinte peut se trouver sur la même case.',
    ['intervalles', 'triades', 'ligne-root-fifth'], ['Combien de demi-tons contient une quinte juste ?', '7', '5', '6', '8'], { examples: [['Mélodique', [0, 7]], ['Harmonique', [0, 7], true]], shape: 7 }),

  lesson('tierces', 'intervalles', 'Tierces majeure et mineure', 'Major and Minor Third · M3 / m3', ['third', 'tierce', 'm3'],
    'La tierce majeure a quatre demi-tons. La tierce mineure en a trois.',
    'À Root constante, abaisser la tierce d’un demi-ton transforme une triade majeure en triade mineure si la quinte reste juste. Rejoue d’abord les intervalles, puis les triades complètes.',
    'Joue A–C–E, puis A–C♯–E. À la basse, garde A en place et laisse la tierce changer au-dessus.',
    'Les abréviations M3 et m3 utilisent la même lettre avec une casse différente.',
    ['intervalles', 'triades'], ['Quelle note est la tierce mineure de A ?', 'C', 'C♯', 'B', 'E'], { examples: [['Tierce mineure', [0, 3]], ['Tierce majeure', [0, 4]]] }),

  lesson('valeurs', 'notation', 'Valeurs de notes et de silences', 'Note Values and Rests', ['noire', 'croche', 'soupir', 'quarter note', 'silence', '4/4'],
    'Les valeurs indiquent une durée relative. En 4/4, une noire tient un temps, une blanche en tient deux et deux croches remplissent un temps.',
    'Un silence occupe du temps même sans attaque. Le point augmente une valeur de la moitié de sa durée. Une croche pointée et une double croche remplissent donc exactement une noire.',
    'Compte à voix haute quatre temps et joue des noires. Garde le comptage quand tu remplaces le deuxième temps par un soupir.',
    'L’espace graphique entre deux symboles aide à lire. La valeur écrite reste la référence.',
    ['mesure', 'syncopes'], ['Une croche pointée suivie d’une double croche dure…', 'Une noire', 'Deux noires', 'Une croche', 'Trois noires'], { route: 'rythme' }),

  lesson('tablature', 'notation', 'Lire une tablature', 'Bass Tablature', ['tab', 'bass tab', 'case', 'corde'],
    'Une tablature indique quelle corde et quelle case utiliser.',
    'La ligne la plus haute représente la corde la plus aiguë. Le chiffre 0 désigne une corde à vide. Les chiffres peuvent indiquer le doigté sans donner la durée : certaines tablatures ajoutent une notation rythmique séparée.',
    'Écris ces positions en Standard : corde E à vide, corde E case 3, puis corde A à vide. Tu entends E–G–A.',
    'La corde physique et l’accordage comptent. Une même tablature ne sonne pas nécessairement pareil en Drop D.',
    ['notes', 'valeurs'], ['Que signifie 0 sur une ligne de tablature ?', 'Corde à vide', 'Premier doigt', 'Silence', 'Case 12'], { route: 'entrainement', examples: [['E–G–A', [0, 3, 5]]] }),

  lesson('mesure', 'rythme', 'Pulsation, mesure et tempo', 'Beat, Meter and Tempo', ['bpm', 'tempo', '4/4', '6/8', 'temps'],
    'Le tempo fixe la vitesse de la pulsation. La mesure organise les pulsations et leurs subdivisions.',
    'En 4/4, on compte généralement quatre noires. En 6/8, les six croches se groupent souvent en deux pulsations de trois croches. Si le métronome indique 120 noires par minute, une noire dure une demi-seconde.',
    'Tape du pied sur les pulsations et joue des subdivisions. Compare un groupe 1-et / 2-et avec 1-la-li / 2-la-li.',
    'Le chiffre du haut en mesure composée ne donne pas toujours le nombre de pulsations ressenties.',
    ['valeurs', 'syncopes'], ['Le 6/8 est souvent ressenti comme…', 'Deux pulsations de trois croches', 'Trois pulsations de deux noires', 'Six pulsations de trois noires', 'Quatre pulsations de deux croches'], { route: 'tempo' }),

  lesson('syncopes', 'rythme', 'Contretemps et syncopes', 'Offbeats and Syncopation', ['groove', 'syncope', 'contretemps', 'upbeat'],
    'Une syncope déplace ou prolonge un accent au-delà de l’emplacement attendu dans la mesure.',
    'Un contretemps désigne un emplacement faible ou intermédiaire. Une note sur le « et » suivie d’un silence sur le temps peut créer une syncope perceptible. Conserve une pulsation claire pour entendre ce déplacement.',
    'Joue une note juste sur chaque temps, puis rejoue le motif en déplaçant une attaque sur le « et » du deuxième temps.',
    'Ne change ni le tempo ni la façon de compter pour dessiner l’accent. Le motif se déplace dans la même grille.',
    ['mesure', 'valeurs', 'groove'], ['Que faut-il garder stable pour sentir une syncope ?', 'La pulsation', 'La hauteur de toutes les notes', 'Le choix de la corde', 'Le volume de chaque syllabe'], {
      level: 2, examples: [['Sur les temps', [0, 0, 0, 0]], ['Accent décalé', [0, 0, 0, 0], false, [0, 720, 960, 1440]]],
    }),

  lesson('gamme-majeure', 'gammes', 'Gamme majeure et degrés', 'Major Scale and Scale Degrees', ['major', 'ionian', 'ionien', 'degrés'],
    'La gamme majeure suit le motif ton–ton–demi-ton–ton–ton–ton–demi-ton.',
    'Les degrés sont des rôles relatifs à une tonique. Dans C Major, C est 1 et G est 5. En transposant vers D Major, D devient 1 et A devient 5. Les relations restent constantes.',
    'Dans une position, joue 1–2–3–5. Déplace ensuite la Root et conserve les mêmes degrés pour réutiliser le motif.',
    'La Root d’un accord entendu pendant la gamme peut être différente de la tonique de la tonalité.',
    ['demi-tons', 'progressions', 'tonique-root'], ['Quel est le cinquième degré de C Major ?', 'G', 'F', 'A', 'E'], { examples: [['Major Scale', [0, 2, 4, 5, 7, 9, 11, 12]]], route: 'scales/scales' }),

  lesson('mineures', 'gammes', 'Gammes mineures', 'Natural, Harmonic and Melodic Minor', ['aeolian', 'natural minor', 'harmonic minor', 'mineure harmonique'],
    'La mineure naturelle abaisse les degrés 3, 6 et 7 par rapport à la majeure parallèle.',
    'La mineure harmonique relève le septième degré de la mineure naturelle. La mineure mélodique classique relève les degrés 6 et 7 en montant et reprend souvent la forme naturelle en descendant. En jazz, « Melodic Minor » désigne généralement la même forme ascendante dans les deux sens.',
    'Compare A–G–A et A–G♯–A. Joue G♯ sur la dominante E7 pour entendre sa résolution vers A.',
    'La différence entre les formes mineures ne signifie pas qu’il faut changer de tonalité chaque fois que la sensible apparaît.',
    ['gamme-majeure', 'progressions'], ['Quel degré change entre la mineure naturelle et harmonique ?', 'Le 7', 'Le 3', 'Le 6 seulement', 'Le 4'], {
      level: 2, examples: [['Natural Minor', [0, 2, 3, 5, 7, 8, 10, 12]], ['Harmonic Minor', [0, 2, 3, 5, 7, 8, 11, 12]]], route: 'scales/scales',
    }),

  lesson('pentatoniques-blues', 'gammes', 'Pentatoniques et Blues', 'Pentatonic and Blues Scales', ['blues', 'blue note', 'minor pentatonic'],
    'Une pentatonique a cinq notes distinctes. La pentatonique mineure utilise 1–♭3–4–5–♭7.',
    'La gamme Minor Blues ajoute ♭5 à la pentatonique mineure. La Major Blues ajoute ♭3 à la pentatonique majeure. Ces notes ajoutées fonctionnent souvent comme notes de passage ou de tension.',
    'Joue E–G–A–B♭–B–D. Rejoue sans B♭ et écoute ce qui change dans le passage A–B.',
    'Ne remplace pas la quinte par ♭5 partout. Dans le vocabulaire Blues, les deux peuvent coexister.',
    ['gamme-majeure', 'intervalles', 'notes-de-passage'], ['Quelle note est ajoutée pour former E Minor Blues ?', 'B♭', 'B', 'E♭', 'F♯'],
    { examples: [['Minor Pentatonic', [0, 3, 5, 7, 10]], ['Minor Blues', [0, 3, 5, 6, 7, 10]]], route: 'scales/boxes' }),

  lesson('modes', 'gammes', 'Modes et centre tonal', 'Modes · Dorian and Mixolydian', ['modes', 'dorien', 'mixolydien', 'locrien', 'lydien'],
    'Un mode se reconnaît à ses degrés par rapport à un centre tonal entendu.',
    'Dorian a une tierce mineure et une sixte majeure. Mixolydian a une tierce majeure et une septième mineure. Jouer les mêmes touches blanches de D à D ne suffit pas si l’accompagnement continue de faire entendre C comme centre.',
    'Répète D dans le grave entre des fragments D–F–B. Le B naturel aide à distinguer D Dorian de D Natural Minor.',
    'Ne déduis pas le mode d’une seule note de départ. Écoute la note de repos et cherche le degré caractéristique.',
    ['gamme-majeure', 'mineures'], ['Quel degré distingue Dorian de Natural Minor ?', 'La sixte majeure', 'La tierce majeure', 'La quinte diminuée', 'La sensible'], { level: 2, examples: [['Dorian', [0, 3, 5, 7, 9, 10, 12]], ['Natural Minor', [0, 3, 5, 7, 8, 10, 12]]] }),

  lesson('triades', 'accords', 'Triades et qualités d’accord', 'Triads', ['triade majeure', 'minor chord', 'accord', 'sus2', 'dim'],
    'Une triade est un accord de trois classes de hauteur. Les qualités majeure et mineure partagent la quinte juste.',
    'Major = 1–3–5, Minor = 1–♭3–5, Diminished = 1–♭3–♭5, Augmented = 1–3–♯5. Une triade suspendue remplace la tierce par 2 ou 4.',
    'Joue C–E–G puis C–E♭–G. Observe que la géométrie de la tierce change d’une case sur une même corde.',
    'Dans un accord suspendu, évite de supposer qu’une tierce est déjà présente. Écoute ce que jouent les autres instruments.',
    ['tierces', 'arpeges', 'renversements'], ['Quels degrés forment une triade mineure ?', '1–♭3–5', '1–3–5', '1–♭3–♭5', '1–4–5'],
    { examples: [['Major Triad', [0, 4, 7], true], ['Minor Triad', [0, 3, 7], true]], shape: 'major', route: 'scales/triads' }),

  lesson('arpeges', 'accords', 'Arpèges et accords de septième', 'Arpeggios and Seventh Chords', ['arpeggio', 'seventh chord', 'accord de dominante'],
    'Un arpège répartit dans le temps les notes d’un même accord. Un accord de septième ajoute un quatrième degré à la triade.',
    'Un dominant seventh combine 1–3–5–♭7. Un major seventh combine 1–3–5–7. Écoute particulièrement la différence entre la septième mineure et la septième majeure.',
    'Sur G7, essaie G–B–D–F. Quand l’accord revient à C, joue F–E pour entendre une résolution.',
    'L’ordre des notes d’un arpège peut changer. Il ne faut pas confondre notes de l’accord et notes d’approche.',
    ['triades', 'progressions'], ['Quel degré contient G7 au-delà de la triade ?', '♭7', '7', '♭5', '9'], { level: 2, examples: [['Dominant Seventh Arpeggio', [0, 4, 7, 10]], ['Major Seventh Arpeggio', [0, 4, 7, 11]]], route: 'scales/arpeggios' }),

  lesson('renversements', 'accords', 'Renversements et slash chords', 'Inversions and Slash Chords', ['inversion', 'bass note', 'C/E', 'first inversion'],
    'Un renversement change la note la plus grave d’un accord en plaçant un autre membre de l’accord à la basse.',
    'C/E est une triade de C Major avec E au grave. E est sa tierce, donc la triade est au premier renversement. C/D est aussi un slash chord, mais D ne fait pas partie de la triade : ce n’est pas un renversement de C Major.',
    'Sur C–G/B–Am, suis C–B–A à la basse. Les racines des accords sont C–G–A, tandis que la ligne grave descend par degrés conjoints.',
    'Le changement de note basse ne renomme pas à lui seul la fondamentale de l’accord.',
    ['triades', 'tonique-root'], ['Quelle note est à la basse dans C/E ?', 'E', 'C', 'G', 'D'], { level: 2, examples: [['Position fondamentale', [0, 4, 7], true], ['Premier renversement', [4, 7, 12], true]] }),

  lesson('tonique-root', 'harmonie', 'Tonique et fondamentale', 'Tonic and Chord Root', ['root', 'tonique', 'note basse', 'tonalité'],
    'La tonique est le centre d’une tonalité. La fondamentale est la note de référence d’un accord précis.',
    'Dans G Major, le centre tonal peut rester G pendant que l’accord D7 a D pour fondamentale. La basse peut aussi jouer F♯ sous D7 : cette note est la tierce de l’accord et le septième degré de la tonalité.',
    'Sur G–D/F♯–Em, joue G–F♯–E et nomme brièvement la fondamentale de chaque accord pour séparer les deux lectures.',
    'Assimiler la note la plus grave à la tonique donne des analyses incohérentes dès le premier renversement.',
    ['gamme-majeure', 'renversements'], ['Dans G Major, quelle est la fondamentale de D7 ?', 'D', 'G', 'F♯', 'C'], { level: 2 }),

  lesson('progressions', 'harmonie', 'Degrés, progressions et résolution', 'Chord Progressions and Resolution', ['cadence', 'I V vi IV', 'ii V I', 'roman numerals'],
    'Une progression organise les accords dans le temps. Les chiffres romains donnent leur degré dans la tonalité.',
    'En C Major, I–V–vi–IV donne C–G–Am–F. Dans une résolution V7–I, la 7 de V7 descend souvent d’un demi-ton vers la tierce de I, et la sensible monte vers la tonique. Ces mouvements ne constituent pas une obligation dans tous les styles.',
    'Compare G7–C à G7–Am. Joue d’abord les fondamentales et écoute si la fin a le même caractère.',
    'Une suite d’accords qui boucle peut avoir plusieurs interprétations. La mélodie, les accents et le point de repos aident à trancher.',
    ['gamme-majeure', 'tonique-root', 'pop-punk'], ['En C Major, quel accord est vi ?', 'Am', 'A', 'F', 'Dm'],
    { level: 2, examples: [['Basse de I–V–vi–IV', [0, 7, 9, 5]]] }),

  lesson('notes-de-passage', 'melodie', 'Notes de passage et notes cibles', 'Passing Tones and Target Notes', ['passing note', 'chromatique', 'approche'],
    'Une note de passage relie deux notes cibles par un déplacement conjoint.',
    'C–D–E remplit l’intervalle entre C et E avec un D diatonique. D–D♯–E utilise D♯ comme approche chromatique. Pour reconnaître son rôle, observe le mouvement et l’accent plutôt que son appartenance à une gamme.',
    'Sur C Major, place C et E sur des temps forts. Ajoute D ou D♯ avant E, puis compare l’élan obtenu.',
    'Toute note extérieure à l’accord n’est pas une erreur. Elle peut créer une tension si le mouvement et la résolution sont clairs.',
    ['triades', 'gamme-majeure', 'ligne-root-fifth'], ['Dans C–D–E sur C Major, quel rôle peut jouer D ?', 'Note de passage', 'Fondamentale', 'Tierce de C', 'Octave de C'],
    { level: 2, examples: [['Sans passage', [0, 4]], ['Passage diatonique', [0, 2, 4]], ['Approche chromatique', [0, 3, 4]]] }),

  lesson('ligne-root-fifth', 'basse', 'Lignes Root–Fifth et Root–Octave', 'Root–Fifth and Octave Bass Lines', ['fundamental fifth', 'bassline', 'root octave'],
    'La Root situe l’accord. La quinte et l’octave permettent de varier le mouvement tout en restant près de son socle harmonique.',
    'Sur plusieurs accords, pose la nouvelle Root au début de la mesure, puis place une quinte ou une octave pour créer un motif reconnaissable. Sur un accord diminué, la quinte de l’accord est ♭5.',
    'Sur E–A, joue E–B puis A–E. Rejoue ensuite E–E aigu et A–A aigu avec le même rythme.',
    'Ne fixe pas le doigté avant de vérifier l’accordage et la disponibilité des cases. Une autre position peut donner exactement la même hauteur.',
    ['quinte-juste', 'octave', 'triades'], ['Sur un accord diminué, quel est l’intervalle Root–Fifth de l’accord ?', 'Une quinte diminuée', 'Une quinte juste', 'Une octave', 'Une tierce majeure'],
    { examples: [['Root–Fifth–Octave', [0, 7, 12]], ['Root maintenue', [0, 0, 0]]] }),

  lesson('groove', 'basse', 'Construire un groove basse–batterie', 'Bass and Drums Groove', ['groove', 'pocket', 'kick', 'silences'],
    'Un groove repose sur la façon dont les attaques, les durées et les silences s’articulent avec une pulsation partagée.',
    'Dans un premier exercice, place quelques attaques de basse avec la grosse caisse. Laisse des espaces pour entendre la caisse claire. Une fois stable, ajoute un contretemps et compare l’effet du changement.',
    'Fais deux mesures sur une seule note avec le métronome. Raccourcis certaines notes en gardant leurs attaques au même endroit.',
    'Jouer toutes les attaques de la grosse caisse est une possibilité. Le registre, la durée et le silence contribuent aussi au résultat.',
    ['mesure', 'syncopes'], ['Que peux-tu changer pour modifier un groove sans déplacer ses attaques ?', 'La durée des notes', 'Le nom de la tonalité uniquement', 'Le numéro de la mesure', 'La fréquence du diapason'],
    { examples: [['Attaques régulières', [0, 0, 0, 0]], ['Attaques avec espace', [0, 0, 0], false, [0, 480, 1440]]] }),

  lesson('pop-punk', 'styles', 'Écrire une ligne pop-punk', 'Pop-punk Bass Writing', ['punk rock', 'power chords', 'pick', 'croches'],
    'Les croches régulières et les progressions qui bouclent offrent un point de départ pour explorer le pop-punk.',
    'Une guitare en power chords peut laisser la tierce indéterminée. Une basse peut soutenir les fondamentales, doubler certaines attaques de batterie ou introduire un motif mélodique entre les changements. Ces possibilités dépendent de l’arrangement.',
    'Sur C–G–Am–F, joue un passage de croches sur les fondamentales, puis ajoute un mouvement G–A avant un retour à Am.',
    'Ni la vitesse ni I–V–vi–IV ne suffisent à définir le genre. Compare les accents, les durées et la place de chaque instrument.',
    ['progressions', 'ligne-root-fifth', 'groove'], ['Que laisse souvent indéterminé un power chord ?', 'La qualité majeure ou mineure', 'La fondamentale', 'La présence de la quinte', 'Le nombre de cordes de la basse'],
    { level: 2, examples: [['Fondamentales', [0, 0, 7, 7, 9, 9, 5, 5]], ['Avec mouvement mélodique', [0, 4, 7, 7, 9, 12, 5, 7]]] }),

  lesson('oreille-relative', 'oreille', 'Écouter les distances', 'Relative Pitch', ['ear training', 'note référence', 'dictée', 'oreille'],
    'L’oreille relative reconnaît des relations de hauteur à partir d’une note ou d’un centre tonal entendu.',
    'Chante ou joue la première note. Observe le sens ascendant ou descendant avant de choisir la taille de l’intervalle. Répète le même écart dans plusieurs registres pour dissocier la distance de la fréquence absolue.',
    'Écoute une note de référence, trouve-la sur le manche, puis retrouve la deuxième. Si deux doigtés produisent le même MIDI, ils donnent bien la même hauteur.',
    'Un timbre différent ou une octave différente peuvent détourner l’attention. Répète avec la même relation dans d’autres situations.',
    ['intervalles', 'octave'], ['Que doit rester identique quand on transpose un exercice d’intervalle ?', 'La distance en demi-tons', 'La fréquence de départ', 'La corde utilisée', 'Le timbre exact'], { examples: [['Quinte ascendante', [0, 7]], ['Quinte descendante', [7, 0]]] }),
];

export const PATHS = [
  { title: 'Connaître son manche', topics: ['notes', 'demi-tons', 'octave', 'intervalles', 'ligne-root-fifth'] },
  { title: 'Comprendre l’harmonie', topics: ['tierces', 'triades', 'gamme-majeure', 'tonique-root', 'progressions'] },
  { title: 'Écrire une ligne de basse', topics: ['mesure', 'groove', 'ligne-root-fifth', 'notes-de-passage', 'pop-punk'] },
  { title: 'Développer son oreille', topics: ['oreille-relative', 'intervalles', 'quinte-juste', 'renversements'] },
];

export const FUNDAMENTALS_REFERENCE = 'https://viva.pressbooks.pub/openmusictheory/part/fundamentals/';
