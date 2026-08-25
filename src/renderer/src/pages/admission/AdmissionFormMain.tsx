// src/renderer/src/components/school/AdmissionFormMain.tsx
import { JSX, useCallback, useEffect, useRef, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
    GraduationCap, Filter, FilePlus, X, Search, FileSignature,
    Check, Eye, Trash2, Loader2, CheckCircle, Clock, XCircle
} from 'lucide-react'

import { toast } from '@renderer/shared/ui/ToastContext'
import { Button } from '@renderer/shared/ui/Button'
import { Input } from '@renderer/shared/ui/Input'
import { TableContainer, TBody, Td, Th, THead, Tr } from '@renderer/shared/ui/Table'
import { SideModal } from '@renderer/shared/ui/SideModal'
import { SearchSelect } from '@renderer/shared/ui/SearchSelect' // Ensure this component exists in your ui folder
import type { AdmissionFormOutput } from '@renderer/types/admissionForm.types'
import { getAcademicYears } from '@renderer/lib/getAcademicYears'


const STATUS_OPTIONS = [
    { label: 'All Applications', value: 'All' },
    { label: 'Pending', value: 'Pending' },
    { label: 'Approved', value: 'Approved' },
    { label: 'Rejected', value: 'Rejected' }
]

export function AdmissionFormMain(): JSX.Element {
    const location = useLocation()
    const navigate = useNavigate()

    // Context State
    const [schoolId, setSchoolId] = useState<string | null>(null)
    //   const [academicYearOptions] = useState(getAcademicYears())
    const academicYearOptions = getAcademicYears()



    const defaultFilters = {
         status: 'All',
        search: '',
        academicYear: '',
        startDate: '',
        endDate: ''
    }
    // Filters State
    const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false)
    const [filters, setFilters] = useState(defaultFilters)
    const [debouncedSearch, setDebouncedSearch] = useState('')

    // Data State
    const [forms, setForms] = useState<AdmissionFormOutput[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [isGenerating, setIsGenerating] = useState(false)
    const [isDeletingId, setIsDeletingId] = useState<string | null>(null)

    // Infinite Scroll State
    const pageRef = useRef(1)
    const [hasNextPage, setHasNextPage] = useState(false)
    const [isFetchingNextPage, setIsFetchingNextPage] = useState(false)
    const loadMoreRef = useRef<HTMLDivElement | null>(null)

    // Modal State for newly generated form
    const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false)
    const [newFormData, setNewFormData] = useState({ formNumber: '', id: '' })

    // 1. Initial Load & Setup
    useEffect(() => {
        window.api.school.getCurrent().then((school) => {
            if (school) {
                setSchoolId(school._id)
                setFilters((prev) => ({ ...prev, academicYear: school.currentAcademicYear || '' }))
            }
        })
    }, [])

    // 2. Debounce Search
    useEffect(() => {
        const timer = setTimeout(() => setDebouncedSearch(filters.search), 500)
        return () => clearTimeout(timer)
    }, [filters.search])

    // 3. Fetch Forms Logic
    const fetchForms = useCallback(async (currentPage: number, append = false) => {
        if (!schoolId || !filters.academicYear) return

        try {
            if (!append) setIsLoading(true)
            else setIsFetchingNextPage(true)

            const res = await window.api.admissionForm.getAllFiltered({
                schoolId,
                academicYear: filters.academicYear,
                status: filters.status !== 'All' ? (filters.status as any) : undefined,
                search: debouncedSearch,
                startDate: filters.startDate,
                endDate: filters.endDate,
                page: currentPage,
                limit: 20
            })

            if (res.ok && res.data) {
                setForms(prev => append ? [...prev, ...res.data!.forms] : res.data!.forms)
                setHasNextPage(res.data.hasNextPage)
            } else {
                toast.error(res.message || 'Failed to load admission forms')
            }
        } catch {
            toast.error('An error occurred while loading forms')
        } finally {
            setIsLoading(false)
            setIsFetchingNextPage(false)
        }
    }, [schoolId, filters.academicYear, filters.status, filters.startDate, filters.endDate, debouncedSearch])

    // Refetch when filters change
    useEffect(() => {
        if (schoolId && filters.academicYear) {
            pageRef.current = 1
            fetchForms(1, false)
        }
    }, [schoolId, filters.academicYear, filters.status, filters.startDate, filters.endDate, debouncedSearch, fetchForms])

    // 4. Infinite Scroll Observer
    useEffect(() => {
        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting && hasNextPage && !isFetchingNextPage) {
                    pageRef.current += 1
                    fetchForms(pageRef.current, true)
                }
            },
            { threshold: 0.5 }
        )

        const currentRef = loadMoreRef.current
        if (currentRef) observer.observe(currentRef)

        return () => {
            if (currentRef) observer.unobserve(currentRef)
        }
    }, [hasNextPage, isFetchingNextPage, fetchForms])

    // --- Handlers ---
    const handleGenerateForm = async () => {
        if (!schoolId) return
        setIsGenerating(true)
        try {
            const res = await window.api.admissionForm.generateLink(schoolId)
            if (res.ok && res.data) {
                setNewFormData({
                    formNumber: res.data.formNumber,
                    id: res.data.id
                })
                setIsSuccessModalOpen(true)

                // Refresh the list to show the newly added form at the top
                pageRef.current = 1
                fetchForms(1, false)
            } else {
                toast.error(res.message || 'Failed to generate blank form')
            }
        } catch (err: any) {
            console.log("err from generaion", err)
            toast.error(err.message || 'An error occurred during generation')
        } finally {
            setIsGenerating(false)
        }
    }

    const handleDelete = async (id: string) => {
        if (!confirm('Are you sure you want to delete this admission form?')) return
        setIsDeletingId(id)
        try {
            const res = await window.api.admissionForm.delete(id)
            if (res.ok) {
                toast.success(res.message || 'Form deleted successfully.')
                pageRef.current = 1
                fetchForms(1, false)
            } else {
                toast.error(res.message || 'Failed to delete form')
            }
        } catch {
            toast.error('An error occurred while deleting')
        } finally {
            setIsDeletingId(null)
        }
    }

    // Handle nested route (Single Form View)
    const isChild = location.pathname.includes('single')
    if (isChild) {
        return <Outlet />
    }

