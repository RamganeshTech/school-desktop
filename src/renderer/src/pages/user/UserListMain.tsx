// src/renderer/src/components/user/UserListMain.tsx
import { JSX, useEffect, useMemo, useState } from 'react'
import { Lock, Plus, Trash2, UserCog, Users2 } from 'lucide-react'
import { Button } from '@renderer/shared/ui/Button'
import { SearchSelect, type SelectOption } from '@renderer/shared/ui/SearchSelect'
import { SideModal } from '@renderer/shared/ui/SideModal'
import { TableContainer, THead, TBody, Tr, Th, Td } from '@renderer/shared/ui/Table'
import { Input } from '@renderer/shared/ui/Input'
import { toast } from '@renderer/shared/ui/ToastContext'
import { ROLE_OPTIONS, StaffRole, UserOutput } from '@renderer/types/user.types'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { authStore } from '@renderer/state/authStore'
import { useRoleCheck } from '@renderer/hooks/useRoleCheck'

interface CreateFormState {
  userName: string
  email: string
  phoneNo: string
  password: string
  role: StaffRole | ''
}

const EMPTY_FORM: CreateFormState = { userName: '', email: '', phoneNo: '', password: '', role: '' }

const ROLE_FILTER_OPTIONS: SelectOption[] = [{ label: 'All roles', value: 'all' }, ...ROLE_OPTIONS]

