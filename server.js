import http from 'node:http';
import { readFileSync, writeFileSync, renameSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const storePath = process.env.STUDYSWAP_STORE || join(root, 'data', 'store.json');
const port = Number(process.env.PORT || 3000);
const seed = [
  { id: 'S1', title: 'Algebra', projectDay: 8, time: '16:00', capacity: 3 },
  { id: 'S2', title: 'Resume review', projectDay: 9, time: '17:00', capacity: 2 },
  { id: 'S3', title: 'Python', projectDay: 10, time: '16:00', capacity: 4 }
];

function load() {
  mkdirSync(dirname(storePath), { recursive: true });
  if (!existsSync(storePath)) save({ sessions: seed, bookings: [] });
  try {
    const data = JSON.parse(readFileSync(storePath, 'utf8'));
    if (!Array.isArray(data.sessions) || !Array.isArray(data.bookings)) throw Error('Invalid store structure');
    return data;
  } catch (error) { throw new Error(`Cannot read store at ${storePath}: ${error.message}`); }
}
function save(data) {
  mkdirSync(dirname(storePath), { recursive: true });
  const temp = `${storePath}.tmp`;
  writeFileSync(temp, `${JSON.stringify(data, null, 2)}\n`, { mode: 0o600 });
  renameSync(temp, storePath);
}
let state = load();
function activeCount(sessionId) { return state.bookings.filter(b => b.sessionId === sessionId && b.status === 'active').length; }
function send(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'content-length': Buffer.byteLength(payload), 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' });
  res.end(payload);
}
function sessionView(session) { return { ...session, booked: activeCount(session.id), remaining: Math.max(0, session.capacity - activeCount(session.id)) }; }
async function body(req) {
  let raw = '';
  for await (const chunk of req) { raw += chunk; if (raw.length > 8192) throw Object.assign(Error('Request body is too large'), { status: 413 }); }
  try { return JSON.parse(raw || '{}'); } catch { throw Object.assign(Error('Request body must be valid JSON'), { status: 400 }); }
}
function log(req, status, started) {
  console.log(JSON.stringify({ method: req.method, path: new URL(req.url, 'http://localhost').pathname, status, durationMs: Date.now() - started }));
}

const server = http.createServer(async (req, res) => {
  const started = Date.now(); let status = 500;
  try {
    const url = new URL(req.url, 'http://localhost');
    if (req.method === 'GET' && url.pathname === '/health') { status = 200; return send(res, status, { status: 'ok', service: 'studyswap' }); }
    if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/app.js' || url.pathname === '/styles.css')) {
      const file = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
      const types = { 'index.html': 'text/html; charset=utf-8', 'app.js': 'text/javascript; charset=utf-8', 'styles.css': 'text/css; charset=utf-8' };
      const contents = readFileSync(join(root, 'public', file));
      status = 200; res.writeHead(status, { 'content-type': types[file], 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' }); return res.end(contents);
    }
    if (req.method === 'GET' && url.pathname === '/api/sessions') { status = 200; return send(res, status, { sessions: state.sessions.map(sessionView) }); }
    let match = url.pathname.match(/^\/api\/sessions\/([^/]+)$/);
    if (req.method === 'GET' && match) {
      const item = state.sessions.find(s => s.id === decodeURIComponent(match[1]));
      if (!item) { status = 404; return send(res, status, { error: 'Session not found' }); }
      status = 200; return send(res, status, { session: sessionView(item) });
    }
    if (req.method === 'GET' && url.pathname === '/api/bookings') { status = 200; return send(res, status, { bookings: state.bookings }); }
    if (req.method === 'POST' && url.pathname === '/api/bookings') {
      const input = await body(req);
      if (typeof input.sessionId !== 'string' || !input.sessionId.trim()) { status = 400; return send(res, status, { error: 'sessionId is required' }); }
      if (typeof input.alias !== 'string' || !input.alias.trim()) { status = 400; return send(res, status, { error: 'alias must not be blank' }); }
      const alias = input.alias.trim().replace(/\s+/g, ' ');
      if (alias.length > 40 || /[<>\u0000-\u001f]/.test(alias)) { status = 400; return send(res, status, { error: 'alias must be 1–40 safe characters' }); }
      const session = state.sessions.find(s => s.id === input.sessionId.trim());
      if (!session) { status = 404; return send(res, status, { error: 'Session not found' }); }
      if (state.bookings.some(b => b.sessionId === session.id && b.alias.toLocaleLowerCase() === alias.toLocaleLowerCase() && b.status === 'active')) { status = 409; return send(res, status, { error: 'This alias already has an active booking for the session' }); }
      if (activeCount(session.id) >= session.capacity) { status = 409; return send(res, status, { error: 'Session is full' }); }
      const booking = { id: randomUUID(), sessionId: session.id, alias, status: 'active', createdAt: new Date().toISOString(), cancelledAt: null };
      state.bookings.push(booking); save(state);
      status = 201; return send(res, status, { booking, session: sessionView(session) });
    }
    match = url.pathname.match(/^\/api\/bookings\/([^/]+)\/cancel$/);
    if (req.method === 'POST' && match) {
      const id = decodeURIComponent(match[1]);
      const booking = state.bookings.find(b => b.id === id);
      if (!booking) { status = 404; return send(res, status, { error: 'Booking not found' }); }
      if (booking.status === 'active') { booking.status = 'cancelled'; booking.cancelledAt = new Date().toISOString(); save(state); }
      status = 200; return send(res, status, { booking, session: sessionView(state.sessions.find(s => s.id === booking.sessionId)) });
    }
    status = 404; return send(res, status, { error: 'Route not found' });
  } catch (error) {
    status = error.status || 500;
    if (status === 500) console.error(JSON.stringify({ event: 'request_error', message: error.message }));
    if (!res.headersSent) send(res, status, { error: status === 500 ? 'Internal server error' : error.message });
  } finally { log(req, status, started); }
});

server.listen(port, '127.0.0.1', () => console.log(`StudySwap listening at http://127.0.0.1:${port}`));
