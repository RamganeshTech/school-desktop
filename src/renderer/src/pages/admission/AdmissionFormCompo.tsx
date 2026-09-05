import React, { useState, useEffect } from 'react'
import { Card, CardHeader, CardContent } from '@renderer/shared/ui/Card'
import { Button } from '@renderer/shared/ui/Button'
import { Input } from '@renderer/shared/ui/Input'
import { toast } from '@renderer/shared/ui/ToastContext'
import { SearchSelect } from '@renderer/shared/ui/SearchSelect'
// import { useRoleCheck } from '@renderer/hooks/useRoleCheck'
import { Loader2, Pencil, CheckCircle, XCircle, Lock } from 'lucide-react'
import { authStore } from '@renderer/state/authStore'

// --- Interfaces ---
export interface AdmissionFormData {
    studentName: string; studentId: string; dob: string; age: string | number; gender: string;
    motherTongue: string; religion: string; community: string; emisNumber: string;
    admissionSoughtFor: string; examinationPassed: string;
    mobileNumber: string; currentAddress: string; permanentAddress: string;
    fatherName: string; fatherEducation: string; fatherOccupation: string;
    motherName: string; motherEducation: string; motherOccupation: string;
    formNumber?: string; status?: string; submittedAt?: string; isSubmitted?: boolean;
}

interface AdmissionFormCompoProps {
    formId?: string
    mode?: 'create' | 'view' | 'edit'
    onSubmit?: (data: AdmissionFormData) => Promise<void>
    onUpdateStatus?: (status: 'Pending' | 'Approved' | 'Rejected') => Promise<void>
    isSubmitting?: boolean
    isUpdatingStatus?: boolean
    canEdit?: boolean
    enableLinking?: boolean
    studentId?: string
    onLinkSuccess?: (linkedFormId: string) => void
    showHeading?: boolean
}

