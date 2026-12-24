#!/usr/bin/env node
// Deterministic frame capture for Episode-Harrison standalone player.
// Drives headless Chrome over CDP (Node built-ins only). Absolute-time
// seek per frame via the player's seek slider; format select set to
// 1080x1920; UI hidden; canvas fixed fullscreen. Frame i at t=i/30.
// Usage: node capture.mjs --start N --end N [--out frames]
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync, existsSync, statSync } from 'node:fs';
import { dirname, join, extname } from 'node:path';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const args = {};
for (let i = 2; i < process.argv.length; i += 2) args[process.argv[i].replace(/^--/, '')] = process.argv[i + 1];
const START = +(args.start ?? 0), END = +(args.end ?? 2015);
const OUT = join(HERE, args.out ?? 'frames');
mkdirSync(OUT, { recursive: true });
const CHROME = process.env.CHROME || 'google-chrome';
const port = 9300 + (process.pid % 400);
const chrome = spawn(CHROME, [
  '--headless=new', `--remote-debugging-port=${port}`, '--no-sandbox',
  '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader',
  '--enable-unsafe-swiftshader', '--window-size=1080,1920',
  `--user-data-dir=/tmp/chrome-prof-${port}`, 'about:blank'
], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let wsUrl;
for (let i = 0; i < 150; i++) {
  try {
    const j = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    if (j[0]?.webSocketDebuggerUrl) { wsUrl = j[0].webSocketDebuggerUrl; break; }
  } catch {}
  await sleep(200);
}
if (!wsUrl) { console.error('no devtools'); chrome.kill(); process.exit(1); }
const ws = new WebSocket(wsUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const pending = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
const send = (method, params = {}) => new Promise((res, rej) => {
  const i = ++id; pending.set(i, res);
  setTimeout(() => { if (pending.delete(i)) rej(new Error(method + ' timeout')); }, 180000);
  ws.send(JSON.stringify({ id: i, method, params }));
});
const ev = async (expr) => {
  const m = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (m.result?.exceptionDetails) throw new Error(JSON.stringify(m.result.exceptionDetails).slice(0, 600));
  return m.result?.result?.value;
};
await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1080, height: 1920, deviceScaleFactor: 1, mobile: false });
const srv = createServer((req, rsp) => {
  const name = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\//, '') || 'index.html';
  try { const data = readFileSync(join(HERE, name));
    rsp.writeHead(200, { 'content-type': extname(name) === '.mp3' ? 'audio/mpeg' : 'text/html', 'cache-control': 'no-store' }).end(data);
  } catch { rsp.writeHead(404).end(); }
});
await new Promise(r => srv.listen(0, '127.0.0.1', r));
await send('Page.addScriptToEvaluateOnNewDocument', { source: "window.__errs=[];addEventListener('error',e=>window.__errs.push(String(e.message||e.error)));addEventListener('unhandledrejection',e=>window.__errs.push('rej:'+String(e.reason)));" });
await send('Page.navigate', { url: `http://127.0.0.1:${srv.address().port}/index.html` });
let ready = false;
for (let i = 0; i < 300; i++) {
  const s = await ev(`JSON.stringify({st:document.getElementById('status')?.textContent||'',max:document.getElementById('seek')?.max,ro:document.getElementById('readout')?.textContent||'',errs:window.__errs||[]})`).catch(() => '');
  if (s) { const o = JSON.parse(s);
    if ((+o.max > 1) || (o.st && !/Loading/i.test(o.st))) { console.log('ready:', s); ready = true; break; }
    if (i % 50 === 49) console.log('waiting:', s);
  }
  await sleep(300);
}
if (!ready) { console.error('player never ready'); chrome.kill(); process.exit(1); }
const dims = await ev(`new Promise(res => {
  const f = document.getElementById('format');
  f.value = '1080,1920';
  f.dispatchEvent(new Event('change', { bubbles: true }));
  for (const sel of ['header','aside','.controls','#status','#review']) {
    const el = document.querySelector(sel); if (el) el.style.display = 'none';
  }
  document.body.style.margin = '0'; document.body.style.background = '#000';
  const stage = document.querySelector('.stage');
  if (stage) stage.style.cssText = 'position:fixed;inset:0;width:1080px;height:1920px;margin:0;padding:0;';
  const c = document.getElementById('view');
  c.style.cssText = 'position:fixed;left:0;top:0;width:1080px;height:1920px;display:block;';
  const t0 = Date.now();
  const chk = () => (c.width === 1080 && c.height === 1920) || Date.now() - t0 > 30000
    ? res([c.width, c.height]) : setTimeout(chk, 250);
  chk();
})`);
console.log('canvas', dims);
if (dims[0] !== 1080 || dims[1] !== 1920) console.warn('WARN canvas not 1080x1920, CSS upscale applies');
const t0 = Date.now();
for (let i = START; i < END; i++) {
  const file = join(OUT, `frame_${String(i).padStart(6, '0')}.jpg`);
  if (existsSync(file) && statSync(file).size > 0) continue;
  const t = i / 30;
  await ev(`new Promise(res => {
    const s = document.getElementById('seek');
    s.value = ${t}; s.dispatchEvent(new Event('input', { bubbles: true }));
    requestAnimationFrame(() => requestAnimationFrame(res));
  })`);
  const shot = await send('Page.captureScreenshot', {
    format: 'jpeg', quality: 92,
    clip: { x: 0, y: 0, width: 1080, height: 1920, scale: 1 },
    captureBeyondViewport: false
  });
  writeFileSync(file, Buffer.from(shot.result.data, 'base64'));
  if ((i - START) % 10 === 0) console.log(`frame ${i}/${END} ${((Date.now() - t0) / 1000).toFixed(0)}s`);
}
console.log(`done [${START},${END}) in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
ws.close(); chrome.kill();
process.exit(0);
