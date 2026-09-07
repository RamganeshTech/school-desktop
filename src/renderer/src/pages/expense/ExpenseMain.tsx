// src/renderer/src/components/expense/ExpenseMain.tsx
import React, { useState, useEffect, useCallback } from 'react'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import {
    Receipt,
    Plus,
    Filter,
    Search,
    Loader2,
    CheckCircle2,
    Clock,
    X,
    Trash2,
    Eye,
    // Upload,
    // Calendar,
    // ArrowUpDown,
    Lock,
    ReceiptText
} from 'lucide-react'

// UI Components
import { Input } from '@renderer/shared/ui/Input'
import { Label } from '@renderer/shared/ui/Label'
import { Button } from '@renderer/shared/ui/Button'
import { SearchSelect, type SelectOption } from '@renderer/shared/ui/SearchSelect'
import { TableContainer, THead, Th, TBody, Tr, Td } from '@renderer/shared/ui/Table'
import { SideModal } from '@renderer/shared/ui/SideModal'
import { toast } from '@renderer/shared/ui/ToastContext'

// State & Hooks
// import { authStore } from '@renderer/shared/state/authStore'
import { useRoleCheck } from '@renderer/hooks/useRoleCheck'
import useDebounce from '@renderer/hooks/useDebounce'
import { authStore } from '@renderer/state/authStore'

export const EXPENSE_CATEGORY_OPTIONS = [
    { label: 'Maintenance', value: 'Maintenance' },
    { label: 'Utilities', value: 'Utilities' },
    { label: 'Operations', value: 'Operations' },
    { label: 'Events', value: 'Events' },
    { label: 'Salary', value: 'Salary' },
    { label: 'Fuel', value: 'Fuel' },
    { label: 'Miscellaneous', value: 'Miscellaneous' }
]

export const PAYMENT_MODE_OPTIONS = [
    { label: 'Cash', value: 'cash' },
    { label: 'Bank Transfer', value: 'bank_transfer' },
    { label: 'Cheque', value: 'cheque' },
    { label: 'UPI', value: 'upi' }
] as const

export type PaymentMode = (typeof PAYMENT_MODE_OPTIONS)[number]['value']

interface ExpenseFormData {
    amount: string
    category: string
    paymentMode: PaymentMode | ''
    date: string
    chequeNumber: string
    bankName: string
    remarks: string
}

const EMPTY_FORM: ExpenseFormData = {
    amount: '',
    category: '',
    paymentMode: '',
    date: new Date().toISOString().split('T')[0],
    chequeNumber: '',
    bankName: '',
    remarks: ''
}

