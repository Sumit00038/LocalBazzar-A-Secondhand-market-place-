// backend/routes/chat.js
const express = require('express');
const ctrl    = require('../controllers/chatController');

const router = express.Router();

// GET /api/chat/:roomId  — fetch message history
router.get('/:roomId', ctrl.conversation);

// GET /api/chat/inbox/:userId — fetch inbox threads
router.get('/inbox/:userId', ctrl.inbox);

module.exports = router;
