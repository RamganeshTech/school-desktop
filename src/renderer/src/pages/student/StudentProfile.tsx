// src/renderer/src/features/students/pages/StudentProfile.tsx
// import { useRoleCheck } from '@renderer/hooks/useRoleCheck'
import { Button } from '@renderer/shared/ui/Button'
import { Input } from '@renderer/shared/ui/Input'
import { Label } from '@renderer/shared/ui/Label'
import { SearchSelect } from '@renderer/shared/ui/SearchSelect'
import { toast } from '@renderer/shared/ui/ToastContext'
import React, { useEffect, useRef, useState, useCallback } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
const NO_IMAGE = '/no-image.png' // swap for your local asset path

import {
    ArrowLeft, Camera, User, ClipboardList, FolderOpen,
    UploadCloud, Trash2, Loader2, GraduationCap,
    HeartPulse, Save, Pencil, Users
} from 'lucide-react'
import AdmissionFormCompo, { AdmissionFormData } from '../admission/AdmissionFormCompo'
import { DocumentAttachment } from '@renderer/shared/components/DocumentAttachment'
import { authStore } from '@renderer/state/authStore'
import { ImageGallery } from '@renderer/shared/ui/ImageGallery'

// ==========================================
// Types (mirror src/main/db/repositories/studentRepo.ts)
// ==========================================
interface StoredFile {
    type?: string // 'image' | 'pdf' | etc
    key: string
    url: string
    originalName?: string
    uploadedAt?: string
}

interface StudentMandatory {
    gender?: string | null
    dob?: string | null
    educationNumber?: string | null
    motherName?: string | null
    fatherName?: string | null
    guardianName?: string | null
    aadhaarNumber?: string | null
    aadhaarName?: string | null
    address?: string | null
    pincode?: string | null
    mobileNumber?: string | null
    alternateMobile?: string | null
    email?: string | null
    motherTongue?: string | null
    socialCategory?: string | null
    minorityGroup?: string | null
    bpl?: string | null
    aay?: string | null
    ews?: string | null
    cwsn?: string | null
    impairments?: string | null
    indian?: string | null
    outOfSchool?: string | null
    mainstreamedDate?: string | null
    disabilityCert?: string | null
    disabilityPercent?: string | null
    bloodGroup?: string | null
}

interface StudentNonMandatory {
    facilitiesProvided?: string | null
    facilitiesForCWSN?: string | null
    screenedForSLD?: string | null
    sldType?: string | null
    screenedForASD?: string | null
    screenedForADHD?: string | null
    isGiftedOrTalented?: string | null
    participatedInCompetitions?: string | null
    participatedInActivities?: string | null
    canHandleDigitalDevices?: string | null
    heightInCm?: string | null
    weightInKg?: string | null
    distanceToSchool?: string | null
    parentEducationLevel?: string | null
    admissionNumber?: string | null
    admissionDate?: string | null
    rollNumber?: string | null
    mediumOfInstruction?: string | null
    languagesStudied?: string | null
    academicStream?: string | null
    subjectsStudied?: string | null
    statusInPreviousYear?: string | null
    gradeStudiedLastYear?: string | null
    enrolledUnder?: string | null
    previousResult?: string | null
    marksObtainedPercentage?: string | null
    daysAttendedLastYear?: string | null
}

export interface PopulatedClass {
    _id: string
    name: string
    order?: number
    hasSections?: boolean
}

export interface PopulatedSection {
    _id: string
    name: string
    roomNumber?: string | null
    capacity?: number | null
}

interface StudentData {
    _id: string
    schoolId: string
    srId: string | null
    newOld: string | null
    studentName: string
    studentImage?: StoredFile | null
    // currentClassId: string | null
    // currentSectionId: string | null

    currentClassId: string | PopulatedClass | null
    currentSectionId: string | PopulatedSection | null

    isActive: boolean
    mandatory: StudentMandatory
    nonMandatory: StudentNonMandatory
    documents: StoredFile[]
    profileStatus: string
}

type FormCategory = 'basic' | 'mandatory' | 'nonMandatory'

// Electron File.path — swap for webUtils.getPathForFile(file) via preload
// if contextIsolation/sandbox strips `.path` off File objects in your setup.
// function getFilePath(file: File): string {
//     return (file as unknown as { path: string }).path
// }

// ==========================================
// EditableField
// ==========================================
interface EditableFieldProps {
    label: string
    category: 'basic' | 'mandatory' | 'nonMandatory'
    field: string
    type?: string
    isSensitive?: boolean
    studentData: Record<string, any>
    editFormData: Record<string, any>
    isEditing: boolean
    onChange: (category: FormCategory, field: string, value: any) => void
}

