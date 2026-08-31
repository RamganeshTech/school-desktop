// src/main/db/repositories/userRepo.ts
import { db } from '../../config/db'
import { randomUUID } from 'crypto'
import { getDefaultPermissionsForRole, ModulePermission, normalizePermissions, PERMISSION_MODULES, PermissionModule, PermissionsMap } from '../../constants/permissions'

export interface UserRow {
  _id: string
  email: string
  userName: string
  password: string
  role: string | null
  phoneNo: string
  schoolCode: string | null
  schoolId: string | null
  isPlatformAdmin: number
  permissions?: string | null // <-- ADD THIS
  profileImage: string | null
  fcmTokens: string
  assignments: string
  studentId: string
  createdAt: number
  updatedAt: number
}

export interface UserAssignment {
  classId: string
  sectionId: string | null
}

export interface UserCreateInput {
  email?: string
  userName: string
  password: string // must be pre-hashed by the caller before reaching this repo
  role?: string | null
  phoneNo?: string
  schoolCode?: string | null
  schoolId?: string | null
  isPlatformAdmin?: boolean
  permissions?: Record<string, unknown> | null
  profileImage?: Record<string, unknown> | null
  assignments?: UserAssignment[]
  studentId?: string[]
}

export interface UserUpdateInput {
  email?: string
  userName?: string
  role?: string | null
  phoneNo?: string
  profileImage?: Record<string, unknown> | null
  assignments?: UserAssignment[]
  studentId?: string[]
}

export interface UserOutput {
  _id: string
  email: string
  userName: string
  password: string
  role: string | null
  phoneNo: string
  schoolCode: string | null
  schoolId: string | null
  isPlatformAdmin: boolean
  profileImage: Record<string, unknown> | null
  fcmTokens: string[]
  assignments: UserAssignment[]
  permissions: PermissionsMap // <-- ADD THIS
  studentId: string[]
  createdAt: number
  updatedAt: number
}

function mapRow(row: UserRow): UserOutput {
  return {
    _id: row._id,
    email: row.email,
    userName: row.userName,
    password: row.password,
    role: row.role,
    phoneNo: row.phoneNo,
    schoolCode: row.schoolCode,
    schoolId: row.schoolId,
    isPlatformAdmin: Boolean(row.isPlatformAdmin),
    permissions: row.permissions
      ? normalizePermissions(JSON.parse(row.permissions))
      : normalizePermissions(null),
    profileImage: row.profileImage ? JSON.parse(row.profileImage) : null,
    fcmTokens: row.fcmTokens ? JSON.parse(row.fcmTokens) : [],
    assignments: row.assignments ? JSON.parse(row.assignments) : [],
    studentId: row.studentId ? JSON.parse(row.studentId) : [],
    createdAt: row.createdAt,
    updatedAt: row.updatedAt
  }
}

