// backend/controllers/chatController.js
const { getConversation, getInboxForUser } = require('../models/Message');

function conversation(req, res, next) {
  try {
    const messages = getConversation(req.params.roomId);
    res.json({ success: true, count: messages.length, data: messages });
  } catch (err) { next(err); }
}

function inbox(req, res, next) {
  try {
    const threads = getInboxForUser(req.params.userId);
    res.json({ success: true, count: threads.length, data: threads });
  } catch (err) { next(err); }
}

module.exports = { conversation, inbox };
