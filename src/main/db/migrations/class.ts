// src/main/db/migrations/002_classes.ts
import { db } from '../../config/db'

export function createClassTable(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS classes (
      _id TEXT PRIMARY KEY,
      schoolId TEXT NOT NULL,
      name TEXT NOT NULL,
      "order" INTEGER DEFAULT 0,
      hasSections INTEGER DEFAULT 1, -- 1 = true, 0 = false
      classTeacherId TEXT DEFAULT '[]', -- Serialized JSON array of User IDs
      createdAt INTEGER NOT NULL,
      updatedAt INTEGER NOT NULL,
      FOREIGN KEY (schoolId) REFERENCES schools(_id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_classes_schoolId ON classes(schoolId);
  `)
}