export const userRepo = {
    create(input: UserCreateInput): UserOutput {
      const _id = randomUUID()
      const now = Date.now()

      db.prepare(
        `
        INSERT INTO users (
          _id, email, userName, password, role, phoneNo, schoolCode, schoolId,
          isPlatformAdmin, profileImage, fcmTokens, assignments, studentId, permissions,
          createdAt, updatedAt
        ) VALUES (
          @_id, @email, @userName, @password, @role, @phoneNo, @schoolCode, @schoolId,
          @isPlatformAdmin, @profileImage, '[]', @assignments, @studentId, @permissions,
          @createdAt, @updatedAt
        )
      `
      ).run({
        _id,
        email: input.email ?? '',
        userName: input.userName,
        password: input.password,
        role: input.role ?? null,
        phoneNo: input.phoneNo ?? '',
        schoolCode: input.schoolCode ?? null,
        schoolId: input.schoolId ?? null,
        isPlatformAdmin: input.isPlatformAdmin ? 1 : 0,
        profileImage: input.profileImage ? JSON.stringify(input.profileImage) : null,
        // permissions: input.permissions
        //   ? JSON.stringify(normalizePermissions(input.permissions))
        //   : JSON.stringify(getDefaultPermissionsForRole(input.role)),
        permissions: JSON.stringify(getDefaultPermissionsForRole(input.role)),
        assignments: JSON.stringify(input.assignments ?? []),
        studentId: JSON.stringify(input.studentId ?? []),
        createdAt: now,
        updatedAt: now
      })

      return this.findById(_id) as UserOutput
    },

  update(id: string, input: UserUpdateInput): UserOutput | null {
    const existing = db.prepare('SELECT * FROM users WHERE _id = ?').get(id) as
      | UserRow
      | undefined
    if (!existing) return null

    db.prepare(
      `
      UPDATE users SET
        email = @email,
        userName = @userName,
        role = @role,
        phoneNo = @phoneNo,
        profileImage = @profileImage,
        assignments = @assignments,
        studentId = @studentId,
        updatedAt = @updatedAt
      WHERE _id = @_id
    `
    ).run({
      _id: id,
      email: input.email ?? existing.email,
      userName: input.userName ?? existing.userName,
      role: input.role !== undefined ? input.role : existing.role,
      phoneNo: input.phoneNo ?? existing.phoneNo,
      profileImage: input.profileImage
        ? JSON.stringify(input.profileImage)
        : existing.profileImage,
      assignments: input.assignments
        ? JSON.stringify(input.assignments)
        : existing.assignments,
      studentId: input.studentId ? JSON.stringify(input.studentId) : existing.studentId,
      updatedAt: Date.now()
    })

    return this.findById(id)
  },


  updatePermissions(id: string, newPermissions: Partial<PermissionsMap>): any | null {
    // Fetch the existing user (assuming you have a findById method)
    const existing = db.prepare('SELECT * FROM users WHERE _id = ?').get(id) as any
    if (!existing) {
      throw new Error('User not found')
    }

    // 1. Get current normalized permissions
    const currentPerms = existing.permissions
      ? normalizePermissions(JSON.parse(existing.permissions))
      : normalizePermissions(null)

    // 2. Validate and merge ONLY allowed modules
    const updatedPerms = { ...currentPerms }

    for (const [moduleName, perms] of Object.entries(newPermissions)) {
      // Validate against the source-of-truth list
      if (PERMISSION_MODULES.includes(moduleName as PermissionModule)) {
        updatedPerms[moduleName as PermissionModule] = {
          ...updatedPerms[moduleName as PermissionModule],
          ...(perms as ModulePermission)
        }
      }
    }

    // 3. Save the serialized, validated object to the database
    db.prepare(
      `UPDATE users SET permissions = @permissions, updatedAt = @updatedAt WHERE _id = @_id`
    ).run({
      _id: id,
      permissions: JSON.stringify(updatedPerms),
      updatedAt: Date.now()
    })

    // Return the updated user using your existing row parser
    return this.findById(id)
  },

  updatePassword(id: string, hashedPassword: string): boolean {
    const result = db
      .prepare('UPDATE users SET password = ?, updatedAt = ? WHERE _id = ?')
      .run(hashedPassword, Date.now(), id)
    return result.changes > 0
  },

  findById(id: string): UserOutput | null {
    const row = db.prepare('SELECT * FROM users WHERE _id = ?').get(id) as UserRow | undefined
    return row ? mapRow(row) : null
  },

  findByUserName(userName: string): UserOutput | null {
    const row = db.prepare('SELECT * FROM users WHERE userName = ?').get(userName) as
      | UserRow
      | undefined
    return row ? mapRow(row) : null
  },

  // add to userRepo.ts, alongside findByUserName
  findByEmail(email: string): UserOutput | null {
    const row = db.prepare('SELECT * FROM users WHERE email = ?').get(email) as
      | UserRow
      | undefined
    return row ? mapRow(row) : null
  },

  findAll(schoolId: string): UserOutput[] {
    const rows = db
      .prepare('SELECT * FROM users WHERE schoolId = ? ORDER BY userName ASC')
      .all(schoolId) as UserRow[]
    return rows.map(mapRow)
  },


  findByRole(schoolId: string, role?: string): UserOutput[] {
    if (!role || role === 'all') {
      const rows = db
        .prepare('SELECT * FROM users WHERE schoolId = ? ORDER BY userName ASC')
        .all(schoolId) as UserRow[]
      return rows.map(mapRow)
    }

    const rows = db
      .prepare('SELECT * FROM users WHERE schoolId = ? AND role = ? ORDER BY userName ASC')
      .all(schoolId, role) as UserRow[]
    return rows.map(mapRow)
  },


  // This replaces the earlier plain findAll — findByRole(schoolId) with no role arg (or role: 'all') behaves exactly like the old findAll, and passing a specific role (e.g., 'teacher', 'accountant') filters accordingly. You can safely remove the old findAll method now since this covers both cases, or keep both if you want the explicit "all users" call to stay separately named — your call, functionally identical either way.

  delete(id: string): boolean {
    const result = db.prepare('DELETE FROM users WHERE _id = ?').run(id)
    return result.changes > 0
  }
}