const EditableField: React.FC<EditableFieldProps> = ({
    label,
    category,
    field,
    type = 'text',
    isSensitive = false,
    studentData,
    editFormData,
    isEditing,
    onChange
}) => {
    const getValidation = () => {
        switch (field) {
            case 'mobileNumber':
            case 'alternateMobile':
                return { maxLength: 10, inputMode: 'numeric' as const }
            default:
                return {}
        }
    }

    const validation = getValidation()
    const maskSensitiveID = (idStr?: string) =>
        idStr && idStr.length >= 4 ? `********${idStr.slice(-4)}` : 'N/A'

    const value = category === 'basic' ? studentData[field] : studentData[category]?.[field]
    const editValue = category === 'basic' ? editFormData[field] : editFormData[category]?.[field]

    if (!isEditing) {
        let displayValue = value

        if (value && value !== 'null') {
            if (type === 'date') {
                const d = new Date(value)
                if (!isNaN(d.getTime())) {
                    const day = String(d.getDate()).padStart(2, '0')
                    const month = String(d.getMonth() + 1).padStart(2, '0')
                    const year = d.getFullYear()
                    displayValue = `${day}-${month}-${year}`
                }
            } else if (isSensitive) {
                displayValue = maskSensitiveID(value)
            }
        }

        return (
            <div className="flex flex-col">
                <span className="text-[12px] text-primary-active !font-bold uppercase tracking-wider mb-0.5">{label}</span>
                <span className="text-sm !font-medium text-foreground truncate" title={displayValue}>
                    {value && value !== 'null' ? displayValue : <span className="text-muted/40 !font-medium italic">N/A</span>}
                </span>
            </div>
        )
    }

    return (
        <Input
            label={label}
            type={type}
            value={editValue || ''}
            maxLength={validation.maxLength}
            inputMode={validation.inputMode}
            onChange={(e) => {
                const val = e.target.value
                if ((field === 'mobileNumber' || field === 'alternateMobile') && !/^\d*$/.test(val)) return
                onChange(category, field, val)
            }}
        />
    )
}

