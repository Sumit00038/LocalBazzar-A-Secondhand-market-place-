// backend/server.js
require('dotenv').config();
const express    = require('express');
const http       = require('http');
const { Server } = require('socket.io');
const cors       = require('cors');
const helmet     = require('helmet');
const morgan     = require('morgan');
const rateLimit  = require('express-rate-limit');

const listingRoutes = require('./routes/listings');
const chatRoutes    = require('./routes/chat');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const { getDB }     = require('./config/database');
const { saveMessage, getConversation } = require('./models/Message');

const app    = express();
const server = http.createServer(app);
const PORT   = process.env.PORT || 3000;

// ── Socket.io setup ──────────────────────────────────────────────────────────
const io = new Server(server, {
  cors: {
    origin: process.env.CORS_ORIGIN || '*',
    methods: ['GET', 'POST'],
  },
});

// Track online users: socketId → { userId, username }
const onlineUsers = new Map();

io.on('connection', (socket) => {
  console.log(`🔌 Socket connected: ${socket.id}`);

  // Register user
  socket.on('user:join', ({ userId, username }) => {
    onlineUsers.set(socket.id, { userId, username });
    socket.userId = userId;
    socket.username = username;
    io.emit('users:online', onlineUsers.size);
    console.log(`👤 ${username} joined (${onlineUsers.size} online)`);
  });

  // Join a private chat room (buyer + seller on listing)
  socket.on('chat:join', ({ roomId }) => {
    socket.join(roomId);
    socket.emit('chat:joined', { roomId });
    console.log(`📩 ${socket.username || socket.id} joined room ${roomId}`);
  });

  // Send a message
  socket.on('chat:message', ({ roomId, listingId, senderId, senderName, receiverId, text }) => {
    if (!text || !text.trim()) return;

    const msg = saveMessage({ roomId, listingId, senderId, senderName, receiverId, text: text.trim() });

    // Broadcast to everyone in room
    io.to(roomId).emit('chat:message', msg);
    console.log(`💬 [${roomId}] ${senderName}: ${text.substring(0, 40)}`);
  });

  // Typing indicator
  socket.on('chat:typing', ({ roomId, username }) => {
    socket.to(roomId).emit('chat:typing', { username });
  });

  socket.on('chat:stop_typing', ({ roomId }) => {
    socket.to(roomId).emit('chat:stop_typing');
  });

  socket.on('disconnect', () => {
    onlineUsers.delete(socket.id);
    io.emit('users:online', onlineUsers.size);
    console.log(`🔌 Socket disconnected: ${socket.id}`);
  });
});

// ── Express middleware ────────────────────────────────────────────────────────
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
}));

app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true }));

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// ── Initialize DB on startup ──────────────────────────────────────────────────
getDB();

// ── Routes ────────────────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({
    success: true, status: 'OK',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    onlineUsers: onlineUsers.size,
  });
});

app.use('/api/listings', listingRoutes);
app.use('/api/chat',     chatRoutes);

app.use(notFound);
app.use(errorHandler);

// ── Start ─────────────────────────────────────────────────────────────────────
server.listen(PORT, () => {
  console.log(`\n🛒  LocalBazaar API running on http://localhost:${PORT}`);
  console.log(`    GET    /api/health`);
  console.log(`    GET    /api/listings`);
  console.log(`    GET    /api/listings/stats`);
  console.log(`    GET    /api/listings/:id`);
  console.log(`    POST   /api/listings`);
  console.log(`    PUT    /api/listings/:id`);
  console.log(`    DELETE /api/listings/:id`);
  console.log(`    GET    /api/chat/:roomId`);
  console.log(`    🔌 Socket.io ready\n`);
});

module.exports = { app, server };
