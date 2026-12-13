const THEME_KEY = 'bass-trainer.theme';
const GROUPS = [
  { id: 'apprendre', title: 'Apprendre', icon: 'book', links: [
    ['theorie', 'Encyclopédie', 'Consulter les notions et les cartes mémo.', 'book'],
    ['quiz', 'Quiz', 'Réviser une notion ou tester plusieurs thèmes.', 'shapes'],
    ['oreille', 'Formation auditive', 'Reconnaître les sons et transcrire des lignes de basse.', 'headphones'],
  ] },
  { id: 'pratiquer', title: 'Pratiquer', icon: 'wave', links: [
    ['entrainement', 'Manche', 'Identifier et retrouver les notes.', 'fret'],
    ['rythme', 'Rythme', 'Lire et écouter des rythmes.', 'wave'],
    ['tempo', 'Métronome', 'Garder le tempo.', 'tempo'],
  ] },
  { id: 'explorer', title: 'Explorer', icon: 'shapes', links: [
    ['scales/scales', 'Gammes', 'Voir les notes et les degrés sur le manche.', 'fret'],
    ['scales/shapes', 'Formes', 'Retrouver des formes transposables.', 'shapes'],
    ['outils', 'Outils musicaux', 'Accorder, analyser ou transposer.', 'tool'],
  ] },
  { id: 'creer', title: 'Créer', icon: 'edit', links: [
    ['composition', 'Composition Lab', 'Écrire et écouter une progression et sa ligne de basse.', 'edit'],
    ['backing', 'Backing Tracks', 'Créer un accompagnement et jouer par-dessus.', 'disc'],
    ['mes-compositions', 'Mes compositions', 'Ouvrir les projets enregistrés sur cet appareil.', 'folder'],
  ] },
];

const ICONS = {
  book: 'M3 4c3 0 6 0 9 3 3-3 6-3 9-3v14c-3 0-6 0-9 3-3-3-6-3-9-3zM12 7v14',
  wave: 'M3 10v4m4-8v12m5-15v18m5-15v12m4-8v4',
  headphones: 'M3 14v-2a9 9 0 0 1 18 0v2M3 14h4v6H5a2 2 0 0 1-2-2zm18 0h-4v6h2a2 2 0 0 0 2-2z',
  fret: 'M5 4v16m7-16v16m7-16v16M3 8h18M3 15h18',
  tempo: 'M6 20 10 5h4l4 15zM12 16l5-8',
  shapes: 'M12 3l4 6H8zm-7 12h6v6H5zm14 0a3 3 0 1 1 0 6 3 3 0 0 1 0-6z',
  edit: 'm4 16 1 4 4-1L20 8l-5-5zm9-11 5 5',
  folder: 'M3 6h8l2 2h8v12H3zM3 11h18',
  disc: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 7a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM7 12a5 5 0 0 1 5-5m5 5a5 5 0 0 1-5 5',
  tool: 'M14 7l3 3 4-4c1 4-2 8-6 8h-2L6 21l-3-3 7-7V9c0-4 4-7 8-6z',
  sun: 'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2m7-10a5 5 0 1 0 0 10 5 5 0 0 0 0-10z',
  settings: 'M10 3h4l1 3 3 1 3 4-2 3v3l-3 3-3-1-3 2-4-2-1-3-2-2 1-4 3-1 1-3zm2 6a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  moon: 'M21 15A9 9 0 0 1 9 3a9 9 0 1 0 12 12z',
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
  const [name, ...detail] = hash.replace(/^#/, '').split('/');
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
  const toggle = document.getElementById('theme-toggle');
  const preferences = document.getElementById('preferences-link');
  preferences.replaceChildren(icon('settings'));
  const header = document.querySelector('.app-header');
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
  new ResizeObserver(() => {
    document.documentElement.style.setProperty('--header-height', header.getBoundingClientRect().height + 'px');
  }).observe(header);

  function applyTheme(value) {
    const light = value === 'light';
    document.documentElement.dataset.theme = light ? 'light' : 'dark';
    themeColor.content = getComputedStyle(document.documentElement).getPropertyValue('--page').trim();
    toggle.setAttribute('aria-label', light ? 'Activer le thème sombre' : 'Activer le thème clair');
    toggle.replaceChildren(icon(light ? 'moon' : 'sun'));
  }
  applyTheme(document.documentElement.dataset.theme);
  toggle.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
    applyTheme(next);
    try { localStorage.setItem(THEME_KEY, next); } catch { /* Reste utilisable pour cette session. */ }
    window.dispatchEvent(new Event('studio-theme'));
  });

  function update(route) {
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
        item.append(link);
        list.append(item);
      }
      section.append(list);
      return section;
    }));
  }
  return { update };
}