//     return (
//         <div className="w-full h-full flex flex-col gap-3 overflow-hidden">

//             {/* FLAT HEADER */}
//             <header className="shrink-0 px-4 lg:px-6 py-4 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4 z-10">
//                 <div className="flex items-center gap-3">
//                     <div className="w-10 h-10 rounded-xl bg-primary-chip flex items-center justify-center shrink-0">
//                         <GraduationCap className="text-primary" strokeWidth={2.5} size={20} aria-hidden="true" />
//                     </div>
//                     <div>
//                         <h1 className="text-xl lg:text-2xl !!font-semibold text-heading">Admission forms</h1>
//                         <p className="text-xs text-muted mt-0.5">
//                             Manage applications and generate blank enrollment forms
//                         </p>
//                     </div>
//                 </div>

//                 <div className="flex items-center gap-2 w-full sm:w-auto">
//                     <Button
//                         variant="outline"
//                         size="sm"
//                         className="lg:hidden flex-1 sm:flex-none justify-center"
//                         leftIcon={<Filter size={15} />}
//                         onClick={() => setIsMobileFilterOpen(true)}
//                     >
//                         Filters
//                     </Button>
//                     <Button
//                         size="sm"
//                         className="flex-1 sm:flex-none justify-center"
//                         leftIcon={<FilePlus size={15} />}
//                         onClick={handleGenerateForm}
//                         isLoading={isGenerating}
//                     >
//                         Generate blank form
//                     </Button>
//                 </div>
//             </header>

//             {/* MAIN LAYOUT */}
//             {/* <div className="flex-1 flex flex-col lg:flex-row overflow-hidden relative"> */}
//             <div className="flex-1 flex flex-col lg:flex-row gap-4 p-2 overflow-hidden relative">

//                 {isMobileFilterOpen && (
//                     <div
//                         className="fixed inset-0 bg-foreground/40 backdrop-blur-sm z-30 lg:hidden transition-opacity"
//                         onClick={() => setIsMobileFilterOpen(false)}
//                     />
//                 )}

