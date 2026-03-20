// backend/config/database.js
const Database = require('better-sqlite3');
const path     = require('path');
const fs       = require('fs');

const DB_PATH = process.env.DB_PATH || './database/marketplace.db';

const dbDir = path.dirname(path.resolve(DB_PATH));
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

let db;

function getDB() {
  if (!db) {
    db = new Database(path.resolve(DB_PATH));
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    initSchema();
  }
  return db;
}

function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS listings (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      title       TEXT    NOT NULL,
      description TEXT    NOT NULL,
      price       REAL    NOT NULL,
      category    TEXT    NOT NULL DEFAULT 'other',
      condition   TEXT    NOT NULL DEFAULT 'good',
      city        TEXT    NOT NULL,
      seller_id   TEXT    NOT NULL,
      seller_name TEXT    NOT NULL,
      seller_phone TEXT,
      image_url   TEXT,
      status      TEXT    NOT NULL DEFAULT 'available',
      views       INTEGER NOT NULL DEFAULT 0,
      created_at  TEXT    NOT NULL DEFAULT (datetime('now')),
      updated_at  TEXT    NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_listings_category ON listings(category);
    CREATE INDEX IF NOT EXISTS idx_listings_city     ON listings(city);
    CREATE INDEX IF NOT EXISTS idx_listings_status   ON listings(status);
    CREATE INDEX IF NOT EXISTS idx_listings_price    ON listings(price);
    CREATE INDEX IF NOT EXISTS idx_listings_seller   ON listings(seller_id);

    CREATE TABLE IF NOT EXISTS messages (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      room_id      TEXT    NOT NULL,
      listing_id   INTEGER REFERENCES listings(id) ON DELETE CASCADE,
      sender_id    TEXT    NOT NULL,
      sender_name  TEXT    NOT NULL,
      receiver_id  TEXT,
      text         TEXT    NOT NULL,
      created_at   TEXT    NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_messages_room ON messages(room_id);
    CREATE INDEX IF NOT EXISTS idx_messages_listing ON messages(listing_id);
  `);

  seedIfEmpty();
}

function seedIfEmpty() {
  const count = db.prepare('SELECT COUNT(*) AS c FROM listings').get().c;
  if (count > 0) return;

  const insert = db.prepare(`
    INSERT INTO listings
      (title, description, price, category, condition, city, seller_id, seller_name, seller_phone, image_url, status)
    VALUES
      (@title, @description, @price, @category, @condition, @city, @seller_id, @seller_name, @seller_phone, @image_url, @status)
  `);

  const seeds = [
    {
      title: 'iPhone 13 – 128GB Blue',
      description: 'Barely used iPhone 13, bought 6 months ago. No scratches, battery health 97%. Comes with original box, charger and case.',
      price: 42000,
      category: 'electronics',
      condition: 'like_new',
      city: 'Delhi',
      seller_id: 'u1',
      seller_name: 'Rahul Sharma',
      seller_phone: '9876543210',
      image_url: 'https://images.unsplash.com/photo-1632661674596-df8be070a5c5?w=400&q=80',
      status: 'available',
    },
    {
      title: 'Wooden Study Table',
      description: 'Solid wood study table with 2 drawers. Size: 4x2 ft. Light wear on the surface, very sturdy. Self-pickup only.',
      price: 3500,
      category: 'furniture',
      condition: 'good',
      city: 'Mumbai',
      seller_id: 'u2',
      seller_name: 'Priya Mehta',
      seller_phone: '9123456789',
      image_url: 'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?w=400&q=80',
      status: 'available',
    },
    {
      title: 'Honda Activa 6G – 2022',
      description: '2022 model, 12,000 km driven, single owner. All papers clear, insurance valid till Dec 2025. Excellent condition.',
      price: 68000,
      category: 'vehicles',
      condition: 'good',
      city: 'Pune',
      seller_id: 'u3',
      seller_name: 'Amit Patil',
      seller_phone: '9988776655',
      image_url: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&q=80',
      status: 'available',
    },
    {
      title: 'Men\'s Winter Jacket – Size L',
      description: 'Zara winter jacket, wore it only twice. Size L fits perfectly for 5\'8"–5\'11". Dark grey color, very warm.',
      price: 1200,
      category: 'clothing',
      condition: 'like_new',
      city: 'Bengaluru',
      seller_id: 'u4',
      seller_name: 'Sneha Rao',
      seller_phone: '9871234560',
      image_url: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=400&q=80',
      status: 'available',
    },
    {
      title: 'JEE Advanced PYQ Books Set (2015–2024)',
      description: 'Complete set of JEE Advanced Previous Year Questions, all subjects. Good condition, no torn pages. Only pencil markings.',
      price: 850,
      category: 'books',
      condition: 'good',
      city: 'Hyderabad',
      seller_id: 'u5',
      seller_name: 'Vikram Singh',
      seller_phone: '9765432109',
      image_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&q=80',
      status: 'available',
    },
    {
      title: 'Sony WH-1000XM4 Headphones',
      description: 'Noise-cancelling headphones with 30hr battery. Comes with original carry case and all accessories. Sold due to upgrade.',
      price: 14500,
      category: 'electronics',
      condition: 'good',
      city: 'Delhi',
      seller_id: 'u6',
      seller_name: 'Neha Gupta',
      seller_phone: '9654321098',
      image_url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&q=80',
      status: 'available',
    },
    {
      title: 'Bajaj Almond Hair Oil – 6 bottles',
      description: 'Factory sealed 6 bottles, bought in bulk. Expiry 2026. Selling because changing brand.',
      price: 350,
      category: 'other',
      condition: 'new',
      city: 'Ahmedabad',
      seller_id: 'u7',
      seller_name: 'Ritesh Shah',
      seller_phone: '9543210987',
      image_url: 'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=400&q=80',
      status: 'available',
    },
    {
      title: 'HP 15s Laptop – i5 11th Gen',
      description: '2021 model, i5-1135G7, 8GB RAM, 512GB SSD. Windows 11 activated. No issues, very fast. Charger included.',
      price: 38000,
      category: 'electronics',
      condition: 'good',
      city: 'Chennai',
      seller_id: 'u8',
      seller_name: 'Divya Krishnan',
      seller_phone: '9432109876',
      image_url: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=400&q=80',
      status: 'available',
    },
    {
      title: 'Gym Cycle (Stationary)',
      description: 'Decathlon brand, 6 months old. Used regularly for 3 months then stopped. All parts working, resistance levels good.',
      price: 5500,
      category: 'sports',
      condition: 'good',
      city: 'Kolkata',
      seller_id: 'u9',
      seller_name: 'Arjun Das',
      seller_phone: '9321098765',
      image_url: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400&q=80',
      status: 'available',
    },
    {
      title: 'IKEA KALLAX Shelf Unit',
      description: '4x4 cube shelf from IKEA. Disassembled for easy transport. All hardware included. White color, minor scratches.',
      price: 4200,
      category: 'furniture',
      condition: 'fair',
      city: 'Mumbai',
      seller_id: 'u2',
      seller_name: 'Priya Mehta',
      seller_phone: '9123456789',
      image_url: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=400&q=80',
      status: 'sold',
    },
  ];

  const insertMany = db.transaction((rows) => { for (const r of rows) insert.run(r); });
  insertMany(seeds);
  console.log('✅ Database seeded with sample listings');
}

module.exports = { getDB };
