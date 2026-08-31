// src/main/db/migrations/013_studentRecordUnlockedModules.ts
import { db } from '../../config/db'

export function addStudentRecordUnlockedModulesColumn(): void {
  const columns = db.prepare(`PRAGMA table_info(student_records)`).all() as { name: string }[]
  const columnNames = columns.map((c) => c.name)

  if (!columnNames.includes('unlockedModules')) {
    // Persisted, not purely computed-on-read — so the profile/list screens
    // can show current unlock state without recomputing every time, and so
    // we have a stored value to diff against when a code is regenerated.
    db.exec(`ALTER TABLE student_records ADD COLUMN unlockedModules TEXT DEFAULT '[]'`)
  }
}

