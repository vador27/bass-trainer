import { instrumentStrings, position, positionLabel, stringLabel } from './trainer.js';

const MARKERS = new Set([3, 5, 7, 9, 12, 15, 17, 19, 21, 24]);
const DIRECTIONS = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] };
const GLYPHS = { correct: '✓', wrong: '×', prompt: '●', selected: '●', missed: '○' };

export function element(tag, label, className) {
  const node = document.createElement(tag);
  node.textContent = label;
  if (className) node.className = className;
  return node;
}

export function createFretboard(neck, scroll, hint, onPick) {
  const canvas = document.createElement('canvas');
  canvas.className = 'fret-path';
  canvas.setAttribute('aria-hidden', 'true');
  let cells = new Map();
  let anchor;
  let vertical = false;
  let paths = [];

  function build(settings, orientation = 'horizontal') {
    const { strings, min, max, stringCount } = settings;
    const fragment = document.createDocumentFragment();
    const frets = Array.from({ length: max - min + 1 }, (_, offset) => min + offset);
    const instrument = instrumentStrings(settings);
    vertical = orientation === 'vertical';
    if (!vertical) instrument.reverse();
    cells = new Map();
    anchor = undefined;
    paths = [];
    neck.classList.toggle('vertical', vertical);
    scroll.classList.toggle('vertical', vertical);
    neck.setAttribute('aria-label', 'Manche ' + stringCount + ' cordes');
    neck.style.setProperty('--frets', frets.length);
    neck.style.setProperty('--strings', stringCount);
    fragment.append(element('span', 'Case', 'axis axis-name'));

    function fretLabel(fret) {
      const label = element('span', fret, 'axis');
      if (MARKERS.has(fret)) label.classList.add('marker');
      if (fret === 12 || fret === 24) label.classList.add('double');
      return label;
    }
    function stringHeading(string) {
      const rowName = element('span', string.name, 'string-name');
      rowName.append(element('small', string.number));
      rowName.setAttribute('aria-label', stringLabel(string.name, string.number));
      rowName.classList.toggle('inactive', !strings.includes(string.id));
      return rowName;
    }
    function fretButton(string, fret) {
      const active = strings.includes(string.id);
      const cell = position(string, fret);
      const button = element('button', '', 'fret');
      button.type = 'button';
      button.tabIndex = -1;
      button.disabled = true;
      button.dataset.position = cell.id;
      const marker = element('span', '');
      marker.setAttribute('aria-hidden', 'true');
      button.style.setProperty('--string-weight', (1 + (string.number - 1) * .45) + 'px');
      button.classList.toggle('open', fret === 0);
      button.classList.toggle('inactive', !active);
      button.append(marker);
      button.addEventListener('click', () => {
        const current = neck.querySelector('.fret[tabindex="0"]');
        if (current) current.tabIndex = -1;
        button.tabIndex = 0;
        onPick(cell);
      });
      cells.set(cell.id, { cell, button, marker, row: instrument.indexOf(string), active });
      return button;
    }
    if (vertical) {
      fragment.append(...instrument.map(stringHeading));
      for (const fret of frets) {
        fragment.append(fretLabel(fret), ...instrument.map(string => fretButton(string, fret)));
      }
    } else {
      fragment.append(...frets.map(fretLabel));
      for (const string of instrument) {
        fragment.append(stringHeading(string), ...frets.map(fret => fretButton(string, fret)));
      }
    }
    neck.replaceChildren(fragment, canvas);
    scroll.scrollTo(0, 0);
    updateHint();
    drawPaths();
  }

  function paint(describe) {
    let first;
    let current;
    for (const { cell, button, marker, active } of cells.values()) {
      const { enabled = false, mark = '', label = '', text, pressed } = describe(cell, active);
      if (enabled) {
        first ??= button;
        if (button.tabIndex === 0) current = button;
      }
      button.disabled = !enabled;
      button.tabIndex = -1;
      if (enabled && pressed !== undefined) button.setAttribute('aria-pressed', String(pressed));
      else button.removeAttribute('aria-pressed');
      button.dataset.mark = mark;
      button.setAttribute('aria-label', positionLabel(cell) + (label ? ' · ' + label : ''));
      marker.textContent = text ?? GLYPHS[mark] ?? '';
    }
    const tabStop = current ?? first;
    if (tabStop) tabStop.tabIndex = 0;
  }

  function updateHint() {
    const overflow = vertical ? scroll.scrollHeight > scroll.clientHeight : scroll.scrollWidth > scroll.clientWidth;
    hint.hidden = !overflow;
    hint.textContent = vertical ? ' · Défile vers le bas pour voir les autres cases' : ' · Fais défiler pour voir les autres cases';
    scroll.setAttribute('aria-label', vertical ? 'Manche, défilement vertical' : 'Manche, défilement horizontal');
    if (overflow) scroll.tabIndex = 0;
    else scroll.removeAttribute('tabindex');
  }

  function reveal(id) {
    anchor = id;
    const button = cells.get(id)?.button;
    if (!button || !scroll.clientWidth) return;
    const bounds = scroll.getBoundingClientRect();
    const target = button.getBoundingClientRect();
    const heading = neck.querySelector('.string-name').getBoundingClientRect();
    if (vertical) {
      if (target.top < bounds.top + heading.height || target.bottom > bounds.bottom) {
        scroll.scrollTop += target.top - bounds.top - (scroll.clientHeight + heading.height - target.height) / 2;
      }
    } else if (target.left < bounds.left + heading.width || target.right > bounds.right) {
      const labelWidth = heading.width;
      scroll.scrollLeft += target.left - bounds.left - (scroll.clientWidth + labelWidth - target.width) / 2;
    }
  }

  function drawPaths() {
    canvas.hidden = !paths.length;
    if (!paths.length || !neck.clientWidth) return;
    const scale = Math.min(devicePixelRatio || 1, 2);
    canvas.width = neck.clientWidth * scale;
    canvas.height = neck.clientHeight * scale;
    const context = canvas.getContext('2d');
    if (!context) return;
    const origin = neck.getBoundingClientRect();
    context.scale(scale, scale);
    context.strokeStyle = getComputedStyle(neck).getPropertyValue('--accent').trim();
    context.lineWidth = 3;
    context.lineJoin = 'round';
    context.lineCap = 'round';
    for (const path of paths) {
      const points = path.map(id => cells.get(id)?.button).filter(Boolean).map(button => button.getBoundingClientRect());
      if (points.length < 2) continue;
      context.beginPath();
      for (const [index, point] of points.entries()) {
        context[index ? 'lineTo' : 'moveTo'](point.left - origin.left + point.width / 2, point.top - origin.top + point.height / 2);
      }
      context.stroke();
    }
  }

  function setPaths(next) {
    paths = next;
    drawPaths();
  }

  const observer = new ResizeObserver(() => {
    if (!scroll.clientWidth) return;
    updateHint();
    reveal(anchor);
    drawPaths();
  });
  observer.observe(scroll);
  observer.observe(neck);

  neck.addEventListener('keydown', event => {
    const direction = DIRECTIONS[event.key];
    const origin = cells.get(event.target.dataset.position);
    if (!direction || !origin) return;
    const [row, fret] = vertical ? [direction[1], direction[0]] : direction;
    const target = [...cells.values()].filter(entry => !entry.button.disabled && (
      row ? entry.cell.fret === origin.cell.fret && Math.sign(entry.row - origin.row) === row
        : entry.row === origin.row && Math.sign(entry.cell.fret - origin.cell.fret) === fret))
      .sort((a, b) => Math.abs(a.row - origin.row) + Math.abs(a.cell.fret - origin.cell.fret)
        - Math.abs(b.row - origin.row) - Math.abs(b.cell.fret - origin.cell.fret))[0];
    if (!target) return;
    event.preventDefault();
    origin.button.tabIndex = -1;
    target.button.tabIndex = 0;
    target.button.focus({ preventScroll: true });
    reveal(target.cell.id);
  });

  return { build, paint, reveal, setPaths };
}
