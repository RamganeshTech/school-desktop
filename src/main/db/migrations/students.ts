// src/main/db/migrations/006_students.ts
import { db } from '../../config/db'

export function createStudentTable(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS students (
      _id TEXT PRIMARY KEY,
      schoolId TEXT NOT NULL,
      srId TEXT,
      newOld TEXT,
      studentName TEXT NOT NULL,
      studentImage TEXT,              -- Serialized JSON: { type, key, url, originalName, uploadedAt }
      currentClassId TEXT DEFAULT NULL,
      currentSectionId TEXT DEFAULT NULL,
      isActive INTEGER DEFAULT 0,
      clubs TEXT DEFAULT '[]',        -- Serialized JSON array of club IDs
      mandatory TEXT DEFAULT '{}',    -- Serialized JSON object (gender, dob, parents, aadhaar, address, etc.)
      nonMandatory TEXT DEFAULT '{}', -- Serialized JSON object (health, admission, enrollment details)
      admissionRefId TEXT DEFAULT NULL,
      documents TEXT DEFAULT '[]',    -- Serialized JSON array
      profileStatus TEXT DEFAULT 'created',
      createdAt INTEGER NOT NULL,
      updatedAt INTEGER NOT NULL,
      FOREIGN KEY (schoolId) REFERENCES schools(_id) ON DELETE CASCADE,
      FOREIGN KEY (currentClassId) REFERENCES classes(_id) ON DELETE SET NULL,
      FOREIGN KEY (currentSectionId) REFERENCES sections(_id) ON DELETE SET NULL
    );

    CREATE INDEX IF NOT EXISTS idx_students_schoolId ON students(schoolId);
    CREATE INDEX IF NOT EXISTS idx_students_srId ON students(srId);
    CREATE INDEX IF NOT EXISTS idx_students_classId ON students(currentClassId);
    CREATE UNIQUE INDEX IF NOT EXISTS idx_students_school_srId ON students(schoolId, srId);
  `)
}