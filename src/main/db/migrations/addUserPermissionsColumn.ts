// src/main/db/migrations/017_userPermissions.ts
import { db } from '../../config/db'

export function addUserPermissionsColumn(): void {
  const columns = db.prepare(`PRAGMA table_info(users)`).all() as { name: string }[]
  const columnNames = columns.map((c) => c.name)

  if (!columnNames.includes('permissions')) {
    // Serialized JSON: { [moduleName]: { create, update, delete, get } }
    db.exec(`ALTER TABLE users ADD COLUMN permissions TEXT DEFAULT '{}'`)
  }
}