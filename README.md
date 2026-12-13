# Bass Trainer

Application web installable pour travailler le manche d’une basse à quatre ou cinq cordes. Les notes s’affichent en notation anglaise. Le premier exercice couvre B et E, de la case 0 à la case 12, en mode mixte, sur une basse à cinq cordes en accordage standard.

[Ouvrir Bass Trainer](https://vador27.github.io/bass-trainer/)

| Accordage | 4 cordes | 5 cordes |
| --- | --- | --- |
| Standard | E–A–D–G | B–E–A–D–G |
| Drop D | D–A–D–G | B–D–A–D–G |
| E♭ Standard | E♭–A♭–D♭–G♭ | B♭–E♭–A♭–D♭–G♭ |

Dans **Visuels**, **Scales** affiche les notes ou les **Scale Degrees** de onze gammes sur toutes les cordes et les cases 0 à 24. La sélection inclut **Major Blues**, **Minor Blues** et **Mixolydian**. **Shapes** présente des diagrammes individuels calculés pour l’accordage choisi, classés en **Intervals**, **Triads**, **Arpeggios** et **Box Patterns**. La case **f** indique la **Root**. Les autres cases sont relatives à **f** et se déplacent avec elle sur les mêmes cordes.

Sur écran étroit, les manches s’affichent à la verticale dans le défilement de la page. Sur écran large, ils passent à l’horizontale. Les zones de travail s’appliquent uniquement à l’entraînement de reconnaissance des notes. **Théorie** propose des exemples reliés aux visualiseurs et des cartes mémo qui remettent en circulation les réponses à revoir.

Dans **Rythme**, lis de une à huit mesures en 4/4 sur une portée à une ligne. Les boutons **+** et **−** changent le nombre de mesures en conservant celles qui restent. **Nouveau rythme** régénère toutes les mesures selon le niveau choisi. **Écouter** joue les notes en clics, avec un décompte facultatif. Les contours de notation proviennent de Bravura 1.392, sous [licence SIL Open Font License](docs/assets/licenses/notation-ofl.txt).

Dans **Tempo**, règle les BPM au clavier ou avec **Tap Tempo**, puis démarre le métronome. Le pendule suit la même horloge que les clics, avec une amplitude normale de 52° de chaque côté. Le réglage automatique respecte la préférence de mouvement de l’appareil. Le tempo, la mesure et l’amplitude sont mémorisés. Le son continue pendant la navigation entre les sections de l’application et s’arrête si elle passe en arrière-plan.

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
