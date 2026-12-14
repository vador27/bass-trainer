# Bass Trainer 1.1.0

Studio de pratique pour basse quatre ou cinq cordes. L’interface et les explications sont en français, avec les notes et le vocabulaire musical en anglais.

[Ouvrir Bass Trainer sur GitHub Pages](https://vador27.github.io/bass-trainer/)

## Affichage et commandes

Dans **Réglages → Apparence**, choisis le thème et le mur de stickers. **Réglages → Audio** regroupe les volumes des modules. Glisse une molette verticalement ou utilise les flèches du clavier. Chaque molette reste doublée d’un champ de saisie ou d’un sélecteur. Pour changer la course du métronome, sélectionne **Amplitude du pendule → Personnalisée**.

Les 29 fiches de l’encyclopédie proposent une question d’application avec une explication à déplier. Les positions indiquées dans le texte utilisent l’accordage Standard. Les exemples transposables permettent d’explorer d’autres notes de départ.

## Première session

Dans **Pratiquer → Manche**, commence avec une basse cinq cordes en Standard, les cordes B et E et les cases 0 à 12. Le mode mixte alterne l’identification des notes et leur recherche. La difficulté tient compte des résultats récents et les positions difficiles reviennent plus souvent. **Nouvelle session** remet le score courant à zéro. L’historique et les réglages sont conservés.

| Accordage | 4 cordes | 5 cordes |
| --- | --- | --- |
| Standard | E–A–D–G | B–E–A–D–G |
| Drop D | D–A–D–G | B–D–A–D–G |
| E♭ Standard | E♭–A♭–D♭–G♭ | B♭–E♭–A♭–D♭–G♭ |

Sur mobile, **Identifier** affiche au plus neuf cases en orientation verticale, centrées sur la cible quand la zone le permet. Les **Accidentals** sont désactivés par défaut. Active-les dans la zone de travail pour ajouter les dièses et les bémols. Une zone sans note naturelle propose de les activer.

Dans **Réglages → Apparence**, choisis le thème, l’orientation et la disposition droitier ou gaucher. Le haut de l’application défile avec la page. Le bouton **Focus** allège les écrans de pratique. Échap en sort. L’icône de volume donne accès au niveau général et **Réglages → Audio** aux niveaux par source. M coupe ou rétablit le son. Espace contrôle la lecture du métronome ou du rythme hors des champs et boutons.

## Les trois sections

- **Apprendre** ouvre l’encyclopédie. Utilise les onglets pour accéder au quiz ou aux tests auditifs. Les favoris, l’historique et la reprise des erreurs restent disponibles.
- **Pratiquer** réunit le manche, le Rhythm Trainer et le métronome avec Tap Tempo. Génère de 1 à 16 mesures, choisis le niveau, la signature et le tempo. Lis le rythme, puis écoute-le en entier ou en boucle sur une plage de mesures. Tu peux activer la pulsation, le curseur et le décompte.
- **Explorer** réunit les gammes et les formes, Music Finder, l’accordeur et le transpositeur. L’accordeur demande le microphone uniquement à l’activation.

### Music Finder

Sélectionne des cases ou saisis des notes, par exemple A C E. Dans **Chords**, choisis Am7 pour voir les G suggérés en pointillés. Les octaves explicites permettent de reconnaître la basse d’un renversement. Dans **Scales**, compare les propositions et ouvre une gamme sur le manche. Dans **Keys**, ajoute une progression pour préciser l’analyse. Plusieurs tonalités peuvent convenir au même ensemble de notes. Les résultats sont des hypothèses classées selon les notes communes, absentes ou étrangères.

### Écrire du pop-punk

Dans **Apprendre → Écrire du pop-punk**, cinq fiches relient riffs de guitare, mélodie et harmonie à la basse. Les grilles et le lecteur utilisent les mêmes notes. Dans les réglages de lecture, isole une partie avec **Solo** ou réduis le tempo.

En test auditif, chaque erreur affiche la solution. **Annuler le test** conserve les réponses déjà validées et quitte l’exercice sans noter la question en cours.

Les contours de notation rythmique proviennent de Bravura 1.392, sous [licence SIL Open Font License](docs/assets/licenses/notation-ofl.txt).

## Installation et données

Sur iPhone, ouvre le site dans Safari puis choisis **Partager → Sur l’écran d’accueil**. Sur ordinateur et Android, le menu du navigateur peut proposer l’installation. Ouvre l’application en ligne une première fois et attends **Prêt hors ligne**. Les exemples audio sont générés sur l’appareil. Les liens de références externes nécessitent Internet.

Quand une mise à jour est disponible, termine ta session. Choisis ensuite **Mettre à jour**. Si ton ancienne version ne présente pas encore le bouton, ferme tous les onglets ou fenêtres de Bass Trainer, puis rouvre le site.

Dans **Réglages → Sauvegarde locale**, exporte un JSON global pour transférer tes données. La fusion conserve les réglages locaux, combine l’historique disponible et garde les deux versions d’un projet en conflit. L’option de remplacement s’applique aux domaines présents dans le fichier. Le stockage dépend du navigateur utilisé et peut être effacé.

Le générateur Backing Tracks a été retiré. À l’import d’une sauvegarde 0.8.0, les anciens accompagnements sont ignorés. Les anciens projets du Composition Lab restent exportables dans les réglages si le navigateur en contient. L’éditeur a été retiré.

## Développement et validation

Avec Node.js 22 ou plus récent, lancer `npm start` et ouvrir [l’application locale](http://127.0.0.1:4173/). Le projet s’exécute sans dépendance npm. Lancer `npm test` pour les règles musicales, les positions, le rythme, les identifications, les exemples pop-punk, les anciens projets et les sauvegardes. Les scripts `scripts/check-*.mjs` utilisent Chrome installé sur l’ordinateur. La variable `BASS_CHROME` peut indiquer son exécutable.

- `docs/index.html`, `docs/manifest.webmanifest` et `docs/sw.js` forment la PWA publiée.
- `docs/js/music.js`, `timeline.js`, `audio.js`, `player.js` et `fretboard.js` fournissent le calcul musical, le temps, le transport et le rendu communs.
- Les autres modules de `docs/js/` définissent les écrans, les catalogues et leurs données. `docs/assets/` contient les styles, les icônes et les licences.
- `test/` contient les tests de calcul et de données. `scripts/` contient le serveur local et les tests de parcours Chrome.
- [ROADMAP.md](ROADMAP.md) décrit les contrôles par phase et le travail restant, dont la validation sur iPhone physique.

Le dépôt [vador27/bass-trainer](https://github.com/vador27/bass-trainer) déploie `main:/docs` sur GitHub Pages. Pour une modification servie, incrémenter la version du cache dans `docs/sw.js`. Ajouter les nouvelles ressources à la liste du service worker et à celle de `scripts/serve.mjs`. Vérifier les tests, le workflow Pages et la version affichée par le site public.