export function UserListMain(): JSX.Element {
  const [schoolId, setSchoolId] = useState<string | null>(null)
  const location = useLocation()
  const navigate = useNavigate()


  const canGet = authStore.can('users', 'get')
  const canCreate = authStore.can('users', 'create')
  const canUpdate = authStore.can('users', 'update')
  const canDelete = authStore.can('users', 'delete')

  const { isCorrespondent, isPrincipal, isVicePrincipal, isAdmin } = useRoleCheck()
  const canManagePermissions = isCorrespondent || isPrincipal || isVicePrincipal || isAdmin

  const [users, setUsers] = useState<UserOutput[]>([])
  const [isLoading, setIsLoading] = useState(true)

  const [roleFilter, setRoleFilter] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [createForm, setCreateForm] = useState<CreateFormState>(EMPTY_FORM)
  const [createErrors, setCreateErrors] = useState<Partial<Record<keyof CreateFormState, string>>>({})
  const [isCreating, setIsCreating] = useState(false)

  const [roleEditUser, setRoleEditUser] = useState<UserOutput | null>(null)
  const [pendingRole, setPendingRole] = useState<StaffRole | ''>('')
  const [isUpdatingRole, setIsUpdatingRole] = useState(false)

  const [deletingId, setDeletingId] = useState<string | null>(null)

  const loadUsers = (sId: string, role: string): void => {

    if (!authStore.can('users', 'get')) {
      setIsLoading(false)
      return
    }

    setIsLoading(true)
    window.api.user
      .getAll(sId, role === 'all' ? undefined : role)
      .then((result: UserOutput[]) => setUsers(result))
      .catch(() => toast.error('Could not load users'))
      .finally(() => setIsLoading(false))
  }

  useEffect(() => {
    window.api.school.getCurrent().then((school) => {
      if (!school) {
        setIsLoading(false)
        return
      }
      setSchoolId(school._id)
      loadUsers(school._id, roleFilter)
    })
  }, [])

  useEffect(() => {
    if (schoolId) loadUsers(schoolId, roleFilter)
  }, [roleFilter])

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return users
    return users.filter(
      (u) =>
        u.userName.toLowerCase().includes(q) ||
        (u.email ?? '').toLowerCase().includes(q) ||
        (u.phoneNo ?? '').includes(q)
    )
  }, [users, searchQuery])

  const formatRole = (role: string | null) => role ? role?.charAt(0)?.toUpperCase() + role?.slice(1) : "N/A";

  const openCreateModal = (): void => {
    setCreateForm(EMPTY_FORM)
    setCreateErrors({})
    setIsCreateModalOpen(true)
  }

  const handleCreate = async (): Promise<void> => {
    const errors: Partial<Record<keyof CreateFormState, string>> = {}
    if (!createForm.userName.trim()) errors.userName = 'Name is required'
    if (!createForm.password.trim()) errors.password = 'Password is required'
    if (createForm.password && createForm.password.length < 6) {
      errors.password = 'Password must be at least 6 characters'
    }
    if (!createForm.role) errors.role = 'Role is required'
    if (createForm.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(createForm.email)) {
      errors.email = 'Enter a valid email address'
    }
    if (createForm.phoneNo && !/^\d{10}$/.test(createForm.phoneNo)) {
      errors.phoneNo = 'Phone number must be exactly 10 digits'
    }
    setCreateErrors(errors)
    if (Object.keys(errors).length > 0) return
    if (!schoolId) return

    setIsCreating(true)
    try {
      await window.api.user.create({
        userName: createForm.userName.trim(),
        email: createForm.email.trim() || undefined,
        phoneNo: createForm.phoneNo || undefined,
        password: createForm.password,
        role: createForm.role,
        schoolId,
        schoolCode: null
      })
      toast.success('User created successfully')
      setIsCreateModalOpen(false)
      loadUsers(schoolId, roleFilter)
    } catch {
      toast.error('Failed to create user')
    } finally {
      setIsCreating(false)
    }
  }

  const openRoleModal = (user: UserOutput): void => {
    setRoleEditUser(user)
    setPendingRole((user.role as StaffRole) ?? '')
  }

  const handleRoleUpdate = async (): Promise<void> => {
    if (!roleEditUser || !pendingRole) return
    setIsUpdatingRole(true)
    try {
      await window.api.user.update(roleEditUser._id, { role: pendingRole })
      toast.success('Role updated successfully')
      setRoleEditUser(null)
      if (schoolId) loadUsers(schoolId, roleFilter)
    } catch {
      toast.error('Failed to update role')
    } finally {
      setIsUpdatingRole(false)
    }
  }

  const handleDelete = async (user: UserOutput): Promise<void> => {
    if (!confirm(`Delete "${user.userName}"? This cannot be undone.`)) return
    setDeletingId(user._id)
    try {
      await window.api.user.delete(user._id)
      toast.success('User deleted successfully')
      if (schoolId) loadUsers(schoolId, roleFilter)
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete user')
    } finally {
      setDeletingId(null)
    }
  }



  const isChild = location.pathname.includes("permission") || location.pathname.includes("single")
  if (isChild) {
    return <Outlet />
  }

  return (
    <div className="w-full flex flex-col gap-6">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-xl md:text-2xl !font-semibold text-heading flex items-center gap-2.5">
            <Users2 size={22} strokeWidth={2.5} className="text-primary" aria-hidden="true" />
            Staff management
          </h1>
          <p className="text-sm text-muted mt-1">Manage system access and roles for all staff</p>
        </div>

        <div className="flex flex-col sm:flex-row items-end gap-3 w-full sm:w-auto">
          <div className="w-full sm:w-64">
            <Input
              label="Search"
              placeholder="Search by name, email, or phone"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="w-full sm:w-52">
            <SearchSelect
              label="Filter by role"
              options={ROLE_FILTER_OPTIONS}
              value={roleFilter}
              onChange={(opt) => setRoleFilter(String(opt.value))}
              isClearable={false}
            />
          </div>
          {canCreate && (
            <Button leftIcon={<Plus size={16} />} onClick={openCreateModal}>
              Add staff
            </Button>
          )}
        </div>
      </header>

      {!canGet ? (
        <div className="flex flex-col items-center justify-center text-center text-muted py-16 border border-border border-dashed rounded-xl bg-surface/50">
          <div className="w-16 h-16 rounded-full bg-surface-hover border border-border flex items-center justify-center mb-4 shadow-sm">
            <Lock size={28} className="opacity-50" />
          </div>
          <p className="!font-bold text-heading text-lg mb-1">Access Restricted</p>
          <p className="text-sm">You do not have permission to view the staff directory.</p>
        </div>
      ) : isLoading ? (
        <p className="text-sm text-muted text-center py-12">Loading users...</p>
      ) : filteredUsers.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 py-16 text-center border border-dashed border-border rounded-xl">
          <Users2 size={26} className="text-subtle" aria-hidden="true" />
          <p className="text-sm text-muted">No users found for this selection</p>
        </div>
      ) : (
        <TableContainer ariaLabel="Staff list">
          <THead>
            <tr>
              <Th className='!font-medium'>S.No</Th>
              <Th className='!font-medium'>Name</Th>
              <Th className='!font-medium'>Email / Phone</Th>
              <Th className='!font-medium'>Role</Th>
              <Th className="!font-medium text-center">Actions</Th>
            </tr>
          </THead>
          <TBody>
            {filteredUsers.map((user, idx) => (
              <Tr key={user._id}>
                <Td>
                  <div>{idx + 1}</div>
                </Td>

                <Td>
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-primary-chip text-primary flex items-center justify-center !font-semibold text-sm shrink-0 overflow-hidden">
                      {user.profileImage?.url ? (
                        <img src={user.profileImage.url} alt="" className="w-full h-full object-cover" />
                      ) : (
                        user.userName.charAt(0).toUpperCase()
                      )}
                    </div>
                    <span className="!font-medium text-heading">{user.userName}</span>
                  </div>
                </Td>
                <Td>
                  <div>{user.email || 'No email'}</div>
                  <div className="text-xs text-muted">{user.phoneNo || 'No phone'}</div>
                </Td>
                <Td>
                  <span className="px-2 py-1 bg-primary-chip text-primary rounded-md text-[10px] !font-bold uppercase tracking-wider">
                    {formatRole(user.role)}
                  </span>
                </Td>
                <Td>
                  <div className="flex justify-center gap-2">

                    <Button variant="outline" size="sm" leftIcon={<UserCog size={14} />}
                      onClick={() => navigate(`single/${user._id}`)}>
                      View
                    </Button>
                    {canManagePermissions && (
                      <Button variant="outline" size="sm" leftIcon={<UserCog size={14} />}
                        onClick={() => navigate(`permission/${user._id}`)}>
                        Permissions
                      </Button>
                    )}

                    {canUpdate && (
                      <Button variant="secondary" size="sm" leftIcon={<UserCog size={14} />}
                        onClick={() => openRoleModal(user)}>
                        Role
                      </Button>
                    )}

                    {canDelete && (
                      <Button
                        variant="danger"
                        size="sm"
                        isLoading={deletingId === user._id}
                        onClick={() => handleDelete(user)}
                        aria-label={`Delete ${user.userName}`}
                      >
                        <Trash2 size={14} />
                      </Button>
                    )}
                  </div>
                </Td>
              </Tr>
            ))}
          </TBody>
        </TableContainer>
      )}

      {/* Assign role modal */}
      <SideModal isOpen={!!roleEditUser} onClose={() => setRoleEditUser(null)} title="Update role">
        {roleEditUser && (
          <div className="flex flex-col gap-6">
            <div>
              <p className="text-xs text-muted uppercase !font-bold tracking-wider mb-1">Staff member</p>
              <p className="!font-semibold text-heading text-base">{roleEditUser.userName}</p>
              <p className="text-sm text-muted">
                Current role: <span className="!font-semibold text-primary">{formatRole(roleEditUser.role)}</span>
              </p>
            </div>

            <SearchSelect
              label="New role"
              options={ROLE_OPTIONS}
              value={pendingRole}
              onChange={(opt) => setPendingRole(opt.value as StaffRole)}
              isClearable={false}
            />

            <div className="pt-4 border-t border-border-soft flex justify-end gap-3">
              <Button variant="outline" onClick={() => setRoleEditUser(null)}>
                Cancel
              </Button>
              <Button isLoading={isUpdatingRole} onClick={handleRoleUpdate} disabled={!pendingRole}>
                Update role
              </Button>
            </div>
          </div>
        )}
      </SideModal>

      {/* Create staff modal */}
      <SideModal isOpen={isCreateModalOpen} onClose={() => setIsCreateModalOpen(false)} title="Register new user">
        <div className="flex flex-col gap-4">
          <Input
            label="Full name"
            required
            placeholder="e.g. Rahul"
            value={createForm.userName}
            onChange={(e) => {
              setCreateForm((prev) => ({ ...prev, userName: e.target.value }))
              setCreateErrors((prev) => ({ ...prev, userName: undefined }))
            }}
            error={createErrors.userName}
          />
          <Input
            label="Email address"
            type="email"
            placeholder="name@school.com"
            value={createForm.email}
            onChange={(e) => setCreateForm((prev) => ({ ...prev, email: e.target.value }))}
            error={createErrors.email}
          />
          <Input
            label="Phone number"
            type="tel"
            placeholder="10-digit mobile number"
            maxLength={10}
            value={createForm.phoneNo}
            onChange={(e) => {
              const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 10)
              setCreateForm((prev) => ({ ...prev, phoneNo: digitsOnly }))
            }}
            error={createErrors.phoneNo}
          />
          <SearchSelect
            label="Assign role"
            required
            options={ROLE_OPTIONS}
            value={createForm.role}
            onChange={(opt) => {
              setCreateForm((prev) => ({ ...prev, role: opt.value as StaffRole }))
              setCreateErrors((prev) => ({ ...prev, role: undefined }))
            }}
            error={createErrors.role}
          />
          <Input
            label="Password"
            type="password"
            required
            placeholder="Enter password"
            value={createForm.password}
            onChange={(e) => {
              setCreateForm((prev) => ({ ...prev, password: e.target.value }))
              setCreateErrors((prev) => ({ ...prev, password: undefined }))
            }}
            error={createErrors.password}
          />

          <div className="pt-4 border-t border-border-soft flex justify-end gap-3">
            <Button variant="outline" onClick={() => setIsCreateModalOpen(false)}>
              Cancel
            </Button>
            <Button isLoading={isCreating} onClick={handleCreate}>
              Create
            </Button>
          </div>
        </div>
      </SideModal>
    </div>
  )
}