// src/renderer/src/components/school/AdmissionBookConfiguration.tsx
import { JSX, useCallback, useEffect, useState } from 'react'
import {  Pencil, Trash2, FileText, Loader2, Info } from 'lucide-react'
import { toast } from '@renderer/shared/ui/ToastContext'
import { Button } from '@renderer/shared/ui/Button'
// import { TableContainer, THead, TBody, Tr, Th, Td } from '@renderer/shared/ui/Table'
// import { Badge } from '@renderer/shared/ui/Badge'
import { SideModal } from '@renderer/shared/ui/SideModal'
import { Input } from '@renderer/shared/ui/Input'
import { Toggle } from '@renderer/shared/ui/Toggle'
import { authStore } from '@renderer/state/authStore'
import type { AdmissionBookOutput } from '@renderer/types/admissionBook.types'
import { AdmissionRecord } from './AdmissionRecord'
import { Card, CardContent, CardHeader } from '@renderer/shared/ui/Card'

interface AdmissionBookFormState {
    bookName: string
    startingFormNumber: string
    isActive: boolean
}

const EMPTY_FORM: AdmissionBookFormState = {
    bookName: '',
    startingFormNumber: '',
    isActive: false
}

export function AdmissionBookConfiguration(): JSX.Element {
    const [schoolId, setSchoolId] = useState<string | null>(null)
    const [books, setBooks] = useState<AdmissionBookOutput[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [editingBook, setEditingBook] = useState<AdmissionBookOutput | null>(null)
    const [form, setForm] = useState<AdmissionBookFormState>(EMPTY_FORM)
    const [errors, setErrors] = useState<Record<string, string>>({})
    const [isSaving, setIsSaving] = useState(false)

    const [selectedBookForRecords, setSelectedBookForRecords] = useState<AdmissionBookOutput | null>(null)

    const loadBooks = useCallback(async (sId: string) => {
        try {
            setIsLoading(true)
            const res = await window.api.admissionBook.getAllBySchool(sId)
            if (res.ok && res.data) {
                setBooks(res.data)
            } else {
                toast.error(res.message || 'Could not load admission books')
            }
        } catch {
            toast.error('An error occurred while loading books')
        } finally {
            setIsLoading(false)
        }
    }, [])

    useEffect(() => {
        window.api.school.getCurrent().then((school) => {
            if (!school) {
                setIsLoading(false)
                return
            }
            setSchoolId(school._id)
            loadBooks(school._id)
        })
    }, [loadBooks])

    // const openCreateModal = (): void => {
    //     setEditingBook(null)
    //     setForm({ ...EMPTY_FORM, isActive: true }) // New books default to active visually
    //     setErrors({})
    //     setIsModalOpen(true)
    // }

    const openEditModal = (book: AdmissionBookOutput): void => {
        setEditingBook(book)
        setForm({
            bookName: book.bookName,
            startingFormNumber: book.formNumber,
            isActive: book.isActive
        })
        setErrors({})
        setIsModalOpen(true)
    }

    const handleSave = async (): Promise<void> => {
        const newErrors: Record<string, string> = {}
        if (!form.bookName.trim()) newErrors.bookName = 'Book name is required'
        if (!form.startingFormNumber.trim()) newErrors.startingFormNumber = 'Form sequence number is required'

        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors)
            return
        }

        if (!schoolId) return

        setIsSaving(true)
        try {
            if (editingBook) {
                // Handle standard updates (Name & Status)
                const updateRes = await window.api.admissionBook.update({
                    id: editingBook._id,
                    bookName: form.bookName.trim(),
                    isActive: form.isActive
                })

                if (!updateRes.ok) {
                    toast.error(updateRes.message || 'Failed to update book')
                    setIsSaving(false)
                    return
                }

                // Handle sequence number updates separately if it was changed
                if (form.startingFormNumber.trim() !== editingBook.formNumber) {
                    const seqRes = await window.api.admissionBook.editFormNumber({
                        id: editingBook._id,
                        newFormNumber: form.startingFormNumber.trim()
                    })
                    if (!seqRes.ok) {
                        toast.error(seqRes.message || 'Updated book, but failed to update sequence number')
                    }
                }

                toast.success(updateRes.message || 'Admission book updated successfully')
            } else {
                // Create new book
                const currentUser = authStore.getUser()
                if (!currentUser) {
                    toast.error('You must be logged in to create an admission book')
                    setIsSaving(false)
                    return
                }
                const userId = currentUser?._id || 'unknown'

                const createRes = await window.api.admissionBook.create({
                    schoolId,
                    bookName: form.bookName.trim(),
                    startingFormNumber: form.startingFormNumber.trim(),
                    userId
                })

                if (!createRes.ok) {
                    toast.error(createRes.message || 'Failed to create admission book')
                    setIsSaving(false)
                    return
                }
                toast.success(createRes.message || 'Admission book added successfully')
            }

            setIsModalOpen(false)
            loadBooks(schoolId)
        } catch (error: any) {
            console.log("error form book", error.message)
            toast.error('An unexpected error occurred while saving')
        } finally {
            setIsSaving(false)
        }
    }

    const handleDelete = async (book: AdmissionBookOutput): Promise<void> => {
        if (book.isActive) {
            toast.error('Cannot delete an active Admission Book. Deactivate it first.')
            return
        }

        if (!confirm(`Delete "${book.bookName}"? This cannot be undone.`)) return

        try {
            const res = await window.api.admissionBook.delete(book._id)
            if (res.ok) {
                toast.success(res.message || 'Admission book deleted')
                if (schoolId) loadBooks(schoolId)
            } else {
                toast.error(res.message || 'Could not delete book')
            }
        } catch {
            toast.error('An error occurred while deleting')
        }
    }

    const handleViewForms = (book: AdmissionBookOutput): void => {
        setSelectedBookForRecords(book)
    }

    if (selectedBookForRecords) {
        return (
            <AdmissionRecord
                admissionBook={selectedBookForRecords}
                onBack={() => setSelectedBookForRecords(null)}
            />
        )
    }

    // return (
    //     <div className="w-full max-w-full mx-auto flex flex-col gap-4">
    //         <div className="flex items-center justify-between">
    //             <h2 className="text-lg !font-semibold text-heading">Admission Books</h2>
    //             <Button size="sm" leftIcon={<Plus size={16} />} onClick={openCreateModal}>
    //                 Add Book
    //             </Button>
    //         </div>

    //         {isLoading ? (
    //             <p className="text-sm text-muted text-center py-8">Loading admission books...</p>
    //         ) : books.length === 0 ? (
    //             <p className="text-sm text-muted text-center py-8">No admission books configured yet.</p>
    //         ) : (
    //             <TableContainer ariaLabel="Admission Books list">
    //                 <THead>
    //                     <tr>
    //                         <Th className="text-center w-16">S.No</Th>
    //                         <Th>Book Name</Th>
    //                         <Th>Academic Year</Th>
    //                         <Th>Next Sequence</Th>
    //                         <Th className="text-center">Status</Th>
    //                         <Th className="text-center">Actions</Th>
    //                     </tr>
    //                 </THead>
    //                 <TBody>
    //                     {books.map((book, idx: number) => (
    //                         <Tr key={book._id}>
    //                             <Td className="text-center">{idx + 1}</Td>
    //                             <Td className="!font-medium text-heading">{book.bookName}</Td>
    //                             <Td>{book.academicYear}</Td>
    //                             <Td>
    //                                 <span className="!font-mono text-sm bg-surface-hover px-2 py-1 rounded border border-border">
    //                                     {book.formNumber}
    //                                 </span>
    //                             </Td>
    //                             <Td className="text-center">
    //                                 <Badge variant={book.isActive ? 'success' : 'default'}>
    //                                     {book.isActive ? 'Active' : 'Inactive'}
    //                                 </Badge>
    //                             </Td>
    //                             <Td className="text-center">
    //                                 <div className="flex justify-center gap-1">
    //                                     <button
    //                                         type="button"
    //                                         onClick={() => handleViewForms(book)}
    //                                         title="View Forms"
    //                                         aria-label={`View forms for ${book.bookName}`}
    //                                         className="p-1.5 cursor-pointer rounded text-muted hover:text-primary hover:bg-primary-chip transition-colors"
    //                                     >
    //                                         <FileText size={15} />
    //                                     </button>
    //                                     <button
    //                                         type="button"
    //                                         onClick={() => openEditModal(book)}
    //                                         title="Edit Book"
    //                                         aria-label={`Edit ${book.bookName}`}
    //                                         className="p-1.5 cursor-pointer rounded text-muted hover:text-primary hover:bg-primary-chip transition-colors"
    //                                     >
    //                                         <Pencil size={15} />
    //                                     </button>
    //                                     <button
    //                                         type="button"
    //                                         onClick={() => handleDelete(book)}
    //                                         title="Delete Book"
    //                                         disabled={book.isActive}
    //                                         aria-label={`Delete ${book.bookName}`}
    //                                         className="p-1.5 cursor-pointer rounded text-muted hover:text-danger hover:bg-danger-soft transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
    //                                     >
    //                                         <Trash2 size={15} />
    //                                     </button>
    //                                 </div>
    //                             </Td>
    //                         </Tr>
    //                     ))}
    //                 </TBody>
    //             </TableContainer>
    //         )}

    //         <SideModal
    //             isOpen={isModalOpen}
    //             onClose={() => setIsModalOpen(false)}
    //             title={editingBook ? 'Edit Admission Book' : 'Add Admission Book'}
    //             actions={
    //                 <Button size="sm" onClick={handleSave} isLoading={isSaving}>
    //                     Save
    //                 </Button>
    //             }
    //         >
    //             <div className="flex flex-col gap-5">
    //                 <Input
    //                     label="Book Name"
    //                     required
    //                     value={form.bookName}
    //                     onChange={(e) => {
    //                         setForm((prev) => ({ ...prev, bookName: e.target.value }))
    //                         setErrors((prev) => ({ ...prev, bookName: '' }))
    //                     }}
    //                     error={errors.bookName}
    //                     placeholder="e.g., General Admissions 2026"
    //                     helperText="An internal identifier for this batch of admissions."
    //                 />
    //                 <Input
    //                     label="Sequence Format (Next Form Number)"
    //                     required
    //                     value={form.startingFormNumber}
    //                     onChange={(e) => {
    //                         setForm((prev) => ({ ...prev, startingFormNumber: e.target.value }))
    //                         setErrors((prev) => ({ ...prev, startingFormNumber: '' }))
    //                     }}
    //                     error={errors.startingFormNumber}
    //                     placeholder="e.g., ADM-2026-001"
    //                     helperText="The alphanumeric sequence that will be assigned to the next form."
    //                 />

    //                 {editingBook && (
    //                     <div className="pt-2 border-t border-border mt-2">
    //                         <Toggle
    //                             checked={form.isActive}
    //                             onChange={(checked) => setForm((prev) => ({ ...prev, isActive: checked }))}
    //                             label="Set as Active Book"
    //                         />
    //                         <p className="text-xs text-muted mt-1.5">
    //                             Activating this book will automatically deactivate any currently active book for this academic year.
    //                         </p>
    //                     </div>
    //                 )}
    //             </div>
    //         </SideModal>
    //     </div>
    // )


    return (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 h-full">
            {/* Left Col: Create New Book */}
            <Card className="md:col-span-1 h-fit">
                <CardHeader title="New Admission Book" subtitle="Create a new active sequence." />
                <CardContent>
                    <form 
                        onSubmit={(e) => {
                            e.preventDefault();
                            setEditingBook(null); // Ensure we are in "Create" mode
                            handleSave();
                        }} 
                        className="flex flex-col gap-4"
                    >
                        <Input
                            id="bookName"
                            label="Book Name"
                            placeholder="e.g., General Admissions 2026"
                            value={!editingBook ? form.bookName : ''}
                            onChange={(e) => {
                                if (editingBook) setEditingBook(null); // Switch to create mode if they start typing here
                                setForm((prev) => ({ ...prev, bookName: e.target.value }));
                                setErrors((prev) => ({ ...prev, bookName: '' }));
                            }}
                            error={!editingBook ? errors.bookName : undefined}
                            required
                        />
                        <Input
                            id="startingFormNumber"
                            type="text"
                            label="Starting Form Number"
                            placeholder="e.g., ADM-2026-001"
                            value={!editingBook ? form.startingFormNumber : ''}
                            onChange={(e) => {
                                if (editingBook) setEditingBook(null);
                                setForm((prev) => ({ ...prev, startingFormNumber: e.target.value }));
                                setErrors((prev) => ({ ...prev, startingFormNumber: '' }));
                            }}
                            error={!editingBook ? errors.startingFormNumber : undefined}
                            required
                        />
                        <Button
                            type="submit"
                            variant="primary"
                            fullWidth
                            isLoading={isSaving && !editingBook}
                        >
                            Create & Activate
                        </Button>
                    </form>
                </CardContent>
            </Card>

            {/* Right Col: List of Books */}
            <Card className="md:col-span-2">
                <CardHeader title="Admission Book History" subtitle="Manage previously created admission sequences." />
                <CardContent className="h-full">
                    {isLoading ? (
                        <div className="flex items-center gap-2 text-sm text-muted">
                            <Loader2 className="animate-spin" size={16} /> Loading admission books...
                        </div>
                    ) : books.length === 0 ? (
                        <p className="text-sm text-muted">No admission books configured yet.</p>
                    ) : (
                        <div className="flex flex-col gap-3 overflow-y-auto max-h-[350px] md:max-h-[500px] pr-2 custom-scrollbar">
                            {books.map((book: AdmissionBookOutput) => (
                                <div key={book._id} className="flex flex-col md:flex-row md:items-center justify-between gap-3 md:gap-0 p-3 border border-border rounded-lg bg-surface transition-colors hover:border-primary/30 shadow-sm">
                                    <div className="flex flex-col gap-1">
                                        <h4 className="!font-semibold text-heading text-sm flex items-center gap-2">
                                            {book.bookName}
                                            {book.isActive && <span className="px-2 py-0.5 bg-success-soft text-success text-[10px] uppercase rounded border border-success/20 !font-bold shadow-sm">Active</span>}
                                        </h4>
                                        <p className="text-xs text-muted">
                                            Next Sequence: <span className="!font-bold text-heading bg-background px-1.5 py-0.5 rounded border border-border">#{book.formNumber || "N/A"}</span>
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-2 shrink-0 w-full md:w-auto flex-wrap sm:flex-nowrap">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            type="button"
                                            leftIcon={<Pencil size={14} />}
                                            onClick={() => openEditModal(book)}
                                        >
                                            Edit
                                        </Button>

                                        <Button
                                            variant="outline"
                                            size="sm"
                                            type="button"
                                            leftIcon={<FileText size={14} />}
                                            onClick={() => handleViewForms(book)}
                                        >
                                            Records
                                        </Button>

                                        {!book.isActive && (
                                            <Button
                                                variant="danger"
                                                size="sm"
                                                type="button"
                                                onClick={() => handleDelete(book)}
                                                className="px-2 bg-danger-soft text-danger hover:bg-danger/20 border-danger/20"
                                                title="Delete Book"
                                            >
                                                <Trash2 size={16} />
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* --- EDIT MODAL --- */}
            <SideModal
                isOpen={isModalOpen}
                onClose={() => {
                    setIsModalOpen(false);
                    setTimeout(() => { setEditingBook(null); setForm(EMPTY_FORM); setErrors({}); }, 300);
                }}
                title="Edit Admission Book"
                actions={
                    <Button size="sm" onClick={handleSave} isLoading={isSaving && !!editingBook}>
                        Save Changes
                    </Button>
                }
            >
                <div className="flex flex-col gap-5 overflow-y-auto custom-scrollbar pr-2 pb-4">
                    <div className="bg-primary-soft/50 border border-primary/20 rounded-xl p-4 flex items-start gap-3 shadow-sm">
                        <Info className="text-primary mt-0.5 shrink-0" size={16} />
                        <p className="text-xs text-muted leading-relaxed !font-medium">
                            Updating the sequence number will immediately affect the next form generated. Activating this book requires another book to be active.
                        </p>
                    </div>

                    <Input
                        label="Book Name"
                        required
                        value={form.bookName}
                        onChange={(e) => {
                            setForm((prev) => ({ ...prev, bookName: e.target.value }))
                            setErrors((prev) => ({ ...prev, bookName: '' }))
                        }}
                        error={errors.bookName}
                        placeholder="e.g., General Admissions 2026"
                    />
                    <Input
                        label="Sequence Format (Next Form Number)"
                        required
                        value={form.startingFormNumber}
                        onChange={(e) => {
                            setForm((prev) => ({ ...prev, startingFormNumber: e.target.value }))
                            setErrors((prev) => ({ ...prev, startingFormNumber: '' }))
                        }}
                        error={errors.startingFormNumber}
                        placeholder="e.g., ADM-2026-001"
                    />

                    {editingBook && (
                        <div className="bg-surface border border-border rounded-xl p-4 shadow-sm">
                            <Toggle
                                checked={form.isActive}
                                onChange={(checked) => setForm((prev) => ({ ...prev, isActive: checked }))}
                                label="Set as Active Book"
                                // description="Activating this book will automatically deactivate any currently active book."
                            />
                        </div>
                    )}
                </div>
            </SideModal>
        </div>
    )
}