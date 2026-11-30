#!/usr/bin/env node
/*
 * Siqaiah (سقاية) demo server — optional. Needs Node.js 18 or newer, no packages.
 *
 *   node server.js           serves http://localhost:8080 on this computer only
 *   node server.js --lan     also lets phones on the same Wi-Fi open it
 *   PORT=3000 node server.js choose another port
 *
 * Accounts, orders and tickets are saved to data/db.json, so every browser and device
 * that opens the store sees the same data. Without the server, index.html still works on
 * its own and keeps data in that one browser.
 */
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const os = require('os');
const vm = require('vm');

const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const PORT = parseInt(process.env.PORT || '8080', 10);
const LAN = process.argv.includes('--lan') || process.env.HOST === '0.0.0.0';
const HOST = LAN ? '0.0.0.0' : '127.0.0.1';
const MAX_BODY = 256 * 1024;

/* ---------- load the catalog and the shared rules ---------- */
const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'js', 'data.js'), 'utf8'), sandbox, { filename: 'data.js' });
const Core = require('./js/core.js');

const core = Core.createCore({
  data: sandbox.window.SIQ_DATA,
  sha256: (s) => crypto.createHash('sha256').update(String(s), 'utf8').digest('hex'),
  randomToken: (n) => crypto.randomBytes(n).toString('hex'),
  hashPassword: (pw, salt) => 'scrypt$' + crypto.scryptSync(String(pw), String(salt), 32, { N: 16384, r: 8, p: 1 }).toString('hex'),
  now: () => new Date()
});

/* ---------- database file ---------- */
function loadDb() {
  try {
    const db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
    if (db && db.v === Core.VERSION) return db;
    console.warn('data/db.json is from another version; starting a fresh store (old file kept as db.old.json).');
    fs.renameSync(DB_FILE, path.join(DATA_DIR, 'db.old.json'));
  } catch (e) {
    if (e.code !== 'ENOENT') console.warn('Could not read data/db.json (' + e.message + '); starting a fresh store.');
  }
  const db = core.seed();
  saveDb(db);
  return db;
}
function saveDb(db) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = DB_FILE + '.' + process.pid + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db, null, 1), { mode: 0o600 });
  fs.renameSync(tmp, DB_FILE);
}
let db = loadDb();

/* ---------- sign-in attempt limit ---------- */
const attempts = new Map(); // ip -> [timestamps]
function tooManyAttempts(ip) {
  const now = Date.now();
  const list = (attempts.get(ip) || []).filter((t) => now - t < 5 * 60 * 1000);
  attempts.set(ip, list);
  return list.length >= 10;
}
function noteAttempt(ip) { attempts.get(ip).push(Date.now()); }

/* ---------- static files ---------- */
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8', '.csv': 'text/csv; charset=utf-8', '.md': 'text/plain; charset=utf-8'
};
const PUBLIC = ['index.html', 'css/', 'js/', 'assets/', 'README.md'];

function securityHeaders(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Content-Security-Policy', "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self'; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
}

function serveStatic(req, res, urlPath) {
  let rel;
  try { rel = decodeURIComponent(urlPath).replace(/^\/+/, ''); } catch (e) { return send(res, 400, 'Bad request'); }
  if (rel === '') rel = 'index.html';
  if (rel.includes('\0') || rel.split('/').some((seg) => seg === '..' || seg.startsWith('.'))) return send(res, 404, 'Not found');
  if (!PUBLIC.some((p) => (p.endsWith('/') ? rel.startsWith(p) : rel === p))) return send(res, 404, 'Not found');
  const file = path.resolve(ROOT, rel);
  if (!file.startsWith(ROOT + path.sep)) return send(res, 404, 'Not found');
  const type = TYPES[path.extname(file).toLowerCase()];
  if (!type) return send(res, 404, 'Not found');
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) return send(res, 404, 'Not found');
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': st.size, 'Cache-Control': rel === 'index.html' ? 'no-cache' : 'public, max-age=300' });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file).pipe(res);
  });
}

function send(res, status, body, type) {
  res.writeHead(status, { 'Content-Type': type || 'text/plain; charset=utf-8' });
  res.end(body);
}
function json(res, status, obj) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}

/* ---------- API ---------- */
function handleApi(req, res, method) {
  if (req.method === 'GET' && method === 'ping') return json(res, 200, { siqaiah: true, version: Core.VERSION });
  if (req.method !== 'POST') return json(res, 405, { ok: false, error: 'method' });
  if (!/^[A-Za-z]{2,40}$/.test(method) || !core.methods.includes(method)) return json(res, 404, { ok: false, error: 'unknown_method' });
  const ctype = String(req.headers['content-type'] || '');
  if (!ctype.startsWith('application/json')) return json(res, 415, { ok: false, error: 'content_type' });

  let size = 0;
  const chunks = [];
  let aborted = false;
  req.on('data', (c) => {
    size += c.length;
    if (size > MAX_BODY) { aborted = true; json(res, 413, { ok: false, error: 'too_large' }); req.destroy(); return; }
    chunks.push(c);
  });
  req.on('end', () => {
    if (aborted) return;
    let payload;
    try { payload = chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {}; } catch (e) { return json(res, 400, { ok: false, error: 'bad_json' }); }
    const ip = req.socket.remoteAddress || '?';
    if (method === 'signIn' && tooManyAttempts(ip)) return json(res, 429, { ok: false, error: 'too_many' });
    const auth = String(req.headers.authorization || '');
    const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : null;
    let result;
    try {
      result = core.call(db, method, token, payload);
    } catch (e) {
      console.error('Error in ' + method + ':', e);
      db = loadDb(); // drop anything half-changed
      return json(res, 500, { ok: false, error: 'server' });
    }
    if (method === 'signIn' && !result.ok) noteAttempt(ip);
    if (result.changed) {
      try { saveDb(db); } catch (e) { console.error('Could not save data/db.json:', e.message); return json(res, 500, { ok: false, error: 'server' }); }
    }
    delete result.changed;
    json(res, 200, result);
  });
}

const server = http.createServer((req, res) => {
  securityHeaders(res);
  const urlPath = (req.url || '/').split('?')[0];
  if (urlPath.startsWith('/api/')) return handleApi(req, res, urlPath.slice(5));
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method not allowed');
  serveStatic(req, res, urlPath);
});

server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') console.error('Port ' + PORT + ' is busy. Try: PORT=8081 node server.js');
  else console.error(e);
  process.exit(1);
});

server.listen(PORT, HOST, () => {
  console.log('\n  Siqaiah demo store is running.');
  console.log('  On this computer:  http://localhost:' + PORT);
  if (LAN) {
    Object.values(os.networkInterfaces()).flat().filter((i) => i && i.family === 'IPv4' && !i.internal)
      .forEach((i) => console.log('  On your Wi-Fi:     http://' + i.address + ':' + PORT));
    console.log('  Anyone on this network can open the store while it runs.');
  }
  console.log('\n  Demo admin:        ' + core.demoAdmin.email + '  /  ' + core.demoAdmin.password + '   (until you change it under My account > Security)');
  console.log('  Data file:         ' + (path.relative(process.cwd(), DB_FILE) || DB_FILE));
  console.log('  Stop:              Ctrl+C\n');
});