// ==========================================
// Main Component
// ==========================================
export default function StudentProfile() {
    const { studentId } = useParams()
    const navigate = useNavigate()
    // const { isAdmin, isCorrespondent, isPrincipal, isAccountant, isTeacher } = useRoleCheck()
    // const canUpdate = isAdmin || isCorrespondent || isAccountant || isTeacher || isPrincipal
    // const canDelete = isAdmin || isCorrespondent || isAccountant || isTeacher || isPrincipal

    // Strict store-based permissions
    const canUpdate = authStore.can('studentMain', 'update')
    const canDelete = authStore.can('studentMain', 'delete')


    // --- Data state ---
    const [student, setStudent] = useState<StudentData | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [isError, setIsError] = useState(false)
    const [isSaving, setIsSaving] = useState(false)

    // --- Tabs / edit state ---
    const [activeTab, setActiveTab] = useState<'mandatory' | 'nonMandatory' | 'documents' | 'admission'>('mandatory')
    const [isEditing, setIsEditing] = useState(false)
    const [editForm, setEditForm] = useState<any>({})
    const [selectedFile, setSelectedFile] = useState<File | null>(null)
    const [imagePreview, setImagePreview] = useState<string | null>(null)
    const fileInputRef = useRef<HTMLInputElement>(null)
    const [isSubmittingAdmission, setIsSubmittingAdmission] = useState(false)

    // --- Document upload state ---
    const [selectedFiles, setSelectedFiles] = useState<File[]>([])
    const [isUploadingDocs, setIsUploadingDocs] = useState(false)
    const [deletingDocKey, setDeletingDocKey] = useState<string | null>(null)

    // --- Load student ---
    const loadStudent = useCallback(async () => {
        if (!studentId) return
        setIsLoading(true)
        setIsError(false)
        try {
            const data = await window.api.student.getById(studentId)
            setStudent(data)
        } catch {
            setIsError(true)
        } finally {
            setIsLoading(false)
        }
    }, [studentId])

    useEffect(() => {
        loadStudent()
    }, [loadStudent])

    // Initialize form when entering edit mode
    useEffect(() => {
        if (student && isEditing) {
            setEditForm({
                srId: student.srId || '', // <--- ADD THIS
                newOld: student.newOld || '',
                studentName: student.studentName || '',
                mandatory: { ...student.mandatory },
                nonMandatory: { ...student.nonMandatory }
            })
            setImagePreview(student.studentImage?.url || null)
            setSelectedFile(null)
        }
    }, [student, isEditing])

    // --- Handlers ---
    const handleFieldChange = (category: FormCategory, field: string, value: any) => {
        setEditForm((prev: any) => {
            if (category === 'basic') return { ...prev, [field]: value }
            return { ...prev, [category]: { ...prev[category], [field]: value } }
        })
    }

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (file) {
            setSelectedFile(file)
            setImagePreview(URL.createObjectURL(file))
        }
    }

    const handleFileUploadSubmit = async () => {
        if (!studentId || selectedFiles.length === 0) return
        setIsUploadingDocs(true)
        try {

            const files = await Promise.all(selectedFiles.map(async (f) => {
                const fileBuffer = await f.arrayBuffer()
                return {
                    path: (f as any).path || '', // Fallback path
                    fileBuffer: new Uint8Array(fileBuffer), // 🌟 Send the actual raw data!
                    originalName: f.name,
                    mimeType: f.type
                }
            }))

            // console.log("files frm the forntend ", files)
            await window.api.student.uploadDocuments(studentId, files)
            toast.success('Documents uploaded successfully!')
            setSelectedFiles([])
            await loadStudent()
        } catch (error: any) {
            toast.error(error?.message || 'Upload failed')
        } finally {
            setIsUploadingDocs(false)
        }
    }

    const handleDocumentDelete = async (documentKey: string) => {
        if (!documentKey || !studentId) return
        if (!window.confirm('Are you sure you want to permanently delete this document?')) return

        setDeletingDocKey(documentKey)
        try {
            await window.api.student.deleteDocument(studentId, documentKey)
            toast.success('Document deleted successfully.')
            await loadStudent()
        } catch (error: any) {
            toast.error(error?.message || 'Failed to delete document')
        } finally {
            setDeletingDocKey(null)
        }
    }

    const handleSave = async () => {
        if (!studentId) return

        if (editForm.mandatory?.mobileNumber && !/^\d{10}$/.test(editForm.mandatory.mobileNumber)) {
            toast.error('Invalid mobile number')
            return
        }
        if (editForm.mandatory?.alternateMobile && !/^\d{10}$/.test(editForm.mandatory.alternateMobile)) {
            toast.error('Invalid alternate mobile')
            return
        }
        if (editForm.mandatory?.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(editForm.mandatory.email)) {
            toast.error('Invalid email address')
            return
        }

        setIsSaving(true)
        try {
            // const imageArgs = selectedFile
            //     ? {
            //         imagePath: getFilePath(selectedFile),
            //         imageOriginalName: selectedFile.name,
            //         imageMimeType: selectedFile.type
            //     }
            //     : {}

            if (selectedFile) {
                const imageBuffer = new Uint8Array(await selectedFile.arrayBuffer())
                await window.api.student.uploadProfileImage(studentId, {
                    fileBuffer: imageBuffer,
                    originalName: selectedFile.name,
                    mimeType: selectedFile.type
                })
            }

            await window.api.student.update(studentId, {
                studentName: editForm.studentName,
                srId: editForm.srId, // <--- ADD THIS
                newOld: editForm.newOld,
                mandatory: editForm.mandatory,
                nonMandatory: editForm.nonMandatory,
                // ...imageArgs
            })

            toast.success('Updated Successfully!')
            setIsEditing(false)
            await loadStudent()
        } catch (error: any) {
            toast.error(error?.message || 'Failed to update student')
        } finally {
            setIsSaving(false)
        }
    }


    const handleUpdateAdmissionForm = async (data: AdmissionFormData) => {
        if (!studentId) return
        setIsSubmittingAdmission(true)
        try {
            // 🌟 Format the data to match the strict Partial<AdmissionFormOutput> type
            const formattedUpdates = {
                ...data,
                age: data.age ? Number(data.age) : null, // Fixes the age number mismatch
                status: data.status as "Pending" | "Approved" | "Rejected" | undefined // 🌟 Fixes the status string mismatch
            }

            const res = await window.api.admissionForm.updateDetails({
                identifier: { studentId },
                updates: formattedUpdates // 🌟 Pass the formatted object here
            })

            if (res.ok) {
                toast.success('Admission form updated successfully!')
            } else {
                toast.error(res.message || 'Failed to update form')
            }
        } catch (error: any) {
            toast.error(error?.message || 'Error updating form')
        } finally {
            setIsSubmittingAdmission(false)
        }
    }


    if (isLoading) {
        return (
            <div className="flex-1 flex items-center justify-center">
                <Loader2 className="animate-spin text-primary" size={32} />
            </div>
        )
    }
    if (isError || !student) {
        return <div className="flex-1 flex items-center justify-center text-danger">Failed to load student.</div>
    }

    const fieldProps = {
        studentData: student as unknown as Record<string, any>,
        editFormData: editForm,
        isEditing,
        onChange: handleFieldChange
    }

    const imageDocuments = student.documents.filter((doc) => doc.type === 'image')
    const pdfDocuments = student.documents.filter((doc) => doc.type === 'pdf')

    const galleryImages: any[] = imageDocuments.map((doc: any) => ({
        type: 'image',
        key: doc.key,
        url: doc.url,
        originalName: doc.originalName || 'document',
        uploadedAt: doc.uploadedAt || new Date()
    }));

    const handleGalleryDelete = (img: any) => {
        if (img.key) handleDocumentDelete(img.key);
    };


    return (
        <div className="w-full h-full flex flex-col max-w-[1400px] mx-auto bg-surface rounded-lg shadow-sm border border-border">
            {/* --- Top bar --- */}
            <header className="shrink-0 px-4 py-3 border-b border-border flex flex-col md:flex-row md:items-center justify-between gap-4 bg-background/50">
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => navigate(-1)}
                        className="w-8 h-8 flex items-center justify-center rounded-md hover:bg-border/50 text-muted hover:text-primary transition-colors shrink-0"
                    >
                        <ArrowLeft size={16} />
                    </button>

                    <div className="relative w-12 h-12 rounded-full border border-border bg-primary/5 flex items-center justify-center shrink-0 overflow-hidden group">
                        {isEditing ? (
                            <>
                                <img src={imagePreview || NO_IMAGE} alt="Preview" className="w-full h-full object-cover" />
                                <div
                                    className="absolute inset-0 bg-black/60 flex items-center justify-center cursor-pointer"
                                    onClick={() => fileInputRef.current?.click()}
                                >
                                    <Camera className="text-white" size={12} />
                                </div>
                                <input type="file" ref={fileInputRef} onChange={handleImageChange} accept="image/*" className="hidden" />
                            </>
                        ) : student.studentImage?.url ? (
                            <img src={student.studentImage.url} alt="Student" className="w-full h-full object-cover" />
                        ) : (
                            <User className="text-primary/50" size={24} />
                        )}
                    </div>

                    <div className="flex flex-col justify-center gap-2 ">
                        <div className="flex flex-wrap items-center gap-3">
                            {isEditing ? (
                                <div className="w-48">
                                    <Input
                                        value={editForm.studentName}
                                        onChange={(e) => handleFieldChange('basic', 'studentName', e.target.value)}
                                        // wrapperClassName="w-48 !mb-0"
                                        className="!py-1"
                                    />
                                </div>
                            ) : (
                                <h1 className="text-lg !font-bold text-foreground leading-tight">{student.studentName}</h1>
                            )}

                            {!isEditing && (
                                <div className="flex items-center gap-1.5">
                                    <span
                                        className={`px-1.5 py-0.5 text-[9px] !font-bold uppercase rounded ${student.isActive ? 'bg-success/10 text-success' : 'bg-danger/10 text-danger'
                                            }`}
                                    >
                                        {student.isActive ? 'Active' : 'Inactive'}
                                    </span>
                                    {student.newOld && (
                                        <span className="px-1.5 py-0.5 text-[9px] !font-bold uppercase rounded bg-primary/10 text-primary border border-primary/20">
                                            {student.newOld}
                                        </span>
                                    )}
                                </div>
                            )}
                        </div>

                        <div className="flex items-center gap-3 text-xs text-muted !font-medium mt-0.5">
                            {isEditing ? (
                                <div className="w-32">
                                    <Input
                                        value={editForm.srId || ''}
                                        onChange={(e) => handleFieldChange('basic', 'srId', e.target.value)}
                                        placeholder="SR ID"
                                        className="!py-1"
                                    />
                                </div>
                            ) : (
                                // <div>
                                //     <span className="flex items-center">
                                //         <ClipboardList className="text-muted/60 mr-1" size={14} />
                                //         {student.srId || 'No ID'}
                                //     </span>


                                //     <span className="flex items-center">
                                //         <ClipboardList className="text-muted/60 mr-1" size={14} />
                                //         {typeof student?.currentClassId === 'object' && student?.currentClassId !== null
                                //             ? student.currentClassId.name
                                //             : student?.currentClassId || 'No Class'}
                                //     </span>

                                //     {" - "}

                                //     <span className="flex items-center">
                                //         <ClipboardList className="text-muted/60 mr-1" size={14} />
                                //         {typeof student?.currentSectionId === 'object' && student?.currentSectionId !== null
                                //             ? student.currentSectionId.name
                                //             : student?.currentSectionId || 'No Section'}
                                //     </span>
                                // </div>


                                <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-foreground">
                                    {/* SR ID */}
                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-border bg-muted/30 shadow-xs">
                                        <ClipboardList className="text-muted-foreground" size={13} />
                                        <span>{student?.srId || 'No ID'}</span>
                                    </span>

                                    {/* Class & Section Chip */}
                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-border bg-muted/30 shadow-xs">
                                        <ClipboardList className="text-muted-foreground mr-0.5" size={13} />
                                        <span>
                                            {typeof student?.currentClassId === 'object' && student?.currentClassId !== null
                                                ? student.currentClassId.name
                                                : student?.currentClassId || 'No Class'}
                                        </span>

                                        <span className="text-muted-foreground mx-0.5">-</span>

                                        <span>
                                            {typeof student?.currentSectionId === 'object' && student?.currentSectionId !== null
                                                ? student.currentSectionId.name
                                                : student?.currentSectionId || 'No Section'}
                                        </span>
                                    </span>
                                </div>


                            )}

                            {isEditing && (
                                <div className="flex items-center gap-3 bg-background border border-border px-3 py-1 rounded-lg h-[34px]">
                                    <label className="flex items-center gap-1.5 text-xs !font-medium text-foreground cursor-pointer">
                                        <input
                                            type="radio"
                                            name="newOld"
                                            value="new"
                                            checked={editForm.newOld === 'new'}
                                            onChange={(e) => handleFieldChange('basic', 'newOld', e.target.value)}
                                            className="accent-primary"
                                        />
                                        New
                                    </label>
                                    <label className="flex items-center gap-1.5 text-xs !font-medium text-foreground cursor-pointer">
                                        <input
                                            type="radio"
                                            name="newOld"
                                            value="old"
                                            checked={editForm.newOld === 'old'}
                                            onChange={(e) => handleFieldChange('basic', 'newOld', e.target.value)}
                                            className="accent-primary"
                                        />
                                        Old
                                    </label>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                <div className="flex gap-2">
                    {isEditing ? (
                        <>
                            <Button variant="outline" size="sm" onClick={() => setIsEditing(false)}>
                                Cancel
                            </Button>
                            <Button variant="primary" size="sm" onClick={handleSave} isLoading={isSaving} leftIcon={<Save size={16} />}>
                                Save
                            </Button>
                        </>
                    ) : (
                        canUpdate && (
                            <Button variant="primary" size="sm" onClick={() => setIsEditing(true)} leftIcon={<Pencil size={16} />}>
                                Edit
                            </Button>
                        )
                    )}
                </div>
            </header>

            {/* --- Tabs --- */}
            <div className="shrink-0 flex border-b border-border bg-background/20 px-4 mb-3">
                <button
                    onClick={() => setActiveTab('mandatory')}
                    className={`px-5  py-3  cursor-pointer text-xs !font-bold uppercase tracking-wider transition-colors border-b-2 ${activeTab === 'mandatory' ? 'text-primary border-primary' : 'text-muted border-transparent hover:text-foreground'
                        }`}
                >
                    Mandatory Info
                </button>
                <button
                    onClick={() => setActiveTab('nonMandatory')}
                    className={`px-5  py-3  cursor-pointer text-xs !font-bold uppercase tracking-wider transition-colors border-b-2 ${activeTab === 'nonMandatory' ? 'text-primary border-primary' : 'text-muted border-transparent hover:text-foreground'
                        }`}
                >
                    Non-Mandatory Info
                </button>
                <button
                    onClick={() => setActiveTab('documents')}
                    className={`px-5  py-3  cursor-pointer text-xs flex gap-2  !font-bold uppercase tracking-wider transition-colors border-b-2 whitespace-nowrap ${activeTab === 'documents' ? 'text-primary border-primary' : 'text-muted border-transparent hover:text-foreground'
                        }`}
                >
                    <FolderOpen className="mr-2" size={16} />
                    Documents
                </button>

                <button
                    onClick={() => setActiveTab('admission')}
                    className={`px-5 py-3 cursor-pointer text-xs !font-bold uppercase tracking-wider transition-colors border-b-2 whitespace-nowrap ${activeTab === 'admission' ? 'text-primary border-primary' : 'text-muted border-transparent hover:text-foreground'}`}
                >
                    <ClipboardList className="inline mr-2 -mt-0.5" size={14} /> Admission Form
                </button>

            </div>

            {/* --- Content --- */}
            <div className="flex-1 overflow-y-auto custom-scrollbar p-6">
                {activeTab === 'mandatory' && (
                    <div className="flex flex-col gap-8 w-full">
                        <section>
                            <h3 className="text-sm !font-bold text-primary border-b border-border pb-1.5 !mb-4 uppercase tracking-wider flex items-center gap-2">
                                <User size={16} /> Demographics & Identification
                            </h3>
                            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-4 gap-y-5">
                                {isEditing ? (
                                    <div className="flex flex-col gap-1.5">
                                        <Label>Gender</Label>
                                        <div className="flex gap-3">
                                            {['Male', 'Female'].map((g) => (
                                                <label key={g} className="flex items-center gap-1.5 text-sm text-foreground cursor-pointer">
                                                    <input
                                                        type="radio"
                                                        name="gender"
                                                        value={g}
                                                        checked={editForm.mandatory?.gender === g}
                                                        onChange={(e) => handleFieldChange('mandatory', 'gender', e.target.value)}
                                                        className="accent-primary"
                                                    />
                                                    {g}
                                                </label>
                                            ))}
                                        </div>
                                    </div>
                                ) : (
                                    <EditableField label="Gender" category="mandatory" field="gender" {...fieldProps} />
                                )}

                                <EditableField label="Date of Birth" category="mandatory" field="dob" type="date" {...fieldProps} />

                                {isEditing ? (
                                    <div className="flex flex-col">
                                        <Label>Blood Group</Label>
                                        <SearchSelect
                                            options={['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => ({ label: bg, value: bg }))}
                                            value={editForm.mandatory?.bloodGroup || ''}
                                            onChange={(opt: any) => handleFieldChange('mandatory', 'bloodGroup', opt?.value)}
                                            placeholder="Select"
                                        />
                                    </div>
                                ) : (
                                    <EditableField label="Blood Group" category="mandatory" field="bloodGroup" {...fieldProps} />
                                )}

                                <EditableField label="Mother Tongue" category="mandatory" field="motherTongue" {...fieldProps} />
                                <EditableField label="Social Category" category="mandatory" field="socialCategory" {...fieldProps} />
                                <EditableField label="Minority Group" category="mandatory" field="minorityGroup" {...fieldProps} />
                                <EditableField label="Nationality" category="mandatory" field="indian" {...fieldProps} />
                                <EditableField label="Education No." category="mandatory" field="educationNumber" {...fieldProps} />
                                <EditableField label="Aadhaar Name" category="mandatory" field="aadhaarName" {...fieldProps} />
                                <EditableField label="Aadhaar No." category="mandatory" field="aadhaarNumber" {...fieldProps} />
                            </div>
                        </section>

                        <section>
                            <h3 className="text-sm !font-bold text-primary border-b border-border pb-1.5 !mb-4 uppercase tracking-wider flex items-center gap-2">
                                <Users size={16} />  Contact & Family Details
                            </h3>
                            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-4 gap-y-5">
                                <EditableField label="Father's Name" category="mandatory" field="fatherName" {...fieldProps} />
                                <EditableField label="Mother's Name" category="mandatory" field="motherName" {...fieldProps} />
                                <EditableField label="Guardian's Name" category="mandatory" field="guardianName" {...fieldProps} />
                                <EditableField label="Mobile Number" category="mandatory" field="mobileNumber" {...fieldProps} />
                                <EditableField label="Alternate Mobile" category="mandatory" field="alternateMobile" {...fieldProps} />
                                <EditableField label="Email Address" category="mandatory" field="email" type="email" {...fieldProps} />
                                <div className="col-span-2 xl:col-span-3">
                                    <EditableField label="Residential Address" category="mandatory" field="address" {...fieldProps} />
                                </div>
                                <EditableField label="Pincode" category="mandatory" field="pincode" {...fieldProps} />
                            </div>
                        </section>

                        <section>
                            <h3 className="text-sm !font-bold text-primary border-b border-border pb-1.5 !mb-4 uppercase tracking-wider flex items-center gap-2">
                                <HeartPulse size={16} /> Social Status & CWSN (Medical)
                            </h3>
                            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-4 gap-y-5">
                                <EditableField label="BPL Status" category="mandatory" field="bpl" {...fieldProps} />
                                <EditableField label="AAY Status" category="mandatory" field="aay" {...fieldProps} />
                                <EditableField label="EWS Status" category="mandatory" field="ews" {...fieldProps} />
                                <EditableField label="Out of School" category="mandatory" field="outOfSchool" {...fieldProps} />
                                <EditableField label="Mainstreamed Date" category="mandatory" field="mainstreamedDate" type="date" {...fieldProps} />
                                <EditableField label="CWSN Status" category="mandatory" field="cwsn" {...fieldProps} />
                                <EditableField label="Impairments" category="mandatory" field="impairments" {...fieldProps} />
                                <EditableField label="Disability Cert." category="mandatory" field="disabilityCert" {...fieldProps} />
                                <EditableField label="Disability %" category="mandatory" field="disabilityPercent" {...fieldProps} />
                            </div>
                        </section>
                    </div>
                )}

                {activeTab === 'nonMandatory' && (
                    <div className="flex flex-col gap-8 w-full">
                        <section>
                            <h3 className="text-sm !font-bold text-primary border-b border-border pb-1.5 !mb-4 uppercase tracking-wider flex items-center gap-2">
                                <GraduationCap size={16} /> Enrollment & Academics
                            </h3>

                            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-4 gap-y-5">
                                <EditableField label="Admission No." category="nonMandatory" field="admissionNumber" {...fieldProps} />
                                <EditableField label="Admission Date" category="nonMandatory" field="admissionDate" type="date" {...fieldProps} />
                                <EditableField label="Roll Number" category="nonMandatory" field="rollNumber" {...fieldProps} />
                                <EditableField label="Enrolled Under" category="nonMandatory" field="enrolledUnder" {...fieldProps} />
                                <EditableField label="Instruction Medium" category="nonMandatory" field="mediumOfInstruction" {...fieldProps} />
                                <EditableField label="Academic Stream" category="nonMandatory" field="academicStream" {...fieldProps} />
                                <EditableField label="Languages Studied" category="nonMandatory" field="languagesStudied" {...fieldProps} />
                                <EditableField label="Subjects Studied" category="nonMandatory" field="subjectsStudied" {...fieldProps} />
                                <EditableField label="Grade Last Year" category="nonMandatory" field="gradeStudiedLastYear" {...fieldProps} />
                                <EditableField label="Status Last Year" category="nonMandatory" field="statusInPreviousYear" {...fieldProps} />
                                <EditableField label="Previous Result" category="nonMandatory" field="previousResult" {...fieldProps} />
                                <EditableField label="Marks (%)" category="nonMandatory" field="marksObtainedPercentage" {...fieldProps} />
                                <EditableField label="Days Attended" category="nonMandatory" field="daysAttendedLastYear" {...fieldProps} />
                            </div>
                        </section>

                        <section>
                            <h3 className="text-sm !font-bold text-primary border-b border-border pb-1.5 !mb-4 uppercase tracking-wider flex items-center gap-2">
                                <ClipboardList size={16} /> UDISE & Health Screenings
                            </h3>
                            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-4 gap-y-5">
                                <EditableField label="Height (cm)" category="nonMandatory" field="heightInCm" type="number" {...fieldProps} />
                                <EditableField label="Weight (kg)" category="nonMandatory" field="weightInKg" type="number" {...fieldProps} />
                                <EditableField label="Distance to School" category="nonMandatory" field="distanceToSchool" {...fieldProps} />
                                <EditableField label="Parent Ed. Level" category="nonMandatory" field="parentEducationLevel" {...fieldProps} />
                                <EditableField label="Gifted/Talented" category="nonMandatory" field="isGiftedOrTalented" {...fieldProps} />
                                <EditableField label="Screened for SLD" category="nonMandatory" field="screenedForSLD" {...fieldProps} />
                                <EditableField label="SLD Type" category="nonMandatory" field="sldType" {...fieldProps} />
                                <EditableField label="Screened for ASD" category="nonMandatory" field="screenedForASD" {...fieldProps} />
                                <EditableField label="Screened for ADHD" category="nonMandatory" field="screenedForADHD" {...fieldProps} />
                                <EditableField label="Competitions" category="nonMandatory" field="participatedInCompetitions" {...fieldProps} />
                                <EditableField label="Activities" category="nonMandatory" field="participatedInActivities" {...fieldProps} />
                                <EditableField label="Digital Devices" category="nonMandatory" field="canHandleDigitalDevices" {...fieldProps} />
                                <div className="col-span-2">
                                    <EditableField label="Facilities Provided" category="nonMandatory" field="facilitiesProvided" {...fieldProps} />
                                </div>
                                <div className="col-span-2">
                                    <EditableField label="Facilities for CWSN" category="nonMandatory" field="facilitiesForCWSN" {...fieldProps} />
                                </div>
                            </div>
                        </section>
                    </div>
                )}

                {activeTab === 'documents' && (
                    <div className="flex flex-col gap-8 w-full">
                        {canUpdate && (
                            <section>
                                <h3 className="text-sm !font-bold text-primary border-b border-border pb-1.5 !mb-4 uppercase tracking-wider flex items-center gap-2">
                                    <UploadCloud size={16} /> Upload New Documents
                                </h3>

                                <div className="bg-surface border-2 border-dashed border-border rounded-xl p-6 transition-colors hover:border-primary/50 relative">
                                    <input
                                        type="file"
                                        multiple
                                        id="doc-upload"
                                        className="hidden"
                                        onChange={(e) => setSelectedFiles(Array.from(e.target.files || []))}
                                    />
                                    <label htmlFor="doc-upload" className="flex flex-col items-center justify-center cursor-pointer text-center w-full">
                                        <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-3">
                                            <UploadCloud className="text-primary" size={24} />
                                        </div>
                                        <span className="text-sm !font-semibold text-foreground">Click to browse files</span>
                                        <span className="text-xs text-muted mt-1">Attach admission forms, fee receipts, TCs, or certificates.</span>
                                    </label>

                                    {selectedFiles.length > 0 && (
                                        <div className="mt-6 pt-5 border-t border-border">
                                            <p className="text-xs !font-bold text-muted uppercase tracking-wider mb-3">
                                                Selected Files ({selectedFiles.length})
                                            </p>
                                            <ul className="flex flex-col gap-2 !mb-4">
                                                {selectedFiles.map((f, idx) => (
                                                    <li key={idx} className="flex items-center gap-3 text-sm bg-background border border-border px-3 py-2 rounded-lg">
                                                        <i className={`fas ${f.type.includes('pdf') ? 'fa-file-pdf text-danger' : 'fa-image text-primary'}`}></i>
                                                        <span className="truncate flex-1 text-foreground !font-medium">{f.name}</span>
                                                        <span className="text-xs text-muted">{(f.size / 1024 / 1024).toFixed(2)} MB</span>
                                                    </li>
                                                ))}
                                            </ul>
                                            <div className="flex justify-end gap-3">
                                                <Button variant="outline" size="sm" onClick={() => setSelectedFiles([])}>
                                                    Clear
                                                </Button>
                                                <Button
                                                    variant="primary"
                                                    size="sm"
                                                    onClick={handleFileUploadSubmit}
                                                    isLoading={isUploadingDocs}
                                                    leftIcon={<UploadCloud className="text-primary" size={24} />}
                                                >
                                                    Upload Files
                                                </Button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </section>
                        )}

                        <section>
                            <h3 className="text-sm !font-bold text-primary border-b border-border pb-1.5 !mb-4 uppercase tracking-wider flex items-center gap-2">
                                <i className="fas fa-archive"></i> Student Records & Files
                            </h3>

                            {student.documents.length === 0 ? (
                                <div className="flex flex-col items-center justify-center py-10 bg-background/50 rounded-xl border border-border border-dashed">
                                    <FolderOpen className="text-muted/30 mb-3" size={40} />
                                    <p className="text-sm !font-medium text-muted">No documents uploaded yet.</p>
                                </div>
                            ) : (
                                <div className="flex flex-col gap-8">
                                    {/* {imageDocuments.length > 0 && (
                                        <div>
                                            <p className="text-xs !font-bold text-muted uppercase tracking-wider mb-3">Image Records</p>
                                            <div className="flex flex-wrap gap-3">
                                                {imageDocuments.map((doc) => (
                                                    <div
                                                        key={doc.key}
                                                        className="relative group w-full sm:w-48 md:w-52 h-32 sm:h-40 rounded-xl overflow-hidden border border-border bg-background"
                                                    >
                                                        <a href={doc.url} target="_blank" rel="noreferrer">
                                                            <img src={doc.url} alt={doc.originalName || 'document'} className="w-full h-full object-cover" />
                                                        </a>
                                                        {canDelete && (
                                                            <button
                                                                onClick={() => handleDocumentDelete(doc.key)}
                                                                disabled={deletingDocKey === doc.key}
                                                                className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-danger"
                                                                title="Delete Document"
                                                            >
                                                                {deletingDocKey === doc.key ? (
                                                                    <i className="fas fa-spinner fa-spin text-xs"></i>
                                                                ) : (
                                                                    <i className="fas fa-trash-alt text-xs"></i>
                                                                )}
                                                            </button>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )} */}

                                    {galleryImages.length > 0 && (
                                        <div>
                                            <p className="text-xs !font-bold text-muted uppercase tracking-wider mb-3">Image Records</p>
                                            <ImageGallery
                                                images={galleryImages}
                                                {...(canDelete ? { handleDelete: handleGalleryDelete } : {})}
                                                heightClass="h-32 sm:h-40"
                                                widthClass="w-full sm:w-48 md:w-52"
                                            />
                                        </div>
                                    )}

                                    {pdfDocuments.length > 0 && (
                                        <div>
                                            <p className="text-xs !font-bold text-muted uppercase tracking-wider mb-3">PDF Documents</p>
                                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                                {pdfDocuments.map((doc, index) => (
                                                    <div
                                                        key={doc.key || index}
                                                        className="flex items-center gap-2 group"
                                                    >
                                                        {/* Reusable Component for Native Opening */}
                                                        <div className="flex-1 min-w-0">
                                                            <DocumentAttachment
                                                                doc={doc}
                                                                bgClass="bg-danger-soft border-danger/20"
                                                                iconClass="text-danger"
                                                            />
                                                        </div>

                                                        {/* Delete Button */}
                                                        {canDelete && (
                                                            <button
                                                                onClick={() => handleDocumentDelete(doc.key)}
                                                                disabled={deletingDocKey === doc.key}
                                                                className="w-8 h-8 rounded-full bg-surface border border-border flex items-center justify-center text-muted hover:bg-danger-soft hover:text-danger hover:border-danger/30 transition-all shrink-0 shadow-sm opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
                                                                title="Delete Document"
                                                            >
                                                                {deletingDocKey === doc.key ? (
                                                                    <Loader2 className="animate-spin" size={14} />
                                                                ) : (
                                                                    <Trash2 size={14} />
                                                                )}
                                                            </button>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </section>
                    </div>
                )}


                {activeTab === 'admission' && (
                    <div>
                        <AdmissionFormCompo
                            mode="view"
                            studentId={studentId}
                            enableLinking={true}
                            canEdit={canUpdate}
                            onSubmit={handleUpdateAdmissionForm}
                            isSubmitting={isSubmittingAdmission}
                            onLinkSuccess={() => loadStudent()} // Refresh student profile when linked
                        />
                    </div>
                )}
            </div>
        </div>
    )
}