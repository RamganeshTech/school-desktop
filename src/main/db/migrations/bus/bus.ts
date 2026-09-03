// src/main/db/migrations/018_buses.ts
import { db } from '../../../config/db'

export function createBusTable(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS buses (
      _id TEXT PRIMARY KEY,
      schoolId TEXT NOT NULL,

      busNumber TEXT DEFAULT NULL,        -- internal fleet code, e.g. "BUS-04"
      registrationNo TEXT DEFAULT NULL,   -- license plate

      makeModel TEXT DEFAULT NULL,
      year INTEGER DEFAULT NULL,
      seatingCapacity INTEGER DEFAULT NULL,
      fuelType TEXT DEFAULT NULL,         -- 'diesel' | 'petrol' | 'cng' | 'electric' (unenforced, matches online's commented-out enum)
      chassisNo TEXT DEFAULT NULL,
      engineNo TEXT DEFAULT NULL,
      purchaseDate INTEGER DEFAULT NULL,  -- epoch ms
      rcOwner TEXT DEFAULT NULL,

      statutoryDocuments TEXT DEFAULT '[]', -- Serialized JSON: [{ _id, documentName, expiry, lastCost, status, files: [] }]

      nextServiceDate INTEGER DEFAULT NULL,
      lastServiceDate INTEGER DEFAULT NULL,

      -- No driver table offline yet — column kept nullable, no FK, so a
      -- DriverModel FK can be added later without a schema rewrite.
      assignedDriverId TEXT DEFAULT NULL,

      operationalStatus TEXT DEFAULT 'active' CHECK (operationalStatus IN ('active', 'in_service', 'on_trip', 'inactive')),

      createdAt INTEGER NOT NULL,
      updatedAt INTEGER NOT NULL,

      FOREIGN KEY (schoolId) REFERENCES schools(_id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_buses_schoolId ON buses(schoolId);
    CREATE INDEX IF NOT EXISTS idx_buses_operationalStatus ON buses(schoolId, operationalStatus);
  `)
}