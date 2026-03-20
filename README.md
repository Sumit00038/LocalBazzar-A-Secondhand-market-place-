# 🛒 LocalBazaar — Second-Hand Marketplace

A full-stack hyperlocal marketplace to buy and sell used goods within your city — with **real-time chat** between buyer and seller.

---

## 📁 Project Structure

```
localbazaar/
├── backend/
│   ├── server.js                  ← Express + Socket.io entry point
│   ├── package.json
│   ├── .env
│   ├── config/
│   │   └── database.js            ← SQLite init, schema & seeding
│   ├── models/
│   │   ├── Listing.js             ← All listing DB queries
│   │   └── Message.js             ← Chat message DB queries
│   ├── controllers/
│   │   ├── listingController.js
│   │   └── chatController.js
│   ├── routes/
│   │   ├── listings.js            ← Routes + validation
│   │   └── chat.js
│   ├── middleware/
│   │   └── errorHandler.js
│   └── database/
│       └── marketplace.db         ← Auto-created on first run
│
└── frontend/
    ├── index.html
    ├── css/
    │   └── style.css
    └── js/
        ├── api.js                 ← Fetch wrapper for all API calls
        ├── app.js                 ← Main UI logic
        └── chat.js                ← Socket.io real-time chat module
```

---

## 🚀 Quick Start

### Step 1 — Install & start backend

```bash
cd backend
npm install
node server.js
```

Server starts at → **http://localhost:3000**

The SQLite database is auto-created at `backend/database/marketplace.db`  
and pre-seeded with **10 sample listings** from cities across India.

### Step 2 — Open frontend

Option A — Direct file (may have CORS issues):
```
Open frontend/index.html in your browser
```

Option B — Local server (recommended):
```bash
cd frontend
npx serve .             # needs Node.js
# OR
python3 -m http.server 5500
```

Then open → **http://localhost:5500**

---

## ✨ Features

| Feature | Details |
|---------|---------|
| 📋 Browse Listings | Cards with image, price, condition, city, seller |
| 🔍 Search & Filter | By keyword, category, condition, city, status, price range |
| 📊 Sort | Newest, oldest, price asc/desc, most viewed |
| 📈 Stats Bar | Live stats — total, available, sold, avg price, by category |
| ➕ Post a Listing | Form with full validation, optional image URL |
| 🔎 Detail View | Full listing detail modal with seller info & phone |
| ✅ Mark as Sold | Sellers can toggle available/sold status |
| 🗑️ Delete Listing | Sellers can delete their own listings |
| 💬 Real-time Chat | Socket.io — private chat room per listing per buyer |
| ✍️ Typing Indicator | Live "User is typing…" indicator |
| 📜 Chat History | Messages saved to DB, loaded on chat open |
| 👁️ View Counter | Each listing view increments a counter |
| 🟢 Online Count | Live count of connected users in header |
| 📱 Responsive | Mobile-friendly layout |

---

## 🔌 API Reference

### Listings

| Method | Endpoint                        | Description                          |
|--------|---------------------------------|--------------------------------------|
| GET    | `/api/health`                   | Health check + online user count     |
| GET    | `/api/listings`                 | List all (supports filters & sort)   |
| GET    | `/api/listings/stats`           | Aggregate stats                      |
| GET    | `/api/listings/seller/:id`      | Listings by seller                   |
| GET    | `/api/listings/:id`             | Single listing (increments views)    |
| POST   | `/api/listings`                 | Create new listing                   |
| PUT    | `/api/listings/:id`             | Update listing                       |
| DELETE | `/api/listings/:id`             | Delete listing                       |

### Query params for GET /api/listings

| Param      | Example          | Description                     |
|------------|------------------|---------------------------------|
| `search`   | `iPhone`         | Search title, description, city |
| `category` | `electronics`    | Filter by category              |
| `condition`| `like_new`       | Filter by condition             |
| `city`     | `Delhi`          | Filter by city (partial match)  |
| `status`   | `available`      | available / sold                |
| `minPrice` | `1000`           | Min price filter                |
| `maxPrice` | `50000`          | Max price filter                |
| `sort`     | `price_asc`      | newest / oldest / price_asc / price_desc / views |

