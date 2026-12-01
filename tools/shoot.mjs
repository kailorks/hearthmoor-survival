// Takes the game's screenshots: serves game/, opens each ?shot= scene in headless Chrome at 1280x720 and saves
// the frame as a JPEG under screenshots/ (kept under the gate's 256 KiB cap by lowering quality if needed).
// Usage: node tools/shoot.mjs [chrome path]
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, mkdirSync, existsSync, rmSync } from 'node:fs';
import { join, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const gameDir = join(root, 'game');
const outDir = join(root, 'screenshots');
const shots = JSON.parse(readFileSync(join(root, 'shots.json'), 'utf8'));
const chrome = process.argv[2] ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png' };

const server = createServer((req, res) => {
  const path = new URL(req.url, 'http://x').pathname;
  const file = join(gameDir, path === '/' ? 'index.html' : path);
  if (!file.startsWith(gameDir) || !existsSync(file)) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file));
}).listen(0);
const port = server.address().port;

const profile = join(root, '.shots-profile');
const browser = spawn(chrome, ['--headless=new', '--remote-debugging-port=9333', `--user-data-dir=${profile}`, '--window-size=1280,720', '--hide-scrollbars', '--force-device-scale-factor=1', 'about:blank'], { stdio: 'ignore' });

async function devtoolsSocket() {
  for (let i = 0; i < 50; i += 1) {
    try {
      const list = await (await fetch('http://127.0.0.1:9333/json')).json();
      const page = list.find((t) => t.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error('Chrome did not start');
}

const ws = new WebSocket(await devtoolsSocket());
await new Promise((r) => ws.addEventListener('open', r));
let nextId = 1;
const pending = new Map();
ws.addEventListener('message', (e) => {
  const msg = JSON.parse(e.data);
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
});
const send = (method, params = {}) => new Promise((r) => { const id = nextId++; pending.set(id, r); ws.send(JSON.stringify({ id, method, params })); });

await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
mkdirSync(outDir, { recursive: true });
for (const shot of shots) {
  await send('Page.navigate', { url: `http://127.0.0.1:${port}/${shot.query}` });
  let ready = false;
  for (let i = 0; i < 150 && !ready; i += 1) {
    const r = await send('Runtime.evaluate', { expression: "location.search === '" + shot.query + "' && document.body && document.body.dataset.ready === '1'", returnByValue: true });
    ready = r.result?.result?.value === true;
    if (!ready) await new Promise((res) => setTimeout(res, 100));
  }
  if (!ready) throw new Error(`${shot.name}: the scene never signalled ready`);
  await new Promise((res) => setTimeout(res, 300));
  let quality = 92;
  let bytes;
  do {
    const r = await send('Page.captureScreenshot', { format: 'jpeg', quality, clip: { x: 0, y: 0, width: 1280, height: 720, scale: 1 } });
    bytes = Buffer.from(r.result.data, 'base64');
    quality -= 4;
  } while (bytes.length > 250 * 1024 && quality > 40);
  writeFileSync(join(outDir, shot.name), bytes);
  console.log(`${shot.name}: ${bytes.length} bytes at quality ${quality + 4}`);
}
ws.close();
browser.kill();
server.close();
setTimeout(() => { try { rmSync(profile, { recursive: true, force: true }); } catch { /* chrome may still hold it */ } }, 500);
