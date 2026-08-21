// src/main/db/migrations/003_sections.ts
import { db } from '../../config/db'

export function createSectionTable(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS sections (
      _id TEXT PRIMARY KEY,
      schoolId TEXT NOT NULL,
      classId TEXT NOT NULL,
      name TEXT NOT NULL,
      classTeacherId TEXT DEFAULT '[]', -- Serialized JSON array of User IDs
      roomNumber TEXT,
      capacity INTEGER DEFAULT NULL,
      createdAt INTEGER NOT NULL,
      updatedAt INTEGER NOT NULL,
      FOREIGN KEY (schoolId) REFERENCES schools(_id) ON DELETE CASCADE,
      FOREIGN KEY (classId) REFERENCES classes(_id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_sections_classId ON sections(classId);
    CREATE INDEX IF NOT EXISTS idx_sections_schoolId ON sections(schoolId);
  `)
}