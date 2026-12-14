import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';

const base = new URL('../docs/', import.meta.url);
const mime = {
  html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8',
  js: 'text/javascript; charset=utf-8', webmanifest: 'application/manifest+json',
  svg: 'image/svg+xml', woff2: 'font/woff2', png: 'image/png', txt: 'text/plain; charset=utf-8',
};
const files = new Set([
  'js/analog.js', 'js/art.js', 'assets/styles/analog.css',
  'assets/grain.svg', 'assets/mark.svg', 'assets/fonts/ibm-plex-mono-500.woff2',
  'assets/fonts/space-grotesk-500.woff2', 'assets/fonts/space-grotesk-700.woff2', 'assets/fonts/oswald-700.woff2',
  'index.html', 'assets/styles/app.css', 'js/app.js', 'js/trainer.js', 'js/practice.js',
  'js/music.js', 'js/fretboard.js', 'js/metronome.js', 'js/flashcards.js', 'js/rhythm.js', 'js/notation-glyphs.js', 'js/shell.js',
  'sw.js', 'manifest.webmanifest', 'assets/icons/icon-192.png', 'assets/icons/icon-512.png',
  'assets/icons/apple-touch-icon.png', 'assets/licenses/notation-ofl.txt',
  'js/volume.js', 'js/audio.js', 'js/timeline.js',
  'js/catalogue.js', 'js/punk-study.js', 'js/learning.js', 'js/player.js', 'js/theory.js', 'js/rhythm-study.js',
  'js/ear-model.js', 'js/ear.js',
  'js/project.js', 'js/midi.js', 'js/download.js',
  'js/tool-model.js', 'js/tools.js', 'js/finder.js', 'js/tuner.js',
  'js/backup.js', 'js/orientation.js', 'js/preferences.js', 'js/pwa.js',
]);
const port = Number(process.env.ANGLE_MORT_PORT ?? 4173);
const mount = process.env.ANGLE_MORT_MOUNT ?? '/';
if (!/^\/(?:[\w-]+\/)*$/.test(mount)) throw new Error('Le chemin local doit commencer et finir par /.');

createServer(async (request, response) => {
  const pathname = new URL(request.url, 'http://localhost').pathname;
  const file = pathname.startsWith(mount) ? pathname.slice(mount.length) || 'index.html' : null;
  if (!files.has(file)) {
    response.writeHead(404).end('Introuvable');
    return;
  }
  if (!['GET', 'HEAD'].includes(request.method)) {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  try {
    const body = await readFile(new URL(file, base));
    response.writeHead(200, {
      'Content-Type': mime[file.split('.').at(-1)],
      'Content-Length': body.length,
      'Cache-Control': 'no-cache',
    });
    response.end(request.method === 'HEAD' ? undefined : body);
  } catch (error) {
    console.error(error.message);
    response.writeHead(500).end('Erreur de lecture');
  }
}).listen(port, '127.0.0.1', () => {
  console.log('Bass Trainer — http://127.0.0.1:' + port + mount);
});
