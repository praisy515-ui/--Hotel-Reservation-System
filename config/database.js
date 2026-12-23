const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const sqlite3 = require('sqlite3').verbose();

const defaultDbPath = path.join(__dirname, '..', 'database', 'hotel.db');
const dbPath = process.env.DB_PATH ? path.resolve(process.env.DB_PATH) : defaultDbPath;
const dbDir = path.dirname(dbPath);

// Ensure the database directory exists before opening hotel.db
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Failed to connect to SQLite database:', err.message);
  } else {
    console.log(`Connected to SQLite database at ${dbPath}`);
  }
});

// Promise wrappers for cleaner async/await usage
function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) return reject(err);
      resolve({ id: this.lastID, changes: this.changes });
    });
  });
}

function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) return reject(err);
      resolve(row);
    });
  });
}

function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) return reject(err);
      resolve(rows);
    });
  });
}

// Mutex queue so concurrent async requests on the same sqlite3 connection
// never interleave BEGIN/COMMIT/ROLLBACK statements.
let txQueue = Promise.resolve();

function withTransaction(fn) {
  const resultPromise = txQueue.then(async () => {
    await run('BEGIN IMMEDIATE TRANSACTION');
    try {
      const result = await fn();
      await run('COMMIT');
      return result;
    } catch (err) {
      try {
        await run('ROLLBACK');
      } catch (rollbackErr) {
        console.error('Rollback failed:', rollbackErr.message);
      }
      throw err;
    }
  });

  // Keep the queue alive even if a transaction rejects
  txQueue = resultPromise.catch(() => {});
  return resultPromise;
}