export default function AdmissionFormCompo({
    formId,
    mode: initialMode = 'view',
    onSubmit,
    onUpdateStatus,
    isSubmitting = false,
    isUpdatingStatus = false,
    canEdit = false,
    enableLinking = false,
    studentId,
    onLinkSuccess,
    showHeading = false
}: AdmissionFormCompoProps) {
    // const { isParent } = useRoleCheck()

    const canGet = authStore.can('admission', 'get')
    const canUpdate = authStore.can('admission', 'update')

    // --- State Management ---
    const [currentMode, setCurrentMode] = useState<'create' | 'view' | 'edit'>(initialMode)
    const [schoolId, setSchoolId] = useState<string>('')
    // const [currentAcademicYear, setCurrentAcademicYear] = useState<string>('')
    
    const [formData, setFormData] = useState<AdmissionFormData>({
        studentName: '', studentId: '', dob: '', age: '', gender: '', motherTongue: '', religion: '', community: '', emisNumber: '',
        admissionSoughtFor: '', examinationPassed: '', mobileNumber: '', currentAddress: '', permanentAddress: '',
        fatherName: '', fatherEducation: '', fatherOccupation: '', motherName: '', motherEducation: '', motherOccupation: ''
    })

    const [selectedFormToLink, setSelectedFormToLink] = useState<string>('')
    
    // API Data State
    const [fetchedForm, setFetchedForm] = useState<any>(null)
    const [linkableForms, setLinkableForms] = useState<any[]>([])
    const [isFetchingForm, setIsFetchingForm] = useState(false)
    const [isLinking, setIsLinking] = useState(false)

    // --- Initialization & Data Fetching ---
    const loadInitialData = async () => {

        if (!authStore.can('admission', 'get')) {
            setIsFetchingForm(false)
            return
        }

        try {
            // 1. Get School Info
            const school = await window.api.school.getCurrent()
            if (!school) return
            setSchoolId(school._id)
            // setCurrentAcademicYear(school.currentAcademicYear || '')

            // 2. Fetch Form Data if formId or studentId exists
            if (formId || studentId) {
                setIsFetchingForm(true)
                const res = await window.api.admissionForm.getSingle({ id: formId, studentId })
                if (res.ok && res.data) {
                    setFetchedForm(res.data)
                }
                setIsFetchingForm(false)
            }

            // 3. Fetch Dropdown for Linking (if applicable)
            if (enableLinking && !formId) {
                const dropRes = await window.api.admissionForm.getDropdown({ 
                    schoolId: school._id, 
                    academicYear: school.currentAcademicYear 
                })
                if (dropRes.ok) setLinkableForms(dropRes.data)
            }
        } catch (error) {
            console.error("Failed to load admission form data:", error)
            setIsFetchingForm(false)
        }
    }

    useEffect(() => {
        loadInitialData()
    }, [formId, studentId])

    // --- Sync External Data ---
    useEffect(() => {
        if (fetchedForm) {
            let formattedDob = ''
            if (fetchedForm.dob) {
                formattedDob = new Date(fetchedForm.dob).toISOString().split('T')[0]
            }
            setFormData(prev => ({ ...prev, ...fetchedForm, dob: formattedDob }))
            if (initialMode !== 'create') setCurrentMode('view')
        } else {
            setCurrentMode(initialMode)
        }
    }, [fetchedForm, initialMode])

    const formOptions = linkableForms.map((f: any) => ({
        label: `#${f.formNumber} - ${f.studentName} ${f.mobileNumber ? `(${f.mobileNumber})` : ''}`,
        value: f._id
    }))

    // --- Handlers ---
    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { id, value } = e.target

        if (id === 'mobileNumber') {
            // Strip all non-numeric characters and limit to exactly 10 digits
            const cleanedValue = value.replace(/\D/g, '').slice(0, 10)
            setFormData(prev => ({ ...prev, [id]: cleanedValue }))
            return
        }

        // Default handler for all other inputs
        setFormData(prev => ({ ...prev, [id]: value }))
    }
    
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (onSubmit) {
            await onSubmit(formData)
            if (currentMode === 'edit') setCurrentMode('view')
        }
    }

    const handleLinkAction = async () => {
        if (!selectedFormToLink || !studentId || !schoolId) return
        setIsLinking(true)
        try {
            const res = await window.api.admissionForm.linkStudent({ formId: selectedFormToLink, studentId })
            if (res.ok) {
                toast.success("Admission Form linked successfully!")
                if (onLinkSuccess) onLinkSuccess(selectedFormToLink)
                loadInitialData() // Refresh UI
            } else {
                toast.error(res.message || "Failed to link form.")
            }
        } catch (error: any) {
            toast.error(error.message || "Failed to link form.")
        } finally {
            setIsLinking(false)
        }
    }

    // --- Loading State ---
    if (isFetchingForm) {
        return (
            <div className="flex flex-col items-center justify-center p-12 text-muted animate-in fade-in duration-300">
                <Loader2 className="animate-spin text-primary mb-3" size={32} />
                <p className="text-sm !font-medium">Loading application data...</p>
            </div>
        )
    }

    if (!canGet) {
        return (
            <div className="w-full h-full flex flex-col items-center justify-center text-center text-muted py-16">
                <div className="w-16 h-16 rounded-full bg-surface-hover border border-border flex items-center justify-center mb-4 shadow-sm">
                    <Lock size={28} className="opacity-50" />
                </div>
                <p className="!font-bold text-heading text-lg mb-1">Access Restricted</p>
                <p className="text-sm">You do not have permission to view this admission form.</p>
            </div>
        )
    }


    // ==========================================
    // RENDER: LINKING SECTION
    // ==========================================
    const renderLinkingSection = () => {
        if (!enableLinking || fetchedForm) return null

        return (
            <Card className="mb-6 border-primary-soft bg-primary-soft/10">
                <CardContent className="p-5 flex flex-col md:flex-row items-end gap-4">
                    <div className="flex-1 w-full">
                        <SearchSelect
                            label="Search & Select Existing Application"
                            options={formOptions}
                            value={selectedFormToLink}
                            onChange={(selectedOption) => setSelectedFormToLink(String(selectedOption?.value || ''))}
                            placeholder="Type to search pending applications..."
                        />
                    </div>
                    <Button
                        variant="primary"
                        onClick={handleLinkAction}
                        disabled={!selectedFormToLink}
                        isLoading={isLinking}
                        className="w-full md:w-auto shrink-0"
                    >
                        Link Application
                    </Button>
                </CardContent>
            </Card>
        )
    }

    // ==========================================
    // RENDER: VIEW MODE (READ-ONLY)
    // ==========================================
    if (currentMode === 'view') {
        return (
            <div className="flex flex-col gap-6 w-full animate-in fade-in duration-300">
                {(!formData?.studentId) && renderLinkingSection()}

                {fetchedForm && (
                    <>
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-surface p-4 rounded-xl border border-border shadow-sm gap-4">
                            <div className="flex items-center gap-3">
                                <div>
                                    <h3 className="text-base !font-bold text-heading">Application Data</h3>
                                    <p className="text-xs text-muted mt-0.5">Form No: #{formData.formNumber || 'Pending'}</p>
                                </div>
                                {formData.status && (
                                    <span className={`px-2.5 py-1 text-[10px] uppercase rounded-full tracking-wider !font-bold border ${
                                        formData.status === 'Approved' ? 'bg-success-soft text-success border-success/20' :
                                        formData.status === 'Rejected' ? 'bg-danger-soft text-danger border-danger/20' : 
                                        'bg-warning-soft text-warning border-warning/20'
                                    }`}>
                                        {formData.status}
                                    </span>
                                )}
                            </div>

                            <div className="flex items-center gap-2 w-full sm:w-auto bg-surface-raised p-1.5 rounded-lg border border-border">
                                {onUpdateStatus && formData.status !== 'Rejected' && canUpdate && (
                                    <Button variant="ghost" size="sm" 
                                    leftIcon={<XCircle size={14} className="mr-1.5 text-danger" />}
                                    onClick={() => onUpdateStatus('Rejected')} isLoading={isUpdatingStatus}
                                     className="hover:text-danger hover:bg-danger-soft">
                                         Reject
                                    </Button>
                                )}
                                {onUpdateStatus && formData.status !== 'Approved' && canUpdate && (
                                    <Button variant="ghost" size="sm" onClick={() => onUpdateStatus('Approved')}
                                    
                                    leftIcon={<CheckCircle size={14} className="mr-1.5 text-success" />}
                                    isLoading={isUpdatingStatus} className="hover:text-success hover:bg-success-soft">
                                         Approve
                                    </Button>
                                )}
                                {canEdit && (
                                    <Button variant="primary" size="sm" leftIcon={<Pencil size={14} />} onClick={() => setCurrentMode('edit')}>
                                        Edit
                                    </Button>
                                )}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            <Card>
                                <CardHeader title="Student Details" className="py-3 px-5 bg-surface-raised/50 border-b border-border" />
                                <CardContent className="p-5 flex flex-col gap-2">
                                    <DetailRow label="Name" value={formData.studentName} />
                                    <DetailRow label="Date of Birth" value={formData.dob ? new Date(formData.dob).toLocaleDateString() : ''} />
                                    <DetailRow label="Age / Gender" value={`${formData.age} yrs / ${formData.gender}`} />
                                    <DetailRow label="Mother Tongue" value={formData.motherTongue} />
                                    <DetailRow label="Religion / Community" value={`${formData.religion} / ${formData.community}`} />
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader title="Academic & Contact" className="py-3 px-5 bg-surface-raised/50 border-b border-border" />
                                <CardContent className="p-5 flex flex-col gap-2">
                                    <DetailRow label="Sought For" value={formData.admissionSoughtFor} highlight />
                                    <DetailRow label="Previous Exam" value={formData.examinationPassed} />
                                    <DetailRow label="Mobile Number" value={formData.mobileNumber} />
                                    <DetailRow label="Current Address" value={formData.currentAddress} />
                                </CardContent>
                            </Card>

                            <Card className="lg:col-span-2">
                                <CardHeader title="Parent Information" className="py-3 px-5 bg-surface-raised/50 border-b border-border" />
                                <CardContent className="p-5 grid grid-cols-1 md:grid-cols-2 gap-8">
                                    <div className="flex flex-col gap-2">
                                        <h4 className="!font-bold text-xs text-primary mb-1 uppercase tracking-widest border-b border-border-soft pb-1.5">Father</h4>
                                        <DetailRow label="Name" value={formData.fatherName} />
                                        <DetailRow label="Education" value={formData.fatherEducation} />
                                        <DetailRow label="Occupation" value={formData.fatherOccupation} />
                                    </div>
                                    <div className="flex flex-col gap-2">
                                        <h4 className="!font-bold text-xs text-primary mb-1 uppercase tracking-widest border-b border-border-soft pb-1.5">Mother</h4>
                                        <DetailRow label="Name" value={formData.motherName} />
                                        <DetailRow label="Education" value={formData.motherEducation} />
                                        <DetailRow label="Occupation" value={formData.motherOccupation} />
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    </>
                )}
            </div>
        )
    }

    // ==========================================
    // RENDER: EDIT / CREATE MODE
    // ==========================================
    return (
        <form onSubmit={handleSubmit} className="flex flex-col gap-6 w-full animate-in fade-in duration-300">
            {showHeading && (
                <div className="text-center mb-2 pt-4">
                    <h2 className="text-xl !font-bold text-heading uppercase tracking-widest">Admission Form</h2>
                    <div className="h-1 w-16 bg-primary mx-auto mt-2 rounded-full"></div>
                </div>
            )}

            {(!formData?.studentId) && renderLinkingSection()}

            {!showHeading && (
                <div className="flex justify-between items-center bg-surface p-4 rounded-xl border border-border shadow-sm">
                    <div>
                        <h3 className="text-base !font-bold text-heading">
                            {currentMode === 'edit' ? 'Edit Application Data' : 'New Application Entry'}
                        </h3>
                        <p className="text-xs text-muted mt-0.5">Please fill in all required fields.</p>
                    </div>
                    {currentMode === 'edit' && (
                        <Button type="button" variant="outline" size="sm" onClick={() => {
                            if (fetchedForm) setFormData(fetchedForm)
                            setCurrentMode('view')
                        }}>
                            Discard Changes
                        </Button>
                    )}
                </div>
            )}

            <Card>
                <CardHeader title="1. Student Information" className="py-3 px-5 bg-surface-raised/50 border-b border-border" />
                <CardContent className="p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    <Input id="studentName" label="Student Full Name" required value={formData.studentName} onChange={handleInputChange} />
                    <Input id="dob" type="date" label="Date of Birth" required value={formData.dob} onChange={handleInputChange} />
                    <Input id="age" type="number" label="Age" value={formData.age} onChange={handleInputChange} />
                    
                    <div className="flex flex-col gap-1.5">
                        <label className="text-xs !font-bold text-muted uppercase tracking-wider">Gender *</label>
                        <select id="gender" required value={formData.gender} onChange={handleInputChange} className="w-full px-3 py-2 text-sm bg-surface border border-border rounded-lg outline-none focus:border-primary transition-colors text-body h-10">
                            <option value="">Select</option>
                            <option value="Male">Male</option>
                            <option value="Female">Female</option>
                        </select>
                    </div>
                    
                    <Input id="motherTongue" label="Mother Tongue" value={formData.motherTongue} onChange={handleInputChange} />
                    <Input id="religion" label="Religion" value={formData.religion} onChange={handleInputChange} />
                    <Input id="community" label="Community/Category" value={formData.community} onChange={handleInputChange} />
                    <div className="md:col-span-2">
                        <Input id="emisNumber" label="EMIS / Education Number" value={formData.emisNumber} onChange={handleInputChange} />
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader title="2. Academic & Contact Details" className="py-3 px-5 bg-surface-raised/50 border-b border-border" />
                <CardContent className="p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    <Input id="admissionSoughtFor" label="Admission Sought For" placeholder="e.g., Grade 1" value={formData.admissionSoughtFor} onChange={handleInputChange} />
                    <Input id="examinationPassed" label="Previous Exam Passed" placeholder="e.g., UKG" value={formData.examinationPassed} onChange={handleInputChange} />
                    <Input id="mobileNumber" type="tel" label="Primary Mobile Number" value={formData.mobileNumber} onChange={handleInputChange} />
                    <div className="md:col-span-2 lg:col-span-3">
                        <Input id="currentAddress" label="Current Address" value={formData.currentAddress} onChange={handleInputChange} />
                    </div>
                    <div className="md:col-span-2 lg:col-span-3">
                        <Input id="permanentAddress" label="Permanent Address" value={formData.permanentAddress} onChange={handleInputChange} />
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader title="3. Parent Details" className="py-3 px-5 bg-surface-raised/50 border-b border-border" />
                <CardContent className="p-5 grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="flex flex-col gap-4 bg-background/50 p-4 rounded-xl border border-border-soft">
                        <h4 className="!font-bold text-xs text-primary uppercase tracking-widest border-b border-border pb-2">Father</h4>
                        <Input id="fatherName" label="Name" value={formData.fatherName} onChange={handleInputChange} />
                        <Input id="fatherEducation" label="Education" value={formData.fatherEducation} onChange={handleInputChange} />
                        <Input id="fatherOccupation" label="Occupation" value={formData.fatherOccupation} onChange={handleInputChange} />
                    </div>
                    <div className="flex flex-col gap-4 bg-background/50 p-4 rounded-xl border border-border-soft">
                        <h4 className="!font-bold text-xs text-primary uppercase tracking-widest border-b border-border pb-2">Mother</h4>
                        <Input id="motherName" label="Name" value={formData.motherName} onChange={handleInputChange} />
                        <Input id="motherEducation" label="Education" value={formData.motherEducation} onChange={handleInputChange} />
                        <Input id="motherOccupation" label="Occupation" value={formData.motherOccupation} onChange={handleInputChange} />
                    </div>
                </CardContent>
            </Card>

            <div className="sticky bottom-4 flex justify-end gap-3 bg-surface p-4 rounded-xl border border-border shadow-lg mt-2">
                <Button type="button" variant="outline" onClick={() => setCurrentMode('view')}>
                    Cancel
                </Button>
                <Button type="submit" variant="primary" isLoading={isSubmitting}>
                    {currentMode === 'edit' ? 'Save Application Changes' : 'Submit New Application'}
                </Button>
            </div>
        </form>
    )
}

// --- DetailRow Helper ---
function DetailRow({ label, value, highlight = false }: { label: string, value: string | number | undefined, highlight?: boolean }) {
    return (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between py-2 border-b border-border-soft last:border-0 last:pb-0 gap-1 sm:gap-4">
            <span className="text-[11px] !font-bold text-muted uppercase tracking-wider shrink-0">{label}</span>
            <span className={`text-sm text-body sm:text-right !font-medium ${highlight && value ? 'bg-primary-soft text-primary px-2.5 py-0.5 rounded-md border border-primary/20 !font-bold' : ''}`}>
                {value || '-'}
            </span>
        </div>
    )
}