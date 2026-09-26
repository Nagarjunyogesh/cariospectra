// Local, on-device data layer (SQLite). Holds users, patient profiles, scan
// history and the current session. Nothing leaves the phone.
import * as SQLite from 'expo-sqlite';
import * as Crypto from 'expo-crypto';

let _db = null;

async function getDb() {
  if (_db) return _db;
  _db = await SQLite.openDatabaseAsync('cariospectra.db');
  await _db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      salt TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS profiles (
      user_id INTEGER PRIMARY KEY NOT NULL,
      full_name TEXT,
      dob TEXT,
      sex TEXT,
      phone TEXT,
      symptoms TEXT,
      brushing TEXT,
      tobacco TEXT,
      sugar TEXT,
      last_visit TEXT,
      updated_at TEXT
    );
    CREATE TABLE IF NOT EXISTS scans (
      id INTEGER PRIMARY KEY NOT NULL,
      user_id INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      model TEXT,
      verdict TEXT,
      count INTEGER,
      detections_json TEXT,
      image_uri TEXT,
      image_width INTEGER,
      image_height INTEGER
    );
    CREATE TABLE IF NOT EXISTS session (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      user_id INTEGER
    );
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT
    );
    CREATE TABLE IF NOT EXISTS chat_messages (
      id INTEGER PRIMARY KEY NOT NULL,
      user_id INTEGER NOT NULL,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);
  // Migrate older installs that predate the image-dimension columns.
  for (const col of ['image_width INTEGER', 'image_height INTEGER']) {
    try {
      await _db.execAsync(`ALTER TABLE scans ADD COLUMN ${col}`);
    } catch (e) {
      /* column already exists */
    }
  }
  return _db;
}

// --------------------------------------------------------------------------- //
// Key/value settings (e.g. the user's chosen download folder)
// --------------------------------------------------------------------------- //
export async function getSetting(key) {
  const db = await getDb();
  const row = await db.getFirstAsync('SELECT value FROM settings WHERE key = ?', [key]);
  return row ? row.value : null;
}

export async function setSetting(key, value) {
  const db = await getDb();
  await db.runAsync(
    'INSERT INTO settings (key, value) VALUES (?, ?) ' +
      'ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    [key, value],
  );
}

// --------------------------------------------------------------------------- //
// Password hashing (simple: SHA-256 over salt+password). Not high-security, but
// avoids storing plaintext.
// --------------------------------------------------------------------------- //
async function hashPassword(password, salt) {
  return Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `${salt}:${password}`,
  );
}

// --------------------------------------------------------------------------- //
// Auth
// --------------------------------------------------------------------------- //
export async function signUp(email, password) {
  const db = await getDb();
  const normEmail = email.trim().toLowerCase();

  const existing = await db.getFirstAsync(
    'SELECT id FROM users WHERE email = ?',
    [normEmail],
  );
  if (existing) throw new Error('An account with this email already exists.');

  const salt = Crypto.randomUUID();
  const passwordHash = await hashPassword(password, salt);
  const createdAt = new Date().toISOString();

  const res = await db.runAsync(
    'INSERT INTO users (email, password_hash, salt, created_at) VALUES (?, ?, ?, ?)',
    [normEmail, passwordHash, salt, createdAt],
  );
  const userId = res.lastInsertRowId;
  // Seed an (empty) profile row so updates are simple upserts.
  await db.runAsync('INSERT INTO profiles (user_id) VALUES (?)', [userId]);
  await setSession(userId);
  return { id: userId, email: normEmail };
}

export async function signIn(email, password) {
  const db = await getDb();
  const normEmail = email.trim().toLowerCase();
  const user = await db.getFirstAsync(
    'SELECT * FROM users WHERE email = ?',
    [normEmail],
  );
  if (!user) throw new Error('No account found for this email.');
  const hash = await hashPassword(password, user.salt);
  if (hash !== user.password_hash) throw new Error('Incorrect password.');
  await setSession(user.id);
  return { id: user.id, email: user.email };
}

// --------------------------------------------------------------------------- //
// Session
// --------------------------------------------------------------------------- //
async function setSession(userId) {
  const db = await getDb();
  await db.runAsync(
    'INSERT INTO session (id, user_id) VALUES (1, ?) ' +
      'ON CONFLICT(id) DO UPDATE SET user_id = excluded.user_id',
    [userId],
  );
}

export async function clearSession() {
  const db = await getDb();
  await db.runAsync('UPDATE session SET user_id = NULL WHERE id = 1');
}

export async function getSessionUser() {
  const db = await getDb();
  const s = await db.getFirstAsync('SELECT user_id FROM session WHERE id = 1');
  if (!s || s.user_id == null) return null;
  const user = await db.getFirstAsync(
    'SELECT id, email FROM users WHERE id = ?',
    [s.user_id],
  );
  return user || null;
}

// --------------------------------------------------------------------------- //
// Profile
// --------------------------------------------------------------------------- //
export async function getProfile(userId) {
  const db = await getDb();
  return db.getFirstAsync('SELECT * FROM profiles WHERE user_id = ?', [userId]);
}

export async function saveProfile(userId, p) {
  const db = await getDb();
  await db.runAsync(
    `UPDATE profiles SET
       full_name = ?, dob = ?, sex = ?, phone = ?,
       symptoms = ?, brushing = ?, tobacco = ?, sugar = ?, last_visit = ?,
       updated_at = ?
     WHERE user_id = ?`,
    [
      p.full_name ?? null,
      p.dob ?? null,
      p.sex ?? null,
      p.phone ?? null,
      p.symptoms ?? null,
      p.brushing ?? null,
      p.tobacco ?? null,
      p.sugar ?? null,
      p.last_visit ?? null,
      new Date().toISOString(),
      userId,
    ],
  );
  return getProfile(userId);
}

// --------------------------------------------------------------------------- //
// Scans (history)
// --------------------------------------------------------------------------- //
export async function createScan(userId, scan) {
  const db = await getDb();
  const res = await db.runAsync(
    `INSERT INTO scans (user_id, created_at, model, verdict, count, detections_json,
                        image_uri, image_width, image_height)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      userId,
      new Date().toISOString(),
      scan.model ?? null,
      scan.verdict ?? null,
      scan.count ?? 0,
      JSON.stringify(scan.detections ?? []),
      scan.image_uri ?? null,
      scan.image_width ?? null,
      scan.image_height ?? null,
    ],
  );
  return res.lastInsertRowId;
}

export async function deleteScan(id) {
  const db = await getDb();
  await db.runAsync('DELETE FROM scans WHERE id = ?', [id]);
}

export async function getScans(userId) {
  const db = await getDb();
  return db.getAllAsync(
    'SELECT * FROM scans WHERE user_id = ? ORDER BY created_at DESC',
    [userId],
  );
}

// --------------------------------------------------------------------------- //
// Chat history
// --------------------------------------------------------------------------- //
export async function addChatMessage(userId, role, content) {
  const db = await getDb();
  await db.runAsync(
    'INSERT INTO chat_messages (user_id, role, content, created_at) VALUES (?, ?, ?, ?)',
    [userId, role, content, new Date().toISOString()],
  );
}

export async function getChatMessages(userId) {
  const db = await getDb();
  return db.getAllAsync(
    'SELECT role, content FROM chat_messages WHERE user_id = ? ORDER BY id ASC',
    [userId],
  );
}

export async function clearChatMessages(userId) {
  const db = await getDb();
  await db.runAsync('DELETE FROM chat_messages WHERE user_id = ?', [userId]);
}