//                 <aside
//                     className={`
//     fixed inset-y-0 left-0 z-31 w-[280px] bg-surface p-5 flex flex-col gap-5 shadow-2xl transition-transform duration-300 ease-in-out
//     lg:static lg:w-[280px] lg:shrink-0 lg:border-r lg:border-border lg:shadow-none lg:translate-x-0
//     ${isMobileFilterOpen ? 'translate-x-0' : '-translate-x-full'}
//     overflow-y-auto show-scrollbar
//   `}
//                 >
//                     <div className="flex items-center justify-between">
//                         <h2 className="text-xs !!font-semibold text-muted uppercase tracking-wider flex items-center gap-1.5">
//                             <Filter size={13} aria-hidden="true" />
//                             Filters
//                         </h2>
//                         <button
//                             type="button"
//                             className="lg:hidden text-muted hover:text-danger p-1 transition-colors"
//                             onClick={() => setIsMobileFilterOpen(false)}
//                             aria-label="Close filters"
//                         >
//                             <X size={18} />
//                         </button>
//                     </div>

//                     <div className="flex flex-col gap-4">
//                         <Input
//                             id="search"
//                             label="Search"
//                             placeholder="Name or mobile number"
//                             leftIcon={<Search size={14} />}
//                             value={filters.search}
//                             onChange={(e) => setFilters({ ...filters, search: e.target.value })}
//                         />

//                         <SearchSelect
//                             label="Academic year"
//                             options={academicYearOptions}
//                             value={filters.academicYear}
//                             onChange={(opt) => setFilters({ ...filters, academicYear: String(opt?.value || '') })}
//                             placeholder="Select year"
//                         />

//                         <SearchSelect
//                             label="Status"
//                             options={STATUS_OPTIONS}
//                             value={filters.status}
//                             onChange={(opt) => setFilters({ ...filters, status: String(opt?.value || 'All') })}
//                             placeholder="Select status"
//                         />

//                         <div className="pt-1 border-t border-border-soft">
//                             <p className="text-xs !!font-medium text-muted mb-3 mt-4">Date range</p>
//                             <div className="grid grid-cols-2 gap-3">
//                                 <Input
//                                     id="startDate"
//                                     type="date"
//                                     label="From"
//                                     value={filters.startDate}
//                                     onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
//                                 />
//                                 <Input
//                                     id="endDate"
//                                     type="date"
//                                     label="To"
//                                     value={filters.endDate}
//                                     onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
//                                 />
//                             </div>
//                         </div>

//                         <Button
//                             size="sm"
//                             fullWidth
//                             className="lg:hidden mt-2"
//                             onClick={() => setIsMobileFilterOpen(false)}
//                         >
//                             Apply filters
//                         </Button>
//                     </div>
//                 </aside>

//                 {/* 70% RIGHT: TABLE LIST PANE */}
//                 {/* <main className="flex-1 w-full lg:w-[70%] px-2 lg:px-4 py-2 flex flex-col overflow-hidden"> */}
//                 <main className="flex-1 w-full flex flex-col overflow-hidden">
//                     {isLoading ? (
//                         <div className="flex flex-1 justify-center items-center">
//                             <Loader2 className="animate-spin text-primary" size={32} />
//                         </div>
//                     ) : forms.length === 0 ? (
//                         <div className="flex flex-1 flex-col items-center justify-center text-muted">
//                             <FileSignature size={48} className="opacity-30 mb-3" />
//                             <h2 className="text-lg !!font-bold text-foreground">No Forms Found</h2>
//                             <p className="text-sm">Adjust your filters or generate a new blank form.</p>
//                         </div>
//                     ) : (
//                         <div className="flex-1 overflow-auto custom-scrollbar bg-surface border border-border rounded-xl shadow-sm">
//                             <TableContainer ariaLabel="Forms list">
//                                 <THead className="sticky top-0 z-10 bg-surface border-b-2 border-border">
//                                     <tr className="text-xs !!font-bold text-heading uppercase tracking-wider">
//                                         <Th className="w-12 text-center">S.No</Th>
//                                         <Th>Form No</Th>
//                                         <Th>Student / Details</Th>
//                                         <Th>Parent Contact</Th>
//                                         <Th className="text-center">Status</Th>
//                                         <Th className="text-center pr-4">Action</Th>
//                                     </tr>
//                                 </THead>
//                                 <TBody>
//                                     {forms.map((form, idx: number) => (
//                                         <Tr key={form._id} className="group border-b border-border-soft hover:bg-surface-hover">
//                                             <Td className="!!font-medium whitespace-nowrap text-center text-muted">
//                                                 {idx + 1}
//                                             </Td>
//                                             <Td className="!!font-bold text-heading whitespace-nowrap">
//                                                 {form.formNumber}
//                                             </Td>

