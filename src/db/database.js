const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, '../../todos.db'));

db.exec(`
  CREATE TABLE IF NOT EXISTS todos (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    completed INTEGER NOT NULL DEFAULT 0,
    createdAt TEXT NOT NULL,
    dueDate TEXT,
    priority TEXT NOT NULL DEFAULT 'Medium'
  )
`);

const columns = db.prepare('PRAGMA table_info(todos)').all().map((c) => c.name);
if (!columns.includes('dueDate')) {
  db.exec('ALTER TABLE todos ADD COLUMN dueDate TEXT');
}
if (!columns.includes('priority')) {
  db.exec("ALTER TABLE todos ADD COLUMN priority TEXT NOT NULL DEFAULT 'Medium'");
}

module.exports = db;
