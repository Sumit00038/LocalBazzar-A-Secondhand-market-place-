// backend/models/Message.js
const { getDB } = require('../config/database');

function saveMessage({ roomId, listingId, senderId, senderName, receiverId, text }) {
  const db     = getDB();
  const result = db.prepare(`
    INSERT INTO messages (room_id, listing_id, sender_id, sender_name, receiver_id, text)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(roomId, listingId || null, senderId, senderName, receiverId || null, text);

  return db.prepare('SELECT * FROM messages WHERE id = ?').get(result.lastInsertRowid);
}

function getConversation(roomId) {
  const db = getDB();
  return db.prepare(`
    SELECT * FROM messages WHERE room_id = ? ORDER BY created_at ASC
  `).all(roomId);
}

function getInboxForUser(userId) {
  const db = getDB();
  // Latest message per room where user is involved
  return db.prepare(`
    SELECT m.*, l.title AS listing_title, l.image_url AS listing_image
    FROM messages m
    LEFT JOIN listings l ON m.listing_id = l.id
    WHERE m.id IN (
      SELECT MAX(id) FROM messages
      WHERE sender_id = ? OR receiver_id = ?
      GROUP BY room_id
    )
    ORDER BY m.created_at DESC
  `).all(userId, userId);
}

module.exports = { saveMessage, getConversation, getInboxForUser };
