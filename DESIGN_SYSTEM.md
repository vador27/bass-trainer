# Bass Trainer · Analog Studio

L’application est servie depuis `docs/`. Démarrer le serveur local avec `npm start`. Les ressources graphiques figurent dans `docs/sw.js` et `scripts/serve.mjs`.

## Identité

Underground Industrial associe Oswald pour les titres, Space Grotesk pour le texte et IBM Plex Mono pour les mesures et les repères. Les polices sont hébergées sous `docs/assets/fonts/` avec leurs licences. Les pictogrammes de 24 px sont définis dans `docs/js/shell.js`.

Les dix illustrations originales de `docs/js/art.js` défilent derrière les modules et ne captent aucun geste. Le mur par défaut utilise Rehearsal Room. Les réglages permettent de le masquer ou de choisir Flight Case ou Photocopied Zine. Le mode Focus masque les stickers.

## Commandes

- Les pédales A01 ouvrent le manche, le rythme ou le métronome.
- Les molettes K01 de `docs/js/analog.js` pilotent les champs existants. Elles acceptent un glissement ou les touches fléchées. Les boutons reprennent le relief de BTN02.
- Le rack B01 utilise l’horloge audio du métronome. Le mode automatique tient compte de la réduction des mouvements. La course personnalisée se règle entre 15° et 75°.
- Le panneau C01 règle le générateur de rythmes. Le mixeur C02 règle les volumes existants. Les commandes ne produisent aucun bruit mécanique.

## Palette

| Rôle | Flight Case | Photocopied Zine |
| --- | --- | --- |
| Fond | #121212 | #F4F1EA |
| Panneau | #1C1C1E | #FFFCF6 |
| Relief | #29292D | #E9E4DA |
| Bordure | #36363B | #D5CEC2 |
| Texte | #F2EFE9 | #26231F |
| Secondaire | #A6A6AD | #625B52 |
| Atténué | #929298 | #756D62 |
| Orange | #E88742 | #B85422 |
| Or | #E8C078 | #906C30 |
| Réussite | #79B88A | #39734D |
| Erreur | #E16B6B | #B63838 |
