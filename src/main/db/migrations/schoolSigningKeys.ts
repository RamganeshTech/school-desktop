// src/main/db/migrations/012_schoolSigningKeys.ts
import { db } from '../../config/db'

// Column-add migration — schools table already exists, so this only runs
// once (guarded via PRAGMA table_info so re-running the migration on an
// already-upgraded DB is a no-op instead of an error).
export function addSchoolSigningKeyColumns(): void {
  const columns = db.prepare(`PRAGMA table_info(schools)`).all() as { name: string }[]
  const columnNames = columns.map((c) => c.name)

  if (!columnNames.includes('signingPublicKey')) {
    db.exec(`ALTER TABLE schools ADD COLUMN signingPublicKey TEXT DEFAULT NULL`)
  }
  if (!columnNames.includes('signingPrivateKey')) {
    // Stays on this machine forever — never sent over IPC to the renderer,
    // never leaves this table.
    db.exec(`ALTER TABLE schools ADD COLUMN signingPrivateKey TEXT DEFAULT NULL`)
  }
  if (!columnNames.includes('signingKeyGeneratedAt')) {
    db.exec(`ALTER TABLE schools ADD COLUMN signingKeyGeneratedAt INTEGER DEFAULT NULL`)
  }
}