async function createTables() {
  // Enforce foreign key constraints in SQLite
  await run('PRAGMA foreign_keys = ON');

  await run(`
    CREATE TABLE IF NOT EXISTS hotels (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      address TEXT NOT NULL,
      city TEXT NOT NULL,
      rating REAL CHECK(rating >= 0 AND rating <= 5)
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS room_types (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type_name TEXT NOT NULL UNIQUE,
      description TEXT,
      price_per_night REAL NOT NULL CHECK(price_per_night > 0)
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS rooms (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      hotel_id INTEGER NOT NULL,
      room_type_id INTEGER NOT NULL,
      room_number TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'available'
        CHECK(status IN ('available', 'occupied', 'maintenance')),
      UNIQUE(hotel_id, room_number),
      FOREIGN KEY (hotel_id) REFERENCES hotels(id) ON DELETE CASCADE,
      FOREIGN KEY (room_type_id) REFERENCES room_types(id) ON DELETE RESTRICT
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS reservations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      guest_name TEXT NOT NULL,
      room_id INTEGER NOT NULL,
      check_in_date TEXT NOT NULL,
      check_out_date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'confirmed'
        CHECK(status IN ('confirmed', 'checked_in', 'checked_out', 'cancelled')),
      FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE RESTRICT
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS stays (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reservation_id INTEGER NOT NULL UNIQUE,
      actual_check_in TEXT,
      actual_check_out TEXT,
      status TEXT NOT NULL DEFAULT 'active'
        CHECK(status IN ('active', 'completed')),
      FOREIGN KEY (reservation_id) REFERENCES reservations(id) ON DELETE CASCADE
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS bills (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      stay_id INTEGER NOT NULL UNIQUE,
      num_nights INTEGER NOT NULL CHECK(num_nights >= 0),
      nightly_rate REAL NOT NULL CHECK(nightly_rate >= 0),
      total_amount REAL NOT NULL CHECK(total_amount >= 0),
      file_path TEXT,
      FOREIGN KEY (stay_id) REFERENCES stays(id) ON DELETE CASCADE
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'customer'
        CHECK(role IN ('owner', 'customer')),
      created_at TEXT NOT NULL
    )
  `);
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

async function seedSampleData() {
  const sampleHotels = [
    ['Grand Meridian Hotel', '12 MG Road', 'Bengaluru', 4.5],
    ['Sea Breeze Resort', '45 Marine Drive', 'Mumbai', 4.7],
    ['Royal Heritage Inn', '88 Palace Road', 'Jaipur', 4.3],
  ];

  const hotelCount = await get('SELECT COUNT(*) AS count FROM hotels');
  if (hotelCount.count === 0) {
    for (const hotel of sampleHotels) {
      await run(
        'INSERT INTO hotels (name, address, city, rating) VALUES (?, ?, ?, ?)',
        hotel
      );
    }
    console.log('Seeded 3 sample hotels.');
  }

  const sampleRoomTypes = [
    ['Standard', 'Comfortable room with essential amenities and queen bed.', 2500],
    ['Deluxe', 'Spacious room with city view, king bed, and breakfast included.', 4500],
    ['Suite', 'Luxury suite with separate living area, balcony, and premium services.', 8000],
  ];

  const roomTypeCount = await get('SELECT COUNT(*) AS count FROM room_types');
  if (roomTypeCount.count === 0) {
    for (const roomType of sampleRoomTypes) {
      await run(
        'INSERT INTO room_types (type_name, description, price_per_night) VALUES (?, ?, ?)',
        roomType
      );
    }
    console.log('Seeded 3 sample room types.');
  }

  const roomCount = await get('SELECT COUNT(*) AS count FROM rooms');
  if (roomCount.count === 0) {
    const hotels = await all('SELECT id, name FROM hotels ORDER BY id');
    const roomTypes = await all('SELECT id, type_name FROM room_types ORDER BY id');

    const hotelByName = Object.fromEntries(hotels.map((h) => [h.name, h.id]));
    const typeByName = Object.fromEntries(roomTypes.map((t) => [t.type_name, t.id]));

    const sampleRooms = [
      // Grand Meridian Hotel (4 rooms)
      [hotelByName['Grand Meridian Hotel'], typeByName['Standard'], '101', 'available'],
      [hotelByName['Grand Meridian Hotel'], typeByName['Standard'], '102', 'available'],
      [hotelByName['Grand Meridian Hotel'], typeByName['Deluxe'], '201', 'available'],
      [hotelByName['Grand Meridian Hotel'], typeByName['Suite'], '301', 'maintenance'],
      // Sea Breeze Resort (4 rooms)
      [hotelByName['Sea Breeze Resort'], typeByName['Standard'], '101', 'available'],
      [hotelByName['Sea Breeze Resort'], typeByName['Deluxe'], '201', 'available'],
      [hotelByName['Sea Breeze Resort'], typeByName['Deluxe'], '202', 'available'],
      [hotelByName['Sea Breeze Resort'], typeByName['Suite'], '301', 'available'],
      // Royal Heritage Inn (4 rooms)
      [hotelByName['Royal Heritage Inn'], typeByName['Standard'], '101', 'available'],
      [hotelByName['Royal Heritage Inn'], typeByName['Standard'], '102', 'available'],
      [hotelByName['Royal Heritage Inn'], typeByName['Deluxe'], '201', 'available'],
      [hotelByName['Royal Heritage Inn'], typeByName['Suite'], '301', 'available'],
    ];

    for (const room of sampleRooms) {
      await run(
        'INSERT INTO rooms (hotel_id, room_type_id, room_number, status) VALUES (?, ?, ?, ?)',
        room
      );
    }
    console.log(`Seeded ${sampleRooms.length} sample rooms.`);
  }
}

async function initDatabase() {
  await createTables();
  await seedSampleData();

  const userCount = await get('SELECT COUNT(*) AS count FROM users');
  if (userCount.count === 0) {
    const now = new Date().toISOString();
    await run(
      'INSERT INTO users (name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)',
      ['Hotel Owner', 'owner@grandstay.com', hashPassword('owner123'), 'owner', now]
    );
    await run(
      'INSERT INTO users (name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)',
      ['Demo Customer', 'customer@grandstay.com', hashPassword('customer123'), 'customer', now]
    );
    console.log('Seeded default owner and customer accounts.');
  }

  console.log('Database initialization complete.');
}

module.exports = {
  db,
  dbPath,
  run,
  get,
  all,
  withTransaction,
  initDatabase,
};
