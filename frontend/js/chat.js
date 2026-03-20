// frontend/js/chat.js
'use strict';

(function () {
  const SOCKET_URL = 'http://localhost:3000';
  let socket       = null;
  let currentRoom  = null;
  let currentMeta  = {};
  let typingTimer;

  // DOM refs (inside chat modal)
  const modal        = document.getElementById('chat-modal');
  const chatMessages = document.getElementById('chat-messages');
  const chatInput    = document.getElementById('chat-input');
  const chatSend     = document.getElementById('chat-send');
  const chatTitle    = document.getElementById('chat-title');
  const chatStatus   = document.getElementById('chat-status');
  const typingEl     = document.getElementById('chat-typing');
  const onlineCount  = document.getElementById('online-count');

  // ── Connect socket ──────────────────────────────────────────────────────────
  function connect() {
    if (socket && socket.connected) return;
    socket = io(SOCKET_URL, { transports: ['websocket', 'polling'] });

    socket.on('connect', () => {
      chatStatus.textContent = '🟢 Connected';
      chatStatus.className   = 'chat-status connected';
      socket.emit('user:join', { userId: SESSION.userId, username: SESSION.username });
    });

    socket.on('disconnect', () => {
      chatStatus.textContent = '🔴 Disconnected';
      chatStatus.className   = 'chat-status disconnected';
    });

    socket.on('connect_error', () => {
      chatStatus.textContent = '🟡 Connecting…';
      chatStatus.className   = 'chat-status connecting';
    });

    socket.on('users:online', (count) => {
      if (onlineCount) onlineCount.textContent = `${count} online`;
    });

    socket.on('chat:joined', ({ roomId }) => {
      console.log('Joined room', roomId);
    });

    socket.on('chat:message', (msg) => {
      appendMessage(msg);
      scrollToBottom();
    });

    socket.on('chat:typing', ({ username }) => {
      typingEl.textContent = `${username} is typing…`;
      typingEl.classList.remove('hidden');
    });

    socket.on('chat:stop_typing', () => {
      typingEl.classList.add('hidden');
    });
  }

  // ── Open chat modal ─────────────────────────────────────────────────────────
  async function open({ roomId, listingId, sellerId, sellerName }) {
    currentRoom = roomId;
    currentMeta = { listingId, sellerId, sellerName };

    chatTitle.textContent = `💬 Chat with ${sellerName}`;
    chatMessages.innerHTML = '';
    typingEl.classList.add('hidden');

    modal.classList.remove('hidden');
    modal.classList.add('open');

    connect();
    socket.emit('chat:join', { roomId });

    // Load history
    try {
      const { data } = await API.getHistory(roomId);
      data.forEach(appendMessage);
      scrollToBottom();
    } catch (_) {
      // No history yet
    }

    chatInput.focus();
  }

  // ── Append a message bubble ─────────────────────────────────────────────────
  function appendMessage(msg) {
    const isMine = msg.sender_id === SESSION.userId;
    const div    = document.createElement('div');
    div.className = `msg-bubble ${isMine ? 'mine' : 'theirs'}`;
    div.innerHTML = `
      ${!isMine ? `<div class="msg-sender">${escHtml(msg.sender_name)}</div>` : ''}
      <div class="msg-text">${escHtml(msg.text)}</div>
      <div class="msg-time">${formatMsgTime(msg.created_at)}</div>
    `;
    chatMessages.appendChild(div);
  }

  function escHtml(str) {
    return String(str)
      .replace(/&/g,'&amp;').replace(/</g,'&lt;')
      .replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  function formatMsgTime(dateStr) {
    const d = new Date(dateStr + (dateStr.includes('Z') ? '' : 'Z'));
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  function scrollToBottom() {
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  // ── Send message ────────────────────────────────────────────────────────────
  function sendMessage() {
    const text = chatInput.value.trim();
    if (!text || !socket || !currentRoom) return;

    socket.emit('chat:message', {
      roomId:      currentRoom,
      listingId:   currentMeta.listingId,
      senderId:    SESSION.userId,
      senderName:  SESSION.username,
      receiverId:  currentMeta.sellerId,
      text,
    });

    chatInput.value = '';
    socket.emit('chat:stop_typing', { roomId: currentRoom });
  }

  chatSend.addEventListener('click', sendMessage);
  chatInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  });

  // Typing indicator
  chatInput.addEventListener('input', () => {
    if (!socket || !currentRoom) return;
    socket.emit('chat:typing', { roomId: currentRoom, username: SESSION.username });
    clearTimeout(typingTimer);
    typingTimer = setTimeout(() => {
      socket.emit('chat:stop_typing', { roomId: currentRoom });
    }, 1500);
  });

  // ── Expose ──────────────────────────────────────────────────────────────────
  window.ChatModule = { open };
})();
