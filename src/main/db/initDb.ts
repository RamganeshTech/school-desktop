// src/main/db/initDb.ts

// import { addStudentRecordGeneratedByColumns } from "./migrations/addStudentRecordGeneratedByColumns"
import { createFinanceLedgerTable } from "./financeLedger"
import { addSchoolRecoveryCodeColumns } from "./migrations/addSchoolRecoveryCodeColumns"
// import { addLastFeeStatusRecomputeColumn } from "./migrations/addLastFeeStatusRecomputeColumn"
// import { addStudentRecordGeneratedByColumns } from "./migrations/addStudentRecordGeneratedByColumns"
// import { addUserPermissionsColumn } from "./migrations/addUserPermissionsColumn"
import { createAdmissionTables } from "./migrations/admission/admissionForm"
import { createBillBookTable } from "./migrations/bill_books/billBooks"
import { createBillRecordTable } from "./migrations/bill_books/billRecords"
import { createBusTable } from "./migrations/bus/bus"
import { createBusRouteTable } from "./migrations/bus/busRoutes"
import { createClassTable } from "./migrations/class"
import { createEmployeeProfilesTable } from "./migrations/employeeProfiles"
import { createExpenseTable } from "./migrations/expense"
import { createFeeStructureConfigTable } from "./migrations/fee_structure/feeStructureConfig"
import { createFeeStructureTable } from "./migrations/fee_structure/feeStructures"
import { createFeeTransactionTable } from "./migrations/feeTransactions"
import { createSchoolTable } from "./migrations/school"
// import { addSchoolSigningKeyColumns } from "./migrations/schoolSigningKeys"
import { createSectionTable } from "./migrations/section"
import { createSessionTable } from "./migrations/sessions"
// import { addBusPointForeignKey } from "./migrations/studentRecordBusPointFK"
// import { addStudentRecordActivationCodeColumns } from "./migrations/studentRecordActivationCode"
import { createStudentRecordTable } from "./migrations/studentrecords"
// import { addStudentRecordUnlockedModulesColumn } from "./migrations/studentRecordUnlockedModules"
import { createStudentTable } from "./migrations/students"
import { createUserTable } from "./migrations/users"

export function initDatabase(): void {
  createSchoolTable()
  createClassTable()
  createSectionTable()
  createUserTable()
  createSessionTable()
  createStudentTable()
  createStudentRecordTable()
  createFeeTransactionTable()
  createBillBookTable()
  createBillRecordTable()
  createFeeStructureTable()
  createAdmissionTables()
  createFeeStructureConfigTable()
  createEmployeeProfilesTable()
  createExpenseTable()

  // addSchoolSigningKeyColumns()
  // addStudentRecordUnlockedModulesColumn()
  // addStudentRecordActivationCodeColumns()
  // addUserPermissionsColumn()
  // addStudentRecordGeneratedByColumns()
  // addLastFeeStatusRecomputeColumn()
  addSchoolRecoveryCodeColumns()

  createBusRouteTable()
  createBusTable()
  // addBusPointForeignKey()
  createFinanceLedgerTable()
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