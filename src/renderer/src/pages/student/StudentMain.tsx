// src/renderer/src/features/students/pages/StudentMain.tsx
import useDebounce from '@renderer/hooks/useDebounce'
import { useRoleCheck } from '@renderer/hooks/useRoleCheck'
import { Button } from '@renderer/shared/ui/Button'
import { Input } from '@renderer/shared/ui/Input'
import { Label } from '@renderer/shared/ui/Label'
import { SearchSelect, SelectOption } from '@renderer/shared/ui/SearchSelect'
import { SideModal } from '@renderer/shared/ui/SideModal'
import { TableContainer, TBody, Td, Th, THead, Tr } from '@renderer/shared/ui/Table'
import { toast } from '@renderer/shared/ui/ToastContext'
import React, { useState, useEffect, useCallback } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
    GraduationCap, Filter, Plus, X, Search,
    Loader2, Circle, Eye, Pencil, Trash2, UserX
} from 'lucide-react'


// ---- Types (mirror src/main/db/repositories/studentRepo.ts) ----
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

interface StoredFile {
    type?: string
    key: string
    url: string
    originalName?: string
    uploadedAt?: string
}

interface StudentOutput {
    _id: string
    schoolId: string
    srId: string | null
    newOld: string | null
    studentName: string
    studentImage?: StoredFile | null
    currentClassId: string | null
    currentSectionId: string | null
    isActive: boolean
    mandatory: StudentMandatory
    nonMandatory: StudentNonMandatory
    profileStatus: string
    createdAt: number
    updatedAt: number
}

// type FormTab = 'basic' | 'mandatory' | 'nonMandatory'

// ---- Config-driven field lists for the tabbed form ----
// type FieldType = 'text' | 'date' | 'select' | 'tel' | 'number'

// interface FieldDef {
//     key: string
//     label: string
//     type?: FieldType
//     options?: SelectOption[]
//     placeholder?: string
// }

// const yesNoOptions: SelectOption[] = [
//     { label: 'Yes', value: 'yes' },
//     { label: 'No', value: 'no' }
// ]

// const MANDATORY_FIELDS: FieldDef[] = [
//     { key: 'fatherName', label: "Father's Name" },
//     { key: 'motherName', label: "Mother's Name" },
//     { key: 'guardianName', label: 'Guardian Name' },
//     { key: 'alternateMobile', label: 'Alternate Mobile', type: 'tel' },
//     { key: 'email', label: 'Email' },
//     { key: 'educationNumber', label: 'Education Number' },
//     { key: 'aadhaarNumber', label: 'Aadhaar Number' },
//     { key: 'aadhaarName', label: 'Name as per Aadhaar' },
//     { key: 'address', label: 'Address' },
//     { key: 'pincode', label: 'Pincode' },
//     { key: 'motherTongue', label: 'Mother Tongue' },
//     {
//         key: 'bloodGroup',
//         label: 'Blood Group',
//         type: 'select',
//         options: ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'].map((bg) => ({
//             label: bg,
//             value: bg
//         }))
//     },
//     { key: 'socialCategory', label: 'Social Category' },
//     { key: 'minorityGroup', label: 'Minority Group' },
//     { key: 'bpl', label: 'BPL', type: 'select', options: yesNoOptions },
//     { key: 'aay', label: 'AAY', type: 'select', options: yesNoOptions },
//     { key: 'ews', label: 'EWS', type: 'select', options: yesNoOptions },
//     { key: 'cwsn', label: 'CWSN', type: 'select', options: yesNoOptions },
//     { key: 'impairments', label: 'Impairments' },
//     { key: 'indian', label: 'Indian Citizen', type: 'select', options: yesNoOptions },
//     { key: 'outOfSchool', label: 'Was Out of School', type: 'select', options: yesNoOptions },
//     { key: 'mainstreamedDate', label: 'Mainstreamed Date', type: 'date' },
//     { key: 'disabilityCert', label: 'Disability Certificate No.' },
//     { key: 'disabilityPercent', label: 'Disability %', type: 'number' }
// ]