//                                             {/* Merged Student Name & Date */}
//                                             <Td>
//                                                 <div className="flex flex-col">
//                                                     <span className={`text-sm ${form.isSubmitted && form.studentName ? '!!font-bold text-heading capitalize' : '!!font-medium text-muted italic'}`}>
//                                                         {form.isSubmitted && form.studentName ? form.studentName : 'Pending Completion'}
//                                                     </span>
//                                                     <span className="text-[11px] !!font-medium text-muted mt-0.5">
//                                                         Generated: {new Date(form.createdAt).toLocaleDateString()}
//                                                     </span>
//                                                 </div>
//                                             </Td>

//                                             {/* Parent Contact Info */}
//                                             <Td>
//                                                 <div className="flex flex-col text-sm">
//                                                     <span className={`!!font-medium ${form.isSubmitted && form.fatherName ? 'text-body !!font-semibold' : 'text-muted'}`}>
//                                                         {form.isSubmitted && form.fatherName ? form.fatherName : 'N/A'}
//                                                     </span>
//                                                     <span className="text-[11px] !!font-medium text-muted mt-0.5">
//                                                         {form.isSubmitted && form.mobileNumber ? form.mobileNumber : ''}
//                                                     </span>
//                                                 </div>
//                                             </Td>

//                                             {/* Status */}
//                                            {/* Status */}
//                                             <Td className="text-center">
//                                                 <span className={`inline-flex items-center gap-1 px-2.5 py-1 text-[10px] rounded-md uppercase !!font-bold tracking-wider border shadow-sm
//                                                 ${form.status === 'Approved' ? 'bg-success-soft text-success border-success/20' :
//                                                         form.status === 'Rejected' ? 'bg-danger-soft text-danger border-danger/20' :
//                                                             'bg-warning-soft text-warning border-warning/20'}`}>
//                                                     {form.status === 'Approved' && <CheckCircle size={11} />}
//                                                     {form.status === 'Pending' && <Clock size={11} />}
//                                                     {form.status === 'Rejected' && <XCircle size={11} />}
//                                                     {form.status}
//                                                 </span>
//                                             </Td>

//                                             {/* Actions */}
//                                             <Td>
//                                                 <div className="flex items-center justify-end gap-2 pr-2">
//                                                     <Button
//                                                         variant="outline"
//                                                         size="sm"
//                                                         leftIcon={<Eye size={14} />}
//                                                         onClick={() => navigate(`single/${form._id}`)}
//                                                     >
//                                                         View
//                                                     </Button>
//                                                     <Button
//                                                         variant="danger"
//                                                         size="sm"
//                                                         className="!px-2.5"
//                                                         onClick={() => handleDelete(form._id)}
//                                                         isLoading={isDeletingId === form._id}
//                                                         title="Delete Form"
//                                                     >
//                                                         <Trash2 size={14} />
//                                                     </Button>
//                                                 </div>
//                                             </Td>
//                                         </Tr>
//                                     ))}
//                                 </TBody>
//                             </TableContainer>

