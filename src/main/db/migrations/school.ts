// src/main/db/migrations/001_schools.ts
import { db } from '../../config/db'

export function createSchoolTable(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schools (
      _id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      schoolCode TEXT UNIQUE,
      email TEXT,
      phoneNo TEXT,
      address TEXT,
      currentAcademicYear TEXT,
      logo TEXT,               -- Serialized JSON: { type, key, url, originalName, uploadedAt }
      subscription TEXT,       -- Serialized JSON: { planName, modules, validUntil }
      isActive INTEGER DEFAULT 1, -- 1 = true, 0 = false
      socialPlatform TEXT,     -- Serialized JSON: { facebook, linkedin, instagram, youtube }
      academicTermDates TEXT,  -- Serialized JSON Array: [{ academicYear, firstTerm, secondTerm, thirdTerm }]
      lastFeeStatusRecomputeAt INTEGER DEFAULT NULL,

      signingPublicKey TEXT DEFAULT NULL,
      signingPrivateKey TEXT DEFAULT NULL,
      signingKeyGeneratedAt INTEGER DEFAULT NULL,

      recoveryCodeHash TEXT DEFAULT NULL,
      recoveryCodeGeneratedAt INTEGER DEFAULT NULL,
      
      createdAt INTEGER NOT NULL,
      updatedAt INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_schools_schoolCode ON schools(schoolCode);
  `)
}


// -- === NEW SIGNING KEY COLUMNS shodu eb mentioend  before the createdAt ===
//       signingPublicKey TEXT DEFAULT NULL,
//       signingPrivateKey TEXT DEFAULT NULL,
//       signingKeyGeneratedAt INTEGER DEFAULT NULL,

// SQLite columns only hold flat values.  so for the social platform , 
// So we store nested objects as a string using JSON.stringify() when saving, 
// and read them with JSON.parse().