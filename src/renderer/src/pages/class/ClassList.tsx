// src/renderer/src/components/class/ClassList.tsx
import { JSX, useCallback, useEffect, useState } from 'react'
import { Plus, Pencil, Trash2, GraduationCap, Lock, Upload, AlertTriangle } from 'lucide-react'
import { ClassOutput } from '@renderer/types/class.types'
import { toast } from '@renderer/shared/ui/ToastContext'
import { Button } from '@renderer/shared/ui/Button'
import { TableContainer, THead, TBody, Tr, Th, Td } from '@renderer/shared/ui/Table'
import { Badge } from '@renderer/shared/ui/Badge'
import { SideModal } from '@renderer/shared/ui/SideModal'
import { Input } from '@renderer/shared/ui/Input'
import { Toggle } from '@renderer/shared/ui/Toggle'
import { authStore } from '@renderer/state/authStore'

interface ClassFormState {
  name: string
  order: string
  hasSections: boolean
}

const EMPTY_FORM: ClassFormState = { name: '', order: '0', hasSections: true }

export function ClassList(): JSX.Element {
  const [schoolId, setSchoolId] = useState<string | null>(null)
  const [classes, setClasses] = useState<ClassOutput[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingClass, setEditingClass] = useState<ClassOutput | null>(null)
  const [form, setForm] = useState<ClassFormState>(EMPTY_FORM)
  const [nameError, setNameError] = useState<string | undefined>()
  const [isSaving, setIsSaving] = useState(false)
  const [isDeletingAll, setIsDeletingAll] = useState(false)


  const [isImporting, setIsImporting] = useState(false)


  // --- Permission Checks ---
  const canGet = authStore.can('classes', 'get')
  const canCreate = authStore.can('classes', 'create')
  const canUpdate = authStore.can('classes', 'update')
  const canDelete = authStore.can('classes', 'delete')
  const showActions = canUpdate || canDelete

  const loadClasses = useCallback((sId: string) => {
    window.api.class
      .getAll(sId)
      .then((result: ClassOutput[]) => setClasses(result))
      .catch(() => toast.error('Could not load classes'))
      .finally(() => setIsLoading(false))
  }, [])

  useEffect(() => {
    window.api.school.getCurrent().then((school) => {
      if (!school) {
        setIsLoading(false)
        return
      }
      setSchoolId(school._id)
      loadClasses(school._id)
    })
  }, [loadClasses])

  // const openCreateModal = (): void => {
  //   setEditingClass(null)
  //   setForm(EMPTY_FORM)
  //   setNameError(undefined)
  //   setIsModalOpen(true)
  // }


  const openCreateModal = (): void => {
    setEditingClass(null)

    // Calculate the next logical order number based on existing classes
    const highestOrder = classes.reduce((max, cls) => Math.max(max, cls.order || 0), 0)
    const nextOrder = highestOrder + 1

    setForm({
      name: '',
      order: String(nextOrder), // Automatically prefill the next order
      hasSections: true
    })

    setNameError(undefined)
    setIsModalOpen(true)
  }

  const openEditModal = (cls: ClassOutput): void => {
    setEditingClass(cls)
    setForm({ name: cls.name, order: String(cls.order), hasSections: cls.hasSections })
    setNameError(undefined)
    setIsModalOpen(true)
  }

  const handleSave = async (): Promise<void> => {
    if (!form.name.trim()) {
      setNameError('Class name is required')
      return
    }
    if (!schoolId) return

    setIsSaving(true)
    try {
      if (editingClass) {
        await window.api.class.update(editingClass._id, {
          name: form.name.trim(),
          order: Number(form.order) || 0,
          hasSections: form.hasSections
        })
        toast.success('Class updated')
      } else {
        await window.api.class.create({
          schoolId,
          name: form.name.trim(),
          order: Number(form.order) || 0,
          hasSections: form.hasSections
        })
        toast.success('Class added')
      }
      setIsModalOpen(false)
      loadClasses(schoolId)
    } catch {
      toast.error('Could not save class')
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async (cls: ClassOutput): Promise<void> => {
    if (!schoolId) return
    if (!confirm(`Delete "${cls.name}"? This cannot be undone.`)) return

    try {
      // await window.api.class.delete(cls._id)
      await window.api.class.deleteWithSections(cls._id)
      toast.success('Class deleted')
      loadClasses(schoolId)
    } catch {
      toast.error('Could not delete class')
    }
  }




  const handleDeleteAll = async (): Promise<void> => {
    if (!schoolId) return
    if (classes.length === 0) return
    if (
      !confirm(
        `Delete ALL ${classes.length} classes and their sections? This cannot be undone.`
      )
    )
      return

    setIsDeletingAll(true)
    try {
      await window.api.class.deleteAll(schoolId)
      toast.success('All classes deleted')
      loadClasses(schoolId)
    } catch {
      toast.error('Could not delete all classes')
    } finally {
      setIsDeletingAll(false)
    }
  }

  const handleImportExcel = async (): Promise<void> => {
    if (!schoolId) {
      toast.error('School context is missing')
      return
    }

    setIsImporting(true)
    try {
      const res = await window.api.class.importClassesExcel(schoolId)

      if (res.canceled) return

      if (res.ok && res.data) {
        toast.success(
          `Imported: ${res.data.classesCreated} classes created, ${res.data.sectionsCreated} sections created`
        )
        loadClasses(schoolId)
      } else {
        toast.error(res.message || 'Import failed')
      }
    } catch (error: any) {
      toast.error(error?.message || 'Failed to import classes')
    } finally {
      setIsImporting(false)
    }
  }

  return (
    <div className="w-full max-w-full mx-auto flex flex-col gap-4">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0 pb-2">
        <div>
          <h1 className="text-2xl !font-bold text-heading flex items-center gap-3">
            <GraduationCap className="text-primary" size={28} strokeWidth={2.5} />
            Classes
          </h1>
          <p className="text-sm text-muted  !font-medium mt-1">
            Manage academic classes, configure sections, and assign class teachers.
          </p>
        </div>


        {/* {canCreate && (
          <Button
            variant="primary"
            leftIcon={<Plus size={16} />}
            onClick={openCreateModal}
          >
            Add Class
          </Button>
        )} */}

        <div className="flex items-center gap-2">
          {canCreate && (
            <Button
              variant="outline"
              leftIcon={<Upload size={16} />}
              onClick={handleImportExcel}
              isLoading={isImporting}
            >
              Import Excel
            </Button>
          )}

          {canCreate && (
            <Button
              variant="primary"
              leftIcon={<Plus size={16} />}
              onClick={openCreateModal}
            >
              Add Class
            </Button>
          )}

          {canDelete && classes.length > 0 && (
            <Button
              variant="danger"
              leftIcon={<AlertTriangle size={16} />}
              onClick={handleDeleteAll}
              isLoading={isDeletingAll}
            >
              Delete All
            </Button>
          )}
        </div>
      </header>

      {isLoading ? (
        <p className="text-sm text-muted text-center py-8">Loading classes...</p>
      ) : classes.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 py-12 text-center border border-dashed border-border rounded-xl">
          <p className="text-sm text-muted !font-bold ">No Classes added yet</p>
          <Button size="sm" variant="outline" leftIcon={<Plus size={16} />} onClick={openCreateModal}>
            Add the first class
          </Button>
        </div>) : (
        <TableContainer ariaLabel="Classes list">
          <THead>
            <tr>
              <Th className="!font-bold text-center">S.No</Th>
              <Th className="!font-bold text-center">Name</Th>
              {/* <Th>Order</Th> */}
              <Th className="!font-bold text-center">Sections</Th>
              {showActions && <Th className="!font-bold text-center">Actions</Th>}
            </tr>
          </THead>
          <TBody>
            {!canGet ? (
              <Tr>
                <Td colSpan={4} className="text-center py-12">
                  <div className="flex flex-col items-center justify-center text-muted">
                    <Lock size={32} className="!mb-3 opacity-50" />
                    <p className="!font-medium text-heading">Access Restricted</p>
                    <p className="text-sm">You do not have permission to view class records.</p>
                  </div>
                </Td>
              </Tr>
            ) : classes.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 py-12 text-center border border-dashed border-border rounded-xl">
                <p className="text-sm text-muted !font-bold ">No Classes added yet</p>
                <Button size="sm" variant="outline" leftIcon={<Plus size={16} />} onClick={openCreateModal}>
                  Add the first class
                </Button>
              </div>
            ) : (
              classes.map((cls, idx: number) => (
                <Tr key={cls._id}>
                  <Td className="!font-semibold text-center">{idx + 1}</Td>
                  <Td className="!font-semibold text-center">{cls.name}</Td>
                  {/* <Td>{cls.order}</Td> */}
                  <Td className="!font-semibold text-center">
                    <Badge className='!font-semibold' variant={cls.hasSections ? 'primary' : 'default'}>
                      {cls.hasSections ? 'Yes' : 'No'}
                    </Badge>
                  </Td>
                  <Td className=" text-center">
                    <div className="flex justify-center gap-1">
                      {canUpdate && (
                        <button
                          type="button"
                          onClick={() => openEditModal(cls)}
                          aria-label={`Edit ${cls.name}`}
                          className="p-1.5 cursor-pointer rounded text-muted hover:text-primary hover:bg-primary-chip transition-colors"
                        >
                          <Pencil size={15} />
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => handleDelete(cls)}
                          aria-label={`Delete ${cls.name}`}
                          className="p-1.5 cursor-pointer rounded text-muted hover:text-danger hover:bg-danger-soft transition-colors"
                        >
                          <Trash2 size={15} />
                        </button>
                      )}

                    </div>
                  </Td>
                </Tr>
                // ))}
              ))
            )}
          </TBody>
        </TableContainer>
      )}

      <SideModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingClass ? 'Edit class' : 'Add class'}
        actions={
          <Button size="sm" onClick={handleSave} isLoading={isSaving}>
            Save
          </Button>
        }
      >
        <div className="flex flex-col gap-4">
          <Input
            label="Class name"
            required
            value={form.name}
            onChange={(e) => {
              setForm((prev) => ({ ...prev, name: e.target.value }))
              setNameError(undefined)
            }}
            error={nameError}
            placeholder="Grade 7"
          />
          <Input
            label="Order"
            type="number"
            optional
            value={form.order}
            onChange={(e) => setForm((prev) => ({ ...prev, order: e.target.value }))}
            helperText="Controls display order in lists"
          />
          <Toggle
            checked={form.hasSections}
            onChange={(checked) => setForm((prev) => ({ ...prev, hasSections: checked }))}
            label="This class has sections"
          />
        </div>
      </SideModal>
    </div>
  )
}