//                             {/* Infinite Scroll Trigger */}
//                             <div ref={loadMoreRef} className="py-6 flex justify-center items-center shrink-0 border-t border-border/50">
//                                 {isFetchingNextPage ? (
//                                     <div className="flex items-center gap-2 text-primary !!font-medium text-sm">
//                                         <Loader2 className="animate-spin" size={16} /> Loading more applications...
//                                     </div>
//                                 ) : hasNextPage ? (
//                                     <span className="text-xs text-muted !!font-medium">Scroll down for more</span>
//                                 ) : (
//                                     <span className="text-[11px] text-muted/50 !!font-bold uppercase tracking-widest pt-2">
//                                         End of Records
//                                     </span>
//                                 )}
//                             </div>
//                         </div>
//                     )}
//                 </main>
//             </div>

//             {/* --- GENERATION SUCCESS MODAL --- */}
//             <SideModal
//                 isOpen={isSuccessModalOpen}
//                 onClose={() => setIsSuccessModalOpen(false)}
//                 title="Admission Form Generated"
//             >
//                 <div className="flex flex-col h-full space-y-6">
//                     <div className="flex flex-col items-center justify-center text-center py-8">
//                         <div className="w-16 h-16 bg-success/10 text-success rounded-full flex items-center justify-center mb-4 border border-success/20">
//                             <Check size={32} />
//                         </div>
//                         <h3 className="text-xl !!font-bold text-foreground">Form #{newFormData.formNumber} Created!</h3>
//                         <p className="text-sm text-muted mt-2 px-4">
//                             A blank admission form has been registered in the system. You can now open the dashboard to fill in the parent and student details.
//                         </p>
//                     </div>

//                     <div className="mt-auto pt-6 border-t border-border flex flex-col gap-3">
//                         <Button
//                             variant="primary"
//                             fullWidth
//                             leftIcon={<Eye size={16} />}
//                             onClick={() => {
//                                 setIsSuccessModalOpen(false)
//                                 navigate(`single/${newFormData.id}`)
//                             }}
//                         >
//                             Open Form Dashboard
//                         </Button>
//                         <Button
//                             variant="outline"
//                             fullWidth
//                             onClick={() => setIsSuccessModalOpen(false)}
//                         >
//                             Close
//                         </Button>
//                     </div>
//                 </div>
//             </SideModal>
//         </div>
//     )


