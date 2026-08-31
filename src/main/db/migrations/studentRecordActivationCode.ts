// src/main/db/migrations/014_studentRecordActivationCode.ts
import { db } from '../../config/db'

export function addStudentRecordActivationCodeColumns(): void {
  const columns = db.prepare(`PRAGMA table_info(student_records)`).all() as { name: string }[]
  const columnNames = columns.map((c) => c.name)

  if (!columnNames.includes('lastActivationCode')) {
    db.exec(`ALTER TABLE student_records ADD COLUMN lastActivationCode TEXT DEFAULT NULL`)
  }
  if (!columnNames.includes('lastActivationCodeGeneratedAt')) {
    db.exec(`ALTER TABLE student_records ADD COLUMN lastActivationCodeGeneratedAt INTEGER DEFAULT NULL`)
  }
}