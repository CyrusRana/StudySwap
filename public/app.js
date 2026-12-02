const list = document.querySelector('#session-list');
const loading = document.querySelector('#loading');
const empty = document.querySelector('#empty');
const notice = document.querySelector('#notice');
const bookingList = document.querySelector('#booking-list');
const dialog = document.querySelector('#book-dialog');
const detailsDialog = document.querySelector('#details-dialog');
const detailsContent = document.querySelector('#details-content');
const form = document.querySelector('#book-form');
const summary = document.querySelector('#session-summary');
const searchInput = document.querySelector('#session-search');
let allSessions = [];
let activeFilter = 'all';
let chosenSession = null;
let busy = false;

async function api(path, options) {
  const response = await fetch(path, { ...options, headers: { 'content-type': 'application/json', ...(options?.headers || {}) } });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
  return data;
}
function showNotice(message, isError = false) { notice.textContent = message; notice.classList.toggle('error', isError); notice.hidden = false; }
function hideNotice() { notice.hidden = true; }
function dateLabel(day, time) { return `Project day ${day} · ${time} local time`; }
function renderSessions(sessions) {
  allSessions = sessions;
  drawSessions();
}
function drawSessions() {
  const query = searchInput.value.trim().toLocaleLowerCase();
  const visibleSessions = allSessions.filter(session => {
    const matchesFilter = activeFilter === 'all' || session.remaining > 0;
    const text = `${session.id} ${session.title} ${({ S1: 'maths problem solving', S2: 'career creativity resume', S3: 'code making python' })[session.id] || ''}`.toLocaleLowerCase();
    return matchesFilter && (!query || text.includes(query));
  });
  loading.hidden = true; empty.hidden = visibleSessions.length > 0; list.replaceChildren();
  empty.textContent = allSessions.length && !visibleSessions.length ? 'No sessions match that search. Try another topic or view all sessions.' : 'No sessions yet. Please check back soon.';
  summary.textContent = `${visibleSessions.length} ${visibleSessions.length === 1 ? 'session' : 'sessions'} · ${visibleSessions.reduce((sum, item) => sum + item.remaining, 0)} ${visibleSessions.reduce((sum, item) => sum + item.remaining, 0) === 1 ? 'place' : 'places'} available`;
  visibleSessions.forEach(session => {
    const card = document.createElement('article'); card.className = 'session-card';
    card.dataset.session = session.id;
    const top = document.createElement('div'); top.className = 'card-top';
    const tag = document.createElement('span'); tag.className = 'session-tag'; tag.textContent = `SESSION ${session.id}`;
    const availability = document.createElement('span'); availability.className = 'availability'; availability.textContent = session.remaining ? `${session.remaining} ${session.remaining === 1 ? 'place' : 'places'} left` : 'Fully booked';
    top.append(tag, availability);
    const topic = document.createElement('div'); topic.className = 'topic-row';
    const icon = document.createElement('span'); icon.className = 'topic-icon'; icon.setAttribute('aria-hidden', 'true'); icon.textContent = ({ S1: '∑', S2: '✎', S3: '{ }' })[session.id] || '✳';
    const topicText = document.createElement('div'); topicText.className = 'topic-copy';
    const title = document.createElement('h3'); title.textContent = session.title;
    const category = document.createElement('span'); category.className = 'topic-category'; category.textContent = ({ S1: 'MATHS & PROBLEM SOLVING', S2: 'CAREER & CREATIVITY', S3: 'CODE & MAKING' })[session.id] || 'PEER STUDY SESSION';
    topicText.append(title, category); topic.append(icon, topicText);
    const time = document.createElement('div'); time.className = 'session-time';
    const day = document.createElement('span'); day.className = 'day-chip'; day.textContent = `DAY ${String(session.projectDay).padStart(2, '0')}`;
    const timeText = document.createElement('span'); timeText.textContent = `${session.time} local time`;
    time.append(day, timeText);
    const bottom = document.createElement('div'); bottom.className = 'card-bottom';
    const capacityWrap = document.createElement('div');
    const track = document.createElement('div'); track.className = 'capacity-track'; track.setAttribute('aria-label', `${session.booked} of ${session.capacity} places booked`);
    const fill = document.createElement('div'); fill.className = 'capacity-fill'; fill.style.width = `${Math.min(100, session.booked / session.capacity * 100)}%`; track.append(fill);
    const cap = document.createElement('div'); cap.className = 'capacity-copy'; cap.textContent = `${session.booked} / ${session.capacity} booked`; capacityWrap.append(track, cap);
    const actions = document.createElement('div'); actions.className = 'card-actions';
    const detailButton = document.createElement('button'); detailButton.className = 'button details-button'; detailButton.type = 'button'; detailButton.textContent = 'Details'; detailButton.setAttribute('aria-label', `View details for ${session.title}`); detailButton.addEventListener('click', () => openDetails(session.id));
    const button = document.createElement('button'); button.className = `button ${session.remaining ? 'button-dark' : 'button-light'}`; button.type = 'button'; button.disabled = !session.remaining; button.innerHTML = session.remaining ? 'Join <span aria-hidden="true">↗</span>' : 'Session full'; button.setAttribute('aria-label', session.remaining ? `Book ${session.title}` : `${session.title} is full`);
    button.addEventListener('click', () => openBooking(session)); actions.append(detailButton, button); bottom.append(capacityWrap, actions); card.append(top, topic, time, bottom); list.append(card);
  });
}
function openBooking(session) { chosenSession = session; document.querySelector('#dialog-session').textContent = `${session.title} · ${dateLabel(session.projectDay, session.time)}`; document.querySelector('#form-error').hidden = true; form.reset(); dialog.showModal(); document.querySelector('#alias').focus(); }
const sessionDescriptions = {
  S1: 'Work through a few algebra problems together, compare approaches, and leave with a clearer way to solve the next one.',
  S2: 'Trade friendly feedback on resumes, practice describing your strengths, and leave with one useful next edit.',
  S3: 'Pair up on a small Python exercise, talk through your thinking, and share a new idea to try.'
};
async function openDetails(sessionId) {
  detailsContent.replaceChildren(); const loadingText = document.createElement('p'); loadingText.className = 'muted'; loadingText.textContent = 'Loading session details…'; detailsContent.append(loadingText); detailsDialog.showModal();
  try {
    const { session } = await api(`/api/sessions/${encodeURIComponent(sessionId)}`);
    detailsContent.replaceChildren(); document.querySelector('#details-title').textContent = session.title;
    const summary = document.createElement('p'); summary.className = 'details-summary'; summary.textContent = sessionDescriptions[session.id] || 'A friendly peer session to learn and share ideas.';
    const meta = document.createElement('div'); meta.className = 'details-meta';
    const day = document.createElement('span'); day.textContent = `PROJECT DAY ${String(session.projectDay).padStart(2, '0')}`;
    const time = document.createElement('span'); time.textContent = `${session.time} local time`;
    meta.append(day, time);
    const capacity = document.createElement('div'); capacity.className = 'details-capacity';
    const capacityTitle = document.createElement('strong'); capacityTitle.textContent = session.remaining ? `${session.remaining} ${session.remaining === 1 ? 'place' : 'places'} available` : 'This session is full';
    const capacityText = document.createElement('span'); capacityText.textContent = `${session.booked} of ${session.capacity} places booked`;
    capacity.append(capacityTitle, capacityText);
    const bookButton = document.createElement('button'); bookButton.type = 'button'; bookButton.className = 'button button-dark details-book'; bookButton.disabled = !session.remaining; bookButton.textContent = session.remaining ? 'Save a place ↗' : 'No places available';
    bookButton.addEventListener('click', () => { detailsDialog.close(); openBooking(session); });
    detailsContent.append(summary, meta, capacity, bookButton);
  } catch (error) {
    detailsContent.replaceChildren(); const errorMessage = document.createElement('p'); errorMessage.className = 'form-error'; errorMessage.setAttribute('role', 'alert'); errorMessage.textContent = `Could not load this session. ${error.message} Close and try again.`; detailsContent.append(errorMessage);
  }
}
async function refresh() {
  loading.hidden = false;
  try { const [{ sessions }, { bookings }] = await Promise.all([api('/api/sessions'), api('/api/bookings')]); renderSessions(sessions); renderBookings(bookings, sessions); }
  catch (error) { loading.hidden = true; showNotice(`Could not load the study table. ${error.message} Refresh to try again.`, true); }
}
function renderBookings(bookings, sessions) {
  bookingList.replaceChildren();
  const activeBookings = bookings.filter(booking => booking.status === 'active').length;
  document.querySelector('#booking-count').textContent = String(activeBookings);
  document.querySelector('#booking-count').setAttribute('aria-label', `${activeBookings} active ${activeBookings === 1 ? 'booking' : 'bookings'}`);
  if (!bookings.length) { const p = document.createElement('p'); p.className = 'muted'; p.textContent = 'No places saved yet. Choose a session above to get started.'; bookingList.append(p); return; }
  bookings.slice().reverse().forEach(booking => {
    const session = sessions.find(item => item.id === booking.sessionId); if (!session) return;
    const row = document.createElement('div'); row.className = 'booking-row';
    const info = document.createElement('div'); const title = document.createElement('strong'); title.textContent = `${session.title} · ${booking.alias}`;
    const meta = document.createElement('div'); meta.className = 'booking-meta'; meta.textContent = `${dateLabel(session.projectDay, session.time)} · ${booking.id.slice(0, 8)}`; info.append(title, meta);
    const action = document.createElement('div');
    if (booking.status === 'active') { const button = document.createElement('button'); button.className = 'button cancel-button'; button.type = 'button'; button.textContent = 'Cancel place'; button.setAttribute('aria-label', `Cancel ${session.title} booking for ${booking.alias}`); button.addEventListener('click', () => cancelBooking(booking.id)); action.append(button); }
    else { const label = document.createElement('span'); label.className = 'booking-status'; label.textContent = 'Cancelled'; action.append(label); }
    row.append(info, action); bookingList.append(row);
  });
}
form.addEventListener('submit', async event => {
  event.preventDefault(); if (busy || !chosenSession) return;
  busy = true; const button = document.querySelector('#submit-booking'); button.disabled = true; button.textContent = 'Saving…';
  try { await api('/api/bookings', { method: 'POST', body: JSON.stringify({ sessionId: chosenSession.id, alias: document.querySelector('#alias').value }) }); dialog.close(); showNotice('Your place is saved. See you there!'); await refresh(); }
  catch (error) { const formError = document.querySelector('#form-error'); formError.textContent = error.message; formError.hidden = false; }
  finally { busy = false; button.disabled = false; button.innerHTML = 'Confirm booking <span aria-hidden="true">↗</span>'; }
});
document.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
detailsDialog.querySelector('.dialog-close').addEventListener('click', () => detailsDialog.close());
detailsDialog.addEventListener('click', event => { if (event.target === detailsDialog) detailsDialog.close(); });
searchInput.addEventListener('input', drawSessions);
document.querySelectorAll('.filter-tab').forEach(button => button.addEventListener('click', () => {
  activeFilter = button.dataset.filter;
  document.querySelectorAll('.filter-tab').forEach(tab => { const selected = tab === button; tab.classList.toggle('is-active', selected); tab.setAttribute('aria-pressed', String(selected)); });
  drawSessions();
}));
document.addEventListener('keydown', event => {
  if (event.key === '/' && !['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName) && !dialog.open && !detailsDialog.open) { event.preventDefault(); searchInput.focus(); }
});
async function cancelBooking(id) {
  try { await api(`/api/bookings/${encodeURIComponent(id)}/cancel`, { method: 'POST' }); showNotice('Booking cancelled. The place is open again.'); await refresh(); }
  catch (error) { showNotice(`Could not cancel this booking. ${error.message} Please try again.`, true); }
}
refresh();
