// src/main/db/migrations/admissionTables.ts
import { db } from '../../../config/db'

export function createAdmissionTables(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS admission_books (
      _id TEXT PRIMARY KEY,
      schoolId TEXT NOT NULL,
      academicYear TEXT NOT NULL,
      bookName TEXT NOT NULL,
      formNumber TEXT NOT NULL,
      isActive INTEGER DEFAULT 0,
      createdBy TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      FOREIGN KEY (schoolId) REFERENCES schools(_id) ON DELETE CASCADE,
      FOREIGN KEY (createdBy) REFERENCES users(_id) ON DELETE RESTRICT
    );

    CREATE INDEX IF NOT EXISTS idx_admission_books_school ON admission_books(schoolId);
    CREATE INDEX IF NOT EXISTS idx_admission_books_active ON admission_books(schoolId, academicYear, isActive);
  `)

  db.exec(`
    CREATE TABLE IF NOT EXISTS admission_forms (
      _id TEXT PRIMARY KEY,
      schoolId TEXT NOT NULL,
      academicYear TEXT NOT NULL,
      formNumber TEXT NOT NULL,
      admissionBookId TEXT,
      studentId TEXT DEFAULT NULL,

      studentName TEXT,
      mobileNumber TEXT,
      dob TEXT,
      age INTEGER,
      gender TEXT,
      motherTongue TEXT,
      religion TEXT,
      community TEXT,
      emisNumber TEXT DEFAULT NULL,

      currentAddress TEXT,
      permanentAddress TEXT,

      fatherName TEXT,
      fatherEducation TEXT,
      fatherOccupation TEXT,
      motherName TEXT,
      motherEducation TEXT,
      motherOccupation TEXT,

      examinationPassed TEXT,
      admissionSoughtFor TEXT,

      status TEXT CHECK(status IN ('Pending', 'Approved', 'Rejected')) DEFAULT 'Pending',
      submittedAt TEXT,
      isSubmitted INTEGER DEFAULT 0,

      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,

      FOREIGN KEY (schoolId) REFERENCES schools(_id) ON DELETE CASCADE,
      FOREIGN KEY (admissionBookId) REFERENCES admission_books(_id) ON DELETE SET NULL,
      FOREIGN KEY (studentId) REFERENCES students(_id) ON DELETE SET NULL
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_admission_forms_unique_num ON admission_forms(schoolId, formNumber);
    CREATE INDEX IF NOT EXISTS idx_admission_forms_school_year ON admission_forms(schoolId, academicYear);
    CREATE INDEX IF NOT EXISTS idx_admission_forms_status ON admission_forms(schoolId, status);
  `)
}