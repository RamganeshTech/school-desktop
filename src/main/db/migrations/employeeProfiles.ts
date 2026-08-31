import { db } from '../../config/db'

export function createEmployeeProfilesTable(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS employee_profiles (
      _id TEXT PRIMARY KEY,
      userId TEXT NOT NULL UNIQUE,
      schoolId TEXT NOT NULL,
      employeeNo TEXT,
      designation TEXT,
      department TEXT,
      dateOfJoining INTEGER,
      employmentType TEXT DEFAULT 'full_time',
      educationDetails TEXT DEFAULT '[]',
      nationalId TEXT,
      pfNumber TEXT,
      yearsOfExperience REAL,
      previousWorkplace TEXT,
      aadharNumber TEXT,
      bankDetails TEXT DEFAULT '{}',
      emergencyContact TEXT DEFAULT '{}',
      isActive INTEGER DEFAULT 1,
      panDocument TEXT,
      aadhaarDocument TEXT,
      appointmentLetter TEXT,
      documents TEXT DEFAULT '[]',
      salarySlips TEXT DEFAULT '[]',
      currentAddress TEXT,
      permanentAddress TEXT,
      createdAt INTEGER NOT NULL,
      updatedAt INTEGER NOT NULL,
      FOREIGN KEY (userId) REFERENCES users(_id) ON DELETE CASCADE,
      FOREIGN KEY (schoolId) REFERENCES schools(_id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_employee_profiles_schoolId ON employee_profiles(schoolId);
    CREATE INDEX IF NOT EXISTS idx_employee_profiles_department ON employee_profiles(department);
  `)
}