let thread = null;

const chat = document.querySelector('#chat');
const events = document.querySelector('#events');
const approval = document.querySelector('#approval');
const approvalText = document.querySelector('#approvalText');
const threadIdLabel = document.querySelector('#threadId');
const eventCount = document.querySelector('#eventCount');
const form = document.querySelector('#form');
const questionInput = document.querySelector('#question');
const sendBtn = document.querySelector('#send');
const yesBtn = document.querySelector('#yes');
const noBtn = document.querySelector('#no');
const newBtn = document.querySelector('#new');

function bubble(text, cls) {
  const d = document.createElement('div');
  d.className = 'bubble ' + cls;
  d.textContent = text;
  chat.append(d);
  chat.scrollTop = chat.scrollHeight;
  return d;
}

function setBusy(busy) {
  sendBtn.disabled = busy;
  questionInput.disabled = busy;
  yesBtn.disabled = busy;
  noBtn.disabled = busy;
}

async function post(url, data) {
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  const j = await r.json();
  if (!r.ok) {
    throw Error(typeof j.detail === 'string' ? j.detail : 'Request failed');
  }
  return j;
}

async function refresh() {
  if (!thread) return;
  try {
    const r = await fetch('/api/events/' + encodeURIComponent(thread));
    const rows = await r.json();
    events.replaceChildren();

    eventCount.textContent = `${rows.length} ${rows.length === 1 ? 'event' : 'events'}`;

    if (!rows.length) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.textContent = 'No events recorded yet.';
      events.append(empty);
      return;
    }

    rows.forEach((x) => {
      const d = document.createElement('div');
      d.className = 'event';

      const b = document.createElement('b');
      b.textContent = x.kind;

      const pre = document.createElement('pre');
      pre.textContent = JSON.stringify(x.detail, null, 2);

      d.append(b, pre);
      events.append(d);
    });
    events.scrollTop = events.scrollHeight;
  } catch (err) {
    console.error('Failed to load events:', err);
  }
}

function render(x) {
  thread = x.thread_id;
  threadIdLabel.textContent = thread ? `Case: ${thread.slice(0, 8)}...` : 'No active case';

  if (x.status === 'approval_required') {
    approval.classList.remove('hidden');
    approvalText.textContent =
      `Order ${x.approval.order_id} · $${x.approval.amount} · ${x.approval.reason}`;
    bubble('A human reviewer must approve this refund.', 'ai');
  } else {
    approval.classList.add('hidden');
    bubble(x.answer, 'ai');
  }
  refresh();
}

async function submitQuestion(q) {
  if (!q) return;
  questionInput.value = '';
  bubble(q, 'user');
  const thinking = bubble('Thinking...', 'ai thinking');
  setBusy(true);

  try {
    const res = await post('/api/chat', { question: q, thread_id: thread });
    thinking.remove();
    render(res);
  } catch (err) {
    thinking.remove();
    bubble('Error: ' + err.message, 'ai error');
  } finally {
    setBusy(false);
    questionInput.focus();
  }
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  submitQuestion(questionInput.value.trim());
});

document.querySelectorAll('.chip').forEach((chip) => {
  chip.addEventListener('click', () => submitQuestion(chip.dataset.q));
});

async function decide(approved) {
  const thinking = bubble(approved ? 'Approving refund...' : 'Rejecting refund...', 'ai thinking');
  setBusy(true);
  try {
    const data = await post('/api/approve', { thread_id: thread, approved });
    thinking.remove();
    render(data);
  } catch (err) {
    thinking.remove();
    bubble('Error: ' + err.message, 'ai error');
  } finally {
    setBusy(false);
  }
}

yesBtn.onclick = () => decide(true);
noBtn.onclick = () => decide(false);

newBtn.onclick = () => {
  thread = null;
  threadIdLabel.textContent = 'No active case';
  eventCount.textContent = '0 events';
  approval.classList.add('hidden');
  chat.replaceChildren();
  events.replaceChildren();

  const empty = document.createElement('div');
  empty.className = 'empty-state';
  empty.textContent = 'Agent events will appear here once you send a message.';
  events.append(empty);

  bubble('New case started. Enter an order number or pick a prompt below.', 'ai');
  questionInput.focus();
};