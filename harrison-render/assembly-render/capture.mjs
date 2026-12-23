#!/usr/bin/env node
// Deterministic frame capture for the Harrison assembly page.
//
// Contract (animation agent): page at ../assembly/index.html, 1080x1920,
// exposes window.__ready (boolean true, or a Promise) and
// window.__setTime(t) which synchronously renders exactly one frame at
// time t (seconds) including the DOM caption. This harness drives headless
// Chrome (SwiftShader WebGL) over CDP using only Node built-ins
// (global WebSocket + fetch, Node >= 22). No puppeteer/playwright needed.
//
// Usage:
//   node capture.mjs [--start N] [--end N] [--fps 30] [--duration 67.16]
//                    [--format jpeg|png] [--quality 90] [--out DIR]
//                    [--path /assembly/index.html] [--url URL]
//                    [--force] [--standin] [--width 1080] [--height 1920]
// Frame range is [start, end). Total frames = round(duration * fps)
// (= 2015 for 67.16s @ 30fps); frame i is rendered at t = i / fps.
// Existing non-empty frame files are skipped (resume) unless --force.
// Perf switches pass through --path, e.g.
//   --path '/assembly/index.html?aa=0&shadow=512'
// (defaults in assembly/main.mjs are the production look: AA on,
// 1024 shadow map, spotlights only in beats that use them).
// Measured 2026-12-23 (quiet VM): screenshot/composite+JPEG is ~1s of
// the ~12-15s/frame; SwiftShader raster dominates. optimizeForSpeed and
// toDataURL capture gave no gain (toDataURL also loses the DOM caption
// and needs preserveDrawingBuffer), so Page.captureScreenshot stays.
// --standin: page has no __ready/__setTime (e.g. ../world/index.html?shot=dawn);
//            waits for document.title starting with "ready:" instead and
//            captures the static frame. For harness testing only.

import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { createReadStream, existsSync, mkdirSync, renameSync, statSync, writeFileSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..'); // harrison-v23/ — served over http
const CHROME = process.env.CHROME ||
  join(process.env.HOME, '.cache/puppeteer/chrome/linux-131.0.6778.204/chrome-linux64/chrome');

function parseArgs(argv) {
  const a = { fps: 30, duration: 67.16, format: 'jpeg', quality: 90, width: 1080, height: 1920,
              out: join(HERE, 'frames'), path: '/assembly/index.html', readyTimeout: 120 };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    const v = () => { if (i + 1 >= argv.length) throw new Error(`missing value for ${k}`); return argv[++i]; };
    switch (k) {
      case '--start': a.start = +v(); break;
      case '--end': a.end = +v(); break;
      case '--fps': a.fps = +v(); break;
      case '--duration': a.duration = +v(); break;
      case '--format': a.format = v(); break;
      case '--quality': a.quality = +v(); break;
      case '--out': a.out = resolve(v()); break;
      case '--path': a.path = v(); break;
      case '--url': a.url = v(); break;
      case '--width': a.width = +v(); break;
      case '--height': a.height = +v(); break;
      case '--ready-timeout': a.readyTimeout = +v(); break;
      case '--force': a.force = true; break;
      case '--timing': a.timing = true; break;
      case '--standin': a.standin = true; break;
      default: throw new Error(`unknown arg ${k}`);
    }
  }
  if (!['jpeg', 'png'].includes(a.format)) throw new Error('--format must be jpeg or png');
  a.total = Math.round(a.duration * a.fps);
  a.start = a.start ?? 0;
  a.end = a.end ?? a.total;
  if (!(a.start >= 0 && a.end > a.start && a.end <= a.total))
    throw new Error(`bad range [${a.start}, ${a.end}) of ${a.total} frames`);
  return a;
}

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2', '.ttf': 'font/ttf' };

function serveStatic() {
  return new Promise((res, rej) => {
    const srv = createServer((req, rsp) => {
      const urlPath = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      const file = resolve(join(ROOT, '.' + urlPath));
      if (!file.startsWith(ROOT + sep) && file !== ROOT) { rsp.writeHead(403).end(); return; }
      if (!existsSync(file) || !statSync(file).isFile()) { rsp.writeHead(404).end('not found: ' + urlPath); return; }
      rsp.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream',
                           'cache-control': 'no-store' });
      createReadStream(file).pipe(rsp);
    });
    srv.on('error', rej);
    srv.listen(0, '127.0.0.1', () => res(srv));
  });
}

