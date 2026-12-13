const CARDS = [
  ['Quels sont les Scale Degrees de la Minor Pentatonic ?', '1–♭3–4–5–♭7. Dans E Minor Pentatonic, ce sont E–G–A–B–D.'],
  ['Combien de demi-tons séparent les deux notes d’un Tritone ?', 'Six. De E à B♭, tu montes d’un Tritone.'],
  ['Quels sont les Scale Degrees d’une Minor Triad ?', '1–♭3–5. Dans E Minor, ce sont E–G–B.'],
  ['Qu’est-ce qui distingue un Arpeggio d’un accord joué d’un coup ?', 'Dans un Arpeggio, les notes de l’accord sont jouées successivement.'],
  ['Combien de demi-tons vaut une Perfect Fifth ascendante ?', 'Sept. En Standard, de E à vide à B sur la même corde, compte sept cases.'],
  ['Quelle note change sur la corde 4 quand tu passes de Standard à Drop D ?', 'La corde 4 descend de E à D, soit deux demi-tons.'],
  ['Que se passe-t-il à la case 12 par rapport à la corde à vide ?', 'Tu retrouves le même nom de note une Octave plus haut.'],
  ['Quel Scale Degree sépare une Major Triad d’une Minor Triad ?', 'La 3 devient ♭3. La Root et la 5 restent identiques.'],
];

export function setupFlashcards() {
  const get = id => document.getElementById('cards-' + id);
  const question = get('question');
  const answer = get('answer');
  const reveal = get('reveal');
  const review = get('review');
  const known = get('known');
  const restart = get('restart');
  let deck = [...CARDS];

  function render(focus = false) {
    const card = deck[0];
    get('score').textContent = (CARDS.length - deck.length) + ' / ' + CARDS.length + ' cartes maîtrisées';
    question.textContent = card ? card[0] : 'Toutes les cartes sont maîtrisées pour cette révision.';
    answer.textContent = '';
    answer.hidden = true;
    review.hidden = true;
    known.hidden = true;
    reveal.hidden = !card;
    restart.hidden = !!card;
    if (focus) question.focus();
  }

  reveal.addEventListener('click', () => {
    answer.hidden = false;
    answer.textContent = deck[0][1];
    reveal.hidden = true;
    known.hidden = false;
    review.hidden = false;
    review.focus({ preventScroll: true });
  });
  review.addEventListener('click', () => {
    deck.push(deck.shift());
    render(true);
  });
  known.addEventListener('click', () => {
    deck.shift();
    render(true);
  });
  restart.addEventListener('click', () => {
    deck = [...CARDS];
    render(true);
  });
  render();
}
