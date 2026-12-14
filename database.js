const Database = require("better-sqlite3");
const fs = require("node:fs");
const path = require("node:path");
const location = path.resolve(process.env.DB_PATH || "./data/habits.db");
fs.mkdirSync(path.dirname(location), { recursive: true });
const db = new Database(location);
db.pragma("foreign_keys = ON");
db.exec(`CREATE TABLE IF NOT EXISTS habits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT "",
  cadence TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS checkins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  habit_id INTEGER NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT "",
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(habit_id, date)
);`);
module.exports = db;
