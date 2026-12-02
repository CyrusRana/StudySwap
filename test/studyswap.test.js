import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import http from 'node:http';
import { mkdtempSync, writeFileSync, rmSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

let dir, store, child, base;
async function request(path, options) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, base);
    const req = http.request(url, { method: options?.method || 'GET', headers: options?.headers || {} }, response => {
      let raw = ''; response.setEncoding('utf8'); response.on('data', chunk => raw += chunk);
      response.on('end', () => { let data; try { data = JSON.parse(raw); } catch { data = raw; } resolve({ status: response.statusCode, data }); });
    });
    req.on('error', reject); if (options?.body) req.write(options.body); req.end();
  });
}
async function waitForServer() {
  for (let i = 0; i < 60; i++) {
    try { if ((await request('/health')).status === 200) return; } catch {}
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw new Error('server did not start');
}
function startServer() {
  const port = 40000 + Math.floor(Math.random() * 20000); base = `http://127.0.0.1:${port}`;
  child = spawn(process.execPath, ['server.js'], { cwd: process.cwd(), env: { ...process.env, PORT: String(port), STUDYSWAP_STORE: store }, stdio: 'inherit' });
  return waitForServer();
}
function stopServer() { if (child && child.exitCode === null) child.kill(); }
const post = (path, body) => request(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

before(async () => {
  const testRoot = join(process.cwd(), 'work'); mkdirSync(testRoot, { recursive: true });
  dir = mkdtempSync(join(testRoot, 'studyswap-test-')); store = join(dir, 'store.json');
  const sessions = [
    { id: 'S1', title: 'Algebra', projectDay: 8, time: '16:00', capacity: 3 },
    { id: 'S2', title: 'Resume review', projectDay: 9, time: '17:00', capacity: 2 },
    { id: 'S3', title: 'Python', projectDay: 10, time: '16:00', capacity: 4 },
    { id: 'S0', title: 'Zero capacity fixture', projectDay: 11, time: '12:00', capacity: 0 },
    { id: 'Slast', title: 'Last place fixture', projectDay: 12, time: '12:00', capacity: 1 }
  ];
  writeFileSync(store, JSON.stringify({ sessions, bookings: [] })); await startServer();
});
after(() => { stopServer(); if (dir) rmSync(dir, { recursive: true, force: true }); });

test('01 health and static page are served', async () => { assert.equal((await request('/health')).data.status, 'ok'); assert.match((await request('/')).data, /StudySwap/); });
test('02 seeded sessions expose available capacity', async () => { const r = await request('/api/sessions'); assert.equal(r.status, 200); assert.equal(r.data.sessions.find(s => s.id === 'S2').remaining, 2); });
test('03 unknown session returns 404', async () => { assert.equal((await request('/api/sessions/nope')).status, 404); });
test('04 malformed JSON returns 400', async () => { const r = await request('/api/bookings', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{bad' }); assert.equal(r.status, 400); });
test('05 missing session ID returns 400', async () => { assert.equal((await post('/api/bookings', { alias: 'Blue Jay' })).status, 400); });
test('06 blank alias returns 400', async () => { assert.equal((await post('/api/bookings', { sessionId: 'S1', alias: '   ' })).status, 400); });
test('07 unsafe alias returns 400', async () => { assert.equal((await post('/api/bookings', { sessionId: 'S1', alias: '<img>' })).status, 400); });
test('08 unknown booking session returns 404', async () => { assert.equal((await post('/api/bookings', { sessionId: 'NOPE', alias: 'Blue Jay' })).status, 404); });
test('09 duplicate active alias is rejected case-insensitively', async () => { assert.equal((await post('/api/bookings', { sessionId: 'S2', alias: 'Blue Jay' })).status, 201); const r = await post('/api/bookings', { sessionId: 'S2', alias: ' blue   jay ' }); assert.equal(r.status, 409); });
test('10 zero-capacity session rejects booking server-side', async () => { const r = await post('/api/bookings', { sessionId: 'S0', alias: 'Zero Fox' }); assert.equal(r.status, 409); });
test('11 final-place simultaneous requests cannot overbook', async () => { const outcomes = await Promise.all([post('/api/bookings', { sessionId: 'Slast', alias: 'One Owl' }), post('/api/bookings', { sessionId: 'Slast', alias: 'Two Owl' })]); assert.deepEqual(outcomes.map(r => r.status).sort(), [201, 409]); });
test('12 booking persists after process restart', async () => {
  const created = await post('/api/bookings', { sessionId: 'S1', alias: 'Restart Raven' }); assert.equal(created.status, 201); const id = created.data.booking.id;
  stopServer(); await new Promise(resolve => setTimeout(resolve, 100)); await startServer();
  const found = await request('/api/bookings'); assert.ok(found.data.bookings.some(b => b.id === id));
  assert.equal((await post(`/api/bookings/${id}/cancel`, {})).status, 200);
});
test('13 cancellation is idempotent and releases one place', async () => {
  const created = await post('/api/bookings', { sessionId: 'S3', alias: 'Cancel Cat' }); const path = `/api/bookings/${created.data.booking.id}/cancel`;
  assert.equal((await post(path, {})).status, 200); const again = await post(path, {}); assert.equal(again.status, 200); assert.equal(again.data.booking.status, 'cancelled');
  const session = await request('/api/sessions/S3'); assert.equal(session.data.session.remaining, 4);
});
test('14 unknown booking cancellation returns 404', async () => { assert.equal((await post('/api/bookings/no-such-id/cancel', {})).status, 404); });
test('15 capacity proof: reject fourth S1 booking, cancel, retry successfully', async () => {
  const first = await post('/api/bookings', { sessionId: 'S1', alias: 'First Finch' });
  const second = await post('/api/bookings', { sessionId: 'S1', alias: 'Second Finch' });
  const third = await post('/api/bookings', { sessionId: 'S1', alias: 'Third Finch' });
  assert.deepEqual([first.status, second.status, third.status], [201, 201, 201]);
  const attempt = { sessionId: 'S1', alias: 'Fourth Finch' };
  const rejected = await post('/api/bookings', attempt);
  const countAfterReject = (await request('/api/sessions/S1')).data.session.booked;
  assert.equal(rejected.status, 409); assert.equal(countAfterReject, 3);
  const cancelled = await post(`/api/bookings/${first.data.booking.id}/cancel`, {});
  const accepted = await post('/api/bookings', attempt);
  const finalCount = (await request('/api/sessions/S1')).data.session.booked;
  assert.equal(cancelled.status, 200); assert.equal(accepted.status, 201); assert.equal(finalCount, 3);
  console.log('CAPACITY_PROOF', JSON.stringify({ initialBookings: [first.status, second.status, third.status], rejected: { status: rejected.status, body: rejected.data }, activeCountAfterReject: countAfterReject, cancel: { status: cancelled.status, body: { bookingStatus: cancelled.data.booking.status, remaining: cancelled.data.session.remaining } }, retry: { status: accepted.status, body: { bookingStatus: accepted.data.booking.status, remaining: accepted.data.session.remaining } }, finalActiveCount: finalCount }));
});
test('16 session details endpoint and UI action are available', async () => {
  const detail = await request('/api/sessions/S2'); assert.equal(detail.status, 200); assert.equal(detail.data.session.title, 'Resume review');
  const app = await request('/app.js'); assert.equal(app.status, 200); assert.match(app.data, /openDetails/); assert.match(app.data, /View details for/);
});
test('17 search and availability filters are present and wired', async () => {
  const page = await request('/'); const app = await request('/app.js');
  assert.match(page.data, /session-search/); assert.match(page.data, /data-filter="available"/);
  assert.match(app.data, /searchInput\.addEventListener\('input'/); assert.match(app.data, /activeFilter === 'all'/);
});
