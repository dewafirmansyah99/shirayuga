# Shirayuga — Yu-Gi-Oh! Card API Backend

A RESTful backend service for searching and managing Yu-Gi-Oh! cards. It integrates with the [YGOPRODeck public API](https://ygoprodeck.com/api-guide/) to fetch card data, caches results in MongoDB, and provides endpoints for card search, favorites management, and card type listing.

---

## ✨ Features

- **Card Search (SSE Streaming)** — searches cards from YGOPRODeck with real-time progress updates via Server-Sent Events (SSE), then syncs results to MongoDB.
- **Exact Card Lookup** — finds a card by name; checks local database first, falls back to external API.
- **Favorites Management** — add, list, and remove cards from your favorites list.
- **Card Types** — returns a predefined list of Yu-Gi-Oh! card types (auto-seeded on first request).

---

## 🛠 Tech Stack

| Layer      | Technology                        |
|------------|-----------------------------------|
| Runtime    | Node.js (LTS)                     |
| Framework  | Express.js v5                     |
| Database   | MongoDB (via native `mongodb` driver) |
| Validation | Zod                               |
| Config     | dotenv                            |
| Dev Tool   | Nodemon                           |
| External   | YGOPRODeck API v7                 |

---

## 📁 Project Structure

```
shirayuga/
├── src/
│   ├── config/
│   │   └── db.js               # MongoDB connection setup
│   ├── controllers/
│   │   ├── card.controller.js  # Card search & lookup handlers
│   │   ├── favorite.controller.js  # Favorites CRUD handlers
│   │   └── type.controller.js  # Card type listing handler
│   ├── routes/
│   │   ├── card.routes.js
│   │   ├── favorite.routes.js
│   │   └── type.routes.js
│   ├── services/
│   │   └── ygoprodeck.service.js  # External API wrapper
│   └── index.js                # App entry point
├── .env.example                # Environment variable template
├── .gitignore
├── package.json
└── README.md
```

---

## ⚙️ Prerequisites

- [Node.js](https://nodejs.org/) v18 or higher
- A MongoDB instance (local or cloud — e.g. [MongoDB Atlas](https://www.mongodb.com/atlas))
- Internet access (for fetching cards from YGOPRODeck API)

---

## 🚀 Installation

### 1. Clone the repository

```bash
git clone <your-repository-url>
cd shirayuga
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the project root:

```bash
cp .env.example .env
```

Then edit `.env` and fill in your values:

```env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/<database>
```

| Variable      | Description                                              | Example                               |
|---------------|----------------------------------------------------------|---------------------------------------|
| `PORT`        | Port the server listens on                               | `5000`                                |
| `MONGODB_URI` | MongoDB connection string (Atlas or local)               | `mongodb://localhost:27017/yugioh`    |

> **Note:** Make sure your MongoDB database name is included at the end of the URI (e.g. `.../yugioh`). The app uses the database from the URI automatically.

### 4. Start the server

**Development (with auto-restart on file change):**
```bash
npx nodemon src/index.js
```

**Production:**
```bash
node src/index.js
```

You should see:
```
Server is running on port 5000
MongoDB Connected successfully
```

---

## 📡 API Reference

**Base URL:** `http://localhost:5000/api/v1`

All successful responses follow this format:
```json
{
  "success": true,
  "data": { }
}
```

All error responses follow this format:
```json
{
  "success": false,
  "message": "Error description"
}
```

---

### 🃏 Cards

#### `GET /api/v1/cards/stream`

Search cards with real-time streaming progress via **Server-Sent Events (SSE)**.

Results are fetched from the YGOPRODeck API and synced to MongoDB in the background. The connection stays open and emits events as progress is made.

**Query Parameters** (all optional — passed directly to YGOPRODeck):

| Parameter | Type   | Description                           | Example              |
|-----------|--------|---------------------------------------|----------------------|
| `name`    | string | Partial or full card name             | `Dark Magician`      |
| `type`    | string | Card type filter                      | `Effect Monster`     |
| `race`    | string | Monster race/spell/trap sub-type      | `Spellcaster`        |
| `attribute`| string | Monster attribute                    | `DARK`               |
| `level`   | number | Monster level                         | `7`                  |
| `atk`     | number | Attack value                          | `2500`               |
| `def`     | number | Defense value                         | `2100`               |

**SSE Events emitted:**

| Event      | Payload                                                  |
|------------|----------------------------------------------------------|
| `progress` | `{ message, percent, loaded?, total? }`                  |
| `complete` | `{ cards: CardObject[] }`                                |
| `error`    | `{ message }`                                            |

**Example (using `curl`):**
```bash
curl -N "http://localhost:5000/api/v1/cards/stream?type=Spell+Card"
```

**Example (using JavaScript `EventSource`):**
```js
const source = new EventSource('http://localhost:5000/api/v1/cards/stream?type=Spell+Card');

source.addEventListener('progress', (e) => {
  const data = JSON.parse(e.data);
  console.log(`${data.percent}% — ${data.message}`);
});

source.addEventListener('complete', (e) => {
  const data = JSON.parse(e.data);
  console.log('Done! Cards:', data.cards);
  source.close();
});

source.addEventListener('error', (e) => {
  console.error('Error:', JSON.parse(e.data).message);
  source.close();
});
```

---

#### `GET /api/v1/cards/exact`

Search for a card by exact name. Checks the local MongoDB database first; if not found, fetches from the YGOPRODeck API and saves the result.

**Query Parameters:**

| Parameter | Type   | Required | Description         |
|-----------|--------|----------|---------------------|
| `name`    | string | ✅ Yes   | Exact card name     |

**Example:**
```bash
curl "http://localhost:5000/api/v1/cards/exact?name=Dark+Magician"
```

**Response:**
```json
{
  "success": true,
  "source": "database",
  "data": [
    {
      "id": 46986414,
      "name": "Dark Magician",
      "type": "Normal Monster",
      "atk": 2500,
      "def": 2100,
      ...
    }
  ]
}
```

> `source` will be either `"database"` (served from MongoDB) or `"api"` (fetched fresh from YGOPRODeck).

---

### ⭐ Favorites

#### `GET /api/v1/favorites`

Get all favorited cards with full card details (via MongoDB aggregation join).

**Example:**
```bash
curl "http://localhost:5000/api/v1/favorites"
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 46986414,
      "name": "Dark Magician",
      "favoriteId": "...",
      "favoritedAt": "2026-06-29T10:00:00.000Z",
      ...
    }
  ]
}
```

---

#### `POST /api/v1/favorites`

Add a card to favorites.

> **Important:** The card must already exist in the local database (i.e., it must have been fetched via `/cards/stream` or `/cards/exact` first).

**Request Body:**
```json
{
  "cardId": 46986414
}
```

**Response (201 Created):**
```json
{
  "success": true,
  "message": "Card favorited successfully",
  "data": {
    "cardId": 46986414,
    "createdAt": "2026-06-29T10:00:00.000Z"
  }
}
```

**Possible Errors:**

| Status | Message                                                    |
|--------|------------------------------------------------------------|
| `400`  | `cardId is required`                                       |
| `400`  | `Card is already in favorites`                             |
| `404`  | `Card not found in database. Must be fetched first.`       |

---

#### `DELETE /api/v1/favorites/:id`

Remove a card from favorites by its **card ID** (numeric `id` from YGOPRODeck, not MongoDB `_id`).

**Example:**
```bash
curl -X DELETE "http://localhost:5000/api/v1/favorites/46986414"
```

**Response:**
```json
{
  "success": true,
  "message": "Removed from favorites"
}
```

---

### 🏷️ Types

#### `GET /api/v1/types`

Returns a list of all supported Yu-Gi-Oh! card types. The collection is auto-seeded on first request if empty.

**Example:**
```bash
curl "http://localhost:5000/api/v1/types"
```

**Response:**
```json
{
  "success": true,
  "data": [
    { "name": "Effect Monster", "category": "monster" },
    { "name": "Normal Monster", "category": "monster" },
    { "name": "Spell Card", "category": "spell" },
    { "name": "Trap Card", "category": "trap" },
    ...
  ]
}
```

**Available categories:** `monster`, `spell`, `trap`, `other`

---

## 🔌 MongoDB Collections

| Collection  | Description                                                  |
|-------------|--------------------------------------------------------------|
| `card`      | Cached card data from YGOPRODeck. Unique index on `id`.      |
| `favorite`  | Favorited card references. Unique index on `cardId`.         |
| `type`      | Predefined card types, seeded automatically on first access. |

---

## 📝 Notes

- The `scratch.js` file in the project root is a utility script to inspect your MongoDB collections. It is not part of the API server — run it separately with `node scratch.js` for debugging purposes.
- There is currently no authentication layer. All endpoints are publicly accessible. Add an auth middleware if deploying to a production environment.
- Card data is sourced from [YGOPRODeck](https://ygoprodeck.com/) — a community-maintained Yu-Gi-Oh! database. Rate limits and data availability depend on their API.

---

## 📄 License

ISC
