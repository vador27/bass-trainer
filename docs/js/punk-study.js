import { parsePitch } from './music.js';
import { PPQ, scoreOf } from './timeline.js';

// Chaque colonne vaut une Eighth Note. Les mêmes symboles alimentent la grille et le lecteur.
export function punkStudy(bars) {
  const tracks = [
    { id: 'bass', name: 'Basse', instrument: 'bass', volume: .85 },
    { id: 'guitar', name: 'Guitare', instrument: 'guitar', volume: .5 },
  ];
  const unit = PPQ / 2;
  const events = [];
  for (const [bar, measure] of bars.entries()) {
    for (const [index, track] of tracks.entries()) {
      const cells = measure[index + 1].split(' ');
      if (cells.length !== 8) throw new Error('Mesure incomplète.');
      cells.forEach((cell, i) => {
        if (cell === '.' || cell === '-') return;
        let end = i + 1;
        while (cells[end] === '-') end++;
        for (const name of cell.split('+')) {
          events.push({ track: track.id, midi: parsePitch(name).midi, tick: (bar * 8 + i) * unit,
            duration: (end - i) * unit - 24, velocity: i % 2 ? .62 : .85 });
        }
      });
    }
  }
  return scoreOf({ bpm: 140, bars: bars.length, tracks, events });
}