### Chat (REST — history only)

| Method | Endpoint               | Description               |
|--------|------------------------|---------------------------|
| GET    | `/api/chat/:roomId`    | Fetch message history     |
| GET    | `/api/chat/inbox/:uid` | Inbox threads for a user  |

### Socket.io Events

| Event (emit)          | Payload                                      | Description           |
|-----------------------|----------------------------------------------|-----------------------|
| `user:join`           | `{ userId, username }`                       | Register user         |
| `chat:join`           | `{ roomId }`                                 | Join a chat room      |
| `chat:message`        | `{ roomId, listingId, senderId, senderName, receiverId, text }` | Send message |
| `chat:typing`         | `{ roomId, username }`                       | Start typing          |
| `chat:stop_typing`    | `{ roomId }`                                 | Stop typing           |

| Event (on)            | Payload                  | Description              |
|-----------------------|--------------------------|--------------------------|
| `chat:message`        | message object           | New message in room      |
| `chat:typing`         | `{ username }`           | Someone is typing        |
| `chat:stop_typing`    | —                        | Typing stopped           |
| `users:online`        | count (number)           | Online user count update |
| `chat:joined`         | `{ roomId }`             | Confirmed room join      |

---

## 🗄️ Database Schema

```sql
CREATE TABLE listings (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  title        TEXT    NOT NULL,
  description  TEXT    NOT NULL,
  price        REAL    NOT NULL,
  category     TEXT    NOT NULL DEFAULT 'other',
  condition    TEXT    NOT NULL DEFAULT 'good',
  city         TEXT    NOT NULL,
  seller_id    TEXT    NOT NULL,
  seller_name  TEXT    NOT NULL,
  seller_phone TEXT,
  image_url    TEXT,
  status       TEXT    NOT NULL DEFAULT 'available',
  views        INTEGER NOT NULL DEFAULT 0,
  created_at   TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at   TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE messages (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  room_id      TEXT    NOT NULL,
  listing_id   INTEGER REFERENCES listings(id) ON DELETE CASCADE,
  sender_id    TEXT    NOT NULL,
  sender_name  TEXT    NOT NULL,
  receiver_id  TEXT,
  text         TEXT    NOT NULL,
  created_at   TEXT    NOT NULL DEFAULT (datetime('now'))
);
```

---

## 🛠️ Tech Stack

| Layer      | Tech                                              |
|------------|---------------------------------------------------|
| Frontend   | HTML5, CSS3 (custom variables), Vanilla JS ES6+   |
| Backend    | Node.js + Express 4                               |
| Real-time  | Socket.io 4 (WebSocket + polling fallback)        |
| Database   | SQLite via `better-sqlite3`                       |
| Validation | `express-validator`                               |
| Security   | `helmet`, `cors`, `express-rate-limit`            |
| Fonts      | Inter + JetBrains Mono (Google Fonts)             |

---

## ⚙️ Environment Variables

Edit `backend/.env`:

```env
PORT=3000
NODE_ENV=development
DB_PATH=./database/marketplace.db
CORS_ORIGIN=*
```

---

## 💡 How Chat Works

1. Buyer clicks **"💬 Chat"** on any listing
2. A unique **room ID** is generated: `listing_{id}_{user1}_{user2}`
3. Both users join the same Socket.io room
4. Messages are broadcast via Socket.io AND saved to SQLite
5. History is loaded from DB when chat opens
6. Typing indicators use temporary socket events (not saved)

---

## 🔮 Future Improvements

- JWT authentication (replace mock session)
- Image uploads via Multer / AWS S3
- Push notifications (FCM)
- Location-based search (Haversine formula)
- Razorpay / Stripe payment integration
- PWA with offline support
- Admin dashboard
