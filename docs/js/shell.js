const GROUPS = [
  { id: 'apprendre', title: 'Apprendre', icon: 'book', links: [
    ['theorie', 'Encyclopédie', 'Consulter les notions et les cartes mémo.', 'book'],
    ['quiz', 'Quiz', 'Réviser une notion ou tester plusieurs thèmes.', 'quiz'],
    ['oreille', 'Formation auditive', 'Reconnaître les sons et transcrire des lignes de basse.', 'ear'],
  ] },
  { id: 'pratiquer', title: 'Pratiquer', icon: 'wave', links: [
    ['entrainement', 'Manche', 'Identifier et retrouver les notes.', 'fret'],
    ['rythme', 'Rythme', 'Lire et écouter des rythmes.', 'rhythm'],
    ['tempo', 'Métronome', 'Garder le tempo.', 'tempo'],
  ] },
  { id: 'explorer', title: 'Explorer', icon: 'shapes', links: [
    ['scales/scales', 'Gammes', 'Voir les notes et les degrés sur le manche.', 'scales'],
    ['scales/shapes', 'Formes', 'Retrouver des formes transposables.', 'shapes'],
    ['outils/accords', 'Music Finder', 'Identifier les accords, gammes et tonalités.', 'shapes'],
    ['outils/accordeur', 'Accordeur', 'Accorder ta basse ou écouter une référence.', 'tuner'],
    ['outils/transposer', 'Transpositeur', 'Changer la tonalité des notes ou des accords.', 'wave'],
  ] },
];

const ICONS = {
  wave: 'M3 10v4m4-8v12m5-15v18m5-15v12m4-8v4',
  volume: 'M2 9h4l5-5v16l-5-5H2zm13-2q5 5 0 10m3-13q8 8 0 16',
  muted: 'M2 9h4l5-5v16l-5-5H2zm13 0 6 6m0-6-6 6',
  book: 'M12 6 2 3v15l10 3 10-3V3L12 6v15M5 8l4 1m-4 3 4 1m6 1 3-1V8l2 1',
  shapes: 'M5 15 10 6m4 0 5 9M7 18h10M14 4a2 2 0 1 0-4 0 2 2 0 1 0 4 0M7 18a2 2 0 1 0-4 0 2 2 0 1 0 4 0m14 0a2 2 0 1 0-4 0 2 2 0 1 0 4 0',
  fret: 'M2 6h20v12H2zM2 10h20M2 14h20M6 6v12m6-12v12m5-12v12',
  tempo: 'M4 21 9 3h6l5 18H4M8 17h8M11 16l8-12m-6 4 4 2',
  settings: 'M9.5 2h5l.5 2.8 2 .9 2.4-1.2 2.4 4.2-2.1 1.9v2.8l2.1 1.9-2.4 4.2-2.4-1.2-2 .9-.5 2.8h-5L9 19.2l-2-.9-2.4 1.2-2.4-4.2 2.1-1.9v-2.8L2.2 8.7l2.4-4.2L7 5.7l2-.9zM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  tuner: 'M2 19V7q10-7 20 0v12zM12 15l5-7M5 9l1 1m6-4v2M9 16h6',
  quiz: 'M3 3h18v15h-6l-3 4-2-4H3zM9 9a3 3 0 1 1 4 2.8L12 13m0 2h.1',
  rhythm: 'M2 8h20v11H2zM6 8 3 3m12 5 5-6M2 16h20M6 8v8m6-8v8m6-8v8',
  scales: 'M2 5h20M2 12h20M2 19h20M6 3v18M18 3v18M3 12h6m6-7h6M9 19h6M11 18h2v2h-2zM5 11h2v2H5zM17 4h2v2h-2z',
  ear: 'M3 10a7 7 0 1 1 12 5l-3 5a4 4 0 0 1-7-2m2-8a3 3 0 1 1 5 2l-3 3m10-9q3 4 0 8m2-11q5 7 0 14',
  tool: 'M2 22l5-5m-2-2 4 4 8-8-4-4zM15 9l6-6m-3 1 2 2M8 12l4 4',
};

export function icon(name) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  const path = document.createElementNS(ns, 'path');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('studio-icon');
  path.setAttribute('d', ICONS[name]);
  svg.append(path);
  return svg;
}

function availableGroups() {
  return GROUPS.filter(group => group.links.length);
}

