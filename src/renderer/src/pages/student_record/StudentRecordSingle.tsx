import { useState, useEffect, useCallback, useRef } from 'react'
import { useParams, useNavigate, Outlet, useLocation, useSearchParams } from 'react-router-dom'
// Icons
import {
    ArrowLeft, BookOpen, Tags, IndianRupee, Trash2, CheckCircle,
    AlertCircle, Pen, Check, X, CheckCheck, Clock, Wallet, Loader2,
    Receipt,
    ExternalLink,
    Undo,
    KeyRound, Copy, RefreshCw,
    ShieldCheck, User, Calendar
} from 'lucide-react'

// UI Components
import { Button } from '@renderer/shared/ui/Button'
import { SearchSelect } from '@renderer/shared/ui/SearchSelect'
import { Toggle } from '@renderer/shared/ui/Toggle'
import { toast } from '@renderer/shared/ui/ToastContext'

// Utilities & Hooks
import { useRoleCheck } from '@renderer/hooks/useRoleCheck'
import { getAcademicYears } from '@renderer/lib/getAcademicYears'
import InfoTooltip from '@renderer/shared/ui/InfoTooltip'

// Sub-components (Ensure these are also converted to desktop IPCs later)
import AssignClass from './AssignClass'
import CollectFeeModal from './CollectFeeModal'
import ApplyConcession from './ApplyConcession'
// import CollectFeeModal, { BUS_FEE_HEADS } from './CollectFeeModal'


