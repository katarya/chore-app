import Database from 'better-sqlite3';
import path from 'path';
import bcrypt from 'bcryptjs';

const DB_PATH = path.join(process.cwd(), 'chores.db');

let db: Database.Database;

function getDb(): Database.Database {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    initSchema();
  }
  return db;
}

function initSchema() {
  const database = db;

  database.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      display_name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user' CHECK(role IN ('admin', 'user')),
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS chores (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      assigned_user_id INTEGER REFERENCES users(id),
      start_date TEXT NOT NULL,
      end_date TEXT,
      active INTEGER NOT NULL DEFAULT 1,
      created_by INTEGER REFERENCES users(id),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS chore_completions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      chore_id INTEGER NOT NULL REFERENCES chores(id) ON DELETE CASCADE,
      due_date TEXT NOT NULL,
      completed_by_user_id INTEGER NOT NULL REFERENCES users(id),
      completed_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(chore_id, due_date)
    );
  `);

  // Seed default admin if no users exist
  const count = database.prepare('SELECT COUNT(*) as cnt FROM users').get() as { cnt: number };
  if (count.cnt === 0) {
    const hash = bcrypt.hashSync('admin123', 10);
    database.prepare(
      `INSERT INTO users (username, password_hash, display_name, role) VALUES (?, ?, ?, ?)`
    ).run('admin', hash, 'Administrator', 'admin');
  }
}

// --- User queries ---

export interface User {
  id: number;
  username: string;
  password_hash: string;
  display_name: string;
  role: 'admin' | 'user';
  active: number;
  created_at: string;
}

export function getUserByUsername(username: string): User | undefined {
  return getDb().prepare('SELECT * FROM users WHERE username = ?').get(username) as User | undefined;
}

export function getAllUsers(): Omit<User, 'password_hash'>[] {
  return getDb().prepare('SELECT id, username, display_name, role, active, created_at FROM users ORDER BY display_name').all() as Omit<User, 'password_hash'>[];
}

export function getActiveUsers(): Omit<User, 'password_hash'>[] {
  return getDb().prepare('SELECT id, username, display_name, role, active, created_at FROM users WHERE active = 1 ORDER BY display_name').all() as Omit<User, 'password_hash'>[];
}

export function createUser(username: string, passwordHash: string, displayName: string, role: 'admin' | 'user') {
  return getDb().prepare(
    `INSERT INTO users (username, password_hash, display_name, role) VALUES (?, ?, ?, ?)`
  ).run(username, passwordHash, displayName, role);
}

export function updateUser(id: number, updates: { display_name?: string; role?: 'admin' | 'user'; active?: number }) {
  const fields = Object.entries(updates).map(([k]) => `${k} = ?`).join(', ');
  const values = [...Object.values(updates), id];
  return getDb().prepare(`UPDATE users SET ${fields} WHERE id = ?`).run(...values);
}

export function deleteUser(id: number) {
  return getDb().prepare('DELETE FROM users WHERE id = ?').run(id);
}

// --- Chore queries ---

export interface Chore {
  id: number;
  title: string;
  description: string | null;
  assigned_user_id: number | null;
  start_date: string;
  end_date: string | null;
  active: number;
  created_by: number | null;
  created_at: string;
  assigned_display_name?: string;
  assigned_username?: string;
}

export interface ChoreWithCompletion extends Chore {
  completed_at: string | null;
  completed_by_user_id: number | null;
  completed_by_display_name: string | null;
}

export function getChoresForDate(dateStr: string): ChoreWithCompletion[] {
  return getDb().prepare(`
    SELECT
      c.*,
      u.display_name AS assigned_display_name,
      u.username AS assigned_username,
      cc.completed_at,
      cc.completed_by_user_id,
      cu.display_name AS completed_by_display_name
    FROM chores c
    LEFT JOIN users u ON c.assigned_user_id = u.id
    LEFT JOIN chore_completions cc ON cc.chore_id = c.id AND cc.due_date = ?
    LEFT JOIN users cu ON cc.completed_by_user_id = cu.id
    WHERE c.active = 1
      AND c.start_date <= ?
      AND (c.end_date IS NULL OR c.end_date >= ?)
    ORDER BY c.title
  `).all(dateStr, dateStr, dateStr) as ChoreWithCompletion[];
}

export function getAllChores(): Chore[] {
  return getDb().prepare(`
    SELECT c.*, u.display_name AS assigned_display_name, u.username AS assigned_username
    FROM chores c
    LEFT JOIN users u ON c.assigned_user_id = u.id
    ORDER BY c.active DESC, c.title
  `).all() as Chore[];
}

export function createChore(data: {
  title: string;
  description?: string;
  assigned_user_id?: number;
  start_date: string;
  end_date?: string;
  created_by?: number;
}) {
  return getDb().prepare(`
    INSERT INTO chores (title, description, assigned_user_id, start_date, end_date, created_by)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    data.title,
    data.description ?? null,
    data.assigned_user_id ?? null,
    data.start_date,
    data.end_date ?? null,
    data.created_by ?? null
  );
}

export function updateChore(id: number, updates: {
  title?: string;
  description?: string;
  assigned_user_id?: number | null;
  end_date?: string | null;
  active?: number;
}) {
  const fields = Object.entries(updates).map(([k]) => `${k} = ?`).join(', ');
  const values = [...Object.values(updates), id];
  return getDb().prepare(`UPDATE chores SET ${fields} WHERE id = ?`).run(...values);
}

export function deleteChore(id: number) {
  return getDb().prepare('DELETE FROM chores WHERE id = ?').run(id);
}

// --- Completion queries ---

export function getCompletion(choreId: number, dateStr: string) {
  return getDb().prepare(
    'SELECT * FROM chore_completions WHERE chore_id = ? AND due_date = ?'
  ).get(choreId, dateStr);
}

export function addCompletion(choreId: number, dateStr: string, userId: number) {
  return getDb().prepare(
    `INSERT OR IGNORE INTO chore_completions (chore_id, due_date, completed_by_user_id) VALUES (?, ?, ?)`
  ).run(choreId, dateStr, userId);
}

export function removeCompletion(choreId: number, dateStr: string) {
  return getDb().prepare(
    'DELETE FROM chore_completions WHERE chore_id = ? AND due_date = ?'
  ).run(choreId, dateStr);
}
