// backend/models/Listing.js
const { getDB } = require('../config/database');

const VALID_CATEGORIES  = ['electronics', 'furniture', 'clothing', 'vehicles', 'books', 'sports', 'other'];
const VALID_CONDITIONS  = ['new', 'like_new', 'good', 'fair', 'poor'];
const VALID_STATUSES    = ['available', 'sold'];

function findAll({ search, category, condition, city, status, minPrice, maxPrice, sort } = {}) {
  const db = getDB();
  let sql    = 'SELECT * FROM listings WHERE 1=1';
  const params = [];

  if (search) {
    sql += ' AND (title LIKE ? OR description LIKE ? OR city LIKE ?)';
    const q = `%${search}%`;
    params.push(q, q, q);
  }
  if (category && VALID_CATEGORIES.includes(category)) {
    sql += ' AND category = ?';
    params.push(category);
  }
  if (condition && VALID_CONDITIONS.includes(condition)) {
    sql += ' AND condition = ?';
    params.push(condition);
  }
  if (city) {
    sql += ' AND city LIKE ?';
    params.push(`%${city}%`);
  }
  if (status && VALID_STATUSES.includes(status)) {
    sql += ' AND status = ?';
    params.push(status);
  }
  if (minPrice !== undefined && !isNaN(+minPrice)) {
    sql += ' AND price >= ?';
    params.push(+minPrice);
  }
  if (maxPrice !== undefined && !isNaN(+maxPrice)) {
    sql += ' AND price <= ?';
    params.push(+maxPrice);
  }

  // Sorting
  const sortMap = {
    'price_asc':  'price ASC',
    'price_desc': 'price DESC',
    'newest':     'created_at DESC',
    'oldest':     'created_at ASC',
    'views':      'views DESC',
  };
  sql += ` ORDER BY ${sortMap[sort] || 'created_at DESC'}`;

  return db.prepare(sql).all(...params);
}

function findById(id) {
  const db = getDB();
  return db.prepare('SELECT * FROM listings WHERE id = ?').get(id);
}

function findBySeller(sellerId) {
  const db = getDB();
  return db.prepare('SELECT * FROM listings WHERE seller_id = ? ORDER BY created_at DESC').all(sellerId);
}

function create({ title, description, price, category, condition, city, seller_id, seller_name, seller_phone, image_url }) {
  const db = getDB();
  const result = db.prepare(`
    INSERT INTO listings (title, description, price, category, condition, city, seller_id, seller_name, seller_phone, image_url)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(title, description, +price, category, condition, city, seller_id, seller_name, seller_phone || null, image_url || null);

  return findById(result.lastInsertRowid);
}

function update(id, fields) {
  const db       = getDB();
  const allowed  = ['title', 'description', 'price', 'category', 'condition', 'city', 'seller_phone', 'image_url', 'status'];
  const updates  = [];
  const values   = [];

  for (const key of allowed) {
    if (fields[key] !== undefined) {
      updates.push(`${key} = ?`);
      values.push(key === 'price' ? +fields[key] : fields[key]);
    }
  }
  if (!updates.length) return findById(id);

  updates.push("updated_at = datetime('now')");
  values.push(id);

  db.prepare(`UPDATE listings SET ${updates.join(', ')} WHERE id = ?`).run(...values);
  return findById(id);
}

function incrementViews(id) {
  const db = getDB();
  db.prepare('UPDATE listings SET views = views + 1 WHERE id = ?').run(id);
}

function remove(id) {
  const db = getDB();
  return db.prepare('DELETE FROM listings WHERE id = ?').run(id);
}

function getStats() {
  const db  = getDB();
  const row = db.prepare(`
    SELECT
      COUNT(*)                                     AS total,
      SUM(CASE WHEN status = 'available' THEN 1 ELSE 0 END) AS available,
      SUM(CASE WHEN status = 'sold'      THEN 1 ELSE 0 END) AS sold,
      SUM(CASE WHEN category = 'electronics' THEN 1 ELSE 0 END) AS electronics,
      SUM(CASE WHEN category = 'furniture'   THEN 1 ELSE 0 END) AS furniture,
      SUM(CASE WHEN category = 'vehicles'    THEN 1 ELSE 0 END) AS vehicles,
      SUM(CASE WHEN category = 'clothing'    THEN 1 ELSE 0 END) AS clothing,
      SUM(CASE WHEN category = 'books'       THEN 1 ELSE 0 END) AS books,
      SUM(CASE WHEN category = 'sports'      THEN 1 ELSE 0 END) AS sports,
      SUM(CASE WHEN category = 'other'       THEN 1 ELSE 0 END) AS other,
      ROUND(AVG(price), 2) AS avg_price,
      MAX(price) AS max_price,
      MIN(price) AS min_price
    FROM listings
  `).get();

  const cities = db.prepare(`
    SELECT city, COUNT(*) AS count FROM listings GROUP BY city ORDER BY count DESC LIMIT 5
  `).all();

  return { ...row, top_cities: cities };
}

module.exports = { findAll, findById, findBySeller, create, update, remove, incrementViews, getStats };