// Minimal CDP client over the built-in WebSocket.
class CDP {
  constructor(ws) {
    this.ws = ws; this.id = 0; this.pending = new Map(); this.listeners = new Map();
    ws.addEventListener('message', (ev) => {
      const m = JSON.parse(ev.data);
      if (m.id !== undefined) {
        const p = this.pending.get(m.id);
        if (!p) return;
        this.pending.delete(m.id);
        m.error ? p.rej(new Error(`${p.method}: ${m.error.message}`)) : p.res(m.result);
      } else {
        for (const fn of this.listeners.get(m.method) || []) fn(m.params);
      }
    });
    ws.addEventListener('close', () => {
      for (const p of this.pending.values()) p.rej(new Error('CDP socket closed (chrome died?)'));
      this.pending.clear();
    });
  }
  static connect(url) {
    return new Promise((res, rej) => {
      const ws = new WebSocket(url);
      ws.addEventListener('open', () => res(new CDP(ws)), { once: true });
      ws.addEventListener('error', (e) => rej(new Error('CDP connect failed: ' + (e.message || url))), { once: true });
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((res, rej) => {
      this.pending.set(id, { res, rej, method });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  on(method, fn) {
    if (!this.listeners.has(method)) this.listeners.set(method, []);
    this.listeners.get(method).push(fn);
  }
  async evaluate(expression) {
    const r = await this.send('Runtime.evaluate',
      { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) {
      const d = r.exceptionDetails;
      throw new Error('page exception: ' + (d.exception?.description || d.text));
    }
    return r.result?.value;
  }
}

async function launchChrome() {
  const profile = join(tmpdir(), `harrison-capture-${process.pid}-${Date.now()}`);
  mkdirSync(profile, { recursive: true });
  const chrome = spawn(CHROME, [
    '--headless=new', '--no-sandbox', '--disable-gpu-sandbox',
    '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
    '--hide-scrollbars', '--force-device-scale-factor=1',
    '--window-size=1080,1920',
    '--remote-debugging-address=127.0.0.1', '--remote-debugging-port=0',
    `--user-data-dir=${profile}`,
    '--no-first-run', '--disable-dev-shm-usage', '--mute-audio',
    '--autoplay-policy=no-user-gesture-required',
    '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows',
    '--disable-renderer-backgrounding', 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
  let stderr = '';
  chrome.stderr.on('data', (d) => { stderr += d; });
  // Chrome writes the chosen debug port to <profile>/DevToolsActivePort.
  const portFile = join(profile, 'DevToolsActivePort');
  const deadline = Date.now() + 30000;
  while (!existsSync(portFile)) {
    if (chrome.exitCode !== null) throw new Error('chrome exited early:\n' + stderr.slice(-2000));
    if (Date.now() > deadline) throw new Error('chrome debug port never appeared:\n' + stderr.slice(-2000));
    await new Promise((r) => setTimeout(r, 100));
  }
  const port = readFileSync(portFile, 'utf8').split('\n')[0].trim();
  const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const page = targets.find((t) => t.type === 'page');
  if (!page) throw new Error('no page target from chrome');
  const cdp = await CDP.connect(page.webSocketDebuggerUrl);
  return { chrome, cdp, profile };
}

function imageSize(buf, format) {
  if (format === 'png') return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
  // JPEG: walk segments to SOF0/SOF2.
  let i = 2;
  while (i < buf.length - 9) {
    if (buf[i] !== 0xff) { i++; continue; }
    const marker = buf[i + 1];
    if (marker === 0xc0 || marker === 0xc2)
      return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) };
    i += 2 + buf.readUInt16BE(i + 2);
  }
  return { w: 0, h: 0 };
}

async function main() {
  const a = parseArgs(process.argv.slice(2));
  const ext = a.format === 'jpeg' ? 'jpg' : 'png';
  mkdirSync(a.out, { recursive: true });

  // Work list first: if everything exists, don't even launch chrome.
  const todo = [];
  let skipped = 0;
  for (let i = a.start; i < a.end; i++) {
    const f = join(a.out, `frame_${String(i).padStart(6, '0')}.${ext}`);
    if (!a.force && existsSync(f) && statSync(f).size > 0) skipped++;
    else todo.push(i);
  }
  console.log(`[capture ${a.start}-${a.end}) ${todo.length} to render, ${skipped} already present (resume), ` +
              `${a.format}${a.format === 'jpeg' ? ' q' + a.quality : ''} -> ${a.out}`);
  if (!todo.length) return;

  const server = a.url ? null : await serveStatic();
  const url = a.url || `http://127.0.0.1:${server.address().port}${a.path}`;
  const { chrome, cdp, profile } = await launchChrome();
  const t0 = Date.now();
  let rendered = 0;
  try {
    const seenConsole = new Set();
    cdp.on('Runtime.consoleAPICalled', (p) => {
      if (p.type !== 'error' && p.type !== 'warning') return;
      const msg = p.args.map((x) => x.value ?? x.description ?? '').join(' ');
      if (seenConsole.has(msg)) return; // three.js repeats per-material warnings
      seenConsole.add(msg);
      console.error(`[page ${p.type}]`, msg);
    });
    cdp.on('Runtime.exceptionThrown', (p) =>
      console.error('[page exception]', p.exceptionDetails?.exception?.description || p.exceptionDetails?.text));
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride',
      { width: a.width, height: a.height, deviceScaleFactor: 1, mobile: false });
    console.log(`[capture] ${url}`);
    await cdp.send('Page.navigate', { url });

    // Wait for the contract. __ready may be `true` or a Promise; the poll
    // resolves either. Stand-in pages signal via document.title instead.
    const readyExpr = a.standin
      ? `document.title.startsWith('ready:')`
      : `(async () => { await Promise.resolve(window.__ready); return window.__ready !== undefined && typeof window.__setTime === 'function'; })()`;
    const deadline = Date.now() + a.readyTimeout * 1000;
    for (;;) {
      let ready = false;
      try { ready = await cdp.evaluate(readyExpr); } catch { /* page still loading */ }
      if (ready) break;
      if (Date.now() > deadline)
        throw new Error(a.standin
          ? 'stand-in page never set title ready:* (check --path)'
          : `window.__ready/__setTime not ready after ${a.readyTimeout}s — is ../assembly/index.html built and honouring the contract?`);
      await new Promise((r) => setTimeout(r, 250));
    }
    console.log(`[capture] page ready in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
    var loopStart = Date.now();

    let sizeChecked = false;
    for (const i of todo) {
      const t = i / a.fps;
      const frameStart = Date.now();
      if (!a.standin) {
        // __setTime renders one deterministic frame; then two rAFs let the
        // DOM caption paint before the screenshot (raced so a throttled
        // rAF can never hang the render).
        const setMs = await cdp.evaluate(`(async () => {
          const s = performance.now();
          await window.__setTime(${t});
          const ms = performance.now() - s;
          await Promise.race([
            new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
            new Promise((r) => setTimeout(r, 100)),
          ]);
          return ms;
        })()`);
        if (a.timing) console.log(`[timing] frame ${i} t=${t.toFixed(3)} __setTime ${Math.round(setMs)}ms`);
      }
      const shot = await cdp.send('Page.captureScreenshot', {
        format: a.format,
        ...(a.format === 'jpeg' ? { quality: a.quality } : {}),
        fromSurface: true, captureBeyondViewport: false,
        clip: { x: 0, y: 0, width: a.width, height: a.height, scale: 1 },
      });
      const buf = Buffer.from(shot.data, 'base64');
      if (!sizeChecked) {
        const { w, h } = imageSize(buf, a.format);
        if (w !== a.width || h !== a.height)
          throw new Error(`captured frame is ${w}x${h}, expected ${a.width}x${a.height}`);
        sizeChecked = true;
      }
      const file = join(a.out, `frame_${String(i).padStart(6, '0')}.${ext}`);
      const tmp = `${file}.tmp-${process.pid}`;
      writeFileSync(tmp, buf);
      renameSync(tmp, file); // atomic: a killed run never leaves a half frame
      rendered++;
      if (rendered % 50 === 0 || rendered === todo.length) {
        const el = (Date.now() - loopStart) / 1000;
        const per = el / rendered;
        console.log(`[capture ${a.start}-${a.end}) frame ${i} (t=${t.toFixed(2)}s) ` +
                    `${rendered}/${todo.length}, ${per.toFixed(2)}s/frame avg, ` +
                    `ETA ${Math.round(per * (todo.length - rendered))}s, last ${Date.now() - frameStart}ms`);
      }
    }
  } finally {
    try { cdp.ws.close(); } catch {}
    try { chrome.kill('SIGKILL'); } catch {}
    server?.close();
    // Chrome may still be flushing its profile dir after SIGKILL; cleanup
    // failure must never fail a completed render (ENOTEMPTY on CI runners).
    await new Promise((r) => setTimeout(r, 800));
    try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch {}
  }
  const el = (Date.now() - t0) / 1000;
  const loopEl = (Date.now() - loopStart) / 1000;
  console.log(`[capture ${a.start}-${a.end}) done: ${rendered} frames in ${el.toFixed(1)}s total, ` +
              `${(loopEl / Math.max(rendered, 1)).toFixed(2)}s/frame steady-state (excl. startup)`);
}

main().catch((e) => { console.error('[capture] FAILED:', e.message); process.exit(1); });
