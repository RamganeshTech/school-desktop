import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Info, ArrowRight, Loader2 } from 'lucide-react'

// UI Components
import { Button } from '@renderer/shared/ui/Button'
import { Input } from '@renderer/shared/ui/Input'
import { SearchSelect } from '@renderer/shared/ui/SearchSelect'
import { SideModal } from '@renderer/shared/ui/SideModal'
import { toast } from '@renderer/shared/ui/ToastContext'

// Utils & Hooks
import { useRoleCheck } from '@renderer/hooks/useRoleCheck'
import { getAcademicYears } from '@renderer/lib/getAcademicYears'

interface AssignClassProps {
    isOpen: boolean
    onClose: () => void
    record: any
    schoolId: string
    refetch: () => void
    selectedAcademicYear: string
}

export default function AssignClass({ isOpen, onClose, record, schoolId, refetch, selectedAcademicYear }: AssignClassProps) {
    const navigate = useNavigate()
    const { isParent, isTeacher } = useRoleCheck()
    const canShowFeeStructurePage = !isParent && !isTeacher

    // --- Form State ---
    const [assignData, setAssignData] = useState({
        classId: '',
        className: '', 
        sectionId: '',
        sectionName: '', 
        academicYear: selectedAcademicYear,
        rollNumber: ''
    })

    // --- Loading & Interaction States ---
    const [isAssigning, setIsAssigning] = useState(false)
    const [isRemoving, setIsRemoving] = useState(false)
    const [isSectionsLoading, setIsSectionsLoading] = useState(false)

    // --- Data State ---
    const [classesData, setClassesData] = useState<any[]>([])
    const [sectionsData, setSectionsData] = useState<any[]>([])

    // --- Sync Record Data on Open ---
    useEffect(() => {
        if (record && isOpen) {
            setAssignData({
                classId: typeof record.classId === 'object' ? record.classId?._id : (record.classId || ''),
                className: record.className || record.classId?.name || '',
                sectionId: typeof record.sectionId === 'object' ? record.sectionId?._id : (record.sectionId || ''),
                sectionName: record.sectionName || record.sectionId?.name || '',
                academicYear: selectedAcademicYear, // Always default to the currently viewed year
                rollNumber: record.rollNumber || ''
            })
        }
    }, [record, isOpen, selectedAcademicYear])

    // --- Fetch Classes ---
    useEffect(() => {
        if (isOpen && schoolId) {
            window.api.class.getAll(schoolId).then((res) => {
                // Handle both raw array and {ok, data} formats safely
                const data = Array.isArray(res) ? res : (res?.data || [])
                setClassesData(data)
            }).catch(() => toast.error("Failed to load classes"))
        }
    }, [isOpen, schoolId])

    // --- Fetch Sections on Class Change ---
    useEffect(() => {
        if (isOpen && assignData.classId) {
            setIsSectionsLoading(true)
            window.api.section.getAllByClass(assignData.classId)
                .then((res) => {
                    const data = Array.isArray(res) ? res : (res?.data || [])
                    setSectionsData(data)
                })
                .catch(() => toast.error("Failed to load sections"))
                .finally(() => setIsSectionsLoading(false))
        } else {
            setSectionsData([])
        }
    }, [isOpen, assignData.classId])

    // --- Options Mapping ---
    const classOptions = classesData.map((c: any) => ({ label: c.name, value: c._id }))
    const sectionOptions = sectionsData.map((s: any) => ({ label: s.name, value: s._id }))

    // const assignSelectedClassObj = classesData.find((c: any) => c?._id === assignData?.classId)
    // Fallback to true if 'hasSections' is missing on the backend object, 
    // ensuring section dropdown shows if data exists.
    // const assignHasSections = assignSelectedClassObj?.hasSections !== false 
    const assignHasSections = sectionsData.length > 0;

    // --- Submit Handler ---
    const handleAssignSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setIsAssigning(true)
        try {
            const targetStudentId = typeof record?.studentId === 'object' ? record.studentId._id : record?.studentId

            await window.api.studentRecord.assignStudentToClass({
                schoolId,
                studentId: targetStudentId,
                studentName: record?.studentName || record?.studentId?.studentName || '',
                newOld: record?.newOld || 'new',
                academicYear: assignData.academicYear,
                classId: assignData.classId,
                className: assignData.className,
                sectionId: assignData.sectionId || null,
                sectionName: assignData.sectionName || null,
                rollNumber: assignData.rollNumber || null
            })
            
            toast.success("Successfully Assigned!")
            refetch()
            onClose()
        } catch (err: any) {
            toast.error(err?.message || "Failed to assign class.")
        } finally {
            setIsAssigning(false)
        }
    }

    // --- Remove Handler ---
    const handleRemoveClass = async () => {
        if (window.confirm("Are you sure you want to remove the student from this class?")) {
            setIsRemoving(true)
            try {
                const targetStudentId = typeof record?.studentId === 'object' ? record.studentId._id : record?.studentId
                
                await window.api.studentRecord.removeStudentFromClass({
                    schoolId,
                    studentId: targetStudentId,
                    academicYear: assignData.academicYear
                })
                
                toast.success("Removed from class.")
                refetch()
                onClose()
            } catch (err: any) {
                toast.error(err?.message || "Failed to remove from class.")
            } finally {
                setIsRemoving(false)
            }
        }
    }

    return (
        <SideModal isOpen={isOpen} onClose={onClose} title="Assign to Class">
            <form onSubmit={handleAssignSubmit} className="flex flex-col h-full gap-6">
                <div className="flex flex-col gap-4 pr-2">

                    {/* Premium Info Banner */}
                    <div className="flex flex-col gap-3 p-3.5 bg-primary-soft/50 border border-primary/20 rounded-xl text-sm shadow-sm">
                        <div className="flex items-center justify-between gap-4 w-full">
                            <div className="flex items-center gap-2.5">
                                <Info className="text-primary shrink-0" size={18} />
                                <span className="font-bold text-heading">Fee Structure Required</span>
                            </div>

                            {canShowFeeStructurePage && (
                                <Button
                                    type="button"
                                    onClick={() => navigate('/dashboard/fee-structure')}
                                    variant='outline'
                                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] h-8 shrink-0 bg-surface hover:bg-background"
                                >
                                    View Fee Settings
                                    <ArrowRight size={12} />
                                </Button>
                            )}
                        </div>
                        <p className="text-xs sm:text-sm text-muted leading-relaxed pl-[30px]">
                            Please ensure the fee configuration for the selected class is initialized for this academic year before assigning students.
                        </p>
                    </div>

                    <SearchSelect
                        label="Select Class *"
                        options={classOptions}
                        value={assignData.classId}
                        onChange={(o) => setAssignData({
                            ...assignData,
                            classId: String(o?.value || ''),
                            className: String(o?.label || ''),
                            sectionId: '',  // Automatically reset section ID
                            sectionName: '' // Automatically reset section Name
                        })}
                    />

                    {assignHasSections && (
                        <div className="relative animate-in fade-in" key={assignData.classId}>
                            <SearchSelect
                                label="Select Section *"
                                options={sectionOptions}
                                value={assignData.sectionId}
                                onChange={(o) => setAssignData({
                                    ...assignData,
                                    sectionId: String(o?.value || ''),
                                    sectionName: String(o?.label || '')
                                })}
                            />
                            {isSectionsLoading && <Loader2 className="animate-spin absolute right-8 top-[36px] text-muted" size={14} />}
                        </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                        <SearchSelect
                            label="Academic Year *"
                            options={getAcademicYears()}
                            value={assignData.academicYear}
                            onChange={(opt) => setAssignData({ ...assignData, academicYear: String(opt?.value || '') })}
                            placeholder="Academic Year..."
                        />
                        <Input 
                            id="rollNumber" 
                            label="Roll Number (Optional)" 
                            value={assignData.rollNumber} 
                            onChange={(e) => setAssignData({ ...assignData, rollNumber: e.target.value })} 
                        />
                    </div>
                </div>

                <div className="mt-auto pt-6 flex justify-end gap-3 border-t border-border">
                    {record?.classId && (
                        <Button 
                            type="button" 
                            variant="outline" 
                            className="text-danger border-transparent hover:bg-danger-soft mr-auto" 
                            onClick={handleRemoveClass}
                            isLoading={isRemoving}
                            disabled={isAssigning}
                        >
                            Remove from Class
                        </Button>
                    )}
                    <Button type="button" variant="outline" onClick={onClose} disabled={isAssigning || isRemoving}>
                        Cancel
                    </Button>
                    <Button 
                        type="submit" 
                        variant="primary" 
                        isLoading={isAssigning} 
                        disabled={!assignData.classId || isRemoving}
                    >
                        Assign
                    </Button>
                </div>
            </form>
        </SideModal>
    )
}