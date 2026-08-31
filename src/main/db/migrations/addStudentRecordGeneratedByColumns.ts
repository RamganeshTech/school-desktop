// add to your existing migration file, or as a small addition alongside

import { db } from "../../config/db"

// addStudentRecordUnlockedModulesColumn() in initDb()
// replace addStudentRecordGeneratedByColumns with just this one column
export function addStudentRecordGeneratedByColumns(): void {
  const columns = db.prepare(`PRAGMA table_info(student_records)`).all() as { name: string }[]
  const columnNames = columns.map((c) => c.name)

  if (!columnNames.includes('lastActivationCodeGeneratedBy')) {
    // References users._id — not enforced via SQLite FK (can't ALTER TABLE
    // ADD FOREIGN KEY after the fact), but treated as one at the app layer.
    db.exec(`ALTER TABLE student_records ADD COLUMN lastActivationCodeGeneratedBy TEXT DEFAULT NULL`)
  }
}