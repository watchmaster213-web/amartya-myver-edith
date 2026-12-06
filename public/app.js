const form = document.querySelector('#chat-form');
const input = document.querySelector('#message-input');
const sendButton = document.querySelector('#send-button');
const messages = document.querySelector('#messages');
const welcome = document.querySelector('#welcome');
const typing = document.querySelector('#typing-indicator');
const connectionCard = document.querySelector('.connection-card');
const connectionStatus = document.querySelector('#connection-status');
const conversation = [];
let busy = false;

function setBusy(value) {
  busy = value;
  sendButton.disabled = value || !input.value.trim();
  input.disabled = value;
  typing.hidden = !value;
  if (value) messages.scrollTop = messages.scrollHeight;
}

function addMessage(role, text) {
  const row = document.createElement('article');
  row.className = `message ${role}`;
  if (role === 'assistant') {
    const avatar = document.createElement('span');
    avatar.className = 'assistant-avatar';
    avatar.setAttribute('aria-hidden', 'true');
    const orb = document.createElement('i');
    avatar.append(orb);
    row.append(avatar);
  }
  const content = document.createElement('div');
  content.className = 'message-content';
  const label = document.createElement('p');
  label.className = 'message-label';
  label.textContent = role === 'assistant' ? 'EDITH' : 'YOU';
  const body = document.createElement('div');
  body.textContent = text;
  content.append(label, body);
  row.append(content);
  messages.append(row);
  messages.scrollTop = messages.scrollHeight;
}

async function sendMessage(text) {
  const content = text.trim();
  if (!content || busy) return;
  welcome.hidden = true;
  addMessage('user', content);
  conversation.push({ role: 'user', content });
  input.value = '';
  input.style.height = 'auto';
  setBusy(true);

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: conversation })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `Request failed (${response.status}).`);
    addMessage('assistant', data.reply);
    conversation.push({ role: 'assistant', content: data.reply });
    connectionCard.classList.add('connected');
    connectionStatus.textContent = 'AI link established';
  } catch (error) {
    addMessage('assistant', `I couldn't connect just now. ${error.message}`);
  } finally {
    setBusy(false);
    input.focus();
  }
}

form.addEventListener('submit', event => {
  event.preventDefault();
  sendMessage(input.value);
});

input.addEventListener('input', () => {
  input.style.height = 'auto';
  input.style.height = `${Math.min(input.scrollHeight, 150)}px`;
  sendButton.disabled = busy || !input.value.trim();
});

input.addEventListener('keydown', event => {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    form.requestSubmit();
  }
});

document.querySelectorAll('.suggestion').forEach(button => {
  button.addEventListener('click', () => sendMessage(button.dataset.prompt || ''));
});

document.querySelector('#new-chat').addEventListener('click', () => {
  conversation.length = 0;
  messages.replaceChildren();
  welcome.hidden = false;
  connectionCard.classList.remove('connected');
  connectionStatus.textContent = 'Awaiting connection';
  input.value = '';
  input.focus();
});

document.querySelector('#mobile-menu').addEventListener('click', () => {
  document.querySelector('#sidebar').classList.toggle('open');
});

document.addEventListener('keydown', event => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    document.querySelector('#new-chat').click();
  }
});
