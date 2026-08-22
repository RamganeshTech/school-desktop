// src/main/fixAdmissionTables.ts
import Database from 'better-sqlite3'
import path from 'path'
import { app } from 'electron'

export function fixAdmissionTables(): void {
  const dbPath = path.join(app.getPath('userData'), 'dailygrades-offline.db')
  const db = new Database(dbPath)

  // Step 1: merge the WAL file into the main db
  db.pragma('wal_checkpoint(TRUNCATE)')

  // Step 2: drop only the two broken tables
  db.exec(`DROP TABLE IF EXISTS admission_forms;`)
  db.exec(`DROP TABLE IF EXISTS admission_books;`)

  console.log('✅ Admission tables fixed. All other data preserved.')
  db.close()
}