export function StudentActivationModal({
    isOpen,
    onClose,
    record,
    schoolId,
    onRecordUpdated
}: {
    isOpen: boolean
    onClose: () => void
    record: any
    schoolId: string
    onRecordUpdated: () => void
}) {
    const [copied, setCopied] = useState(false)
    const [isRegenerating, setIsRegenerating] = useState(false)
    const modalRef = useRef<HTMLDivElement>(null)

    // Click outside to close handler
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
                onClose()
            }
        }

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside)
        }
        return () => {
            document.removeEventListener('mousedown', handleClickOutside)
        }
    }, [isOpen, onClose])

    if (!isOpen) return null

    const handleCopy = () => {
        if (!record?.lastActivationCode) return
        navigator.clipboard.writeText(record.lastActivationCode)
        setCopied(true)
        toast.success('Activation code copied!')
        setTimeout(() => setCopied(false), 2000)
    }

    const handleRegenerate = async () => {
        if (!schoolId || !record?._id) return
        setIsRegenerating(true)
        try {
            await window.api.studentRecord.generateUnlockCode({
                schoolId,
                recordId: record._id
            })
            toast.success('New activation code generated!')
            onRecordUpdated()
        } catch (err: any) {
            toast.error(err?.message || 'Failed to regenerate code.')
        } finally {
            setIsRegenerating(false)
        }
    }

    const unlockedModules: string[] = record?.unlockedModules
        ? (typeof record.unlockedModules === 'string' ? JSON.parse(record.unlockedModules) : record.unlockedModules)
        : []

    const generatedBy = record?.lastActivationCodeGeneratedBy
    const generatedAt = record?.lastActivationCodeGeneratedAt

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-in fade-in duration-150">
            <div
                ref={modalRef}
                className="w-full max-w-md bg-surface border border-border rounded-xl shadow-xl overflow-hidden animate-in zoom-in-95 duration-150 flex flex-col"
            >
                {/* Modal Header */}
                <div className="flex items-center justify-between px-5 py-4 border-b border-border bg-surface-raised">
                    <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-primary-soft text-primary flex items-center justify-center">
                            <KeyRound size={15} />
                        </div>
                        <h3 className="font-bold text-sm text-heading tracking-wide">DailyGrades Key</h3>
                    </div>
                    <button
                        onClick={onClose}
                        className="text-muted hover:text-heading p-1 rounded-md transition-colors cursor-pointer"
                    >
                        <X size={16} />
                    </button>
                </div>

                {/* Modal Content */}
                <div className="p-5 flex flex-col gap-4">
                    {record?.lastActivationCode ? (
                        <>
                            {/* Compact Monospace Code Box */}
                            <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-background border border-border font-poppins text-xs shadow-inner">
                                <span className="truncate select-all text-heading !font-medium tracking-wide">
                                    {record.lastActivationCode}
                                </span>
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    className="shrink-0 h-7 w-7 p-0 text-muted hover:text-primary"
                                    onClick={handleCopy}
                                    title="Copy Key"
                                >
                                    {copied ? <Check size={14} className="text-success" /> : <Copy size={14} />}
                                </Button>
                            </div>

                            {/* Minimal Audit Info */}
                            <div className="flex flex-col gap-2 text-[11px] text-muted border-t border-border-soft pt-3">
                                <div className="flex items-center justify-between">
                                    <span className="flex items-center gap-1.5">
                                        <Calendar size={13} className="text-primary/70" /> Issued On
                                    </span>
                                    <span className="!font-semibold text-heading">
                                        {generatedAt ? new Date(Number(generatedAt)).toLocaleDateString() : 'N/A'}
                                    </span>
                                </div>

                                <div className="flex items-center justify-between">
                                    <span className="flex items-center gap-1.5">
                                        <User size={13} className="text-primary/70" /> Generated By
                                    </span>
                                    <span className="!font-semibold text-heading flex items-center gap-1">
                                        {generatedBy?.userName || 'Auto / System'}
                                        {generatedBy?.role && (
                                            <span className="text-[9px] px-1.5 py-0.2 rounded bg-surface-raised border border-border text-muted !font-bold uppercase">
                                                {generatedBy.role}
                                            </span>
                                        )}
                                    </span>
                                </div>
                            </div>

                            {/* Unlocked Modules Badges */}
                            {unlockedModules.length > 0 && (
                                <div className="border-t border-border-soft pt-3">
                                    <p className="text-[10px] !font-bold text-muted uppercase tracking-wider mb-2 flex items-center gap-1">
                                        <ShieldCheck size={13} className="text-success" /> Unlocked Modules
                                    </p>
                                    <div className="flex flex-wrap gap-1.5">
                                        {unlockedModules.map((mod) => (
                                            <span
                                                key={mod}
                                                className="text-[10px] !font-bold tracking-wide uppercase px-2 py-0.5 rounded bg-primary-soft text-primary border border-primary/20"
                                            >
                                                {mod}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </>
                    ) : (
                        <div className="py-6 text-center text-xs text-muted !font-medium">
                            No activation key generated yet for this academic year.
                        </div>
                    )}
                </div>

                {/* Modal Footer */}
                <div className="flex items-center justify-between px-5 py-3 border-t border-border bg-surface-raised">
                    <Button
                        size="sm"
                        variant="ghost"
                        className="text-xs text-muted hover:text-heading"
                        onClick={handleRegenerate}
                        isLoading={isRegenerating}
                        leftIcon={<RefreshCw size={12} />}
                    >
                        Regenerate
                    </Button>
                    <Button size="sm" variant="outline" className="text-xs" onClick={onClose}>
                        Close
                    </Button>
                </div>
            </div>
        </div>
    )
}


export default function StudentRecordSingle() {
    const { studentId } = useParams<{ studentId: string }>()
    const [searchParams] = useSearchParams()
    const studentAcademicYear = searchParams.get("academicYear")

    const navigate = useNavigate()
    const location = useLocation()

    // --- Permissions ---
    const { isPrincipal, isCorrespondent, isAccountant, isVicePrincipal, isAdmin, isTeacher } = useRoleCheck()
    const canCollectFee = isCorrespondent || isAccountant || isAdmin
    const canAssignClass = isCorrespondent || isAccountant || isAdmin || isTeacher
    const canRevertFee = isCorrespondent || isAccountant || isPrincipal || isAdmin
    const canVerifyConcession = isCorrespondent || isAdmin || isPrincipal || isVicePrincipal
    const canConcession = isCorrespondent || isAdmin || isPrincipal || isAccountant
    const canDeleteStudentRecord = isCorrespondent
    const canUpdateConcession = isCorrespondent

    // --- State ---
    const [schoolId, setSchoolId] = useState<string | null>(null)
    const [schoolData, setSchoolData] = useState<any>(null)
    const [selectedAcademicYear, setSelectedAcademicYear] = useState<string>(studentAcademicYear || "")

    const [studentProfile, setStudentProfile] = useState<any>(null) // 🌟 ADD THIS
    const [record, setRecord] = useState<any>(null)
    const [feeConfig, setFeeConfig] = useState<any>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [isFetching, setIsFetching] = useState(false)



    // Modal & Interaction States
    const [isActivationModalOpen, setIsActivationModalOpen] = useState(false)
    const [isFeeModalOpen, setIsFeeModalOpen] = useState(false)
    const [isAssignModalOpen, setIsAssignModalOpen] = useState(false)
    const [isConcessionModalOpen, setIsConcessionModalOpen] = useState(false)
    const [concessionModalMode, setConcessionModalMode] = useState<'apply' | 'update'>('apply')

    const [isUploadingProof, setIsUploadingProof] = useState(false)
    const fileInputRef = useRef<HTMLInputElement>(null)

    const [revertingReceiptId, setRevertingReceiptId] = useState<string | null>(null)

    const [isEditingType, setIsEditingType] = useState(false)
    const [pendingNewOld, setPendingNewOld] = useState<'new' | 'old'>('new')

    // const [concessionData, setConcessionData] = useState({
    //     type: 'amount',
    //     value: '',
    //     remark: '',
    //     classId: '',
    //     sectionId: '',
    //     newOld: 'new',
    //     busPoint: ''
    // })

    const academicYearOptions = getAcademicYears()

    // --- Data Fetching ---
    // --- Data Fetching ---
    const loadRecordData = useCallback(async () => {
        if (!schoolId || !studentId || !selectedAcademicYear) return

        setIsFetching(true)
        try {
            // 1. Fetch Record
            const res = await window.api.studentRecord.getById({
                schoolId,
                studentId,
                academicYear: selectedAcademicYear
            })

            if (res) {
                setRecord(res)
                setPendingNewOld(res.newOld ?? 'new')

                // setConcessionData(prev => ({
                //     ...prev,
                //     type: res.concession?.type || 'amount',
                //     value: res.concession?.value || '',
                //     remark: res.concession?.remark || '',
                //     classId: res.classId || '',
                //     sectionId: res.sectionId || '',
                //     newOld: res.newOld || 'new',
                // }))
            }

            // 🌟 2. Fetch standalone student profile to cover missing backend data
            try {
                const profileRes = await window.api.student.getById(studentId)
                if (profileRes) setStudentProfile(profileRes.data || profileRes)
            } catch (err) {
                console.warn('Could not load standalone student profile', err)
            }

            // 3. Fetch Fee Config
            try {
                const config = await window.api.feeStructureConfig.getFeeConfig({ schoolId })
                if (config) setFeeConfig(config)
            } catch (err) {
                console.warn('Fee configuration not loaded:', err)
            }
        } catch (error: any) {
            toast.error(error.message || "Failed to load student record")
        } finally {
            setIsLoading(false)
            setIsFetching(false)
        }
    }, [schoolId, studentId, selectedAcademicYear])


    // Initial Setup
    useEffect(() => {
        window.api.school.getCurrent().then(school => {
            if (school) {
                setSchoolId(school._id)
                setSchoolData(school)
                if (!selectedAcademicYear) {
                    setSelectedAcademicYear(school.currentAcademicYear || "")
                }
            } else {
                setIsLoading(false)
            }
        })
    }, [selectedAcademicYear])

    // Trigger data load when dependencies are ready
    useEffect(() => {
        if (schoolId && selectedAcademicYear) {
            loadRecordData()
        }
    }, [schoolId, selectedAcademicYear, loadRecordData])


    // --- Derived Variables ---
    // const isRecordCreated = !!record?._id

    // Using the flat offline mapping properties
    const fStruct = record?.feeStructure || {}
    const fPaid = record?.feePaid || {}
    const fDues = record?.dues || {}
    const orderedHeads = feeConfig?.feeHeads || []

    // const standardHeadNames = orderedHeads.map((h: any) => h.feeHead)
    // const effectiveHeadNames = record?.isBusApplicable
    //     ? [...standardHeadNames, ...BUS_FEE_HEADS]
    //     : standardHeadNames

    // 1. Pull heads from feeConfig if present, otherwise extract from the record's feeStructure keys
    const rawHeadsFromConfig = orderedHeads.map((h: any) => h.feeHead)
    const rawHeadsFromRecord = Object.keys(fStruct || {})

    // Combine both unique sets of heads
    // const combinedHeads = Array.from(new Set([...rawHeadsFromConfig, ...rawHeadsFromRecord]))

    // const effectiveHeadNames = record?.isBusApplicable
    //     ? [...combinedHeads, ...BUS_FEE_HEADS]
    //     : combinedHeads

    const effectiveHeadNames = Array.from(new Set([...rawHeadsFromConfig, ...rawHeadsFromRecord]))

    const concession = record?.concession || {}
    const receipts = record?.receipts || []
    const profileImgUrl = record?.studentImage?.url || record?.studentId?.studentImage?.url
    const actualRollNumber = record?.rollNumber || record?.nonMandatory?.rollNumber || 'N/A'


    // console.log("concession", concession)
    // 🌟 Safely fallback to the fetched profile if the record is missing them
    const displayStudentName = record?.studentName || studentProfile?.studentName || 'Unknown Student'
    const displaySrId = record?.srId || studentProfile?.srId || 'N/A'

    const displayClassName = record?.className || record?.classId?.name || 'Unassigned'
    const displaySectionName = record?.sectionName || record?.sectionId?.name || 'Unassigned'

    const getActiveTermLabel = () => {
        if (!schoolData?.currentAcademicYear || !schoolData?.academicTermDates?.length) return "Term Status"

        const currentTimeline = schoolData.academicTermDates.find(
            (timeline: any) => timeline?.academicYear === schoolData.currentAcademicYear
        )
        if (!currentTimeline) return "Term Status"

        const today = new Date().getTime()
        const firstTerm = currentTimeline?.firstTerm ? new Date(currentTimeline.firstTerm).getTime() : null
        const secondTerm = currentTimeline?.secondTerm ? new Date(currentTimeline.secondTerm).getTime() : null
        const thirdTerm = currentTimeline?.thirdTerm ? new Date(currentTimeline.thirdTerm).getTime() : null

        if (thirdTerm && today >= thirdTerm) return "III Term Status"
        if (secondTerm && today >= secondTerm) return "II Term Status"
        if (firstTerm && today >= firstTerm) return "I Term Status"

        return "Term Status"
    }
    const termLabel = getActiveTermLabel()

    // --- Handlers ---
    const handleToggleStatus = async (newStatus: boolean) => {
        if (!record || !schoolId || !studentId) return
        try {
            await window.api.studentRecord.toggleStudentRecordStatus({
                schoolId,
                studentId,
                isActive: newStatus,
                academicYear: selectedAcademicYear
            })
            toast.success("Status Updated!")
            loadRecordData()
        } catch (error: any) {
            toast.error(error.message || "Status not updated!")
        }
    }

    const handleSaveNewOld = async () => {
        // if (!record || pendingNewOld === record.newOld) {
        if (!record || !schoolId || !studentId || pendingNewOld === record.newOld) {
            setIsEditingType(false)
            return
        }
        try {
            await window.api.studentRecord.updateNewOldType({
                schoolId: schoolId!,
                studentId,
                newOld: pendingNewOld,
                academicYear: selectedAcademicYear
            })
            toast.success("Student Record Updated!")
            setIsEditingType(false)
            loadRecordData()
        } catch (error: any) {
            toast.error(error.message || "Failed to update type!")
        }
    }


    const handleProofUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0]
        if (!file || !schoolId || !record) return

        setIsUploadingProof(true)
        try {
            const fileBuffer = await file.arrayBuffer()
            const proofFilePayload = {
                path: (file as any).path || '',
                fileBuffer: new Uint8Array(fileBuffer),
                originalName: file.name,
                mimeType: file.type,
                size: file.size
            }

            await window.api.studentRecord.uploadConcessionProof({
                schoolId,
                studentRecordId: record._id,
                proofFile: proofFilePayload
            })

            toast.success("Concession proof updated successfully!")
            loadRecordData()
        } catch (error: any) {
            toast.error(error?.message || "Failed to upload proof.")
        } finally {
            setIsUploadingProof(false)
            // Reset input so the same file can be selected again if needed
            if (fileInputRef.current) fileInputRef.current.value = ''
        }
    }

    const handleRevertFee = async (receiptId: string) => {
        // const remarks = window.prompt("Enter reason for reverting this transaction (mandatory):")

        const isConfirmed = window.confirm(
            "Are you sure you want to revert this transaction? This will cancel the receipt and restore the student's dues."
        )

        // if (remarks === null) return // User cancelled
        if (!isConfirmed) return

        setRevertingReceiptId(receiptId)
        try {
            // 🌟 Updated to match the correct IPC endpoint and payload expectations
            await window.api.studentRecord.revertFeeTransaction({
                receiptId,
                status: 'cancelled',
                remarks: 'Reverted by admin'
            })

            toast.success("Transaction reverted successfully!")
            loadRecordData() // Reload the data so dues and statuses automatically recalculate
        } catch (error: any) {
            toast.error(error?.message || "Failed to revert transaction.")
        } finally {
            setRevertingReceiptId(null)
        }
    }

    const totalSuccessfullyPaid = receipts
        .filter((tx: any) => tx.status === 'success')
        .reduce((sum: number, tx: any) => sum + (Number(tx.amountPaid) || 0), 0)

    const handleDelete = async (id: string, name: string) => {
        if (window.confirm(`Are you sure you want to permanently delete records for ${name} for this academic year ${selectedAcademicYear}? This action cannot be undone.`)) {
            try {
                await window.api.studentRecord.deleteStudentRecord({ id })
                toast.success(`Student data for ${name} has been reset for academic year ${selectedAcademicYear}`)
                loadRecordData()
            } catch (error: any) {
                toast.error(error.message || "Operation failed")
            }
        }
    }

    // NOTE: Concession handlers are mapped to hypothetical window.api.concession IPC calls.
    // If you haven't built these IPCs yet, these functions will need adjustments once you do.
    const openUpdateConcessionModal = () => {
        // Prevent update if fee is already collected (UI-side guard)
        if (totalSuccessfullyPaid > 0) {
            toast.error(`Cannot update concession. Student has already paid ₹${totalSuccessfullyPaid}.`)
            return
        }
        setConcessionModalMode('update')
        setIsConcessionModalOpen(true)
    }

    const handleVerify = async () => {
        if (!studentId || !selectedAcademicYear) return

        try {
            // Note: In an offline app, you'll need the logged-in admin's ID.
            // For now, passing a generic 'admin' or fetching from auth context.
            const approverId = 'admin_user_id' // TODO: Replace with actual auth context user ID

            await window.api.studentRecord.approveConcession({
                studentId,
                academicYear: selectedAcademicYear,
                approverId
            })

            toast.success("Concession approved successfully!")
            loadRecordData() // Reload to reflect verified status
        } catch (error: any) {
            toast.error(error?.message || "Failed to approve concession.")
        }
    }



    console.log("record data new 1111110", record)


    // --- Renders ---
    if (isLoading) return (
        <div className="w-full h-64 flex flex-col items-center justify-center bg-surface rounded-xl border border-border">
            <Loader2 className="animate-spin text-primary mb-4" size={32} />
            <p className="text-muted text-sm !font-medium">Loading record...</p>
        </div>
    )

    if (!record) return (
        <div className="p-6 text-center text-danger bg-danger-soft border border-danger/20 rounded-xl">
            Failed to load record details.
        </div>
    )

    if (location.pathname.includes("fee-transaction")) {
        return <Outlet />
    }

    return (
        // <div className="w-full h-full flex flex-col space-y-6 animate-in fade-in duration-300 overflow-y-auto custom-scrollbar p-2 pb-10">
        <div className="w-full h-full flex flex-col gap-3 animate-in fade-in duration-300 overflow-y-auto custom-scrollbar p-2 pb-10">

            {/* --- Header & Quick Actions --- */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-surface p-6 rounded-xl border border-border shadow-sm shrink-0">
                <div className="flex items-center gap-4">
                    <button onClick={() => navigate(-1)} className="w-10 h-10 cursor-pointer rounded-lg border border-border flex items-center justify-center text-muted hover:bg-surface-hover transition-colors">
                        <ArrowLeft size={16} />
                    </button>
                    <div className="w-16 h-16 rounded-full bg-primary-soft text-primary flex items-center justify-center !font-bold text-xl border border-primary/20 overflow-hidden shrink-0">
                        {profileImgUrl ? (
                            <img src={profileImgUrl} alt="profile" className="w-full h-full object-cover" />
                        ) : (
                            record?.studentName?.charAt(0).toUpperCase() || 'S'
                        )}
                    </div>
                    <div className="min-w-0">
                        <h1 className="text-xl lg:text-2xl !font-bold text-heading flex items-center gap-3 truncate">
                            {displayStudentName}
                        </h1>
                        <p className="text-sm text-muted mt-1 truncate">
                            SR-ID: {displaySrId}
                        </p>
                    </div>
                </div>

                {/* Right Action Cluster */}
                <div className="flex flex-wrap items-center justify-start lg:justify-end gap-3 w-full lg:w-auto">

                    <div className="w-full sm:w-48 relative -top-[9px]">
                        <SearchSelect
                            label="Academic Year"
                            options={academicYearOptions}
                            value={selectedAcademicYear}
                            onChange={(opt) => setSelectedAcademicYear(String(opt?.value || ''))}
                            placeholder="Select Year..."
                        />
                    </div>

                    {canConcession && (
                        <div className="h-10 flex items-center bg-surface-raised px-4 rounded-lg border border-border transition-colors hover:bg-surface-hover">
                            <Toggle
                                checked={record?.isActive || false}
                                onChange={handleToggleStatus}
                                label="Active Status"
                                disabled={isFetching}
                            // isLoading={isFetching}
                            // className="border border-border bg-surface-hover peer-checked:bg-primary"
                            // thumbClassName="border border-border"
                            />
                        </div>
                    )}

                    {canAssignClass && (
                        <Button
                            variant="outline"
                            className="h-10 text-sm !font-bold tracking-wide"
                            onClick={() => setIsAssignModalOpen(true)}
                            leftIcon={<BookOpen size={15} />}
                        >
                            Manage Class
                        </Button>
                    )}

                    {canConcession && (
                        <Button
                            variant="outline"
                            className="h-10 text-sm !font-bold tracking-wide"
                            onClick={() => {
                                setConcessionModalMode('apply')
                                setIsConcessionModalOpen(true)
                            }}
                            leftIcon={<Tags size={15} />}
                        >
                            Concession
                        </Button>
                    )}

                    {canCollectFee && (
                        <Button
                            variant="primary"
                            className="h-10 text-sm !font-bold tracking-wide shadow-sm"
                            onClick={() => setIsFeeModalOpen(true)}
                            leftIcon={<IndianRupee size={15} />}
                        >
                            Collect Fee
                        </Button>
                    )}

                    {(canDeleteStudentRecord && record?._id) && (
                        <div className='flex gap-2 items-center'>
                            <Button
                                variant="danger"
                                className="h-10 text-sm !font-bold tracking-wide shadow-sm text-danger bg-danger/10"
                                leftIcon={<Trash2 size={15} />}
                                onClick={() => handleDelete(record._id, record.studentName)}
                                title="Delete Record"
                            >
                                Reset Data
                            </Button>
                            <InfoTooltip description={`This will reset all data (along with fee receipts) for ${selectedAcademicYear} which cannot be retained`} />
                        </div>
                    )}
                </div>
            </div>

            {/* --- Top Info Grids (Academic & Concession) --- */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

                {/* Academic & Class Details */}
                <section className="bg-surface p-6 rounded-xl border border-border shadow-sm flex flex-col gap-4">
                    <div className="flex items-center justify-between border-b border-border-soft pb-3 mb-2">
                        <div className="flex items-center gap-2">
                            <BookOpen className="text-primary" size={16} />
                            <h3 className="!font-bold text-heading tracking-wider uppercase text-xs">Academic Information</h3>
                        </div>

                        <div className={`px-2.5 py-1 rounded-md text-[10px] !font-bold uppercase tracking-wider border flex items-center gap-1.5 shadow-sm ${record?.feeStatus === "paid"
                            ? 'bg-success-soft text-success border-success/20'
                            : 'bg-danger-soft text-danger border-danger/20'
                            }`}>
                            {record?.feeStatus === "paid" ? <CheckCircle size={12} /> : <AlertCircle size={12} />}
                            {termLabel}: {record?.feeStatus || 'not paid'}
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-y-5 gap-x-6">
                        <div className='flex flex-col gap-4'>
                            <div>
                                <p className="text-muted text-[11px] !font-bold uppercase tracking-wider">Class & Section</p>
                                <p className="!font-semibold text-body text-sm mt-1">
                                    {displayClassName} - {displaySectionName}
                                </p>
                            </div>
                            <div>
                                <p className="text-muted text-[11px] !font-bold uppercase tracking-wider">Bus Point</p>
                                <p className="!font-semibold text-body text-sm mt-1">
                                    {record?.busPoint?.routeName || "No bus point mentioned"}
                                </p>
                            </div>
                        </div>

                        <div className='flex flex-col gap-4'>
                            <div>
                                <p className="text-muted text-[11px] !font-bold uppercase tracking-wider">Roll Number</p>
                                <p className="!font-semibold text-body text-sm mt-1">{actualRollNumber}</p>
                            </div>

                            <div className="flex items-center gap-2 mt-1">
                                {!isEditingType ? (
                                    <>
                                        <p className="text-xs text-muted !font-medium capitalize">
                                            Admission: <span className="!font-bold text-heading">{record?.newOld || 'N/A'}</span>
                                        </p>
                                        <button
                                            onClick={() => {
                                                setPendingNewOld(record?.newOld ?? 'new')
                                                setIsEditingType(true)
                                            }}
                                            className="cursor-pointer text-muted hover:text-primary transition-colors p-1"
                                        >
                                            <Pen size={12} />
                                        </button>
                                    </>
                                ) : (
                                    <div className="flex items-center gap-2">
                                        <select
                                            value={pendingNewOld}
                                            onChange={(e) => setPendingNewOld(e.target.value as 'new' | 'old')}
                                            disabled={isFetching}
                                            className="text-xs !font-medium border border-border rounded-md px-2 py-1.5 bg-surface-raised text-body outline-none focus:border-primary disabled:opacity-50"
                                        >
                                            <option value="new">New</option>
                                            <option value="old">Old</option>
                                        </select>

                                        <button onClick={handleSaveNewOld} disabled={isFetching} className="text-success hover:text-success/80 p-1">
                                            {isFetching ? <Loader2 className="animate-spin" size={14} /> : <Check size={16} />}
                                        </button>
                                        <button onClick={() => setIsEditingType(false)} disabled={isFetching} className="text-danger hover:text-danger/80 p-1">
                                            <X size={16} />
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* BOTTOM TAGS */}
                        <div className="col-span-2 flex flex-wrap gap-3 pt-3 border-t border-border-soft">
                            <span className={`px-2.5 py-1.5 rounded-md text-[11px] !font-bold uppercase tracking-wider border flex items-center gap-1.5 shadow-sm ${record?.isFullyPaid ? 'bg-success-soft text-success border-success/20' : 'bg-surface-raised text-muted border-border'
                                }`}>
                                {record?.isFullyPaid ? <CheckCheck size={14} /> : <Clock size={14} />}
                                Fully Paid: {record?.isFullyPaid ? 'Yes' : 'Pending'}
                            </span>
                        </div>
                    </div>
                </section>

                {/* Concession Details */}
                <div className="bg-surface p-6 rounded-xl border border-border shadow-sm flex flex-col gap-4">
                    <div className="flex items-center justify-between gap-2 border-b border-border-soft pb-3 mb-2">
                        <div className="flex items-center gap-2">
                            <Tags className="text-primary" size={16} />
                            <h3 className="!font-bold text-heading tracking-wider uppercase text-xs">Concession Details</h3>
                        </div>

                        {concession?.isApplied && (
                            <div className="flex items-center gap-2">
                                {canUpdateConcession && (
                                    <Button variant="outline" size="sm" onClick={openUpdateConcessionModal} leftIcon={<Pen size={12} />}>
                                        Update
                                    </Button>
                                )}

                                {concession?.approvedBy ? (
                                    <div className="flex items-center gap-1.5 text-success bg-success-soft border border-success/20 px-2.5 py-1 rounded-md text-[10px] uppercase !font-bold tracking-wider shadow-sm">
                                        <CheckCircle size={12} /> Verified
                                    </div>
                                ) : (canVerifyConcession ? (
                                    <Button variant="primary" size="sm" onClick={handleVerify} leftIcon={<Check size={14} />}>
                                        Approve
                                    </Button>
                                ) : null)}
                            </div>
                        )}
                    </div>

                    {concession?.isApplied ? (
                        <div className="flex flex-col gap-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <p className="text-muted text-[11px] !font-bold uppercase tracking-wider">Type</p>
                                    <p className="!font-semibold text-body text-sm mt-1 capitalize">{concession?.type || 'N/A'}</p>
                                </div>
                                <div>
                                    <p className="text-muted text-[11px] !font-bold uppercase tracking-wider">Discount Value</p>
                                    <p className="!font-bold text-primary text-sm mt-1">
                                        {concession?.type === 'percentage' ? `${concession?.value || 0}%` : `₹${concession?.value || 0}`}
                                        <span className="text-[11px] text-muted ml-1.5 !font-medium">(Value: ₹{concession?.inAmount || 0})</span>
                                    </p>
                                </div>
                            </div>

                            <div>
                                <p className="text-muted text-[11px] !font-bold uppercase tracking-wider">Remarks / Reason</p>
                                <p className="text-sm text-body bg-surface-raised p-2.5 rounded-lg border border-border mt-1.5 capitalize">
                                    {concession?.remark || 'No remarks provided'}
                                </p>
                            </div>

                            {/* --- Proof Document Section --- */}
                            <div className="pt-3 border-t border-border-soft">
                                <p className="text-muted text-[11px] !font-bold uppercase tracking-wider mb-2">Proof Document</p>

                                <div className="flex items-center gap-3">
                                    {/* View Document Button (If exists) */}
                                    {/* {concession?.proof?.url ? (
                                        <a
                                            href={concession.proof.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="flex items-center gap-2 px-3 py-1.5 bg-surface-raised border border-border rounded-lg text-xs !font-semibold text-body hover:text-primary transition-colors"
                                        >
                                            <Paperclip size={14} />
                                            View Document
                                            <ExternalLink size={12} className="ml-1 opacity-50" />
                                        </a>
                                    ) : (
                                        <span className="text-xs text-muted !font-medium bg-surface-raised px-3 py-1.5 rounded-lg border border-dashed border-border">
                                            No document uploaded
                                        </span>
                                    )} */}


                                    {(concession.proof.url) && (
                                        <div className="mt-1 p-1 border border-border-soft rounded-lg bg-surface shadow-sm inline-block max-w-[200px]">
                                            <img
                                                src={concession?.proof?.url}
                                                alt="Proof Document Preview"
                                                className="w-[100px] h-[100px] object-cover rounded"
                                                onError={(e) => {
                                                    // Hides the image tag if the media:// protocol is broken
                                                    (e.target as HTMLImageElement).style.display = 'none';
                                                }}
                                            />
                                        </div>
                                    )}

                                    {/* Upload/Update Button (Hidden if verified) */}
                                    {canUpdateConcession && !concession?.approvedBy && (
                                        <>
                                            <input
                                                type="file"
                                                ref={fileInputRef}
                                                className="hidden"
                                                accept=".pdf,.png,.jpg,.jpeg"
                                                onChange={handleProofUpload}
                                            />
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                isLoading={isUploadingProof}
                                                onClick={() => fileInputRef.current?.click()}
                                            >
                                                {concession?.proof ? 'Update Proof' : 'Upload Proof'}
                                            </Button>
                                        </>
                                    )}
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="flex-1 flex flex-col items-center justify-center text-center text-muted h-32">
                            <Tags size={32} className="mb-3 opacity-20" />
                            <p className="text-sm !font-medium">No concession applied to this record.</p>
                        </div>
                    )}
                </div>
            </div>


            {record?._id && (
                <StudentActivationModal
                    isOpen={isActivationModalOpen}
                    onClose={() => setIsActivationModalOpen(false)}
                    record={record}
                    schoolId={schoolId!}
                    onRecordUpdated={loadRecordData}
                />
            )}

            {/* --- UNIFIED FINANCIAL SUMMARY TABLE --- */}
            <div className="bg-surface p-0 rounded-xl border border-border shadow-sm">
                <div className="flex items-center justify-between border-b border-border p-4 bg-surface">
                    <div className="flex items-center gap-2">
                        <Wallet className="text-primary" size={18} />
                        <h3 className="!font-bold text-heading tracking-wider uppercase text-xs">Financial Summary</h3>
                    </div>

                    {/* 🌟 Compact Trigger Button */}
                    {record?._id && (
                        <Button
                            size="sm"
                            variant="outline"
                            className="h-8 text-xs !font-semibold gap-1.5"
                            leftIcon={<KeyRound size={13} className="text-primary" />}
                            onClick={() => setIsActivationModalOpen(true)}
                        >
                            Activation Key
                        </Button>
                    )}
                </div>

                <div className="overflow-auto custom-scrollbar">
                    <table className="w-full text-left text-sm whitespace-nowrap relative">
                        {/* SLEEK GRAY HEADER */}
                        <thead className="bg-surface-hover text-muted uppercase text-[10px] !font-bold tracking-wider border-b border-border sticky top-0 z-10">
                            <tr>
                                <th className="px-5 py-3.5">Fee Category</th>
                                <th className="px-5 py-3.5 text-right">Total Fee (Structure)</th>
                                <th className="px-5 py-3.5 text-right text-success">Amount Paid</th>
                                <th className="px-5 py-3.5 text-right text-danger">Current Due</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border-soft">
                            {effectiveHeadNames.length === 0 ? (
                                <tr>
                                    <td colSpan={4} className="py-8 text-center text-xs text-muted !font-medium bg-surface">
                                        No fee structure defined or assigned for this student yet.
                                    </td>
                                </tr>
                            ) : (
                                <>
                                    {effectiveHeadNames.map((headName: string, index: number) => (
                                        <tr key={`${headName}-${index}`} className="hover:bg-surface-raised transition-colors group bg-surface">
                                            <td className="px-5 py-3 !font-semibold text-body capitalize">{headName}</td>
                                            {/* FIXED INVISIBLE TEXT: Added text-heading here */}
                                            <td className="px-5 py-3 text-right !font-medium text-heading">₹{fStruct?.[headName] ?? 0}</td>
                                            <td className="px-5 py-3 text-right text-success !font-bold">₹{fPaid?.[headName] ?? 0}</td>
                                            <td className="px-5 py-3 text-right text-danger !font-bold">₹{fDues?.[headName] ?? 0}</td>
                                        </tr>
                                    ))}

                                    {/* CRISP ASH/GRAY GRAND TOTAL ROW */}
                                    <tr className="bg-surface-hover border-t-2 border-border-strong sticky bottom-0">
                                        <td className="px-5 py-3.5 !font-bold text-heading uppercase tracking-wider text-xs">Grand Total</td>
                                        <td className="px-5 py-3.5 text-right !font-bold text-heading">
                                            ₹{effectiveHeadNames.reduce((sum: number, headName: string) => sum + Number(fStruct?.[headName] ?? 0), 0)}
                                        </td>
                                        <td className="px-5 py-3.5 text-right text-success !font-bold">
                                            ₹{effectiveHeadNames.reduce((sum: number, headName: string) => sum + Number(fPaid?.[headName] ?? 0), 0)}
                                        </td>
                                        <td className="px-5 py-3.5 text-right text-danger !font-bold">
                                            ₹{effectiveHeadNames.reduce((sum: number, headName: string) => sum + Number(fDues?.[headName] ?? 0), 0)}
                                        </td>
                                    </tr>
                                </>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>


            {/* =========================================================
                TRANSACTION HISTORY (FEE TRANSCRIPT)
            ========================================================= */}
            <div className="bg-surface p-0 rounded-xl border border-border shadow-sm mt-6">
                <section className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-border-strong p-5 gap-4">
                    <div className="flex items-center gap-2">
                        <Receipt className="text-primary" size={18} />
                        <h3 className="!font-bold text-heading tracking-wider uppercase text-xs">Transaction History</h3>
                    </div>

                    <div className='flex flex-wrap items-center gap-3'>
                        {/* Right Side: Total Amount Paid */}
                        {receipts.length > 0 && (
                            <div className="flex items-center gap-3 bg-surface-raised border-l-4 border-primary px-4 py-2 rounded-r-xl shadow-sm shrink-0">
                                <div className="w-9 h-9 rounded-lg bg-primary-soft flex items-center justify-center text-primary shadow-inner">
                                    <Wallet size={16} />
                                </div>
                                <div className="flex flex-col gap-0.5">
                                    <span className="text-[10px] !font-bold text-muted uppercase tracking-wider">
                                        Total Amount
                                    </span>
                                    <span className="text-sm !font-bold text-heading leading-tight">
                                        ₹{totalSuccessfullyPaid.toLocaleString('en-IN')}
                                    </span>
                                </div>

                                <div className="flex flex-col gap-0.5 ml-2 pl-3 border-l border-border">
                                    <span className="text-[10px] !font-bold text-muted uppercase tracking-wider">
                                        Transactions
                                    </span>
                                    <span className="text-sm !font-bold text-heading leading-tight">
                                        {receipts.length} Receipts
                                    </span>
                                </div>
                            </div>
                        )}

                        <button
                            className="flex items-center gap-1.5 cursor-pointer text-primary hover:text-primary/80 transition-colors bg-primary-soft px-3 py-2 rounded-lg"
                            // onClick={() => navigate(`fee-transaction`)}
                            onClick={() => navigate(`fee-transaction/${record?._id}`)}
                        >
                            <span className="text-xs !font-bold tracking-wide uppercase">Full View</span>
                            <ExternalLink size={14} />
                        </button>
                    </div>
                </section>

                {/* <div className="overflow-x-auto custom-scrollbar"> */}
                <div className="overflow-auto custom-scrollbar max-h-[350px]">
                    {receipts.length > 0 ? (
                        <table className="w-full text-left text-sm whitespace-nowrap">
                            <thead className="bg-background text-heading uppercase text-[11px] !font-bold tracking-wider border-b border-border-strong">
                                <tr>
                                    <th className="px-5 py-4">S.No</th>
                                    <th className="px-5 py-4">Receipt No</th>
                                    <th className="px-5 py-4">Bill No</th>
                                    <th className="px-5 py-4">Payment Mode</th>
                                    <th className="px-5 py-4">Collected By</th>
                                    <th className="px-5 py-4 text-right">Amount</th>
                                    <th className="px-5 py-4 text-center">Status</th>
                                    <th className="px-5 py-4 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border-soft">
                                {receipts.map((tx: any, idx: number) => (
                                    <tr key={tx._id} className="hover:bg-surface-hover transition-colors">
                                        <td className="px-5 py-3">
                                            <p className="!font-semibold text-body">{idx + 1}</p>
                                        </td>
                                        <td className="px-5 py-3">
                                            <p className="!font-semibold text-body">{tx.receiptNo || 'N/A'}</p>
                                            <p className="text-[11px] !font-medium text-muted mt-0.5">{new Date(tx.paymentDate).toLocaleString()}</p>
                                        </td>
                                        <td className="px-5 py-3">
                                            <p className="!font-semibold text-body">{tx?.billNo || 'N/A'}</p>
                                        </td>
                                        <td className="px-5 py-3">
                                            <p className="text-xs !font-bold text-body capitalize">{tx.paymentMode.replace('_', ' ')}</p>
                                            {(tx.referenceNumber || tx.bankName) && (
                                                <p className="text-[11px] !font-medium text-muted mt-0.5 truncate max-w-[150px]">Ref: {tx.referenceNumber} | {tx.bankName}</p>
                                            )}
                                        </td>
                                        {/* <td className="px-5 py-3 text-xs !font-medium text-body">
                                            {tx.collectedBy || 'System'}
                                        </td> */}

                                        <td className="px-5 py-3">
                                            {tx.collectedByUser ? (
                                                <div className="flex flex-col gap-0.5">
                                                    <span className="text-xs !font-bold text-body">
                                                        {tx.collectedByUser.userName}
                                                    </span>
                                                    {tx.collectedByUser.role && (
                                                        <span className="text-[9px] !font-bold text-muted uppercase tracking-wider">
                                                            {tx.collectedByUser.role}
                                                        </span>
                                                    )}
                                                </div>
                                            ) : (
                                                <span className="text-xs !font-medium text-muted">
                                                    {tx.collectedBy || 'System'}
                                                </span>
                                            )}
                                        </td>

                                        <td className="px-5 py-3 text-right !font-bold text-heading">
                                            ₹{tx.amountPaid || 0}
                                        </td>
                                        <td className="px-5 py-3 text-center">
                                            <span className={`px-2.5 py-1 rounded-md text-[10px] !font-bold uppercase tracking-wider border shadow-sm ${tx.status === 'success' ? 'bg-success-soft text-success border-success/20' :
                                                tx.status === 'pending' || tx.status === 'draft' ? 'bg-warning-soft text-warning border-warning/20' :
                                                    'bg-danger-soft text-danger border-danger/20'
                                                }`}>
                                                {tx.status}
                                            </span>
                                        </td>
                                        <td className="px-5 py-3 text-right">
                                            <div className="flex items-center justify-end gap-3">
                                                {/* {tx.proofUpload?.length > 0 && (
                                                    <a href={tx.proofUpload[0].url} target="_blank" rel="noopener noreferrer" className="text-primary hover:text-primary/80 transition-colors p-1" title="View Attachment">
                                                        <Paperclip size={14} />
                                                    </a>
                                                )} */}
                                                {(canRevertFee && tx.status === 'success') && (
                                                    revertingReceiptId === tx._id ? (
                                                        <Loader2 className="animate-spin text-muted" size={14} />
                                                    ) : (
                                                        <button
                                                            onClick={() => handleRevertFee(tx._id)}
                                                            disabled={revertingReceiptId !== null}
                                                            className="text-danger hover:text-danger/80 transition-colors p-1 disabled:opacity-50 cursor-pointer"
                                                            title="Revert Transaction"
                                                        >
                                                            <Undo size={14} />
                                                        </button>
                                                    )
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    ) : (
                        <div className="flex flex-col items-center justify-center text-center text-muted !py-12">
                            <Receipt size={32} className="mb-3 opacity-20" />
                            <p className="text-sm !font-medium">No transactions recorded yet.</p>
                        </div>
                    )}
                </div>
            </div>


            <CollectFeeModal
                isOpen={isFeeModalOpen}
                onClose={() => setIsFeeModalOpen(false)}
                selectedAcademicYear={selectedAcademicYear}
                schoolId={schoolId!}
                record={record}
                refetch={loadRecordData}
                feeConfig={feeConfig}
            />


            <ApplyConcession
                isOpen={isConcessionModalOpen}
                onClose={() => setIsConcessionModalOpen(false)}
                mode={concessionModalMode}
                record={record}
                schoolId={schoolId!}
                selectedAcademicYear={selectedAcademicYear}
                onSuccess={loadRecordData}
            />

            <AssignClass
                isOpen={isAssignModalOpen}
                onClose={() => setIsAssignModalOpen(false)}
                record={record} // Pass the data from useGetStudentRecordById
                schoolId={schoolId!}
                refetch={loadRecordData} // Pass the refetch function so the table updates
                selectedAcademicYear={selectedAcademicYear}
            />

        </div>
    )
}
