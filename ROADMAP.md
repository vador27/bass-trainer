# Bass Trainer 1.1.0

Intégration d’Analog Studio, mur de stickers configurable, pédales de pratique, rack de métronome, mixeur et révision de l’encyclopédie. Les commandes sont silencieuses. Cache 24.

## Historique 1.0.0

Version stable du studio de pratique. Même contenu musical que la 0.8.1, cache 21.

## Historique 0.8.1

Retrait de Backing Tracks, simplification de Music Finder, correction et annulation des tests auditifs. L’encyclopédie démarre repliée et propose cinq fiches d’écriture pop-punk avec grilles et exemples audio. Cache 20.

## Historique 0.8.0

Branche de développement `codex/studio-080` issue de la version publique 0.7.0 (`d821d72`). Les anciens projets restent exportables.

| Étape | Contrôle |
| --- | --- |
| 1. Audit | 52 tests Node et parcours Chrome de référence |
| 2. Navigation | Trois sections et redirections des anciens liens |
| 3. Réglages | Thèmes, orientation, démarrage et défilement de l’en-tête |
| 4. Simplification | Retrait de l’éditeur et des outils redondants, export des anciennes données |
| 5. Audio | Volume général et volumes par source, pause, reprise et silence |
| 6. Manche | Neuf cases sur mobile, notes naturelles ou chromatiques, zone sans cible |
| 7. Rythme | Trois niveaux, lecture et boucle, jusqu’à 16 mesures |
| 8. Backing Tracks | Deux pistes, piano au premier temps, verrouillage et favoris |
| 9. Music Finder | Accords, gammes et tonalités, suggestions et transfert vers le manche ou l’accompagnement |
| 10. Apprendre | Encyclopédie par défaut, quiz, tests auditifs et reprise des erreurs |
| 11. Confort | Focus, raccourcis, mode gaucher et maintien d’écran facultatif |
| 12. Interface | Contrôles partagés, petits écrans, retrait des styles du Lab |
| 13. PWA | Cache 19, import et fusion, conservation des anciennes données, accès hors ligne |
| 14. Régression | Tests Node et scripts Chrome, 14 vues dans neuf formats de 320 × 568 à 1920 × 1080 |
| 15. Publication | Contrôler le déploiement Pages, le numéro de version et les parcours en ligne |

La simulation Chrome couvre les dimensions mobiles. L’installation sur iPhone, le micro physique, la latence des sorties Bluetooth et la mise en veille dépendent des appareils et restent à vérifier sur matériel.

## Historique 0.7.0

# Bass Trainer — chantier Analog Studio

Version 0.7.0 préparée sur `studio-next`. La version de référence antérieure est la 0.6.0 (`6295c1e`).
La présence d’une fonctionnalité dans ce document ne signifie pas qu’elle est livrée.

| Phase | État | Critère de passage |
| --- | --- | --- |
| 1. Audit et fondations | Validée | Lire les points d’entrée, cartographier les données et obtenir le résultat de référence. |
| 2. Interface et navigation | Validée | Deux thèmes persistants, parcours au clavier et sur écran étroit, liens directs et précédent/suivant. |
| 3. Moteurs communs | Validée | Modèles musicaux et temporels testés, lecteur polyphonique commun et cycle de vie audio vérifié. |
| 4. Encyclopédie et apprentissage | Premier corpus validé | 25 fiches, recherche et quiz intégrés. Le catalogue éditorial étendu reste à produire. |
| 5. Rythme et oreille | Noyau validé | Huit signatures, reproduction du rythme et huit familles auditives accessibles. |
| 6. Composition Lab | Noyau validé | Progression et basse éditables, lecteur, bibliothèque et exports JSON/MIDI. |
| 7. Backing Tracks | Noyau validé | 14 styles distincts, contrôles de lecture, export et projet partagé avec le Lab. |
| 8. Outils musicaux | Noyau validé | Accordeur, recherche/analyse, transposition, cycle, intervalles, manche et accès Tap Tempo. |
| 9. PWA et validation finale | Noyau validé dans Chrome | Sauvegarde portable, manifeste, mise à jour manuelle, 13 vues hors ligne et parcours débutant. |

## Audit de départ

- `docs/index.html` et `app.js` contiennent la coque statique et le routage par fragment. Conserver les liens existants sous `/bass-trainer/` et séparer la navigation du montage des modules.
- `trainer.js` calcule déjà les hauteurs absolues du manche, l’accordage et les statistiques adaptatives. `music.js` conserve les gammes, l’orthographe et les formes. `fretboard.js` fournit le rendu commun. Ces modules restent les points de réutilisation.
- `metronome.js` et `rhythm.js` partagent le clic Web Audio, mais planifient le transport séparément. Le nouveau lecteur pourra servir aux exemples, à l’oreille, au rythme et à la composition. Garder le contrat actuel du métronome, notamment la continuité entre les vues.
- Modèle temporel retenu pour les nouveaux modules : 480 ticks par noire, subdivisions et triolets représentables en entiers, signature et longueur séparées du tempo, événements absolus avec durée, piste et vélocité. Les valeurs du générateur historique doivent être converties lors du branchement, sans modifier le sens des rythmes enregistrés.
- Les données historiques `angle-mort.bass-trainer.v1` et `bass-trainer.metronome` restent lisibles. Les domaines d’apprentissage et de création auront des clés séparées, validées, exportables et versionnées. L’évolution d’un domaine ne doit pas réinitialiser les autres.
- `docs/sw.js` précache une liste finie et `scripts/serve.mjs` en contrôle le périmètre local. Toute ressource publiée indispensable doit être incluse dans les deux configurations et vérifiée après un chargement hors ligne.
- 24 tests réussis au point de départ, zéro échec. L’app de référence a été vérifiée dans Chrome. Safari sur iPhone physique reste un environnement de validation séparé.

