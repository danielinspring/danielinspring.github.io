// Prints the built résumé sheet to dist/resume.pdf with Chrome, then takes the sheet out of the published files.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';

const root = 'dist';
const chrome = [process.env.CHROME_PATH, '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((p) => p && existsSync(p));
if (!chrome) throw new Error('경력 PDF를 만들려면 Chrome이 필요합니다. CHROME_PATH로 위치를 알려 주세요.');

const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.woff2': 'font/woff2' };
const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/\/$/, '/index.html');
  try {
    const body = await readFile(join(root, path));
    res.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream' }).end(body);
  } catch { res.writeHead(404).end(); }
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));

const profile = await mkdtemp(join(tmpdir(), 'resume-'));
const browser = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--disable-gpu', ...(process.env.CI ? ['--no-sandbox'] : []), 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const giveUp = setTimeout(() => { browser.kill('SIGKILL'); console.error('경력 PDF를 60초 안에 만들지 못했습니다.'); process.exit(1); }, 60_000);

try {
  const address = await new Promise((done, fail) => {
    let said = '';
    browser.stderr.on('data', (d) => { said += d; const m = said.match(/ws:\/\/\S+/); if (m) done(m[0]); });
    browser.on('exit', () => fail(new Error(`Chrome이 바로 종료되었습니다.\n${said}`)));
  });
  const socket = new WebSocket(address);
  await new Promise((done, fail) => { socket.onopen = done; socket.onerror = fail; });
  let id = 0;
  const waiting = new Map();
  socket.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    if (!waiting.has(m.id)) return;
    const { done, fail } = waiting.get(m.id);
    waiting.delete(m.id);
    if (m.error) fail(new Error(m.error.message));
    else done(m.result);
  };
  const send = (method, params = {}, sessionId) => new Promise((done, fail) => { waiting.set(++id, { done, fail }); socket.send(JSON.stringify({ id, method, params, sessionId })); });

  const { targetId } = await send('Target.createTarget', { url: `http://127.0.0.1:${server.address().port}/resume/` });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const ready = `new Promise((done) => { const look = async () => {
    if (document.readyState !== 'complete' || !document.querySelector('article')) return setTimeout(look, 50);
    await Promise.all(['450 12px', '850 12px'].map((f) => document.fonts.load(f + ' "Wanted Sans"', '황다니엘')));
    done([...document.fonts].some((f) => f.family.includes('Wanted Sans') && f.status === 'loaded')); }; look(); })`;
  const { result } = await send('Runtime.evaluate', { expression: ready, awaitPromise: true, returnByValue: true }, sessionId);
  if (result.value !== true) throw new Error('경력 PDF의 글꼴을 불러오지 못했습니다.');
  const { data } = await send('Page.printToPDF', { preferCSSPageSize: true, printBackground: true, generateTaggedPDF: true }, sessionId);
  const pdf = Buffer.from(data, 'base64');
  await writeFile(join(root, 'resume.pdf'), pdf);
  const pages = pdf.toString('latin1').match(/\/Type\s*\/Page\b(?!s)/g)?.length;
  console.log(`dist/resume.pdf: ${(pdf.length / 1024).toFixed(0)} KB, ${pages} pages`);
  await send('Browser.close').catch(() => {});
} finally {
  clearTimeout(giveUp);
  browser.kill();
  server.close();
  server.closeAllConnections();
}
await rm(join(root, 'resume'), { recursive: true });
await new Promise((done) => (browser.exitCode !== null || browser.signalCode ? done() : browser.once('exit', done)));
await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
