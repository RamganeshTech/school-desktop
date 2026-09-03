// src/main/db/migrations/019_busRoutes.ts
import { db } from '../../../config/db'

export function createBusRouteTable(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS bus_routes (
      _id TEXT PRIMARY KEY,
      schoolId TEXT NOT NULL,

      routeNo TEXT DEFAULT NULL,      -- auto-generated: RU-2026-000, same pattern as finance_ledger's referenceNo
      routeName TEXT NOT NULL,

      stops TEXT DEFAULT '[]',        -- Serialized JSON: [{ _id, stopName, landmark, order, latitude, longitude, googlePlaceId }]

      -- Serialized JSON: [{ _id, busId, driverId, shift, stopTimings: [{stopId, stopName, time}], isActive }]
      -- busId/driverId are embedded refs inside this JSON (not real FKs) —
      -- mirrors the online embedded-array design exactly. driverId has no
      -- corresponding table offline yet; kept in the JSON shape so a future
      -- driver table doesn't require restructuring this column.
      assignments TEXT DEFAULT '[]',

      feeAmount REAL DEFAULT NULL,
      feeFrequency TEXT DEFAULT 'term' CHECK (feeFrequency IN ('term', 'monthly', 'annual')),
      isActive INTEGER DEFAULT 1,

      createdAt INTEGER NOT NULL,
      updatedAt INTEGER NOT NULL,

      FOREIGN KEY (schoolId) REFERENCES schools(_id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_bus_routes_schoolId ON bus_routes(schoolId);
    CREATE UNIQUE INDEX IF NOT EXISTS idx_bus_routes_school_routeNo ON bus_routes(schoolId, routeNo);
  `)
}