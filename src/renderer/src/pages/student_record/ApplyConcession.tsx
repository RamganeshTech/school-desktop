import React, { useState, useEffect } from 'react'
import { Info, IndianRupee, Percent } from 'lucide-react'

// UI Components
import { Button } from '@renderer/shared/ui/Button'
import { Input } from '@renderer/shared/ui/Input'
import { SideModal } from '@renderer/shared/ui/SideModal'
import { toast } from '@renderer/shared/ui/ToastContext'
import { Label } from '@renderer/shared/ui/Label'

interface ApplyConcessionProps {
    isOpen: boolean
    onClose: () => void
    mode: 'apply' | 'update'
    record: any
    schoolId: string
    selectedAcademicYear: string
    onSuccess: () => void // Triggers refetch/loadRecordData
}

interface ConcessionFormState {
    type: 'amount' | 'percentage'
    value: string
    remark: string
    busPoint: string
}

export default function ApplyConcession({
    isOpen,
    onClose,
    mode,
    record,
    schoolId,
    selectedAcademicYear,
    onSuccess
}: ApplyConcessionProps) {
    // --- State ---
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [concessionFile, setConcessionFile] = useState<File | null>(null)
    
    const [concessionData, setConcessionData] = useState<ConcessionFormState>({
        type: 'amount',
        value: '',
        remark: '',
        busPoint: ''
    })

    const isRecordCreated = !!record?._id

    // --- Sync Data on Open ---
    useEffect(() => {
        if (isOpen && record) {
            setConcessionData({
                type: record.concession?.type || 'amount',
                value: record.concession?.value || '',
                remark: record.concession?.remark || '',
                busPoint: record.busPoint?.routeName || record.busPoint || ''
            })
            setConcessionFile(null) // Reset file on open
        }
    }, [isOpen, record])

    // --- Submit Handler ---
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        if (!record || !schoolId) return
        if (!selectedAcademicYear) {
            return toast.error("Academic Year is missing")
        }

        const isVerified = !!record.concession?.approvedBy

        // 1. Proof is mandatory ONLY for new applications
        if (mode === 'apply' && !concessionFile) {
            return toast.error("Proof document is mandatory.")
        }

        setIsSubmitting(true)

        try {
            const targetStudentId = typeof record.studentId === 'object' ? record.studentId._id : record.studentId

            // 2. Prepare the file payload if a file was selected
            let proofFilePayload: any = null
            if (concessionFile) {
                const fileBuffer = await concessionFile.arrayBuffer()
                proofFilePayload = {
                    path: (concessionFile as any).path || '',
                    fileBuffer: new Uint8Array(fileBuffer),
                    originalName: concessionFile.name,
                    mimeType: concessionFile.type,
                    size: concessionFile.size
                }
            }

            if (mode === 'update') {
                // --- UPDATE MODE ---
                // A. Update the text details (type and value)
                await window.api.studentRecord.updateConcessionDetails({
                    schoolId,
                    studentRecordId: record._id,
                    academicYear: selectedAcademicYear,
                    concessionType: concessionData.type as 'amount' | 'percentage',
                    concessionValue: Number(concessionData.value)
                })

                // B. Upload new proof ONLY if a file is provided AND it's not already verified
                if (concessionFile && !isVerified) {
                    await window.api.studentRecord.uploadConcessionProof({
                        schoolId,
                        studentRecordId: record._id,
                        proofFile: proofFilePayload
                    })
                }
                toast.success("Concession updated successfully!")

            } else {
                // --- APPLY MODE ---
                await window.api.studentRecord.applyConcession({
                    schoolId,
                    studentId: targetStudentId,
                    academicYear: selectedAcademicYear,
                    newOld: record.newOld, 
                    concessionType: concessionData.type as 'amount' | 'percentage',
                    concessionValue: Number(concessionData.value),
                    remark: concessionData.remark || null,
                    proofFile: proofFilePayload
                })
                toast.success("Concession applied successfully!")
            }

            onSuccess() 
            onClose()
        } catch (err: any) {
            toast.error(err?.message || `Failed to ${mode} concession.`)
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <SideModal isOpen={isOpen} onClose={onClose} title="Manage Concession">
            <form onSubmit={handleSubmit} className="flex flex-col h-full gap-6 pr-2">
                
                {/* Scrollable Form Content */}
                <div className="flex-1 overflow-y-auto custom-scrollbar flex flex-col gap-5 pr-2">
                    
                    {/* Minimal Update Mode UI */}
                    {mode === 'update' ? (
                        <div className="flex flex-col gap-5">
                            <div className="flex flex-col gap-1.5">
                                <Label>Concession Calculation Type</Label>
                                <div className="flex gap-2">
                                    <label className={`flex-1 flex flex-col items-center justify-center p-3 rounded-xl border-2 cursor-pointer transition-all ${concessionData.type === 'amount' ? 'border-primary bg-primary-soft text-primary' : 'border-border bg-surface text-muted hover:border-primary/30'}`}>
                                        <input type="radio" className="hidden" checked={concessionData.type === 'amount'} onChange={() => setConcessionData({ ...concessionData, type: 'amount' })} />
                                        <IndianRupee size={18} className="mb-1" />
                                        <span className="text-[10px] font-bold uppercase tracking-wider">Flat Amount</span>
                                    </label>
                                    <label className={`flex-1 flex flex-col items-center justify-center p-3 rounded-xl border-2 cursor-pointer transition-all ${concessionData.type === 'percentage' ? 'border-primary bg-primary-soft text-primary' : 'border-border bg-surface text-muted hover:border-primary/30'}`}>
                                        <input type="radio" className="hidden" checked={concessionData.type === 'percentage'} onChange={() => setConcessionData({ ...concessionData, type: 'percentage' })} />
                                        <Percent size={18} className="mb-1" />
                                        <span className="text-[10px] font-bold uppercase tracking-wider">Percentage</span>
                                    </label>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <Input
                                    id="value"
                                    type="number"
                                    label={concessionData.type === 'amount' ? "Discount Amount (₹)" : "Discount Percentage (%)"}
                                    placeholder="e.g., 5000"
                                    value={concessionData.value}
                                    onChange={(e) => setConcessionData({ ...concessionData, value: e.target.value })}
                                    required
                                    min="0"
                                    max={concessionData.type === 'percentage' ? "100" : undefined}
                                />
                            </div>
                        </div>
                    ) : (
                        /* --- Apply Mode UI --- */
                        <div className="flex flex-col gap-5">
                            
                            {/* Warnings */}
                            {!record.classId && (
                                <div className="flex items-start gap-2.5 bg-warning-soft border border-warning/30 rounded-xl p-3.5 shadow-sm">
                                    <Info className="text-warning-800 shrink-0 mt-0.5" size={16} />
                                    <div className="flex flex-col gap-1">
                                        <p className="text-xs font-bold text-heading">Student Not Assigned to Class</p>
                                        <p className="text-[11px] text-muted leading-relaxed font-medium">
                                            Please assign the student to a class by clicking on the <strong>Manage Class</strong> option.
                                        </p>
                                    </div>
                                </div>
                            )}

                            <div className="flex items-start gap-2.5 bg-primary-soft border border-primary/20 rounded-xl p-3.5 shadow-sm">
                                <Info className="text-primary shrink-0 mt-0.5" size={16} />
                                <div className="flex flex-col gap-1">
                                    <p className="text-xs font-bold text-heading">Deferred Allocation Rule</p>
                                    <p className="text-[11px] text-muted leading-relaxed font-medium">
                                        This concession will not be applied to the students balance right away. The amount will automatically adjust when you collect their first fee payment.
                                    </p>
                                </div>
                            </div>

                            {/* Type Toggle */}
                            <div className="flex flex-col gap-1.5">
                                <Label>Concession Calculation Type</Label>
                                <div className="flex gap-2">
                                    <label className={`flex-1 flex flex-col items-center justify-center p-3 rounded-xl border-2 cursor-pointer transition-all ${concessionData.type === 'amount' ? 'border-primary bg-primary-soft text-primary shadow-sm' : 'border-border bg-surface text-muted hover:border-primary/30'}`}>
                                        <input type="radio" className="hidden" checked={concessionData.type === 'amount'} onChange={() => setConcessionData({ ...concessionData, type: 'amount' })} />
                                        <IndianRupee size={18} className="mb-1" />
                                        <span className="text-[10px] font-bold uppercase tracking-wider">Flat Amount</span>
                                    </label>
                                    <label className={`flex-1 flex flex-col items-center justify-center p-3 rounded-xl border-2 cursor-pointer transition-all ${concessionData.type === 'percentage' ? 'border-primary bg-primary-soft text-primary shadow-sm' : 'border-border bg-surface text-muted hover:border-primary/30'}`}>
                                        <input type="radio" className="hidden" checked={concessionData.type === 'percentage'} onChange={() => setConcessionData({ ...concessionData, type: 'percentage' })} />
                                        <Percent size={18} className="mb-1" />
                                        <span className="text-[10px] font-bold uppercase tracking-wider">Percentage</span>
                                    </label>
                                </div>
                            </div>

                            {/* Value & Remark Inputs */}
                            <div className="grid grid-cols-2 gap-4">
                                <Input
                                    id="value"
                                    type="number"
                                    label={concessionData.type === 'amount' ? "Discount Amount (₹)" : "Discount Percentage (%)"}
                                    placeholder="e.g., 5000"
                                    value={concessionData.value}
                                    onChange={(e) => setConcessionData({ ...concessionData, value: e.target.value })}
                                    required
                                    min="0"
                                    max={concessionData.type === 'percentage' ? "100" : undefined}
                                />
                                <Input
                                    id="remark"
                                    label="Reason / Category"
                                    placeholder="e.g., Sibling, Staff"
                                    value={concessionData.remark}
                                    onChange={(e) => setConcessionData({ ...concessionData, remark: e.target.value })}
                                    required
                                />
                            </div>

                            {/* File Upload */}
                            {/* <div className="flex flex-col gap-1.5 p-4 border border-border bg-surface rounded-xl shadow-sm">
                                <Label>Upload Proof Document (Optional)</Label>
                                <input
                                    type="file"
                                    onChange={(e) => setConcessionFile(e.target.files ? e.target.files[0] : null)}
                                    className="w-full text-xs text-muted file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:bg-primary-soft file:text-primary file:font-bold file:cursor-pointer cursor-pointer"
                                />
                            </div> */}

                            {/* File Upload (Mandatory) */}
                            <div className="flex flex-col gap-2 p-4 border border-border bg-surface rounded-xl shadow-sm">
                                <Label className="flex items-center gap-1">
                                    Upload Proof Document <span className="text-danger">*</span>
                                </Label>
                                <input
                                    type="file"
                                    accept=".pdf,.png,.jpg,.jpeg"
                                    onChange={(e) => setConcessionFile(e.target.files ? e.target.files[0] : null)}
                                    className="w-full text-xs text-muted file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:bg-primary-soft file:text-primary file:font-bold file:cursor-pointer cursor-pointer"
                                    required
                                />
                            </div>

                            {/* Additional Settings */}
                            <div className="grid grid-cols-2 gap-4 pt-1">
                                <Input 
                                    id="busPoint" 
                                    label="Bus Point Location" 
                                    placeholder="e.g., Main Street" 
                                    value={concessionData.busPoint} 
                                    onChange={(e) => setConcessionData({ ...concessionData, busPoint: e.target.value })} 
                                />
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer Buttons */}
                <div className="pt-5 flex justify-end gap-3 border-t border-border shrink-0">
                    <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
                        Cancel
                    </Button>
                    <Button 
                        type="submit" 
                        variant="primary" 
                        disabled={!record.classId || isSubmitting}
                        title={!record.classId ? "Disabled: Student not assigned to any class" : ""}
                        isLoading={isSubmitting} 
                    >
                        {mode === 'update' ? 'Update Concession' : (isRecordCreated ? 'Apply Concession' : 'Initialize & Apply')}
                    </Button>
                </div>
            </form>
        </SideModal>
    )
}