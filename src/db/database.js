import initSqlJs from 'sql.js'

const STORAGE_KEY = 'cricket_coach_manager_db_v1'

let dbPromise

async function loadSqlModule() {
  return initSqlJs({
    locateFile: (file) => `https://sql.js.org/dist/${file}`,
  })
}

async function createNewDatabase(SQL) {
  const db = new SQL.Database()

  db.exec(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS Players (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      batting_style TEXT,
      bowling_style TEXT,
      role TEXT,
      jersey_number INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS Matches (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      opposition TEXT NOT NULL,
      format TEXT NOT NULL,
      match_date DATE NOT NULL,
      venue TEXT,
      location_type TEXT,
      result TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS Playing11 (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      match_id INTEGER NOT NULL,
      player_id INTEGER NOT NULL,
      batting_position INTEGER,
      FOREIGN KEY (match_id) REFERENCES Matches(id) ON DELETE CASCADE,
      FOREIGN KEY (player_id) REFERENCES Players(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS BattingStats (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      match_id INTEGER NOT NULL,
      player_id INTEGER NOT NULL,
      runs INTEGER DEFAULT 0,
      balls_faced INTEGER DEFAULT 0,
      fours INTEGER DEFAULT 0,
      sixes INTEGER DEFAULT 0,
      is_out INTEGER DEFAULT 1,
      batting_position INTEGER,
      FOREIGN KEY (match_id) REFERENCES Matches(id) ON DELETE CASCADE,
      FOREIGN KEY (player_id) REFERENCES Players(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS BowlingStats (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      match_id INTEGER NOT NULL,
      player_id INTEGER NOT NULL,
      overs REAL DEFAULT 0,
      wickets INTEGER DEFAULT 0,
      runs_given INTEGER DEFAULT 0,
      FOREIGN KEY (match_id) REFERENCES Matches(id) ON DELETE CASCADE,
      FOREIGN KEY (player_id) REFERENCES Players(id) ON DELETE CASCADE
    );
  `)

  return db
}

async function loadOrCreateDatabase(SQL) {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) {
      const binaryString = atob(stored)
      const bytes = new Uint8Array(binaryString.length)
      for (let i = 0; i < binaryString.length; i += 1) {
        bytes[i] = binaryString.charCodeAt(i)
      }
      return new SQL.Database(bytes)
    }
  } catch (err) {
    console.error('Failed to load DB from localStorage, creating new', err)
  }

  return createNewDatabase(SQL)
}

function persistDatabase(db) {
  const data = db.export()
  const binaryString = Array.from(data)
    .map((byte) => String.fromCharCode(byte))
    .join('')
  const base64 = btoa(binaryString)
  localStorage.setItem(STORAGE_KEY, base64)
}

export async function getDatabase() {
  if (!dbPromise) {
    dbPromise = (async () => {
      const SQL = await loadSqlModule()
      const db = await loadOrCreateDatabase(SQL)
      return db
    })()
  }
  return dbPromise
}

export async function runWrite(query, params = []) {
  const db = await getDatabase()
  db.run(query, params)
  persistDatabase(db)
}

export async function runSelect(query, params = []) {
  const db = await getDatabase()
  const stmt = db.prepare(query)
  if (params.length) stmt.bind(params)
  const rows = []
  while (stmt.step()) {
    rows.push(stmt.getAsObject())
  }
  stmt.free()
  return rows
}

export async function exportDatabaseFile() {
  const db = await getDatabase()
  const data = db.export()
  const blob = new Blob([data], { type: 'application/octet-stream' })

  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'cricket-coach-manager.db'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

