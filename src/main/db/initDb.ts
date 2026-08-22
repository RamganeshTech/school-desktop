// src/main/db/initDb.ts

import { createAdmissionTables } from "./migrations/admission/admissionForm"
import { createClassTable } from "./migrations/class"
import { createSchoolTable } from "./migrations/school"
import { createSectionTable } from "./migrations/section"
import { createSessionTable } from "./migrations/sessions"
import { createStudentTable } from "./migrations/students"
import { createUserTable } from "./migrations/users"

export function initDatabase(): void {
  createSchoolTable()
  createClassTable()
  createSectionTable()
  createUserTable()
  createStudentTable()
  createAdmissionTables()
  createSessionTable()
}


// initDb.ts is the master builder.

// Instead of putting all the table definitions in one giant file, 
// you created separate files for each model (school, class, section, sessions). initDatabase() simply runs them one after the other in order:

// Creates the schools table first.
// Creates the classes table (which references schools).
// Creates the sections table (which references classes).
// Creates the sessions table.

// Because of IF NOT EXISTS, running this function takes 1 millisecond if the tables are already there—it will never wipe or reset your existing data.

// When Does This Run?
// =======================
// This runs only once, right when the user opens the desktop app.

// Here is the exact lifecycle inside your src/main/index.ts:
// User double-clicks the app icon --> Electron boots up.

// app.whenReady() triggers --> Electron is ready to talk to the operating system.
// initDatabase() runs first --> SQLite opens the file in AppData and ensures all tables exist.
// registerSchoolIpc(), registerClassIpc(), ... runs second --> Starts the background Express server on port 4001.
// createWindow() runs last --> Opens the desktop window and displays the React interface.