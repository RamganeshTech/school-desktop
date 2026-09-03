// src/main/db/migrations/007_studentRecords.ts
import { db } from '../../config/db'

export function createStudentRecordTable(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS student_records (
      _id TEXT PRIMARY KEY,
      schoolId TEXT NOT NULL,
      studentId TEXT DEFAULT NULL,
      studentName TEXT,               -- Denormalized snapshot, mirrors Mongoose studentName

      academicYear TEXT NOT NULL,     -- e.g. "2025-2026" — one record per student per year

      classId TEXT DEFAULT NULL,
      sectionId TEXT DEFAULT NULL,
      className TEXT,                 -- Denormalized snapshot (e.g. "10")
      sectionName TEXT,               -- Denormalized snapshot (e.g. "A")

      newOld TEXT,                    -- "New" | "Old"
      rollNumber TEXT,

      -- === DYNAMIC FEE FIELDS (from feeStructurev1 / feePaidv1 / duesv1 Maps) ===
      -- Named without the v1 suffix here since this table only ever stores
      -- the dynamic Map-based version — there is no legacy fixed-shape column to
      -- disambiguate from, unlike the Mongo model which keeps both for migration.
      feeStructure TEXT DEFAULT '{}', -- Serialized JSON: { [feeHeadKey]: number }
      feePaid TEXT DEFAULT '{}',      -- Serialized JSON: { [feeHeadKey]: number }
      dues TEXT DEFAULT '{}',         -- Serialized JSON: { [feeHeadKey]: number }

      -- === CONCESSION / DISCOUNT ===
      concession TEXT DEFAULT '{}',   -- Serialized JSON: { isApplied, type, value, inAmount, remark, proof, approvedBy }

      isActive INTEGER DEFAULT 1,
      isBusApplicable INTEGER DEFAULT 0,
      isFullyPaid INTEGER DEFAULT 0,
      busPoint TEXT DEFAULT NULL,     -- Bus route ref (FK to bus_routes)

      feeStatus TEXT DEFAULT 'unpaid', -- "paid" | "unpaid"

      unlockedModules TEXT DEFAULT '[]',
      lastActivationCode TEXT DEFAULT NULL,
      lastActivationCodeGeneratedAt INTEGER DEFAULT NULL,
      lastActivationCodeGeneratedBy TEXT DEFAULT NULL,

      createdAt INTEGER NOT NULL,
      updatedAt INTEGER NOT NULL,

      FOREIGN KEY (schoolId) REFERENCES schools(_id) ON DELETE CASCADE,
      FOREIGN KEY (studentId) REFERENCES students(_id) ON DELETE CASCADE,
      FOREIGN KEY (classId) REFERENCES classes(_id) ON DELETE SET NULL,
      FOREIGN KEY (sectionId) REFERENCES sections(_id) ON DELETE SET NULL
      FOREIGN KEY (busPoint) REFERENCES bus_routes(_id) ON DELETE SET NULL
    );

    CREATE INDEX IF NOT EXISTS idx_student_records_schoolId ON student_records(schoolId);
    CREATE INDEX IF NOT EXISTS idx_student_records_studentId ON student_records(studentId);
    CREATE INDEX IF NOT EXISTS idx_student_records_academicYear ON student_records(academicYear);
    CREATE INDEX IF NOT EXISTS idx_student_records_classId ON student_records(classId);
    CREATE INDEX IF NOT EXISTS idx_student_records_feeStatus ON student_records(feeStatus);

    -- One record per student per academic year — this was commented out on the
    -- Mongo side but is the actual business rule you described. Enforcing it here;
    -- flag if the online model intentionally allows duplicates for some workflow.
    CREATE UNIQUE INDEX IF NOT EXISTS idx_student_records_student_year
      ON student_records(studentId, academicYear);
  `)
}