export function resolveRoute(hash) {
  const path = hash.replace(/^#/, '');
  const redirects = new Map([
    ['apprendre', 'theorie'], ['creer', 'explorer'], ['composition', 'explorer'], ['backing', 'explorer'], ['mes-compositions', 'reglages'],
    ['outils', 'explorer'], ['outils/cycle', 'scales/scales'], ['outils/tempo', 'tempo'],
    ['outils/intervalles', 'theorie/intervalles'], ['outils/manche', 'outils/accords'],
    ['outils/analyse', 'outils/accords'],
  ]);
  const [name, ...detail] = (redirects.get(path) ?? redirects.get(path.split('/')[0] === 'composition' ? 'composition' : path.split('/').slice(0, 2).join('/')) ?? path).split('/');
  if (name === 'reglages') return { page: name, group: null, detail: [] };
  const groups = availableGroups();
  if (groups.some(group => group.id === name)) return { page: 'accueil', group: name, detail: [] };
  const group = groups.find(entry => entry.links.some(([href]) => href.split('/')[0] === name));
  return group ? { page: name, group: group.id, detail } : { page: 'accueil', group: null, detail: [] };
}

export function setupShell() {
  const nav = document.querySelector('.section-nav');
  const hub = document.getElementById('studio-groups');
  const title = document.getElementById('studio-title');
  const preferences = document.getElementById('preferences-link');
  preferences.replaceChildren(icon('settings'));
  const themeColor = document.querySelector('meta[name="theme-color"]');
  const groups = availableGroups();
  const tabs = groups.map(group => {
    const tab = document.createElement('a');
    tab.href = '#' + group.id;
    tab.dataset.group = group.id;
    tab.append(icon(group.icon), document.createTextNode(group.title));
    return tab;
  });
  nav.replaceChildren(...tabs);
  const system = matchMedia('(prefers-color-scheme: light)');
  function applyTheme(value) {
    const light = value === 'light' || (value === 'auto' && system.matches);
    document.documentElement.dataset.theme = light ? 'light' : 'dark';
    themeColor.content = getComputedStyle(document.documentElement).getPropertyValue('--page').trim();
    window.dispatchEvent(new Event('studio-theme'));
  }
  system.addEventListener('change', () => {
    if (document.getElementById('theme-select').value === 'auto') applyTheme('auto');
  });
  window.addEventListener('theme-choice', event => applyTheme(event.detail));
  function update(route) {
    const learning = document.getElementById('learning-tabs');
    learning.hidden = route.group !== 'apprendre';
    for (const tab of learning.children) {
      if (tab.hash === '#' + route.page) tab.setAttribute('aria-current','page');
      else tab.removeAttribute('aria-current');
    }
    if (route.page === 'reglages') preferences.setAttribute('aria-current', 'page');
    else preferences.removeAttribute('aria-current');
    for (const tab of tabs) {
      if (tab.dataset.group === route.group) tab.setAttribute('aria-current', route.page === 'accueil' ? 'page' : 'true');
      else tab.removeAttribute('aria-current');
    }
    if (route.page !== 'accueil') return;
    const selected = groups.find(group => group.id === route.group);
    title.textContent = selected?.title ?? 'Analog Studio';
    hub.replaceChildren(...(selected ? [selected] : groups).map(group => {
      const section = document.createElement('section');
      section.className = 'bank ' + group.id;
      if (!selected) {
        const heading = document.createElement('h3');
        heading.textContent = group.title;
        section.append(heading);
      }
      const list = document.createElement('ul');
      list.className = 'studio-tiles';
      for (const [href, name, description, symbol] of group.links) {
        const item = document.createElement('li');
        const link = document.createElement('a');
        const labels = document.createElement('span');
        const nameNode = document.createElement('strong');
        const summary = document.createElement('span');
        link.href = '#' + href;
        nameNode.textContent = name;
        summary.textContent = description;
        summary.className = 'muted';
        labels.append(nameNode, summary);
        link.append(icon(symbol), labels);
        if (group.id === 'pratiquer') {
          const foot = document.createElement('span');
          foot.className = 'stomp';
          foot.setAttribute('aria-hidden','true');
          link.append(foot);
          link.insertAdjacentHTML('afterbegin','<i aria-hidden="true" class="screw"></i>'.repeat(4));
        }
        item.append(link);
        list.append(item);
      }
      section.append(list);
      return section;
    }));
  }
  return { update };
}
