// src/main/constants/permissions.ts

// 👉 Add a new module: just add one line here. Nothing else in the app
// needs to change structurally — existing users simply won't have this key
// yet (checkPermission treats a missing module as all-false by default).
export const PERMISSION_MODULES = [
  'school',
  'classes',
  'sections',
  'studentMain',
  'studentRecord',
  'feeCollection',
  'feeStructureConfig',
  'financeLedger',
  'admission',
  'admissionBook',
  'billBook',
  'users',
  'bus',
  'busRoute',
  "expense"
] as const

export type PermissionModule = (typeof PERMISSION_MODULES)[number]

export interface ModulePermission {
  create: boolean
  update: boolean
  delete: boolean
  get: boolean
}

export type PermissionsMap = Record<PermissionModule, ModulePermission>

const ALL_TRUE: ModulePermission = { create: true, update: true, delete: true, get: true }
const ALL_FALSE: ModulePermission = { create: false, update: false, delete: false, get: false }
const READ_ONLY: ModulePermission = { create: false, update: false, delete: false, get: true }
const NO_DELETE: ModulePermission = { create: true, update: true, delete: false, get: true }


function buildMap(overrides: Partial<Record<PermissionModule, ModulePermission>>, fallback: ModulePermission): PermissionsMap {
  const map = {} as PermissionsMap
  for (const mod of PERMISSION_MODULES) {
    map[mod] = overrides[mod] ?? fallback
  }
  return map
}

// Applied at user CREATION time only — after that, permissions are the
// user's own row and can be edited independently of role.
export const ROLE_DEFAULT_PERMISSIONS: Record<string, PermissionsMap> = {
  // owner / leadership level roles — everything on, every module
  correspondent: buildMap({}, ALL_TRUE),
  principal: buildMap({}, ALL_TRUE),
  viceprincipal: buildMap({}, ALL_TRUE),
  administrator: buildMap({}, ALL_TRUE),

  // full access everywhere, just no delete anywhere
  accountant: buildMap({}, NO_DELETE),

  // only get (read) access, and only on these 4 modules — everything else false
  teacher: buildMap(
    {
      classes: READ_ONLY,
      sections: READ_ONLY,
      studentMain: READ_ONLY,
      studentRecord: READ_ONLY
    },
    ALL_FALSE
  )
}


export function getDefaultPermissionsForRole(role: string | null | undefined): PermissionsMap {
  const key = (role || '').toLowerCase()
  return ROLE_DEFAULT_PERMISSIONS[key] ?? buildMap({}, ALL_FALSE)
}

// Fills in any modules missing from a stored permissions object (e.g. an
// older user row saved before a new module existed) with all-false, so
// checks never throw on `undefined.create`.
export function normalizePermissions(stored: Partial<PermissionsMap> | null | undefined): PermissionsMap {
  return buildMap((stored ?? {}) as any, ALL_FALSE)
}

export function hasPermission(
  permissions: PermissionsMap,
  moduleName: PermissionModule,
  action: keyof ModulePermission
): boolean {
  return !!permissions?.[moduleName]?.[action]
}