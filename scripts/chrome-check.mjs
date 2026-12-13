import { spawn } from 'node:child_process';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

export async function withChrome(run) {
  const profile = await mkdtemp(join(tmpdir(), 'bass-studio-check-'));
  const executable = process.env.BASS_CHROME ?? (process.platform === 'win32'
    ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : 'chromium');
  const chrome = spawn(executable, [
    '--headless', '--disable-gpu', '--no-first-run', '--remote-debugging-port=0',
    '--user-data-dir=' + profile,
  ], { windowsHide: true });
  let socket;
  let send;
  try {
    const endpoint = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Chrome a tardé à démarrer.')), 10000);
      const finish = (callback, value) => { clearTimeout(timer); callback(value); };
      let output = '';
      chrome.stderr.on('data', chunk => {
        output += chunk.toString();
        const match = output.match(/DevTools listening on (ws:\/\/\S+)/);
        if (match) finish(resolve, match[1]);
      });
      chrome.once('error', error => finish(reject, error));
    });
    socket = new WebSocket(endpoint);
    await new Promise((resolve, reject) => {
      socket.addEventListener('open', resolve, { once: true });
      socket.addEventListener('error', reject, { once: true });
    });
    const pending = new Map();
    const errors = [];
    let sequence = 0;
    socket.addEventListener('message', event => {
      const message = JSON.parse(event.data);
      if (message.method === 'Runtime.exceptionThrown') {
        const error = message.params.exceptionDetails;
        errors.push(error.exception?.description ?? error.text);
      }
      const task = pending.get(message.id);
      if (!task) return;
      pending.delete(message.id);
      if (message.error) task.reject(new Error(JSON.stringify(message.error)));
      else task.resolve(message.result);
    });
    send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
      const id = ++sequence;
      pending.set(id, { resolve, reject });
      socket.send(JSON.stringify({ id, method, params, sessionId }));
    });
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const cdp = (method, params) => send(method, params, sessionId);
    const evaluate = async expression => {
      const result = await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true, userGesture: true });
      if (result.exceptionDetails) throw new Error(result.result.description ?? result.exceptionDetails.text);
      return result.result.value;
    };
    const until = async expression => {
      for (let i = 0; i < 60; i += 1) {
        if (await evaluate(expression).catch(() => false)) return;
        await sleep(125);
      }
      throw new Error('Condition non vérifiée : ' + expression + '\n' + errors.join('\n'));
    };
    const capture = async name => {
      const { data } = await cdp('Page.captureScreenshot', { format: 'png' });
      const path = join(profile, name + '.png');
      await writeFile(path, Buffer.from(data, 'base64'));
      return path;
    };
    await cdp('Runtime.enable');
    await cdp('Page.enable');
    await cdp('Network.enable');
    await run({ cdp, evaluate, until, capture });
    if (errors.length) throw new Error(errors.join('\n'));
  } finally {
    if (send && socket?.readyState === WebSocket.OPEN) {
      await Promise.race([send('Browser.close').catch(() => {}), sleep(600)]);
      socket.close();
    }
    chrome.kill();
  }
}

export async function withLocalSite(run) {
  const port = process.env.BASS_TEST_PORT ?? '4189';
  const base = 'http://127.0.0.1:' + port + '/bass-trainer/';
  const server = spawn(process.execPath, ['scripts/serve.mjs'], {
    env: { ...process.env, ANGLE_MORT_PORT: port, ANGLE_MORT_MOUNT: '/bass-trainer/' },
    windowsHide: true,
  });
  try {
    for (let i = 0; i < 30; i += 1) {
      if (await fetch(base).then(response => response.ok, () => false)) {
        await run(base);
        return;
      }
      await sleep(125);
    }
    throw new Error('Serveur de test indisponible.');
  } finally {
    server.kill();
  }
}
