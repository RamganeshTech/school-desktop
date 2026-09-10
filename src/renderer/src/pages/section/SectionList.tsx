// src/renderer/src/components/section/SectionList.tsx
import { JSX, useCallback, useEffect, useState } from 'react'
import { Plus, Pencil, Trash2, Layers, Lock } from 'lucide-react'
import { TableContainer, THead, TBody, Tr, Th, Td } from '@renderer/shared/ui/Table'
import { Button } from '@renderer/shared/ui/Button'
import { SideModal } from '@renderer/shared/ui/SideModal'
import { Input } from '@renderer/shared/ui/Input'
import { SearchSelect, type SelectOption } from '@renderer/shared/ui/SearchSelect'
import { toast } from '@renderer/shared/ui/ToastContext'
import type { ClassOutput } from '@renderer/types/class.types'
import type { SectionOutput } from '@renderer/types/section.types'
import { authStore } from '@renderer/state/authStore'

interface SectionFormState {
    name: string
    roomNumber: string
    capacity: string
}

const EMPTY_FORM: SectionFormState = { name: '', roomNumber: '', capacity: '' }

export function SectionList(): JSX.Element {
    const [schoolId, setSchoolId] = useState<string | null>(null)
    const [classes, setClasses] = useState<ClassOutput[]>([])
    const [selectedClassId, setSelectedClassId] = useState<string | null>(null)
    const [sections, setSections] = useState<SectionOutput[]>([])
    const [isLoadingClasses, setIsLoadingClasses] = useState(true)
    const [isLoadingSections, setIsLoadingSections] = useState(false)

    const [isModalOpen, setIsModalOpen] = useState(false)
    const [editingSection, setEditingSection] = useState<SectionOutput | null>(null)
    const [form, setForm] = useState<SectionFormState>(EMPTY_FORM)
    const [nameError, setNameError] = useState<string | undefined>()
    const [isSaving, setIsSaving] = useState(false)

    const canGet = authStore.can('sections', 'get')
    const canCreate = authStore.can('sections', 'create')
    const canUpdate = authStore.can('sections', 'update')
    const canDelete = authStore.can('sections', 'delete')
    const showActions = canUpdate || canDelete

    // console.log("first updated", authStore.getUser())

    useEffect(() => {
        window.api.school.getCurrent().then((school) => {
            if (!school) {
                setIsLoadingClasses(false)
                return
            }
            setSchoolId(school._id)
            window.api.class
                .getAll(school._id)
                .then((result: ClassOutput[]) => setClasses(result))
                .catch(() => toast.error('Could not load classes'))
                .finally(() => setIsLoadingClasses(false))
        })
    }, [])

    const loadSections = useCallback((classId: string) => {

        if (!authStore.can('sections', 'get')) {
            setIsLoadingSections(false)
            return
        }

        setIsLoadingSections(true)
        window.api.section
            .getAllByClass(classId)
            .then((result: SectionOutput[]) => setSections(result))
            .catch(() => toast.error('Could not load sections'))
            .finally(() => setIsLoadingSections(false))
    }, [])

    useEffect(() => {
        if (selectedClassId) loadSections(selectedClassId)
        else setSections([])
    }, [selectedClassId, loadSections])

    const classOptions: SelectOption[] = classes.map((c) => ({ label: c.name, value: c._id }))
    const selectedClass = classes.find((c) => c._id === selectedClassId) ?? null

    const openCreateModal = (): void => {
        setEditingSection(null)
        setForm(EMPTY_FORM)
        setNameError(undefined)
        setIsModalOpen(true)
    }

    const openEditModal = (section: SectionOutput): void => {
        setEditingSection(section)
        setForm({
            name: section.name,
            roomNumber: section.roomNumber ?? '',
            capacity: section.capacity !== null ? String(section.capacity) : ''
        })
        setNameError(undefined)
        setIsModalOpen(true)
    }

    const handleSave = async (): Promise<void> => {
        if (!form.name.trim()) {
            setNameError('Section name is required')
            return
        }
        if (!schoolId || !selectedClassId) return

        setIsSaving(true)
        try {
            const capacity = form.capacity.trim() ? Number(form.capacity) : null

            if (editingSection) {
                await window.api.section.update(editingSection._id, {
                    name: form.name.trim(),
                    roomNumber: form.roomNumber.trim() || null,
                    capacity
                })
                toast.success('Section updated')
            } else {
                await window.api.section.create({
                    schoolId,
                    classId: selectedClassId,
                    name: form.name.trim(),
                    roomNumber: form.roomNumber.trim() || null,
                    capacity
                })
                toast.success('Section added')
            }
            setIsModalOpen(false)
            loadSections(selectedClassId)
        } catch {
            toast.error('Could not save section')
        } finally {
            setIsSaving(false)
        }
    }

    const handleDelete = async (section: SectionOutput): Promise<void> => {
        if (!selectedClassId) return
        if (!confirm(`Delete section "${section.name}"? This cannot be undone.`)) return

        try {
            await window.api.section.delete(section._id)
            toast.success('Section deleted')
            loadSections(selectedClassId)
        } catch {
            toast.error('Could not delete section')
        }
    }

    return (
        <div className="w-full max-w-full mx-auto flex flex-col gap-6">
            <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 shrink-0 pb-2">
                <div>
                    <h1 className="text-2xl !font-bold text-heading flex items-center gap-3">
                        <Layers className="text-primary" size={28} strokeWidth={2.5} />
                        Sections
                    </h1>
                    <p className="text-sm text-muted !font-medium mt-1">
                        Select a class to view and manage its sections.
                    </p>
                </div>

                <div className="w-full md:w-auto flex flex-col sm:flex-row gap-3 items-end">
                    <div className="w-full sm:w-64">
                        <SearchSelect
                            label="Class Filter"
                            placeholder={isLoadingClasses ? 'Loading classes...' : 'Select a class'}
                            options={classOptions}
                            value={selectedClassId}
                            onChange={(option) => setSelectedClassId(String(option!.value))}
                            onClear={() => setSelectedClassId(null)}
                            disabled={isLoadingClasses || classes.length === 0}
                            emptyMessage="No classes found"
                        />
                    </div>

                    {selectedClassId && canCreate && (
                        <Button
                            variant="primary"
                            leftIcon={<Plus size={16} strokeWidth={2.5} />}
                            onClick={openCreateModal}
                        >
                            Add Section
                        </Button>
                    )}
                </div>
            </header>

            {!selectedClassId ? (
                <div className="flex flex-col items-center justify-center gap-2 py-16 text-center border border-dashed border-border rounded-xl">
                    <Layers size={28} className="text-subtle" aria-hidden="true" />
                    <p className="text-sm text-muted">Select a class above to view its sections</p>
                </div>
            ) : (
                <>
                    <div className="flex items-center justify-between">
                        <h3 className="text-sm !font-medium text-heading">
                            Sections in <span className="text-primary !font-bold">{selectedClass?.name}</span>
                        </h3>

                    </div>

                    {isLoadingSections ? (
                        <p className="text-sm text-muted text-center py-8">Loading sections...</p>
                    ) : sections.length === 0 ? (
                        <div className="flex flex-col items-center justify-center gap-2 py-12 text-center border border-dashed border-border rounded-xl">
                            <p className="text-sm text-muted !font-bold ">No sections added for this class yet</p>
                            <Button size="sm" variant="outline" leftIcon={<Plus size={16} />} onClick={openCreateModal}>
                                Add the first section
                            </Button>
                        </div>
                    ) : (
                        <TableContainer ariaLabel={`Sections in ${selectedClass?.name}`}>
                            <THead>
                                {/* <tr>
                                    <Th>Name</Th>
                                    <Th>Room number</Th>
                                    <Th>Capacity</Th>
                                    <Th className="text-right">Actions</Th>
                                </tr> */}

                                <tr>
                                    <Th className="py-3.5 px-6 text-xs !font-bold uppercase tracking-wider">Name</Th>
                                    <Th className="text-center py-3.5 px-4 text-xs !font-bold uppercase tracking-wider">Room number</Th>
                                    <Th className="text-center py-3.5 px-4 text-xs !font-bold uppercase tracking-wider">Capacity</Th>
                                    {showActions && (
                                        <Th className="text-center py-3.5 px-4 text-xs !font-bold uppercase tracking-wider">Actions</Th>
                                    )}
                                </tr>
                            </THead>
                            <TBody>
                                {!canGet ? (
                                    <Tr>
                                        <Td colSpan={showActions ? 4 : 3} className="text-center py-16">
                                            <div className="flex flex-col items-center justify-center text-slate-400">
                                                <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center !mb-3">
                                                    <Lock size={22} className="text-slate-500" />
                                                </div>
                                                <p className="!font-semibold text-slate-800 text-base !mb-1">Access Restricted</p>
                                                <p className="text-xs text-slate-500 max-w-xs">You do not have permission to view sections.</p>
                                            </div>
                                        </Td>
                                    </Tr>
                                ) : sections.length === 0 ? (
                                    <Tr>
                                        <Td colSpan={showActions ? 4 : 3} className="text-center py-12 text-sm !font-medium text-primary">
                                            No sections added for this class yet.
                                        </Td>
                                    </Tr>
                                ) : (
                                    sections.map((section) => (
                                        <Tr key={section._id}>
                                            <Td className='text-center'>{section.name}</Td>
                                            <Td className='text-center'>{section.roomNumber ?? '—'}</Td>
                                            <Td className='text-center'>{section.capacity ?? '—'}</Td>
                                            {showActions && (
                                                <Td>
                                                    <div className="flex justify-end gap-1">
                                                        {canUpdate && (
                                                            <button
                                                                type="button"
                                                                onClick={() => openEditModal(section)}
                                                                aria-label={`Edit ${section.name}`}
                                                                className="p-1.5 rounded text-muted hover:text-primary hover:bg-primary-chip transition-colors"
                                                            >
                                                                <Pencil size={15} />
                                                            </button>
                                                        )}
                                                        {canDelete && (
                                                            <button
                                                                type="button"
                                                                onClick={() => handleDelete(section)}
                                                                aria-label={`Delete ${section.name}`}
                                                                className="p-1.5 rounded text-muted hover:text-danger hover:bg-danger-soft transition-colors"
                                                            >
                                                                <Trash2 size={15} />
                                                            </button>
                                                        )}
                                                    </div>
                                                </Td>
                                            )}
                                        </Tr>
                                    ))
                                )}
                            </TBody>
                        </TableContainer>
                    )}
                </>
            )}

            <SideModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                title={editingSection ? 'Edit section' : `Add section to ${selectedClass?.name}`}
                actions={
                    <Button size="sm" onClick={handleSave} isLoading={isSaving}>
                        Save
                    </Button>
                }
            >
                <div className="flex flex-col gap-4">
                    <Input
                        label="Section name"
                        required
                        value={form.name}
                        onChange={(e) => {
                            setForm((prev) => ({ ...prev, name: e.target.value }))
                            setNameError(undefined)
                        }}
                        error={nameError}
                        placeholder="A"
                    />
                    <Input
                        label="Room number"
                        optional
                        value={form.roomNumber}
                        onChange={(e) => setForm((prev) => ({ ...prev, roomNumber: e.target.value }))}
                        placeholder="101"
                    />
                    <Input
                        label="Capacity"
                        type="number"
                        optional
                        value={form.capacity}
                        onChange={(e) => setForm((prev) => ({ ...prev, capacity: e.target.value }))}
                        placeholder="40"
                        helperText="Maximum number of students"
                    />
                </div>
            </SideModal>
        </div>
    )
}