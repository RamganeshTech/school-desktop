// src/main/db/migrations/users.ts
import { db } from '../../config/db'

export function createUserTable(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      _id TEXT PRIMARY KEY,
      email TEXT DEFAULT '',
      userName TEXT NOT NULL,
      password TEXT NOT NULL,
      role TEXT,
      phoneNo TEXT DEFAULT '',
      schoolCode TEXT DEFAULT NULL,
      schoolId TEXT DEFAULT NULL,
      isPlatformAdmin INTEGER DEFAULT 0,
      profileImage TEXT,           -- Serialized JSON: { type, key, url, originalName, uploadedAt }
      fcmTokens TEXT DEFAULT '[]', -- Serialized JSON array
      assignments TEXT DEFAULT '[]', -- Serialized JSON array: [{ classId, sectionId }]
      studentId TEXT DEFAULT '[]',   -- Serialized JSON array of student IDs (for parent role)
      permissions TEXT DEFAULT '{}',
      createdAt INTEGER NOT NULL,
      updatedAt INTEGER NOT NULL,
      FOREIGN KEY (schoolId) REFERENCES schools(_id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_users_schoolId ON users(schoolId);
    CREATE UNIQUE INDEX IF NOT EXISTS idx_users_userName ON users(userName);
  `)
}