export default function ExpenseMain() {
    const navigate = useNavigate()
    const location = useLocation()
    const currentUser = authStore.getUser()
    const { isCorrespondent } = useRoleCheck()

    // --- Permissions ---
    const canGet = authStore.can('expense', 'get')
    const canCreate = authStore.can('expense', 'create')
    const canDelete = authStore.can('expense', 'delete')

    // --- Context State ---
    const [schoolId, setSchoolId] = useState<string | null>(null)
    const [academicYear, setAcademicYear] = useState<string | null>(null)

    // --- Filters State ---
    const [filters, setFilters] = useState({
        expenseNo: '',
        minAmount: '',
        maxAmount: '',
        fromDate: '',
        toDate: ''
    })
    const debouncedSearch = useDebounce(filters.expenseNo, 400)
    const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false)

    // --- Data & Pagination State ---
    const [expenses, setExpenses] = useState<any[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [page, setPage] = useState(1)
    const [hasNextPage, setHasNextPage] = useState(false)
    const [isFetchingNextPage, setIsFetchingNextPage] = useState(false)
    const [deletingId, setDeletingId] = useState<string | null>(null)

    // --- Modal State ---
    const [isAddModalOpen, setIsAddModalOpen] = useState(false)
    const [formData, setFormData] = useState<ExpenseFormData>(EMPTY_FORM)
    const [billProofs, setBillProofs] = useState<File[]>([])
    const [workProofs, setWorkProofs] = useState<File[]>([])
    const [isSubmitting, setIsSubmitting] = useState(false)

    // 1. Initial Load: School Info
    useEffect(() => {
        window.api.school.getCurrent().then((school: any) => {
            if (school) {
                setSchoolId(school._id)
                setAcademicYear(school.currentAcademicYear || null)
            }
        })
    }, [])

    // 2. Fetch Expenses Data
    const fetchExpenses = useCallback(async (pageNum = 1, append = false) => {
        if (!schoolId) return
        if (!canGet) {
            setIsLoading(false)
            return
        }

        if (append) setIsFetchingNextPage(true)
        else setIsLoading(true)

        try {
            const res = await window.api.expense.getAll({
                schoolId,
                expenseNo: debouncedSearch.trim() || undefined,
                minAmount: filters.minAmount ? Number(filters.minAmount) : undefined,
                maxAmount: filters.maxAmount ? Number(filters.maxAmount) : undefined,
                fromDate: filters.fromDate ? new Date(filters.fromDate).getTime() : undefined,
                toDate: filters.toDate ? new Date(`${filters.toDate}T23:59:59.999Z`).getTime() : undefined,
                page: pageNum,
                limit: 15
            })

            if (res.ok) {
                setExpenses((prev) => (append ? [...prev, ...res.data] : res.data))
                setHasNextPage(res.pagination.currentPage < res.pagination.totalPages)
                setPage(pageNum)
            } else {
                toast.error(res.message || 'Failed to fetch expenses')
            }
        } catch (error: any) {
            toast.error(error.message || 'Error loading expense records')
        } finally {
            setIsLoading(false)
            setIsFetchingNextPage(false)
        }
    }, [schoolId, debouncedSearch, filters, canGet])

    // Trigger initial and search reload
    useEffect(() => {
        if (schoolId) {
            fetchExpenses(1, false)
        }
    }, [fetchExpenses, schoolId])

    // 3. Infinite Scroll Detection
    const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
        const { scrollTop, scrollHeight, clientHeight } = e.currentTarget
        if (scrollHeight - scrollTop <= clientHeight + 60) {
            if (hasNextPage && !isFetchingNextPage && !isLoading) {
                fetchExpenses(page + 1, true)
            }
        }
    }

    // 4. Form Handlers
    const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        setFormData((prev) => ({ ...prev, [e.target.id]: e.target.value }))
    }

    const handleCreateExpense = async () => {
        if (!schoolId) return

        if (!formData.amount || Number(formData.amount) <= 0) {
            return toast.error('Please enter a valid expense amount.')
        }
        if (!formData.category) {
            return toast.error('Please select a category.')
        }
        if (!formData.paymentMode) {
            return toast.error('Please specify a payment mode.')
        }

        // Rule Check: Non-correspondents MUST attach a bill
        if (!isCorrespondent && billProofs.length === 0) {
            return toast.error('Uploading an invoice/bill is mandatory for your user role.')
        }

        if (
            (formData.paymentMode === 'cheque' || formData.paymentMode === 'bank_transfer') &&
            (!formData.chequeNumber.trim() || !formData.bankName.trim())
        ) {
            return toast.error('Cheque/Ref Number and Bank Name are required for this payment mode.')
        }

        setIsSubmitting(true)
        try {
            // Build Files Payload for IPC
            const filesPayload: any[] = []

            for (const file of billProofs) {
                const buffer = await file.arrayBuffer()
                filesPayload.push({
                    target: 'bill',
                    originalName: file.name,
                    mimeType: file.type,
                    path: (file as any).path || '',
                    fileBuffer: new Uint8Array(buffer)
                })
            }

            for (const file of workProofs) {
                const buffer = await file.arrayBuffer()
                filesPayload.push({
                    target: 'workPhoto',
                    originalName: file.name,
                    mimeType: file.type,
                    path: (file as any).path || '',
                    fileBuffer: new Uint8Array(buffer)
                })
            }

            const payload = {
                schoolId,
                academicYear,
                amount: Number(formData.amount),
                category: formData.category,
                paymentMode: formData.paymentMode,
                date: formData.date ? new Date(formData.date).getTime() : Date.now(),
                remarks: formData.remarks.trim() || null,
                chequeNumber: formData.chequeNumber.trim() || null,
                bankName: formData.bankName.trim() || null,
                recordedBy: currentUser?._id || null
            }

            const res = await window.api.expense.create(
                payload,
                filesPayload,
                currentUser?.role || null
            )

            if (res.ok) {
                toast.success('Expense recorded successfully!')
                setIsAddModalOpen(false)
                setFormData(EMPTY_FORM)
                setBillProofs([])
                setWorkProofs([])
                fetchExpenses(1, false)
            } else {
                throw new Error(res.message)
            }
        } catch (error: any) {
            toast.error(error.message || 'Failed to record expense.')
        } finally {
            setIsSubmitting(false)
        }
    }

    const handleDeleteExpense = async (id: string, expenseNo: string) => {
        if (window.confirm(`Are you sure you want to permanently delete expense "${expenseNo}"?`)) {
            setDeletingId(id)
            try {
                const res = await window.api.expense.delete(id)
                if (res.ok) {
                    toast.success('Expense deleted successfully.')
                    fetchExpenses(1, false)
                } else {
                    throw new Error(res.message)
                }
            } catch (error: any) {
                toast.error(error.message || 'Failed to delete expense.')
            } finally {
                setDeletingId(null)
            }
        }
    }

    const isChild = location.pathname.includes('single')
    if (isChild) {
        return <Outlet />
    }

    return (
        <div className="w-full h-full flex flex-col gap-3 bg-surface overflow-hidden p-1">
            {/* --- Header Section --- */}
            <header className="shrink-0 px-4 py-3 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-surface shadow-xs">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-primary-soft text-primary flex items-center justify-center border border-primary/20">
                        <ReceiptText size={20} />
                    </div>
                    <div>
                        <h1 className="text-xl !font-bold text-heading">Expenses Directory</h1>
                        <p className="text-xs text-muted !mt-0.5">Manage operational expenditures, bills, and payment records.</p>
                    </div>
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto">
                    <Button
                        variant="outline"
                        className="lg:hidden flex-1 sm:flex-none justify-center"
                        leftIcon={<Filter size={15} />}
                        onClick={() => setIsMobileFilterOpen(true)}
                    >
                        Filters
                    </Button>
                    {canCreate && (
                        <Button
                            variant="primary"
                            className="flex-1 sm:flex-none justify-center shadow-xs"
                            leftIcon={<Plus size={15} />}
                            onClick={() => setIsAddModalOpen(true)}
                        >
                            Add Expense
                        </Button>
                    )}
                </div>
            </header>

            {/* --- Main Workspace --- */}
            <div className="flex-1 flex flex-col lg:flex-row gap-3 overflow-hidden relative">
                {/* Mobile Backdrop */}
                {isMobileFilterOpen && (
                    <div
                        className="fixed inset-0 bg-black/40 z-20 lg:hidden backdrop-blur-xs transition-opacity"
                        onClick={() => setIsMobileFilterOpen(false)}
                    />
                )}

                {/* Left 25% Filter Pane */}
                <aside
                    className={`
                        fixed inset-y-0 left-0 z-20 w-[280px] bg-surface p-4 flex flex-col gap-5 border border-border shadow-xl transition-transform duration-300 ease-in-out
                        lg:static lg:w-[22%] lg:min-w-[260px] lg:shrink-0 lg:rounded-xl lg:shadow-xs lg:translate-x-0
                        ${isMobileFilterOpen ? 'translate-x-0' : '-translate-x-full'}
                        overflow-y-auto custom-scrollbar
                    `}
                >
                    <div className="flex items-center justify-between border-b border-border pb-3">
                        <h2 className="text-xs !font-bold text-heading uppercase tracking-wider flex items-center gap-2">
                            <Filter size={14} className="text-primary" /> Filter Expenses
                        </h2>
                        <button
                            className="lg:hidden text-muted hover:text-danger p-1"
                            onClick={() => setIsMobileFilterOpen(false)}
                        >
                            <X size={16} />
                        </button>
                    </div>

                    <div className="flex flex-col gap-4">
                        <Input
                            id="expenseNo"
                            type="text"
                            label="Search Reference"
                            placeholder="e.g. EXP-001..."
                            leftIcon={<Search size={14} className="text-muted" />}
                            value={filters.expenseNo}
                            onChange={(e) => setFilters((prev) => ({ ...prev, expenseNo: e.target.value }))}
                        />

                        <div className="flex flex-col gap-1.5">
                            <Label className="text-xs text-muted uppercase !font-bold tracking-wider">Amount Range (₹)</Label>
                            <div className="grid grid-cols-2 gap-2">
                                <Input
                                    id="minAmount"
                                    type="number"
                                    placeholder="Min"
                                    value={filters.minAmount}
                                    onChange={(e) => setFilters((prev) => ({ ...prev, minAmount: e.target.value }))}
                                />
                                <Input
                                    id="maxAmount"
                                    type="number"
                                    placeholder="Max"
                                    value={filters.maxAmount}
                                    onChange={(e) => setFilters((prev) => ({ ...prev, maxAmount: e.target.value }))}
                                />
                            </div>
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <Label className="text-xs text-muted uppercase !font-bold tracking-wider">Date Window</Label>
                            <div className="flex flex-col gap-2">
                                <Input
                                    id="fromDate"
                                    type="date"
                                    value={filters.fromDate}
                                    onChange={(e) => setFilters((prev) => ({ ...prev, fromDate: e.target.value }))}
                                />
                                <Input
                                    id="toDate"
                                    type="date"
                                    value={filters.toDate}
                                    onChange={(e) => setFilters((prev) => ({ ...prev, toDate: e.target.value }))}
                                />
                            </div>
                        </div>

                        <div className="pt-2 border-t border-border flex flex-col gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                className="w-full !font-bold"
                                onClick={() =>
                                    setFilters({
                                        expenseNo: '',
                                        minAmount: '',
                                        maxAmount: '',
                                        fromDate: '',
                                        toDate: ''
                                    })
                                }
                            >
                                Clear Filters
                            </Button>
                            <Button
                                variant="primary"
                                size="sm"
                                className="w-full lg:hidden"
                                onClick={() => setIsMobileFilterOpen(false)}
                            >
                                Apply Filters
                            </Button>
                        </div>
                    </div>
                </aside>

                {/* Right 75% Table Pane */}
                <main className="flex-1 w-full bg-surface border border-border rounded-xl flex flex-col overflow-hidden shadow-xs">
                    {!canGet ? (
                        <div className="flex flex-1 flex-col items-center justify-center text-center p-8">
                            <div className="w-14 h-14 rounded-full bg-surface-hover border border-border flex items-center justify-center !mb-3 text-muted">
                                <Lock size={24} />
                            </div>
                            <h3 className="text-base !font-bold text-heading">Access Restricted</h3>
                            <p className="text-xs text-muted !mt-1 max-w-sm">
                                You do not have permission to view or manage school expenses.
                            </p>
                        </div>
                    ) : isLoading ? (
                        <div className="flex flex-1 items-center justify-center">
                            <Loader2 className="animate-spin text-primary" size={32} />
                        </div>
                    ) : expenses.length === 0 ? (
                        <div className="flex flex-1 flex-col items-center justify-center text-center p-8">
                            <div className="w-14 h-14 rounded-full bg-background border border-border flex items-center justify-center !mb-3 text-muted">
                                <Receipt size={24} className="opacity-40" />
                            </div>
                            <h3 className="text-base !font-bold text-heading">No Expenses Found</h3>
                            <p className="text-xs text-muted !mt-1 max-w-sm">
                                No records match your criteria. Record a new expenditure to begin.
                            </p>
                        </div>
                    ) : (
                        <TableContainer onScroll={handleScroll} className="h-full overflow-auto custom-scrollbar">
                            <table className="w-full text-left  whitespace-nowrap border-collapse">
                                <THead className="sticky top-0 z-10 border-b border-border shadow-xs">
                                    <tr className="text-muted !font-bold uppercase tracking-wider">
                                        <Th className="!font-bold py-3 px-4 w-12">S.No</Th>
                                        <Th className="!font-bold py-3 px-4">Ref Number</Th>
                                        <Th className="!font-bold py-3 px-4">Date</Th>
                                        <Th className="!font-bold py-3 px-4">Category</Th>
                                        <Th className="!font-bold py-3 px-4">Mode</Th>
                                        <Th className="!font-bold py-3 px-4 text-right">Amount</Th>
                                        <Th className="!font-bold py-3 px-4 text-center">Status</Th>
                                        <Th className="!font-bold py-3 px-4 text-right">Actions</Th>
                                    </tr>
                                </THead>
                                <TBody>
                                    {expenses.map((expense, idx) => (
                                        <Tr key={expense._id} className="hover:bg-surface-hover transition-colors">
                                            <Td className="py-3 px-4 text-muted !font-medium">{idx + 1}</Td>
                                            <Td className="py-3 px-4 !font-mono !font-bold text-primary ">
                                                {expense.expenseNo || '—'}
                                            </Td>
                                            <Td className="py-3 px-4 text-muted !font-medium ">
                                                {new Date(expense.date).toLocaleDateString()}
                                            </Td>
                                            <Td className="py-3 px-4 !font-semibold text-heading ">
                                                {expense.category}
                                            </Td>
                                            <Td className="py-3 px-4">
                                                <span className="px-2 py-0.5 rounded text-[10px] uppercase !font-bold tracking-wider bg-surface-raised border border-border text-muted">
                                                    {expense.paymentMode?.replace('_', ' ')}
                                                </span>
                                            </Td>
                                            <Td className="py-3 px-4 text-right !font-bold text-heading text-sm">
                                                ₹{Number(expense.amount || 0).toLocaleString('en-IN')}
                                            </Td>
                                            <Td className="py-3 px-4 text-center">
                                                <span
                                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] !font-bold uppercase tracking-wide border ${
                                                        expense.verificationStatus === 'verified'
                                                            ? 'bg-success-soft text-success border-success/20'
                                                            : 'bg-warning-soft text-warning border-warning/20'
                                                    }`}
                                                >
                                                    {expense.verificationStatus === 'verified' ? (
                                                        <CheckCircle2 size={11} />
                                                    ) : (
                                                        <Clock size={11} />
                                                    )}
                                                    {expense.verificationStatus}
                                                </span>
                                            </Td>
                                            <Td className="py-3 px-4 text-right">
                                                <div className="flex items-center justify-end gap-1.5">
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        className="h-7 "
                                                        leftIcon={<Eye size={13} />}
                                                        onClick={() => navigate(`single/${expense._id}`)}
                                                    >
                                                        View
                                                    </Button>
                                                    {canDelete && (
                                                        <Button
                                                            variant="danger"
                                                            size="sm"
                                                            className="h-7 w-7 p-0 bg-danger-soft text-danger border-danger/20 hover:bg-danger hover:text-white"
                                                            onClick={() =>
                                                                handleDeleteExpense(expense._id, expense.expenseNo || 'this item')
                                                            }
                                                            isLoading={deletingId === expense._id}
                                                            title="Delete record"
                                                        >
                                                            <Trash2 size={13} />
                                                        </Button>
                                                    )}
                                                </div>
                                            </Td>
                                        </Tr>
                                    ))}
                                    {isFetchingNextPage && (
                                        <tr>
                                            <td colSpan={8} className="py-4 text-center  text-muted">
                                                <Loader2 size={16} className="animate-spin text-primary inline !mr-2" />
                                                Loading older expenses...
                                            </td>
                                        </tr>
                                    )}
                                </TBody>
                            </table>
                        </TableContainer>
                    )}
                </main>
            </div>

            {/* --- ADD EXPENSE SIDE MODAL --- */}
            <SideModal
                isOpen={isAddModalOpen}
                onClose={() => {
                    setIsAddModalOpen(false)
                    setFormData(EMPTY_FORM)
                    setBillProofs([])
                    setWorkProofs([])
                }}
                title="Record Expenditure"
            >
                <div className="flex flex-col h-full gap-4">
                    <div className="flex-1 overflow-y-auto custom-scrollbar pr-1 flex flex-col gap-4">
                        <div className="grid grid-cols-2 gap-3">
                            <Input
                                id="amount"
                                type="number"
                                label="Amount (₹) *"
                                placeholder="0.00"
                                value={formData.amount}
                                onChange={handleFormChange}
                                required
                            />
                            <Input
                                id="date"
                                type="date"
                                label="Expense Date *"
                                value={formData.date}
                                onChange={handleFormChange}
                                required
                            />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="flex flex-col gap-1">
                                <Label className="text-xs text-muted uppercase !font-bold tracking-wider">Category *</Label>
                                <SearchSelect
                                    label=""
                                    options={EXPENSE_CATEGORY_OPTIONS}
                                    value={formData.category}
                                    onChange={(opt: any) =>
                                        setFormData((prev) => ({ ...prev, category: opt?.value || '' }))
                                    }
                                    placeholder="Select Category..."
                                />
                            </div>

                            <div className="flex flex-col gap-1">
                                <Label className="text-xs text-muted uppercase !font-bold tracking-wider">Payment Mode *</Label>
                                <SearchSelect
                                    label=""
                                    options={PAYMENT_MODE_OPTIONS as unknown as SelectOption[]}
                                    value={formData.paymentMode}
                                    onChange={(opt: any) =>
                                        setFormData((prev) => ({ ...prev, paymentMode: opt?.value || '' }))
                                    }
                                    placeholder="Select Mode..."
                                />
                            </div>
                        </div>

                        {(formData.paymentMode === 'cheque' || formData.paymentMode === 'bank_transfer') && (
                            <div className="grid grid-cols-2 gap-3 p-3 bg-surface-raised border border-border rounded-lg">
                                <Input
                                    id="bankName"
                                    label="Bank Name *"
                                    placeholder="e.g., SBI"
                                    value={formData.bankName}
                                    onChange={handleFormChange}
                                    required
                                />
                                <Input
                                    id="chequeNumber"
                                    label="Cheque / Ref No *"
                                    placeholder="000123"
                                    value={formData.chequeNumber}
                                    onChange={handleFormChange}
                                    required
                                />
                            </div>
                        )}

                        <Input
                            id="remarks"
                            label="Remarks / Description"
                            placeholder="Reason for expenditure..."
                            value={formData.remarks}
                            onChange={handleFormChange}
                        />

                        {/* File Upload Section */}
                        <div className="flex flex-col gap-3 pt-3 border-t border-border">
                            <div className="flex flex-col gap-1.5">
                                <Label className="text-xs !font-bold text-heading">
                                    Invoice / Bill Proof {!isCorrespondent && <span className="text-danger">*</span>}
                                </Label>
                                <input
                                    type="file"
                                    multiple
                                    accept="image/*,application/pdf"
                                    onChange={(e) => {
                                        if (e.target.files) {
                                            setBillProofs(Array.from(e.target.files))
                                        }
                                    }}
                                    className="block w-full text-xs text-muted file:!mr-3 file:py-1.5 file:px-3 file:rounded file:border-0 file:text-xs file:!font-semibold file:bg-primary-soft file:text-primary hover:file:bg-primary/20 border border-border rounded-lg cursor-pointer"
                                />
                                <p className="text-[10px] text-muted">
                                    {billProofs.length > 0
                                        ? `${billProofs.length} file(s) selected`
                                        : !isCorrespondent
                                        ? 'Mandatory for non-correspondent roles.'
                                        : 'Optional'}
                                </p>
                            </div>

                            <div className="flex flex-col gap-1.5">
                                <Label className="text-xs !font-bold text-heading">Work / Verification Photos (Optional)</Label>
                                <input
                                    type="file"
                                    multiple
                                    accept="image/*,application/pdf"
                                    onChange={(e) => {
                                        if (e.target.files) {
                                            setWorkProofs(Array.from(e.target.files))
                                        }
                                    }}
                                    className="block w-full text-xs text-muted file:!mr-3 file:py-1.5 file:px-3 file:rounded file:border-0 file:text-xs file:!font-semibold file:bg-primary-soft file:text-primary hover:file:bg-primary/20 border border-border rounded-lg cursor-pointer"
                                />
                                {workProofs.length > 0 && (
                                    <p className="text-[10px] text-muted">{workProofs.length} file(s) selected</p>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="shrink-0 pt-3 border-t border-border flex justify-end gap-2 bg-surface">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setIsAddModalOpen(false)}
                            disabled={isSubmitting}
                        >
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            size="sm"
                            onClick={handleCreateExpense}
                            isLoading={isSubmitting}
                        >
                            Record Expense
                        </Button>
                    </div>
                </div>
            </SideModal>
        </div>
    )
}