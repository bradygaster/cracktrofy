import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const chrome = process.env.CHROME_BIN ||
  (process.platform === 'darwin' ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : 'chromium');
const scratch = resolve('.scratch');
mkdirSync(scratch, { recursive: true });
const profile = mkdtempSync(join(scratch, 'offline-browser-'));
const child = spawn(chrome, ['--headless', '--no-first-run', '--no-default-browser-check',
  '--disable-background-networking', '--disable-component-update', '--disable-sync',
  '--disable-extensions', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'],
{ stdio: ['ignore', 'ignore', 'pipe'] });
let socket;
const pending = new Map();
try {
  const endpoint = await new Promise((accept, reject) => {
    const timer = setTimeout(() => reject(new Error('Chrome DevTools startup timed out.')), 15000);
    let output = '';
    child.once('error', error => { clearTimeout(timer); reject(error); });
    child.once('exit', code => { clearTimeout(timer); reject(new Error(`Chrome exited early (${code}).`)); });
    child.stderr.on('data', chunk => {
      output += chunk.toString();
      const match = output.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (match) { clearTimeout(timer); accept(match[1]); }
    });
  });
  socket = new WebSocket(endpoint);
  await new Promise((accept, reject) => { socket.onopen = accept; socket.onerror = reject; });
  let sequence = 0;
  socket.onmessage = event => {
    const response = JSON.parse(event.data);
    const request = pending.get(response.id);
    if (!request) return;
    clearTimeout(request.timer);
    pending.delete(response.id);
    if (response.error) request.reject(new Error(JSON.stringify(response.error)));
    else request.accept(response.result);
  };
  const send = (method, params = {}, sessionId) => new Promise((accept, reject) => {
    const id = ++sequence;
    const timer = setTimeout(() => { pending.delete(id); reject(new Error(`CDP timeout: ${method}`)); }, 10000);
    pending.set(id, { accept, reject, timer });
    socket.send(JSON.stringify({ id, method, params, sessionId }));
  });
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const cdp = (method, params) => send(method, params, sessionId);
  const evaluate = async expression => {
    const result = await cdp('Runtime.evaluate', { expression, returnByValue: true });
    if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
    return result.result.value;
  };
  const waitFor = async expression => {
    for (let attempt = 0; attempt < 50; attempt++) {
      if (await evaluate(expression)) return;
      await delay(100);
    }
    throw new Error(`Offline page condition failed: ${expression}`);
  };
  await cdp('Page.enable');
  await cdp('Network.enable');
  await cdp('Network.emulateNetworkConditions', {
    offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0
  });
  const url = new URL('../demo/index.html', import.meta.url);
  url.hash = 'source-b335630551682c19';
  const navigation = await cdp('Page.navigate', { url: url.href });
  assert.equal(navigation.errorText, undefined);
  await waitFor(`document.querySelector('#slide-title')?.textContent === 'Observatory'`);
  assert.equal(await evaluate('location.protocol'), 'file:');
  assert.equal(await evaluate('navigator.onLine'), false);
  const key = async (value, code, number) => {
    await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: value, code, windowsVirtualKeyCode: number });
    await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: value, code, windowsVirtualKeyCode: number });
  };
  await key('ArrowRight', 'ArrowRight', 39);
  await waitFor(`document.querySelector('#slide-title').textContent === 'Files first. Decisions second.'`);
  await key('n', 'KeyN', 78);
  assert.equal(await evaluate(`document.querySelector('#notes-dialog').open`), true);
  await key('Escape', 'Escape', 27);
  await key('/', 'Slash', 191);
  assert.equal(await evaluate(`document.querySelector('#search-dialog').open`), true);
  await evaluate(`document.querySelector('#query').value='README.md';document.querySelector('#query').dispatchEvent(new Event('input',{bubbles:true}))`);
  assert.equal(await evaluate(`document.querySelectorAll('#results button').length`), 1);
  await evaluate(`document.querySelector('#results button').click()`);
  await waitFor(`location.hash === '#source-b335630551682c19'`);
  await cdp('Page.reload');
  await waitFor(`document.querySelector('#slide-title')?.textContent === 'Observatory'`);
  for (const [theme, family] of [['tape', 'Archivo Black'], ['copper', 'VT323']]) {
    const themed = new URL(url);
    themed.search = `?theme=${theme}`;
    themed.hash = 'opening';
    await cdp('Page.navigate', { url: themed.href });
    await waitFor(`document.documentElement.dataset.theme === '${theme}' && document.querySelector('#slide-title')?.textContent.length > 0`);
    await evaluate('document.fonts.ready.then(() => true)');
    await waitFor(`document.fonts.check('16px "${family}"')`);
  }
  console.log('Offline Chrome passed: genuine file://, network disabled, source deep link, real keyboard navigation, notes, search, hash reload, both themes with self-hosted fonts.');
} finally {
  for (const request of pending.values()) clearTimeout(request.timer);
  socket?.close();
  if (child.exitCode === null && child.pid) {
    const exited = new Promise(accept => child.once('exit', accept));
    child.kill('SIGTERM');
    await exited;
  }
  rmSync(profile, { recursive: true, force: true });
}