// const NON_MANDATORY_FIELDS: FieldDef[] = [
//     { key: 'admissionNumber', label: 'Admission Number' },
//     { key: 'admissionDate', label: 'Admission Date', type: 'date' },
//     { key: 'rollNumber', label: 'Roll Number' },
//     { key: 'mediumOfInstruction', label: 'Medium of Instruction' },
//     { key: 'languagesStudied', label: 'Languages Studied' },
//     { key: 'academicStream', label: 'Academic Stream' },
//     { key: 'subjectsStudied', label: 'Subjects Studied' },
//     { key: 'statusInPreviousYear', label: 'Status in Previous Year' },
//     { key: 'gradeStudiedLastYear', label: 'Grade Studied Last Year' },
//     { key: 'enrolledUnder', label: 'Enrolled Under' },
//     { key: 'previousResult', label: 'Previous Result' },
//     { key: 'marksObtainedPercentage', label: 'Marks Obtained %', type: 'number' },
//     { key: 'daysAttendedLastYear', label: 'Days Attended Last Year', type: 'number' },
//     { key: 'heightInCm', label: 'Height (cm)', type: 'number' },
//     { key: 'weightInKg', label: 'Weight (kg)', type: 'number' },
//     { key: 'distanceToSchool', label: 'Distance to School' },
//     { key: 'parentEducationLevel', label: 'Parent Education Level' },
//     { key: 'facilitiesProvided', label: 'Facilities Provided' },
//     { key: 'facilitiesForCWSN', label: 'Facilities for CWSN' },
//     { key: 'screenedForSLD', label: 'Screened for SLD', type: 'select', options: yesNoOptions },
//     { key: 'sldType', label: 'SLD Type' },
//     { key: 'screenedForASD', label: 'Screened for ASD', type: 'select', options: yesNoOptions },
//     { key: 'screenedForADHD', label: 'Screened for ADHD', type: 'select', options: yesNoOptions },
//     { key: 'isGiftedOrTalented', label: 'Gifted / Talented', type: 'select', options: yesNoOptions },
//     { key: 'participatedInCompetitions', label: 'Participated in Competitions' },
//     { key: 'participatedInActivities', label: 'Participated in Activities' },
//     {
//         key: 'canHandleDigitalDevices',
//         label: 'Can Handle Digital Devices',
//         type: 'select',
//         options: yesNoOptions
//     }
// ]

const defaultFilters = {
    search: '',
    classId: '',
    sectionId: '',
    newOld: '',
    gender: '',
    bloodGroup: '',
    admissionNumber: '',
    admissionDate: '',
    rollNumber: '',
    mobileNumber: ''
}

const emptyFormData = {
    studentName: '',
    newOld: 'new',
    srId: '', // <-- ADD THIS
    basic: { gender: 'Male', dob: '', mobileNumber: '' },
    mandatory: {} as StudentMandatory,
    nonMandatory: {} as StudentNonMandatory
}

// Electron may expose the absolute path on File objects depending on your
// contextIsolation/sandbox setup. If you use webUtils, swap this for
// window.api.files.getPathForFile(file) instead.
function getFilePath(file: File): string {
    return (file as unknown as { path: string }).path
}

