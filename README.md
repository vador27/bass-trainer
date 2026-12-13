# Bass Trainer 0.7.0

Studio de pratique pour basse quatre ou cinq cordes. L’interface et les explications sont en français, avec les notes et le vocabulaire musical en anglais.

[Ouvrir Bass Trainer sur GitHub Pages](https://vador27.github.io/bass-trainer/)

## Première session

Dans **Pratiquer → Manche**, commence avec une basse cinq cordes en Standard, les cordes B et E et les cases 0 à 12. Le mode mixte alterne l’identification des notes et leur recherche. La difficulté tient compte des résultats récents et les positions difficiles reviennent plus souvent. **Nouvelle session** remet le score courant à zéro. L’historique et les réglages sont conservés.

| Accordage | 4 cordes | 5 cordes |
| --- | --- | --- |
| Standard | E–A–D–G | B–E–A–D–G |
| Drop D | D–A–D–G | B–D–A–D–G |
| E♭ Standard | E♭–A♭–D♭–G♭ | B♭–E♭–A♭–D♭–G♭ |

Le bouton de thème bascule entre les deux palettes Analog Studio. Dans **Réglages → Affichage**, tu peux imposer une orientation à tous les manches. En mode automatique, ils suivent la largeur de l’écran. Les limites de la zone de travail s’appliquent à l’exercice d’identification et de recherche.

## Les quatre sections

- **Apprendre** réunit l’encyclopédie, les quatre parcours guidés, le quiz et la formation auditive. Le premier corpus contient 25 notions et 203 questions, avec favoris, historique et reprise des erreurs. Les exercices audio couvrent huit familles, dont les intervalles, les modes, les progressions et la transcription de basse.
- **Pratiquer** réunit le manche, le Rhythm Trainer et le métronome. Dans le Rhythm Trainer, choisis une à huit mesures, un niveau et l’une des huit signatures. Écoute une plage ou frappe après le décompte avec le pad ou la barre d’espace. L’évaluation distingue attaques appariées, manquantes et en trop, et calcule le décalage et la variabilité. Calibre les frappes si nécessaire dans les réglages de lecture. Dans le métronome, règle le BPM directement ou avec **Tap Tempo**. Le pendule suit les clics avec une amplitude large de 52° de chaque côté. Le mode automatique tient compte de la préférence système de mouvement réduit.
- **Explorer** donne accès à 11 gammes et 26 formes avec tracés, ainsi qu’aux dix entrées d’outils musicaux. Choisis les **Notes** ou les **Scale Degrees** dans le visualiseur. Les formes se calculent à partir de leur **Root**, notée **f** dans les diagrammes relatifs. Dans l’accordeur, le microphone est activé sur demande. Si tu ne peux pas l’activer, écoute la corde de référence.
- **Créer** réunit le Composition Lab, les Backing Tracks et les projets sauvegardés. Charge une progression, édite les accords et la ligne, puis compare la grille et la tablature. Le Lab sauvegarde les modifications appliquées et permet d’annuler ou de rétablir. Dans les Backing Tracks, la basse témoin est coupée par défaut. Tu peux écouter en boucle, ouvrir le projet dans le Lab et poursuivre l’édition.

Les contours de notation rythmique proviennent de Bravura 1.392, sous [licence SIL Open Font License](docs/assets/licenses/notation-ofl.txt).

## Installation et données

Sur iPhone, ouvre le site dans Safari puis choisis **Partager → Sur l’écran d’accueil**. Sur ordinateur et Android, le menu du navigateur peut proposer l’installation. Ouvre l’application en ligne une première fois et attends **Prêt hors ligne**. Les exemples audio sont générés sur l’appareil. Les liens de références externes nécessitent Internet.

Quand une mise à jour est disponible, termine ta session et applique tes modifications en cours dans le Lab. Choisis ensuite **Mettre à jour**. Si ton ancienne version ne présente pas encore le bouton, ferme tous les onglets ou fenêtres de Bass Trainer, puis rouvre le site.

Dans **Réglages → Sauvegarde locale**, exporte un JSON global pour transférer tes données. La fusion conserve les réglages locaux, combine l’historique disponible et garde les deux versions d’un projet en conflit. L’option de remplacement s’applique aux domaines présents dans le fichier. Le stockage dépend du navigateur utilisé et peut être effacé.

Le Composition Lab et les Backing Tracks exportent aussi des projets individuels JSON et des fichiers MIDI. Le format projet version 1 conserve l’accordage, le doigté, les réglages, les pistes et les événements. Les positions et durées sont en ticks, à raison de 480 ticks par noire. Le MIDI de type 1 conserve le tempo, la signature, les hauteurs, les durées et les pistes. Les doigtés se récupèrent depuis le JSON.

## Développement et validation

Avec Node.js 22 ou plus récent, lancer `npm start` et ouvrir [l’application locale](http://127.0.0.1:4173/). Le projet s’exécute sans dépendance npm. Lancer `npm test` pour les règles musicales, les positions, le rythme, les évaluations, les projets et les sauvegardes. Les scripts `scripts/check-*.mjs` utilisent Chrome installé sur l’ordinateur. La variable `BASS_CHROME` peut indiquer son exécutable.

- `docs/index.html`, `docs/manifest.webmanifest` et `docs/sw.js` forment la PWA publiée.
- `docs/js/music.js`, `timeline.js`, `audio.js`, `player.js` et `fretboard.js` fournissent le calcul musical, le temps, le transport et le rendu communs.
- Les autres modules de `docs/js/` définissent les écrans, les catalogues et leurs données. `docs/assets/` contient les styles, les icônes et les licences.
- `test/` contient les tests de calcul et de données. `scripts/` contient le serveur local et les tests de parcours Chrome.
- [ROADMAP.md](ROADMAP.md) décrit les contrôles par phase et le travail restant, dont la validation sur iPhone physique.

Le dépôt [vador27/bass-trainer](https://github.com/vador27/bass-trainer) déploie `main:/docs` sur GitHub Pages. Pour une modification servie, incrémenter la version du cache dans `docs/sw.js`. Ajouter les nouvelles ressources à la liste du service worker et à celle de `scripts/serve.mjs`. Vérifier les tests, le workflow Pages et la version affichée par le site public.
