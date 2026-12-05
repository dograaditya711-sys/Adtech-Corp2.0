const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, 'database.sqlite'));
db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS file_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    file_name TEXT,
    tool_used TEXT,
    processed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );
`);

const queries = {
  createUser: db.prepare('INSERT INTO users (name, email, password) VALUES (?, ?, ?)'),
  findUserByEmail: db.prepare('SELECT * FROM users WHERE email = ?'),
  addHistory: db.prepare('INSERT INTO file_history (user_id, file_name, tool_used) VALUES (?, ?, ?)'),
};

module.exports = { db, queries };
