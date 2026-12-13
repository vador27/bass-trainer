# Bass Trainer

Application web installable pour travailler le manche d’une basse à quatre ou cinq cordes. Les notes s’affichent en notation anglaise. Le premier exercice couvre B et E, de la case 0 à la case 12, en mode mixte, sur une basse à cinq cordes en accordage standard.

[Ouvrir Bass Trainer](https://vador27.github.io/bass-trainer/)

| Accordage | 4 cordes | 5 cordes |
| --- | --- | --- |
| Standard | E–A–D–G | B–E–A–D–G |
| Drop D | D–A–D–G | B–D–A–D–G |
| E♭ Standard | E♭–A♭–D♭–G♭ | B♭–E♭–A♭–D♭–G♭ |

L’onglet **Visualizers** réunit **Scale Explorer**, **Intervals**, **Box Patterns** et **Arpeggios**. Il partage l’instrument, l’accordage et la zone de travail avec l’entraîneur de notes. Les visualiseurs affichent immédiatement les positions et les **Scale Degrees**.

Les **Box Patterns** affichent la part de la **Scale** jouable dans la position choisie. Les **Intervals** et les **Arpeggios** utilisent la hauteur réelle, octave comprise. **Théorie** propose des exemples reliés aux visualiseurs et des cartes mémo qui remettent en circulation les réponses à revoir.

Les lignes du manche montrent un trajet ascendant pour le **Box Pattern** ou l’**Arpeggio** affiché, et relient la **Root** aux positions d’un **Interval**. Dans **Box Patterns**, **Afficher toute la zone** replace le tracé dans la zone de travail. **Vertical** change l’orientation de tous les manches du site.

Dans **Rythme**, lis deux mesures en 4/4 sur une portée à une ligne. **Nouveau rythme** génère deux nouvelles mesures selon le niveau choisi. **Écouter** joue un clic pour chaque symbole sonore et laisse les silences muets. Un décompte de quatre temps est disponible.

Dans **Tempo**, règle les BPM au clavier ou avec **Tap Tempo**, puis démarre le métronome. Le tempo et la mesure sont mémorisés. Le son continue pendant la navigation entre les sections de l’application et s’arrête si elle passe en arrière-plan.

## Développement local

Avec Node.js 22 ou une version ultérieure, exécuter `npm start` puis ouvrir [l’application locale](http://127.0.0.1:4173/). Exécuter `npm test` pour vérifier les règles d’entraînement, les accordages, les formes et le rythme. Le projet n’a aucune dépendance à installer.

- `docs/` contient le site publié, avec `index.html`, le manifeste et le service worker à sa racine.
- `docs/js/` regroupe les modules de l’application. `trainer.js` et `music.js` contiennent les règles de notes et de théorie musicale, et `fretboard.js` le rendu commun des manches.
- `docs/assets/` contient les styles et les icônes.
- `scripts/` et `test/` contiennent le serveur local et les tests.

## Publication sur GitHub Pages

Le dépôt public [vador27/bass-trainer](https://github.com/vador27/bass-trainer) publie le dossier `/docs` de la branche `main` à chaque mise à jour de cette branche.

1. Modifier les fichiers et exécuter `npm test`.
2. Si un fichier servi a changé, incrémenter la version du cache dans `docs/sw.js`. Si un fichier servi a été ajouté ou déplacé, mettre à jour la liste du cache et celle du serveur local.
3. Envoyer les changements sur `main` et vérifier le déploiement dans l’onglet **Actions** du dépôt.

Sur iPhone, ouvrir le site dans Safari, puis **Partager → Sur l’écran d’accueil → Ouvrir comme app web → Ajouter**. Ouvrir l’app installée pendant que l’iPhone est connecté et attendre « Prêt hors ligne ». Pour activer une mise à jour déjà téléchargée, fermer les onglets et fenêtres de l’application, puis la rouvrir.

## Progression

L’historique est propre au nombre de cordes, à l’accordage, à l’étendue, aux cordes actives et au mode. Les questions sont tirées au hasard et les erreurs augmentent le poids des positions à revoir. L’app augmente la difficulté à partir de 10 réussites sur 12 et la réduit à 6 réussites sur 12 ou moins. Une réponse dévoilée compte comme une tentative incorrecte. Dans la recherche avancée, toutes les bonnes cases doivent être cochées, sans case supplémentaire. Les réglages et les résultats restent dans le navigateur de l’appareil utilisé. Effacer ses données locales réinitialise la progression.

**Nouvelle session** remet à zéro le score de session de l’entraîneur de notes et conserve les réglages, la difficulté et l’historique.
