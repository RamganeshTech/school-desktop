import React, { useState, useEffect, useCallback } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
    Search, Filter, X, Loader2, FolderOpen,
    Eye, Tags, GraduationCap, Circle,
    // FileSpreadsheet,
    Lock,
    Trash2
} from 'lucide-react'

// Hooks & UI
// import { useRoleCheck } from '@renderer/hooks/useRoleCheck'
import { toast } from '@renderer/shared/ui/ToastContext'
import { Button } from '@renderer/shared/ui/Button'
import { Input } from '@renderer/shared/ui/Input'
import { TableContainer, THead, Th, TBody, Tr, Td } from '@renderer/shared/ui/Table'
import { SearchSelect, type SelectOption } from '@renderer/shared/ui/SearchSelect'
import { Label } from '@renderer/shared/ui/Label'
// import { StudentRecordListItem } from '../../../../main/types/studentrecord.types'
import { getAcademicYears } from '@renderer/lib/getAcademicYears'
import { StudentRecordListItem } from '@renderer/types/studentrecord.types'
import { authStore } from '@renderer/state/authStore'

// Types (Adjust paths based on your actual types location)

export default function StudentRecordMain() {
    const [schoolId, setSchoolId] = useState<string | null>(null)
    // const { isPrincipal, isVicePrincipal, isCorrespondent, isAdmin, isAccountant } = useRoleCheck()

    const location = useLocation()
    const navigate = useNavigate()
    // const loadMoreRef = useRef<HTMLDivElement>(null)

    // --- Permissions ---
    // const canExport = isPrincipal || isVicePrincipal || isCorrespondent || isAdmin || isAccountant
    // const canDelete = isCorrespondent // Uncomment if you want to restrict deletion

    const canGet = authStore.can('studentRecord', 'get')
    // const canCreate = authStore.can('studentRecord', 'create')
    const canDelete = authStore.can('studentRecord', 'delete')

    // --- State ---
    // const [isImporting, setIsImporting] = useState(false)
    const [isDeletingAll, setIsDeletingAll] = useState(false)
    const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false)
    const [isLoading, setIsLoading] = useState(true)
    const [isFetchingNextPage, setIsFetchingNextPage] = useState(false)
    // const [isExporting, setIsExporting] = useState(false)

    // Data State
    const [records, setRecords] = useState<StudentRecordListItem[]>([])
    const [page, setPage] = useState(1)
    const [hasNextPage, setHasNextPage] = useState(false)

    // Dropdown Data
    const [academicYearOptions] = useState<SelectOption[]>(getAcademicYears())
    const [classOptions, setClassOptions] = useState<SelectOption[]>([])
    const [sectionOptions, setSectionOptions] = useState<SelectOption[]>([])
    const [isSectionsLoading, setIsSectionsLoading] = useState(false)

    // --- Filters State ---
    const [searchInput, setSearchInput] = useState('')
    const [debouncedSearch, setDebouncedSearch] = useState('')

    const defaultFilters = {
        academicYear: '',
        classId: '',
        sectionId: '',
        feeStatus: '',
        hasConcession: ''
    }
    const [filters, setFilters] = useState(defaultFilters)

    // --- Initialization & Dropdowns ---
    useEffect(() => {
        window.api.school.getCurrent().then((school) => {
            if (!school) {
                setIsLoading(false)
                return
            }
            setSchoolId(school._id)
            setFilters(prev => ({ ...prev, academicYear: school.currentAcademicYear || '' }))

            window.api.class.getAll(school._id).then((classes: any[]) => {
                if (Array.isArray(classes)) {
                    setClassOptions(classes.map((c: any) => ({ label: c.name, value: c._id })))
                }
            }).catch(() => toast.warning('Could not load classes'))

        })
    }, [])

    // Fetch Sections when Class changes
    useEffect(() => {
        if (filters.classId) {
            setIsSectionsLoading(true)
            window.api.section
                .getAllByClass(filters.classId)
                .then((result: any[]) => {
                    setSectionOptions(result.map((s: any) => ({ label: s.name, value: s._id })))
                })
                .catch(() => toast.error('Could not load sections'))
                .finally(() => setIsSectionsLoading(false))
        } else {
            setSectionOptions([])
        }
    }, [filters.classId])


    // --- Search Debounce ---
    useEffect(() => {
        const timer = setTimeout(() => setDebouncedSearch(searchInput), 500)
        return () => clearTimeout(timer)
    }, [searchInput])

    // --- Data Fetching Logic ---
    // --- Data Fetching Logic ---
    const loadRecords = useCallback(async (pageNum: number, append = false) => {
        if (!schoolId || !filters.academicYear) return

        if (!authStore.can('studentRecord', 'get')) {
            setIsLoading(false)
            return
        }

        append ? setIsFetchingNextPage(true) : setIsLoading(true)

        try {
            const activeFilters = Object.fromEntries(
                Object.entries(filters).filter(([_, v]) => v !== '')
            )

            const res = await window.api.studentRecord.getAll({
                schoolId,
                academicYear: filters.academicYear,
                page: pageNum,
                limit: 40,
                search: debouncedSearch,
                ...activeFilters,
                hasConcession: activeFilters.hasConcession === 'true' ? true : undefined
            })

            // 🌟 FIX: Access res.data and res.pagination directly!
            if (res && res.data) {
                if (append) {
                    setRecords(prev => [...prev, ...res.data])
                } else {
                    setRecords(res.data)
                }
                setHasNextPage(res.pagination.page < res.pagination.totalPages)
                setPage(res.pagination.page)
            }
        } catch (error) {
            console.error("Failed to fetch student records:", error)
            toast.error("Failed to load student records.")
        } finally {
            setIsLoading(false)
            setIsFetchingNextPage(false)
        }
    }, [schoolId, filters, debouncedSearch])


    // Trigger fetch on filter change
    useEffect(() => {
        loadRecords(1, false)
    }, [loadRecords])

    // --- Handlers ---
    const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
        const { scrollTop, scrollHeight, clientHeight } = e.currentTarget
        if (scrollHeight - scrollTop <= clientHeight + 50) {
            if (hasNextPage && !isFetchingNextPage) {
                loadRecords(page + 1, true)
            }
        }
    }

    const handleFilterChange = (key: string, value: string) => {
        setFilters(prev => ({ ...prev, [key]: value }))
    }

    // const handleImportClick = async () => {
    //     if (!schoolId) return

    //     try {
    //         setIsImporting(true)

    //         // 1. Trigger the native Electron file dialog
    //         const filePath = await window.api.studentRecord.pickImportFile()
    //         if (!filePath) return // User cancelled

    //         // 2. Send the real file path to the backend for processing
    //         const summary = await window.api.studentRecord.importRecords({
    //             schoolId,
    //             filePath,
    //             academicYear: filters.academicYear // Fallback for rows missing a year
    //         })

    //         // 3. Handle the response summary
    //         if (summary.insertedCount > 0) {
    //             toast.success(`Successfully imported ${summary.insertedCount} student records.`)
    //             loadRecords(1, false) // Refresh the table
    //         }
    //         if (summary.skippedCount > 0) {
    //             toast.warning(`Skipped ${summary.skippedCount} rows due to errors. Check console for details.`)
    //             console.warn('Import Errors:', summary.errors)
    //         }
    //     } catch (error: any) {
    //         toast.error(error?.message || 'Failed to import records')
    //     } finally {
    //         setIsImporting(false)
    //     }
    // }

    const handleDeleteAllClick = async () => {
        if (!schoolId) return

        const confirmed = window.confirm(
            'This will permanently delete ALL student records for this school, including all fee transactions. This action cannot be undone. Are you sure you want to continue?'
        )
        if (!confirmed) return

        try {
            setIsDeletingAll(true)
            const result = await window.api.studentRecord.deleteAllStudentRecords({ schoolId })
            toast.success(`Deleted ${result.deletedCount} student records and ${result.deletedTransactionsCount} fee transactions.`)
            loadRecords(1, false)
        } catch (error: any) {
            toast.error(error?.message || 'Failed to delete all records')
        } finally {
            setIsDeletingAll(false)
        }
    }

    const clearFilters = () => {
        setSearchInput('')
        setFilters(prev => ({ ...defaultFilters, academicYear: prev.academicYear }))
    }

    // const handleExport = async () => {
    //     setIsExporting(true)
    //     try {
    //         // NOTE: Replace with your actual export IPC call if available
    //         // await window.api.studentRecord.export({...filters, search: debouncedSearch})
    //         await new Promise(res => setTimeout(res, 1000)) // Simulated delay
    //         toast.success("Records exported successfully!")
    //     } catch (error: any) {
    //         toast.error(error?.message || "Failed to export records")
    //     } finally {
    //         setIsExporting(false)
    //     }
    // }

    // --- Constants ---
    const feeStatusOptions = [
        { label: 'All', value: '' },
        { label: 'Paid', value: 'paid' },
        { label: 'Not Paid', value: 'unpaid' },
    ]

    // Render child route if active
    const isChild = location.pathname.includes("single")
    if (isChild) {
        return <Outlet />
    }

    return (
        <div className="w-full h-full flex flex-col p-2 gap-4 overflow-hidden">
            {/* --- Header --- */}
            <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0 px-2">
                <div>
                    <h1 className="text-xl lg:text-2xl !font-bold text-foreground flex items-center gap-3">
                        <GraduationCap className="text-primary" strokeWidth={2.5} size={24} />
                        Student Academic Records
                    </h1>
                    <p className="text-xs lg:text-sm text-muted mt-1">
                        Manage academic years, class assignments, fees, and active statuses.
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

                    {/* {canCreate && (<Button
                        onClick={handleImportClick}
                        leftIcon={<FileSpreadsheet size={16} />}
                        variant="outline"
                        className="flex-1 sm:flex-none justify-center"
                        isLoading={isImporting}
                    >
                        <span className="hidden md:block">Import Records</span>
                        <span className="block md:hidden">Import</span>
                    </Button>
                    )} */}

                    {canDelete && (<Button
                        onClick={handleDeleteAllClick}
                        leftIcon={<Trash2 size={16} />}
                        variant="danger"
                        className="flex-1 sm:flex-none justify-center"
                        isLoading={isDeletingAll}
                    >
                        <span className="hidden md:block">Delete All</span>
                        <span className="block md:hidden">Delete</span>
                    </Button>
                    )}
                </div>
            </header>

            {/* --- Main Layout --- */}
            <div className="flex-1 flex flex-col lg:flex-row gap-2 h-[calc(100%-80px)] relative overflow-hidden">
                {isMobileFilterOpen && (
                    <div
                        className="fixed inset-0 bg-black/40 z-20 lg:hidden backdrop-blur-sm transition-opacity"
                        onClick={() => setIsMobileFilterOpen(false)}
                    />
                )}

                {/* --- Left Panel: Filters --- */}
                <div className={`
                    fixed inset-y-0 left-0 z-20 w-[280px] bg-surface border border-border rounded-xl p-5 flex flex-col shadow-2xl transition-transform duration-300 ease-in-out
                    lg:static lg:w-[25%] lg:min-w-[260px] lg:shrink-0 lg:shadow-sm lg:translate-x-0
                    ${isMobileFilterOpen ? 'translate-x-0' : '-translate-x-full'}
                    overflow-hidden
                `}>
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

                    <div className="flex-1 overflow-y-auto custom-scrollbar py-4 flex flex-col gap-4 pr-1">
                        <SearchSelect
                            label="Academic Year"
                            options={academicYearOptions}
                            value={filters.academicYear}
                            onChange={(opt) => handleFilterChange('academicYear', String(opt?.value || ''))}
                            placeholder="Select Year..."
                        />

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
                                onChange={(opt) => {
                                    handleFilterChange('classId', String(opt?.value || ''))
                                    handleFilterChange('sectionId', '')
                                }}
                                placeholder="Class..."
                            />
                            {filters.classId ? (
                                <div className="relative">
                                    <SearchSelect
                                        label="Section"
                                        options={sectionOptions}
                                        value={filters.sectionId}
                                        onChange={(opt) => handleFilterChange('sectionId', String(opt?.value || ''))}
                                        placeholder="Section..."
                                    />
                                    {isSectionsLoading && <Loader2 className="animate-spin absolute right-8 top-[36px] text-muted" size={14} />}
                                </div>
                            )
                                : (
                                    null
                                )}
                        </div>

                        <hr className="border-border-soft my-1" />

                        {/* Interactive Fee Status Chips */}
                        <div className="flex flex-col gap-2">
                            <Label>Fee Status</Label>
                            <div className="flex flex-wrap gap-2">
                                {feeStatusOptions.map((option) => {
                                    const isSelected = filters.feeStatus === String(option.value)
                                    return (
                                        <button
                                            key={String(option.value)}
                                            type="button"
                                            onClick={() => handleFilterChange('feeStatus', String(option.value))}
                                            className={`cursor-pointer px-3.5 py-1.5 text-xs !font-bold uppercase tracking-wider rounded-md transition-all duration-200 border ${isSelected
                                                ? 'bg-primary-soft text-primary border-primary/30 shadow-sm'
                                                : 'bg-surface text-muted border-border hover:bg-surface-hover'
                                                }`}
                                        >
                                            {option.label}
                                        </button>
                                    )
                                })}
                            </div>
                        </div>

                        <div className="flex flex-col gap-2 mt-2">
                            <Label>Financial Features</Label>
                            <button
                                type="button"
                                onClick={() => handleFilterChange('hasConcession', filters.hasConcession === 'true' ? '' : 'true')}
                                className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-xs !font-bold uppercase tracking-wider border transition-all ${filters.hasConcession === 'true'
                                    ? 'bg-success-soft text-success border-success/30 shadow-sm'
                                    : 'bg-surface text-muted border-border hover:bg-surface-hover'
                                    }`}
                            >
                                <Tags size={14} /> Discount Applied
                            </button>
                        </div>
                    </div>

                    <div className="mt-auto pt-4 border-t border-border-soft shrink-0">
                        <Button variant="outline" className="w-full bg-surface-hover hover:bg-border-soft border-transparent text-heading transition-colors" onClick={clearFilters}>
                            Clear Filters
                        </Button>
                        <Button variant="primary" className="w-full lg:hidden mt-2" onClick={() => setIsMobileFilterOpen(false)}>
                            Apply Filters
                        </Button>
                    </div>
                </div>

                {/* --- Right Panel: Infinite Table --- */}
                <div className="flex-1 bg-surface border border-border rounded-xl shadow-sm flex flex-col overflow-hidden">
                    <TableContainer className="h-full overflow-y-auto" onScroll={handleScroll}>
                        <THead className="sticky top-0 z-10 bg-background border-b border-border after:absolute after:bottom-0 after:left-0 after:right-0">
                            <tr className="text-heading uppercase tracking-wider">
                                <Th className="w-14 text-center !!font-medium">No.</Th>
                                <Th className="!!font-medium">Student Info</Th>
                                <Th className="!!font-medium">Class / Section</Th>
                                <Th className="!!font-medium">Financial Status</Th>
                                <Th className="!!font-medium">Active Status</Th>
                                <Th className="text-right pr-4 !!font-medium">Actions</Th>
                            </tr>
                        </THead>
                        <TBody>

                            {!canGet ? (
                                <tr>
                                    <td colSpan={6} className="py-16 text-center">
                                        <div className="flex flex-col items-center justify-center text-muted">
                                            <div className="w-12 h-12 rounded-full bg-surface-hover flex items-center justify-center !mb-3">
                                                <Lock size={22} className="opacity-50" />
                                            </div>
                                            <p className="!font-bold text-heading text-base !mb-1">Access Restricted</p>
                                            <p className="text-xs max-w-xs">You do not have permission to view academic records.</p>
                                        </div>
                                    </td>
                                </tr>
                            ) :
                                isLoading ? (
                                    <tr>
                                        <td colSpan={6} className="py-16 text-center">
                                            <div className="flex flex-col items-center justify-center">
                                                <Loader2 className="animate-spin text-primary mb-4" size={32} />
                                                <p className="text-muted text-sm !font-medium">Loading academic records...</p>
                                            </div>
                                        </td>
                                    </tr>
                                ) : records?.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="py-16 text-center">
                                            <div className="flex flex-col items-center justify-center">
                                                <div className="w-16 h-16 rounded-full bg-background border border-border flex items-center justify-center mx-auto mb-4 text-muted text-2xl shadow-sm">
                                                    <FolderOpen size={32} />
                                                </div>
                                                <h3 className="text-lg !font-medium text-foreground mb-2">No Records Found</h3>
                                                <p className="text-muted text-sm max-w-md mx-auto">Try adjusting your filters.</p>
                                            </div>
                                        </td>
                                    </tr>
                                ) : (
                                    <>
                                        {records?.map((record: StudentRecordListItem, index: number) => (
                                            <Tr key={`${record.studentId}-${index}`} className="group hover:bg-surface-hover border-b border-border-soft transition-colors">
                                                <Td className="text-center !font-medium text-muted">
                                                    {index + 1}
                                                </Td>

                                                {/* Student Info */}
                                                <Td>
                                                    <div className="flex flex-col">
                                                        <span className="!font-bold text-heading">
                                                            {record.studentName || 'Unknown Student'}
                                                        </span>
                                                        <span className="text-[11px] !font-medium text-muted mt-0.5">
                                                            SR-ID: {record.srId || 'N/A'}
                                                        </span>
                                                    </div>
                                                </Td>

                                                {/* Class/Section Details */}
                                                <Td>
                                                    <div className="flex flex-col">
                                                        <span className="!font-medium text-body">
                                                            {record.className || 'Not Assigned'}
                                                        </span>
                                                        <span className="text-[11px] !font-medium text-muted mt-0.5">
                                                            Section: {record.sectionName || '-'}
                                                        </span>
                                                    </div>
                                                </Td>

                                                {/* Financial Flags */}
                                                <Td>
                                                    <div className="flex flex-col gap-1.5">
                                                        {record.feeStatus === "paid" ? (
                                                            <span className="w-fit px-2.5 py-1 bg-success-soft text-success border border-success/20 rounded-md text-[10px] !font-bold uppercase tracking-wider shadow-sm">
                                                                Paid
                                                            </span>
                                                        ) : (
                                                            <span className="w-fit px-2.5 py-1 bg-warning-soft text-warning border border-warning/30 rounded-md text-[10px] !font-bold uppercase tracking-wider shadow-sm">
                                                                Unpaid / Dues
                                                            </span>
                                                        )}

                                                        {record.hasConcession && (
                                                            <span className="w-fit px-2.5 py-1 rounded-md text-[10px] bg-primary-soft text-primary border border-primary/20 !font-bold uppercase tracking-wider shadow-sm">
                                                                Discount Applied
                                                            </span>
                                                        )}
                                                    </div>
                                                </Td>

                                                {/* Active Status */}
                                                <Td>
                                                    <span className={`w-fit px-2.5 py-1 border rounded-md text-[10px] !font-bold uppercase tracking-wider shadow-sm flex items-center gap-1.5 ${record.isActive
                                                        ? "bg-success-soft text-success border-success/20"
                                                        : "bg-surface-raised text-muted border-border"
                                                        }`}>
                                                        <Circle className={`w-1.5 h-1.5 fill-current ${record.isActive ? 'text-success' : 'text-muted'}`} />
                                                        {record.isActive ? 'Active' : 'Inactive'}
                                                    </span>
                                                </Td>

                                                {/* Actions */}
                                                <Td className="text-right">
                                                    <div className="flex items-center justify-end gap-2 pr-2">
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            leftIcon={<Eye size={16} className="mr-1.5" />}
                                                            onClick={() => navigate(`single/${record.studentId}?academicYear=${filters.academicYear}`)}
                                                            title="View Record Dashboard"
                                                        >
                                                            View
                                                        </Button>
                                                    </div>
                                                </Td>
                                            </Tr>
                                        ))}

                                        {/* Infinite Scroll Loader */}
                                        {isFetchingNextPage && (
                                            <tr>
                                                <td colSpan={6} className="py-6 text-center">
                                                    <Loader2 className="animate-spin text-primary mx-auto mb-2" size={24} />
                                                    <p className="text-xs text-muted !font-medium">Loading more records...</p>
                                                </td>
                                            </tr>
                                        )}
                                    </>
                                )}

                        </TBody>
                    </TableContainer>
                </div>
            </div>
        </div>
    )
}