export default function StudentMain(): React.JSX.Element {
    // const { schoolId } = useSelector((state: RootState) => state.auth)
    const navigate = useNavigate()
    const location = useLocation()


    const { isParent, isPrincipal, isVicePrincipal, isCorrespondent, isAdmin, isTeacher } =
        useRoleCheck()
    const canCreate = !isParent && !isVicePrincipal
    const canDelete = isCorrespondent || isAdmin || isTeacher || isPrincipal
    const canEdit = !isVicePrincipal

    const [schoolId, setSchoolId] = useState<string | null>(null)

    // --- Data state ---
    const [students, setStudents] = useState<StudentOutput[]>([])
    const [classOptions, setClassOptions] = useState<SelectOption[]>([])
    const [sectionOptions, setSectionOptions] = useState<SelectOption[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [isError, setIsError] = useState(false)

    // --- Filters ---
    const [searchInput, setSearchInput] = useState('')
    const debouncedSearch = useDebounce(searchInput, 400)
    const [filters, setFilters] = useState(defaultFilters)
    const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false)

    // --- Form / modal state ---
    const [isFormOpen, setIsFormOpen] = useState(false)
    const [editingId, setEditingId] = useState<string | null>(null)
    // const [activeTab, setActiveTab] = useState<FormTab>('basic')
    const [formData, setFormData] = useState(emptyFormData)
    const [selectedFile, setSelectedFile] = useState<File | null>(null)
    const [isSaving, setIsSaving] = useState(false)
    const [deletingId, setDeletingId] = useState<string | null>(null)

    const genderOptions: SelectOption[] = [
        { label: 'Male', value: 'Male' },
        { label: 'Female', value: 'Female' },
        { label: 'Other', value: 'Other' }
    ]

    // --- Load classes ---
    useEffect(() => {
        if (!schoolId) return
        window.api.class.getAll(schoolId).then((data: any[]) => {
            setClassOptions(data?.map((c) => ({ label: c.name, value: c._id })) ?? [])
        })
    }, [schoolId])


    useEffect(() => {
        window.api.school.getCurrent().then((school) => {
            if (!school) {
                setIsLoading(false)
                return
            }
            setSchoolId(school._id)
            // loadClasses(school._id)
        })
    }, [])

    // --- Load sections when class filter changes ---
    useEffect(() => {
        if (!schoolId) return
        if (!filters.classId) {
            setSectionOptions([])
            return
        }
        window.api.section.getAllByClass(filters.classId).then((data: any[]) => {
            setSectionOptions(data?.map((s) => ({ label: s.name, value: s._id })) ?? [])
        })
    }, [schoolId, filters.classId])

    // --- Load students ---
    const loadStudents = useCallback(async () => {
        if (!schoolId) return
        setIsLoading(true)
        setIsError(false)
        try {
            const data = await window.api.student.getAll({
                schoolId,
                search: debouncedSearch,
                classId: filters.classId,
                sectionId: filters.sectionId,
                newOld: filters.newOld,
                gender: filters.gender,
                bloodGroup: filters.bloodGroup,
                admissionNumber: filters.admissionNumber,
                admissionDate: filters.admissionDate,
                rollNumber: filters.rollNumber,
                mobileNumber: filters.mobileNumber
            })
            setStudents(data ?? [])
        } catch {
            setIsError(true)
        } finally {
            setIsLoading(false)
        }
    }, [schoolId, debouncedSearch, filters])

    useEffect(() => {
        loadStudents()
    }, [loadStudents])

    const classNameById = (id: string | null) => classOptions.find((c) => c.value === id)?.label
    const sectionNameById = (id: string | null) => sectionOptions.find((s) => s.value === id)?.label

    // --- Filter handlers ---
    const handleFilterChange = (key: keyof typeof filters, value: string) => {
        setFilters((prev) => ({ ...prev, [key]: value }))
    }

    const clearFilters = () => {
        setSearchInput('')
        setFilters(defaultFilters)
    }

    // --- Form handlers ---
    const openCreateForm = () => {
        setFormData(emptyFormData)
        setSelectedFile(null)
        setEditingId(null)
        // setActiveTab('basic')
        setIsFormOpen(true)
    }

    const openEditForm = (student: StudentOutput) => {
        setFormData({
            studentName: student.studentName,
            newOld: student.newOld || 'new',
            basic: {
                gender: student.mandatory?.gender || 'Male',
                dob: student.mandatory?.dob ? student.mandatory.dob.split('T')[0] : '',
                mobileNumber: student.mandatory?.mobileNumber || ''
            },
            srId: student.srId || '', // <-- ADD THIS
            mandatory: student.mandatory || {},
            nonMandatory: student.nonMandatory || {}
        })
        setSelectedFile(null)
        setEditingId(student._id)
        // setActiveTab('basic')
        setIsFormOpen(true)
    }

    const closeForm = () => {
        setIsFormOpen(false)
        setEditingId(null)
    }

    const handleBasicChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { id, value } = e.target
        setFormData((prev) => ({ ...prev, basic: { ...prev.basic, [id]: value } }))
    }

    // const handleMandatoryChange = (key: string, value: string) => {
    //     setFormData((prev) => ({ ...prev, mandatory: { ...prev.mandatory, [key]: value } }))
    // }

    // const handleNonMandatoryChange = (key: string, value: string) => {
    //     setFormData((prev) => ({ ...prev, nonMandatory: { ...prev.nonMandatory, [key]: value } }))
    // }

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files?.[0]) setSelectedFile(e.target.files[0])
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        const mobile = formData.basic.mobileNumber
        if (mobile && !/^\d{10}$/.test(mobile)) {
            toast.error('Mobile number must be exactly 10 digits.')
            return
        }
        if (!formData.studentName.trim()) {
            toast.error('Student Name is Mandatory.')
            return
        }

        setIsSaving(true)
        try {
            const imageArgs = selectedFile
                ? {
                    imagePath: getFilePath(selectedFile),
                    imageOriginalName: selectedFile.name,
                    imageMimeType: selectedFile.type
                }
                : {}

            if (editingId) {
                await window.api.student.update(editingId, {
                    studentName: formData.studentName,
                    srId: formData.srId, // <-- ADD THIS
                    newOld: formData.newOld,
                    mandatory: { ...formData.mandatory, ...formData.basic },
                    nonMandatory: formData.nonMandatory,
                    ...imageArgs
                })
                toast.success('Updated Successfully!')
            } else {
                await window.api.student.create({
                    schoolId: schoolId!,
                    studentName: formData.studentName,
                    newOld: formData.newOld,
                    srId: formData.srId, // <-- ADD THIS
                    gender: formData.basic.gender,
                    dob: formData.basic.dob,
                    mobileNumber: formData.basic.mobileNumber,
                    mandatory: formData.mandatory,
                    nonMandatory: formData.nonMandatory,
                    ...imageArgs
                })
                toast.success('Created Successfully!')
            }
            await loadStudents()
            closeForm()
        } catch (error: any) {
            toast.error(error?.message || 'Operation Failed')
        } finally {
            setIsSaving(false)
        }
    }

    const handleDelete = async (id: string, name: string) => {
        if (!window.confirm(`Are you sure you want to delete student "${name}"?`)) return
        setDeletingId(id)
        try {
            await window.api.student.delete(id)
            await loadStudents()
            toast.success('Deleted Successfully!')
        } catch (error: any) {
            toast.error(error?.message || 'Failed to delete student')
        } finally {
            setDeletingId(null)
        }
    }


    const isChild = location.pathname.includes('profile')
    if (isChild) return <Outlet />

    const getProfileStatusConfig = (status?: string) => {
        if (!status) {
            return { label: 'Unknown', bg: 'bg-surface', border: 'border-border', text: 'text-muted' }
        }
        const spaced = status.replace(/_/g, ' ')
        const formattedLabel = spaced.charAt(0).toUpperCase() + spaced.slice(1).toLowerCase()

        switch (status.toLowerCase()) {
            case 'completed':
                return { label: formattedLabel, bg: 'bg-success/10', border: 'border-success/20', text: 'text-success' }
            case 'profile_pending':
                return { label: formattedLabel, bg: 'bg-warning/10', border: 'border-warning/20', text: 'text-warning' }
            case 'created':
                return { label: formattedLabel, bg: 'bg-primary/10', border: 'border-primary/20', text: 'text-primary' }
            case 'rejected':
                return { label: formattedLabel, bg: 'bg-danger/10', border: 'border-danger/20', text: 'text-danger' }
            default:
                return { label: formattedLabel, bg: 'bg-surface', border: 'border-border', text: 'text-muted' }
        }
    }

    // const renderField = (
    //     field: FieldDef,
    //     value: string,
    //     onChange: (key: string, value: string) => void
    // ) => {
    //     if (field.type === 'select' && field.options) {
    //         return (
    //             <SearchSelect
    //                 key={field.key}
    //                 label={field.label}
    //                 options={field.options}
    //                 value={value ?? ''}
    //                 onChange={(opt) => onChange(field.key, String(opt.value))}
    //                 placeholder={`Select ${field.label}`}
    //             />
    //         )
    //     }
    //     return (
    //         <Input
    //             key={field.key}
    //             id={field.key}
    //             type={field.type === 'date' ? 'date' : field.type === 'tel' ? 'tel' : field.type === 'number' ? 'number' : 'text'}
    //             label={field.label}
    //             placeholder={field.placeholder}
    //             value={value ?? ''}
    //             onChange={(e) => onChange(field.key, e.target.value)}
    //         />
    //     )
    // }

    return (
        <div className="w-full h-full flex flex-col p-2 gap-4 overflow-hidden">
            {/* --- Header --- */}
            <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0 px-2">
                <div>
                    <h1 className="text-xl lg:text-2xl !font-bold text-foreground flex items-center gap-3">
                        <GraduationCap className="text-primary" strokeWidth={2.5} size={24} />
                        Student Directory
                    </h1>
                    <p className="text-xs lg:text-sm text-muted mt-1">
                        Manage and filter all registered students across the school.
                    </p>
                </div>

                <div className="flex gap-2 justify-between items-center">
                    <div className="w-full sm:w-auto lg:hidden">
                        <Button
                            variant="outline"
                            className="w-full justify-center"
                            leftIcon={<Filter size={16} />}
                            onClick={() => setIsMobileFilterOpen(true)}
                        >
                            Filters
                        </Button>
                    </div>

                    {canCreate && (
                        <Button onClick={openCreateForm} leftIcon={<Plus size={16} />} variant="primary">
                            <span className="hidden md:block">Create Student</span>
                            <span className="block md:hidden">Create</span>
                        </Button>
                    )}
                </div>
            </header>

            {/* --- Layout --- */}
            <div className="flex-1 flex flex-col lg:flex-row gap-2 h-[calc(100%-80px)] relative">
                {isMobileFilterOpen && (
                    <div
                        className="fixed inset-0 bg-black/40 z-40 lg:hidden backdrop-blur-sm transition-opacity"
                        onClick={() => setIsMobileFilterOpen(false)}
                    />
                )}

                {/* <div
                    className={`
    fixed inset-y-0 left-0 z-30 w-[280px] bg-surface border border-border rounded-xl p-5 flex flex-col gap-5 shadow-2xl transition-transform duration-300 ease-in-out
    lg:static lg:w-[25%] lg:min-w-[250px] lg:shrink-0 lg:rounded-xl lg:shadow-sm lg:translate-x-0 lg:border
    ${isMobileFilterOpen ? 'translate-x-0' : '-translate-x-full'}
    overflow-y-auto custom-scrollbar
`}
                >
                    <div className="flex items-center justify-between lg:block border-b border-border pb-2">
                        <h3 className="font-semibold text-foreground flex items-center gap-2">
                            <Filter className="text-muted" size={16} /> Advanced Filters
                        </h3>
                        <button className="lg:hidden text-muted" onClick={() => setIsMobileFilterOpen(false)}>
                            <X size={16} />
                        </button>
                    </div>

                    <div className="flex flex-col gap-2 ">
                        <Input
                            id="search"
                            label="Search Records"
                            placeholder="Name or SR ID..."
                            leftIcon={<Search size={16} />}
                            value={searchInput}
                            onChange={(e) => setSearchInput(e.target.value)}
                        />

                        <div className="grid grid-cols-2 gap-3">
                            <SearchSelect
                                label="Class"
                                options={classOptions}
                                value={filters.classId}
                                onChange={(opt) => handleFilterChange('classId', String(opt.value))}
                                placeholder="Select Class..."
                            />
                            <SearchSelect
                                label="Section"
                                options={sectionOptions}
                                value={filters.sectionId}
                                onChange={(opt) => handleFilterChange('sectionId', String(opt.value))}
                                placeholder="Select Section..."
                            />
                        </div>

                        <hr className="border-border border-opacity-50" />

                        <div className="grid grid-cols-2 gap-3">
                            <Input
                                id="rollNumber"
                                label="Roll No"
                                placeholder="e.g. 12"
                                value={filters.rollNumber}
                                onChange={(e) => handleFilterChange('rollNumber', e.target.value)}
                            />
                            <Input
                                id="admissionNumber"
                                label="Admission No"
                                placeholder="e.g. 4520"
                                value={filters.admissionNumber}
                                onChange={(e) => handleFilterChange('admissionNumber', e.target.value)}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <Input
                                id="mobileNumber"
                                label="Mobile Number"
                                placeholder="Search phone..."
                                value={filters.mobileNumber}
                                onChange={(e) => handleFilterChange('mobileNumber', e.target.value)}
                            />
                            <Input
                                id="admissionDate"
                                type="date"
                                label="Admission Date"
                                value={filters.admissionDate}
                                onChange={(e) => handleFilterChange('admissionDate', e.target.value)}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <SearchSelect
                                label="Type"
                                options={[
                                    { label: 'New', value: 'new' },
                                    { label: 'Old', value: 'old' }
                                ]}
                                value={filters.newOld}
                                onChange={(opt) => handleFilterChange('newOld', String(opt.value))}
                                placeholder="New/Old"
                            />
                            <SearchSelect
                                label="Gender"
                                options={genderOptions}
                                value={filters.gender}
                                onChange={(opt) => handleFilterChange('gender', String(opt.value))}
                                placeholder="Gender"
                            />
                        </div>

                        <SearchSelect
                            label="Blood Group"
                            options={['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'].map((bg) => ({
                                label: bg,
                                value: bg
                            }))}
                            value={filters.bloodGroup}
                            onChange={(opt) => handleFilterChange('bloodGroup', String(opt.value))}
                            placeholder="Blood"
                        />
                    </div>

                    <div className="mt-auto pt-4 border-t border-border">
                        <Button variant="outline" className="w-full" onClick={clearFilters}>
                            Clear Filters
                        </Button>
                        <Button
                            variant="primary"
                            className="w-full lg:hidden mt-2"
                            onClick={() => setIsMobileFilterOpen(false)}
                        >
                            Apply
                        </Button>
                    </div>
                </div> */}

                {/* Filters panel */}
                <div
                    className={`
                        fixed inset-y-0 left-0 z-30 w-[280px] bg-surface border border-border rounded-xl p-5 flex flex-col shadow-2xl transition-transform duration-300 ease-in-out
                        lg:static lg:w-[25%] lg:min-w-[260px] lg:shrink-0 lg:shadow-sm lg:translate-x-0
                        ${isMobileFilterOpen ? 'translate-x-0' : '-translate-x-full'}
                        overflow-hidden
                    `}
                >
                    {/* Header */}
                    <div className="flex items-center justify-between border-b border-border-soft pb-2 shrink-0">
                        <h3 className="!!font-medium text-heading tracking-wider flex items-center gap-2">
                            <Filter className="text-primary" size={16} /> Filters
                        </h3>
                        <button className="lg:hidden text-muted hover:text-foreground transition-colors" onClick={() => setIsMobileFilterOpen(false)}>
                            <X size={18} />
                        </button>
                    </div>

                    {/* Scrollable Fields Body */}
                    <div className="flex-1 overflow-y-auto custom-scrollbar py-4 flex flex-col gap-4 pr-1">
                        <Input
                            id="search"
                            label="Search Records"
                            placeholder="Name or SR ID..."
                            leftIcon={<Search size={16} />}
                            value={searchInput}
                            onChange={(e) => setSearchInput(e.target.value)}
                        />

                        <div className="grid grid-cols-2 gap-3">
                            <SearchSelect
                                label="Class"
                                options={classOptions}
                                value={filters.classId}
                                onChange={(opt) => handleFilterChange('classId', String(opt.value))}
                                placeholder="Class..."
                            />
                            <SearchSelect
                                label="Section"
                                options={sectionOptions}
                                value={filters.sectionId}
                                onChange={(opt) => handleFilterChange('sectionId', String(opt.value))}
                                placeholder="Section..."
                            />
                        </div>

                        <hr className="border-border-soft my-1" />

                        <div className="grid grid-cols-2 gap-3">
                            <Input
                                id="rollNumber"
                                label="Roll No"
                                placeholder="e.g. 12"
                                value={filters.rollNumber}
                                onChange={(e) => handleFilterChange('rollNumber', e.target.value)}
                            />
                            <Input
                                id="admissionNumber"
                                label="Admission No"
                                placeholder="e.g. 4520"
                                value={filters.admissionNumber}
                                onChange={(e) => handleFilterChange('admissionNumber', e.target.value)}
                            />
                        </div>

                        <div className="flex flex-col gap-3">
                            <Input
                                id="mobileNumber"
                                label="Mobile Number"
                                placeholder="Search phone..."
                                value={filters.mobileNumber}
                                onChange={(e) => handleFilterChange('mobileNumber', e.target.value)}
                            />
                            <Input
                                id="admissionDate"
                                type="date"
                                label="Admission Date"
                                value={filters.admissionDate}
                                onChange={(e) => handleFilterChange('admissionDate', e.target.value)}
                            />
                        </div>

                        <hr className="border-border-soft my-1" />

                        <div className="grid grid-cols-2 gap-3">
                            <SearchSelect
                                label="Type"
                                options={[
                                    { label: 'New', value: 'new' },
                                    { label: 'Old', value: 'old' }
                                ]}
                                value={filters.newOld}
                                onChange={(opt) => handleFilterChange('newOld', String(opt.value))}
                                placeholder="New/Old"
                            />
                            <SearchSelect
                                label="Gender"
                                options={genderOptions}
                                value={filters.gender}
                                onChange={(opt) => handleFilterChange('gender', String(opt.value))}
                                placeholder="Gender"
                            />
                        </div>

                        <SearchSelect
                            label="Blood Group"
                            options={['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'].map((bg) => ({
                                label: bg,
                                value: bg
                            }))}
                            value={filters.bloodGroup}
                            onChange={(opt) => handleFilterChange('bloodGroup', String(opt.value))}
                            placeholder="Select Blood"
                        />
                    </div>

                    {/* Footer Actions */}
                    <div className="mt-auto pt-4 border-t border-border-soft shrink-0">
                        <Button 
                            variant="outline" 
                            className="w-full bg-surface-hover hover:bg-border-soft border-transparent text-heading transition-colors" 
                            onClick={clearFilters}
                        >
                            Clear Filters
                        </Button>
                        <Button
                            variant="primary"
                            className="w-full lg:hidden mt-2"
                            onClick={() => setIsMobileFilterOpen(false)}
                        >
                            Apply Filters
                        </Button>
                    </div>
                </div>

                {/* Table panel */}
                <div className="flex-1 bg-surface border border-border rounded-xl shadow-sm flex flex-col overflow-hidden">
                    <TableContainer className="h-full overflow-y-auto">
                        <THead className="sticky top-0 z-10 bg-background after:absolute after:bottom-0 after:left-0 after:right-0">
                            {/* <tr> */}
                            <tr className="text-heading uppercase tracking-wider">
                                <Th className="w-16 text-center !font-medium">S.No</Th>
                                <Th className="!font-medium">Name of the Student</Th>
                                <Th className="!font-medium">Name of Parents</Th>
                                <Th className="!font-medium">Mobile Number</Th>
                                <Th className="!font-medium">Class/Section</Th>
                                <Th className="!font-medium">Profile Status</Th>
                                <Th className="text-center !font-medium">Actions</Th>
                            </tr>
                        </THead>
                        <TBody>
                            {isLoading ? (
                                <tr>
                                    <td colSpan={7} className="py-16 text-center">
                                        <div className="flex flex-col items-center justify-center">
                                            <Loader2 className="animate-spin text-primary mb-4" size={32} />
                                            <p className="text-muted text-sm !font-medium">Loading student directory...</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : isError ? (
                                <tr>
                                    <td colSpan={7} className="py-16 text-center">
                                        <div className="bg-danger/10 border border-danger/20 rounded-xl p-6 mx-auto max-w-md">
                                            <p className="text-danger !font-medium">Failed to load students. Please try again.</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : students.length > 0 ? (
                                students.map((student, index) => (
                                    // <Tr key={student._id} className="group hover:bg-background/50 transition-colors">
                                    <Tr key={student._id} className="group border-b border-border-soft hover:bg-surface-hover transition-colors">
                                        <Td className="text-center !font-medium text-muted">{index + 1}</Td>

                                        <Td className="whitespace-normal">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-full !bg-primary-soft !text-primary flex items-center justify-center !font-bold text-sm shrink-0 border border-primary/20 overflow-hidden">
                                                    {student.studentImage?.url ? (
                                                        <img src={student.studentImage.url} alt="profile" className="w-full h-full object-cover" />
                                                    ) : (
                                                        student.studentName?.charAt(0).toUpperCase() || 'S'
                                                    )}
                                                </div>
                                                <div className="max-w-[100px] min-w-0">
                                                    <p className="!font-semibold text-foreground break-words leading-tight">
                                                        {student.studentName}
                                                    </p>
                                                    {/* <p className="text-xs text-muted truncate">{student.srId || 'No SR-ID'}</p> */}
                                                    <p className="text-[11px] font-medium text-muted uppercase tracking-wider mt-0.5 truncate">{student.srId || 'No SR-ID'}</p>
                                                </div>
                                            </div>
                                        </Td>

                                        <Td>
                                            <p className="text-sm text-foreground">
                                                {student.mandatory?.fatherName || 'N/A'} <br />
                                                {student.mandatory?.motherName || 'N/A'}
                                            </p>
                                        </Td>

                                        <Td>
                                            <p className="text-sm text-foreground">{student.mandatory?.mobileNumber || 'N/A'}</p>
                                        </Td>

                                        <Td>
                                            {classNameById(student.currentClassId) || sectionNameById(student.currentSectionId) ? (
                                                <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs !font-medium bg-surface text-muted border border-border">
                                                    {[classNameById(student.currentClassId), sectionNameById(student.currentSectionId)]
                                                        .filter(Boolean)
                                                        .join(' / ')}
                                                </span>
                                            ) : (
                                                <span className="text-xs text-muted italic">Not Assigned</span>
                                            )}
                                        </Td>

                                        <Td>
                                            {(() => {
                                                const statusConfig = getProfileStatusConfig(student.profileStatus)
                                                return (
                                                    <span
                                                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs !font-bold border shadow-sm ${statusConfig.bg} ${statusConfig.border} ${statusConfig.text}`}
                                                    >
                                                        <Circle className={`w-2 ${statusConfig.text}} fill-current h-2`} />
                                                        {statusConfig.label}
                                                    </span>
                                                )
                                            })()}
                                        </Td>

                                        <Td className="text-right">
                                            <div className="flex items-center justify-end gap-1">
                                                <Button variant="outline" size="sm" onClick={() => navigate(`profile/${student._id}`)} title="View Student">
                                                    <Eye size={16} />
                                                </Button>
                                                {canEdit && (
                                                    <Button variant="outline" size="sm" onClick={() => openEditForm(student)} title="Edit Student">
                                                        <Pencil size={16} />
                                                    </Button>
                                                )}
                                                {canDelete && (
                                                    <Button
                                                        variant="danger"
                                                        size={'sm'}
                                                        className="text-danger bg-danger/10"
                                                        onClick={() => handleDelete(student._id, student.studentName)}
                                                        isLoading={deletingId === student._id}
                                                        title="Delete Student"
                                                    >
                                                        <Trash2 size={16} />
                                                    </Button>
                                                )}
                                            </div>
                                        </Td>
                                    </Tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={7} className="py-16 text-center">
                                        <div className="flex flex-col items-center justify-center">
                                            <div className="w-16 h-16 rounded-full bg-background border border-border flex items-center justify-center mb-4 text-muted text-2xl shadow-sm">
                                                <UserX size={32} />
                                            </div>
                                            <h3 className="text-lg !font-medium text-foreground mb-2">No Students Found</h3>
                                            <p className="text-muted text-sm max-w-md">
                                                Adjust your filters or register a new student to see data here.
                                            </p>
                                        </div>
                                    </td>
                                </tr>
                            )}
                        </TBody>
                    </TableContainer>
                </div>
            </div>

            {/* --- Create/Edit SideModal --- */}
            <SideModal isOpen={isFormOpen} onClose={closeForm} title={editingId ? 'Edit Student Profile' : 'Register New Student'}>
                <form onSubmit={handleSubmit} className="flex flex-col h-full">

                    <div className="flex-1 overflow-y-auto space-y-4 pr-1">
                        <div className="flex flex-col gap-3">
                            <div className="flex flex-col gap-1.5">
                                <Label>Profile Picture</Label>
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={handleFileChange}
                                    className="w-full text-sm text-muted file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-primary-soft file:text-primary hover:file:bg-primary-soft/80 cursor-pointer"
                                />
                            </div>

                            {/* <Input
                                    id="studentName"
                                    autoFocus
                                    label="Full Name"
                                    placeholder="Enter student's name"
                                    value={formData.studentName}
                                    onChange={(e) => setFormData((prev) => ({ ...prev, studentName: e.target.value }))}
                                    required
                                /> */}
                                
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <Input
                                    id="srId"
                                    label="SR ID"
                                    placeholder="Enter SR ID"
                                    value={formData.srId}
                                    onChange={(e) => setFormData((prev) => ({ ...prev, srId: e.target.value }))}
                                />
                                <Input
                                    id="studentName"
                                    autoFocus
                                    label="Full Name"
                                    placeholder="Enter student's name"
                                    value={formData.studentName}
                                    onChange={(e) => setFormData((prev) => ({ ...prev, studentName: e.target.value }))}
                                    required
                                />
                            </div>

                            {!editingId && (
                                <div className="grid grid-cols-2 gap-4">
                                    <SearchSelect
                                        label="Gender"
                                        options={genderOptions}
                                        value={formData.basic.gender}
                                        onChange={(opt) =>
                                            setFormData((prev) => ({ ...prev, basic: { ...prev.basic, gender: String(opt.value) } }))
                                        }
                                        placeholder="Select Gender"
                                    />
                                    <Input id="dob" type="date" label="Date of Birth" value={formData.basic.dob} onChange={handleBasicChange} />
                                </div>
                            )}

                            {!editingId && (
                                <Input
                                    id="mobileNumber"
                                    type="tel"
                                    maxLength={10}
                                    label="Mobile Number"
                                    placeholder="9876543210"
                                    value={formData.basic.mobileNumber}
                                    onChange={handleBasicChange}
                                />
                            )}

                            <div className="flex flex-col gap-1.5 pt-2">
                                <Label>Admission Type</Label>
                                <div className="flex gap-4">
                                    <label className="flex items-center gap-2 text-sm text-foreground cursor-pointer">
                                        <input
                                            type="radio"
                                            name="newOld"
                                            value="new"
                                            checked={formData.newOld === 'new'}
                                            onChange={(e) => setFormData((prev) => ({ ...prev, newOld: e.target.value }))}
                                            className="accent-primary"
                                        />
                                        New Admission
                                    </label>
                                    <label className="flex items-center gap-2 text-sm text-foreground cursor-pointer">
                                        <input
                                            type="radio"
                                            name="newOld"
                                            value="old"
                                            checked={formData.newOld === 'old'}
                                            onChange={(e) => setFormData((prev) => ({ ...prev, newOld: e.target.value }))}
                                            className="accent-primary"
                                        />
                                        Old/Continuing
                                    </label>
                                </div>
                            </div>
                        </div>

                        {/* {activeTab === 'mandatory' && (
                            <div className="grid grid-cols-2 gap-4">
                                {MANDATORY_FIELDS.map((field) =>
                                    renderField(field, (formData.mandatory as any)[field.key], handleMandatoryChange)
                                )}
                            </div>
                        )}

                        {activeTab === 'nonMandatory' && (
                            <div className="grid grid-cols-2 gap-4">
                                {NON_MANDATORY_FIELDS.map((field) =>
                                    renderField(field, (formData.nonMandatory as any)[field.key], handleNonMandatoryChange)
                                )}
                            </div>
                        )} */}
                    </div>

                    <div className="mt-4 pt-4 flex justify-end gap-3 border-t border-border shrink-0">
                        <Button type="button" variant="outline" onClick={closeForm}>
                            Cancel
                        </Button>
                        <Button type="submit" variant="primary" isLoading={isSaving}>
                            {editingId ? 'Update Student' : 'Register Student'}
                        </Button>
                    </div>
                </form>
            </SideModal>
        </div>
    )
}