return (
        <div className="w-full h-full flex flex-col p-2 gap-4 overflow-hidden">
            {/* --- Header --- */}
            <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0 px-2">
                <div>
                    <h1 className="text-xl lg:text-2xl !font-bold text-foreground flex items-center gap-3">
                        <GraduationCap className="text-primary" strokeWidth={2.5} size={24} />
                        Admission Forms
                    </h1>
                    <p className="text-xs lg:text-sm text-muted mt-1">
                        Manage applications and generate blank enrollment forms.
                    </p>
                </div>

                <div className="flex gap-2 justify-between items-center w-full sm:w-auto">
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

                    <Button
                        size="sm"
                        variant="primary"
                        className="flex-1 sm:flex-none justify-center"
                        leftIcon={<FilePlus size={16} />}
                        onClick={handleGenerateForm}
                        isLoading={isGenerating}
                    >
                        Generate Blank Form
                    </Button>
                </div>
            </header>

            {/* --- Main Layout --- */}
            <div className="flex-1 flex flex-col lg:flex-row gap-2 h-[calc(100%-80px)] relative overflow-hidden">
                {isMobileFilterOpen && (
                    <div
                        className="fixed inset-0 bg-black/40 z-40 lg:hidden backdrop-blur-sm transition-opacity"
                        onClick={() => setIsMobileFilterOpen(false)}
                    />
                )}

                {/* Filters Panel */}
                <div
                    className={`
                        fixed inset-y-0 left-0 z-30 w-[280px] bg-surface border border-border rounded-xl p-5 flex flex-col shadow-2xl
                        lg:static lg:w-[25%] lg:min-w-[260px] lg:shrink-0 lg:shadow-sm lg:translate-x-0
                        ${isMobileFilterOpen ? 'translate-x-0' : '-translate-x-full'}
                        overflow-hidden
                    `}
                >
                    {/* Filter Header */}
                    <div className="flex items-center justify-between border-b border-border-soft pb-3 shrink-0">
                        <h3 className="text-xs !font-bold text-heading uppercase tracking-wider flex items-center gap-2">
                            <Filter className="text-primary" size={16} /> Filters
                        </h3>
                        <button
                            className="lg:hidden text-muted hover:text-foreground transition-colors"
                            onClick={() => setIsMobileFilterOpen(false)}
                        >
                            <X size={18} />
                        </button>
                    </div>

                    {/* Filter Fields */}
                    <div className="flex-1 overflow-y-auto custom-scrollbar py-4 flex flex-col gap-4 pr-1">
                        <Input
                            id="search"
                            label="Search"
                            placeholder="Name or mobile number..."
                            leftIcon={<Search size={16} />}
                            value={filters.search}
                            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                        />

                        <SearchSelect
                            label="Academic Year"
                            options={academicYearOptions}
                            value={filters.academicYear}
                            onChange={(opt) => setFilters({ ...filters, academicYear: String(opt?.value || '') })}
                            placeholder="Select year..."
                        />

                        <SearchSelect
                            label="Status"
                            options={STATUS_OPTIONS}
                            value={filters.status}
                            onChange={(opt) => setFilters({ ...filters, status: String(opt?.value || 'All') })}
                            placeholder="Select status..."
                        />

                        <hr className="border-border-soft my-1" />

                        <div>
                            <p className="text-[11px] !font-bold text-muted uppercase tracking-wider mb-2">Date Range</p>
                            <div className="grid grid-cols-2 gap-3">
                                <Input
                                    id="startDate"
                                    type="date"
                                    label="From"
                                    value={filters.startDate}
                                    onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
                                />
                                <Input
                                    id="endDate"
                                    type="date"
                                    label="To"
                                    value={filters.endDate}
                                    onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
                                />
                            </div>
                        </div>
                    </div>

                    {/* Filter Actions */}
                    <div className="mt-auto pt-4 border-t border-border-soft shrink-0">
                        <Button
                            variant="outline"
                            className="w-full bg-surface-hover hover:bg-border-soft border-transparent text-heading transition-colors"
                            onClick={() => setFilters(defaultFilters)}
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

                {/* Table Panel */}
                <div className="flex-1 bg-surface border border-border rounded-xl shadow-sm flex flex-col overflow-hidden">
                    <TableContainer className="h-full overflow-y-auto">
                        <THead className="sticky top-0 z-10 border-b-2 border-border after:absolute after:bottom-0 after:left-0 after:right-0">
                            <tr className="text-xs !font-bold text-heading uppercase tracking-wider">
                                <Th className="w-14 text-center py-4">S.No</Th>
                                <Th className="py-4">Form No</Th>
                                <Th className="py-4">Student / Details</Th>
                                <Th className="py-4">Parent Contact</Th>
                                <Th className="text-center py-4">Status</Th>
                                <Th className="text-center pr-4 py-4">Action</Th>
                            </tr>
                        </THead>
                        <TBody>
                            {isLoading ? (
                                <tr>
                                    <td colSpan={6} className="py-16 text-center">
                                        <div className="flex flex-col items-center justify-center">
                                            <Loader2 className="animate-spin text-primary mb-4" size={32} />
                                            <p className="text-muted text-sm !font-medium">Loading admission forms...</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : forms.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="py-16 text-center">
                                        <div className="flex flex-col items-center justify-center">
                                            <div className="w-16 h-16 rounded-full bg-background border border-border flex items-center justify-center mb-4 text-muted text-2xl shadow-sm">
                                                <FileSignature size={32} />
                                            </div>
                                            <h3 className="text-lg !font-medium text-foreground mb-2">No Forms Found</h3>
                                            <p className="text-muted text-sm max-w-md">
                                                Adjust your filters or generate a new blank form to see data here.
                                            </p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                forms.map((form, idx: number) => (
                                    <Tr key={form._id} className="group border-b border-border-soft hover:bg-surface-hover transition-colors">
                                        <Td className="text-center !font-medium text-muted">
                                            {idx + 1}
                                        </Td>
                                        <Td className="!font-bold text-heading whitespace-nowrap">
                                            {form.formNumber}
                                        </Td>

                                        {/* Student Details */}
                                        <Td>
                                            <div className="flex flex-col">
                                                <span className={`text-sm ${form.isSubmitted && form.studentName ? '!font-bold text-heading capitalize' : '!font-medium text-muted italic'}`}>
                                                    {form.isSubmitted && form.studentName ? form.studentName : 'Pending Completion'}
                                                </span>
                                                <span className="text-[11px] !font-medium text-muted mt-0.5">
                                                    Generated: {new Date(form.createdAt).toLocaleDateString()}
                                                </span>
                                            </div>
                                        </Td>

                                        {/* Parent Contact */}
                                        <Td>
                                            <div className="flex flex-col text-sm">
                                                <span className={`!font-medium ${form.isSubmitted && form.fatherName ? 'text-body !font-semibold' : 'text-muted'}`}>
                                                    {form.isSubmitted && form.fatherName ? form.fatherName : 'N/A'}
                                                </span>
                                                <span className="text-[11px] !font-medium text-muted mt-0.5">
                                                    {form.isSubmitted && form.mobileNumber ? form.mobileNumber : ''}
                                                </span>
                                            </div>
                                        </Td>

                                        {/* Status */}
                                        <Td className="text-center">
                                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[10px] rounded-md uppercase !font-bold tracking-wider border shadow-sm ${
                                                form.status === 'Approved'
                                                    ? 'bg-success-soft text-success border-success/20'
                                                    : form.status === 'Rejected'
                                                    ? 'bg-danger-soft text-danger border-danger/20'
                                                    : 'bg-warning-soft text-warning border-warning/20'
                                            }`}>
                                                {form.status === 'Approved' && <CheckCircle size={12} />}
                                                {form.status === 'Pending' && <Clock size={12} />}
                                                {form.status === 'Rejected' && <XCircle size={12} />}
                                                {form.status}
                                            </span>
                                        </Td>

                                        {/* Action Buttons */}
                                        <Td className="text-right">
                                            <div className="flex items-center justify-end gap-1 pr-2">
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    leftIcon={<Eye size={16} />}
                                                    onClick={() => navigate(`single/${form._id}`)}
                                                    title="View Form"
                                                >
                                                    View
                                                </Button>
                                                <Button
                                                    variant="danger"
                                                    size="sm"
                                                    className="text-danger bg-danger/10"
                                                    onClick={() => handleDelete(form._id)}
                                                    isLoading={isDeletingId === form._id}
                                                    title="Delete Form"
                                                >
                                                    <Trash2 size={16} />
                                                </Button>
                                            </div>
                                        </Td>
                                    </Tr>
                                ))
                            )}
                        </TBody>
                    </TableContainer>
                </div>
            </div>

            {/* --- Success Modal --- */}
            <SideModal
                isOpen={isSuccessModalOpen}
                onClose={() => setIsSuccessModalOpen(false)}
                title="Admission Form Generated"
            >
                <div className="flex flex-col h-full gap-6">
                    <div className="flex flex-col items-center justify-center text-center py-8">
                        <div className="w-16 h-16 bg-success/10 text-success rounded-full flex items-center justify-center mb-4 border border-success/20">
                            <Check size={32} />
                        </div>
                        <h3 className="text-xl !font-bold text-foreground">Form #{newFormData.formNumber} Created!</h3>
                        <p className="text-sm text-muted mt-2 px-4">
                            A blank admission form has been registered in the system. You can now open the dashboard to fill in the parent and student details.
                        </p>
                    </div>

                    <div className="mt-auto pt-6 border-t border-border flex flex-col gap-3">
                        {/* <Button
                            variant="primary"
                            fullWidth
                            leftIcon={<Eye size={16} />}
                            onClick={() => {
                                setIsSuccessModalOpen(false)
                                navigate(`single/${newFormData.id}`)
                            }}
                        >
                            Open Form Dashboard
                        </Button> */}
                        <Button
                            variant="outline"
                            fullWidth
                            onClick={() => setIsSuccessModalOpen(false)}
                        >
                            Close
                        </Button>
                    </div>
                </div>
            </SideModal>
        </div>
    )
}