## Règle de livraison

Consigner les tests réellement exécutés et les lacunes de chaque phase. Garder les fonctionnalités sans parcours utilisable hors de la navigation et préserver la production tant que la révision n’a pas passé le contrôle de publication.

## Contrôles de phase

- Phase 2 : 26 tests Node. `node scripts/check-studio.mjs` vérifie dans Chrome le premier lancement (même si le système est en thème clair), 320 px, les cibles tactiles, le clavier, précédent/suivant, le maintien de la question du manche, l’orientation, les deux couleurs du canevas et le rechargement hors ligne. Captures clair mobile/ordinateur examinées.
- Phase 3 : 30 tests Node. `node scripts/check-audio.mjs` contrôle la simultanéité de deux notes à 220 et 440 Hz, la durée programmée entre deux attaques, l’arrêt du métronome lors d’un autre transport, la pause, la reprise et l’arrêt dans Chrome. La reprise après interruption native iOS reste à vérifier.
- Phase 4 : 34 tests Node et `node scripts/check-theory.mjs`. 25 fiches dans 11 catégories, 4 parcours et 203 questions disponibles. Le contrôle Chrome couvre la recherche P5, les liens directs, l’écoute, les favoris, la correction, le retour arrière, la reprise des erreurs et le mode hors ligne. Les fiches utilisent un format commun. Le catalogue thématique complet et plusieurs visualiseurs spécialisés restent à étendre.
- Phase 5 : 41 tests Node. `node scripts/check-rhythm.mjs` vérifie la partition 7/8, l’ajout de mesures, la plage, l’écoute et la frappe après le décompte sur mobile, l’arrêt à la navigation et le hors ligne. `node scripts/check-ear.mjs` contrôle l’écoute, la reconnaissance d’un Interval, les doigtés équivalents en transcription, la réécoute et la progression séparée. La calibration physique et la dictée combinant rythme et mélodie restent à valider ou à développer.
- Phase 6 : 44 tests Node au cumul et `node scripts/check-composition.mjs`. La grille et la tablature partagent les mêmes événements. Test Chrome de génération, annulation et rétablissement, lecture, export JSON et MIDI, et réouverture. La structure MIDI, le tempo et la signature sont vérifiés au niveau des octets. L’ouverture dans une station audio externe et les exports WAV/imprimables restent à traiter.
- Phase 7 : 46 tests Node au cumul et `node scripts/check-backing.mjs`. Batterie et accompagnement diffèrent entre les 14 styles, et les accents de groupe sont conservés en 7/8. Parcours Chrome du Blues 12 mesures, de l’écoute et des accords jusqu’au Lab. Les fichiers JSON conservent l’arrangement et le MIDI du backing exporte les pistes audibles.
- Phase 8 : 49 tests Node au cumul et `node scripts/check-tools.mjs`. Les tests distinguent la quarte augmentée de la quinte diminuée, valident les hypothèses d’accord et de tonalité et contrôlent le B0 en présence d’harmoniques. Chrome vérifie le B0 à partir d’un flux sonore simulé et la libération de la piste à la sortie. Un essai de la prise micro sur iPhone physique reste nécessaire.
- Phase 9 : 52 tests Node et neuf parcours Chrome. Le test PWA démarre à 320 px, vérifie le premier exercice B/E, l’orientation manuelle, la mise à jour sans rechargement forcé, la fusion et le rechargement hors ligne sur 13 vues. Les captures clair/sombre et les vues mobiles des parcours ont également été examinées.

## Suite du cahier des charges

- Étendre le corpus de théorie et les visualiseurs spécialisés au-delà des 25 fiches et des 203 questions de départ.
- Compléter la dictée combinée hauteur et rythme, les réponses en notation, les variantes d’écoutes limitées et les transcriptions accompagnées. L’écoute, la dictée par grille et le contrôle des frappes existent déjà.
- Approfondir les fonctions harmoniques et la sélection groupée du Lab, les réglages fins de génération, les transpositions guidées par une tonalité cible et les variantes stylistiques de Backing Tracks.
- Ajouter les exports WAV et de tablature imprimable. Importer les fichiers MIDI produits dans un logiciel externe pour une vérification indépendante des tests d’octets.
- Valider sur de vrais appareils iPhone/Safari et Android l’installation, les transitions audio au changement d’application, le microphone et la calibration en conditions réelles. Chrome a été testé sur ordinateur et en émulation de tailles mobiles.
