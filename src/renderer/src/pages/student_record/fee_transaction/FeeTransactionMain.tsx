import { useEffect, useMemo, useState, useCallback } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'

// Lucide Icons
import {
    Receipt, Loader2, AlertCircle, Banknote, Smartphone,
    FileSignature, Landmark, Check, AlertTriangle, ListTodo, Save,
    Info, List, Paperclip, MessageSquare, X,
    ArrowLeft,
    ScrollText,
    Lock
} from 'lucide-react'

// UI Components
import { TableContainer, THead, Th, TBody, Tr, Td } from '@renderer/shared/ui/Table'
import { SideModal } from '@renderer/shared/ui/SideModal'
import { Button } from '@renderer/shared/ui/Button'
import { Input } from '@renderer/shared/ui/Input'
import { SearchSelect } from '@renderer/shared/ui/SearchSelect'
import { toast } from '@renderer/shared/ui/ToastContext'
import { DocumentAttachment } from '@renderer/shared/components/DocumentAttachment'
import { authStore } from '@renderer/state/authStore'

export default function FeeTransactionMain() {
    const { studentRecordId } = useParams<{ studentRecordId: string }>()
    const navigate = useNavigate()
    const [searchParams, setSearchParams] = useSearchParams()

    // --- State Management ---
    const [schoolId, setSchoolId] = useState<string | null>(null)
    const [transactions, setTransactions] = useState<any[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [isError, setIsError] = useState(false)

    // Modal & Single Transaction State
    // Modal & Single Transaction State
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [singleTxn, setSingleTxn] = useState<any | null>(null)
    const [isSingleLoading, setIsSingleLoading] = useState(false)

    // Update Status State
    const [statusUpdateMode, setStatusUpdateMode] = useState<boolean>(false)
    const [updateRemarks, setUpdateRemarks] = useState<string>('')
    const [selectedStatus, setSelectedStatus] = useState<string>('')
    const [isUpdating, setIsUpdating] = useState(false)

    const canGet = authStore.can('feeCollection', 'get')

    // Filter State
    const [filters, setFilters] = useState({
        searchQuery: '',
        status: '',
        paymentMode: '',
        paymentDate: ''
    })

    // --- Initial Setup & Data Fetching ---
    useEffect(() => {
        window.api.school.getCurrent().then(school => {
            if (school) setSchoolId(school._id)
        })
    }, [])

    const fetchTransactions = useCallback(async () => {
        if (!schoolId || !studentRecordId) return

        if (!authStore.can('feeCollection', 'get')) {
            setIsLoading(false)
            return
        }

        setIsLoading(true)
        setIsError(false)
        try {
            const res = await window.api.feeTransaction.getAll({ schoolId, studentRecordId })
            if (res.ok) {
                setTransactions(res.data)
            } else {
                throw new Error(res.message)
            }
        } catch (error: any) {
            setIsError(true)
            toast.error(error?.message || "Failed to load transactions")
        } finally {
            setIsLoading(false)
        }
    }, [schoolId, studentRecordId])

    useEffect(() => {
        if (schoolId) fetchTransactions()
    }, [fetchTransactions, schoolId])

    // 🌟 MOVED UP AND WRAPPED IN useCallback
    const fetchSingleTransaction = useCallback(async (id: string) => {
        setIsSingleLoading(true)
        try {
            const res = await window.api.feeTransaction.getById(id)
            if (res.ok) {
                setSingleTxn(res.data)
            } else {
                toast.error(res.message || "Failed to load receipt details")
            }
        } catch (_error: any) {
            toast.error("Failed to load receipt details")
        } finally {
            setIsSingleLoading(false)
        }
    }, [])

    // 🌟 MOVED UP AND WRAPPED IN useCallback
    const handleViewReceipt = useCallback((id: string) => {
        setIsModalOpen(true)
        fetchSingleTransaction(id)
    }, [fetchSingleTransaction])

    // 🌟 Handle auto-opening modal from URL params (Now properly ordered)
    useEffect(() => {
        const receiptId = searchParams.get('receiptId')
        if (receiptId) {
            handleViewReceipt(receiptId)
        }
    }, [searchParams, handleViewReceipt])


    // --- Derived Data (Filtering) ---
    const filteredTransactions = useMemo(() => {
        if (!transactions) return []

        return transactions.filter((txn: any) => {
            const matchesSearch = txn.receiptNo?.toLowerCase().includes(filters.searchQuery.toLowerCase()) ||
                txn.billNo?.toLowerCase().includes(filters.searchQuery.toLowerCase())
            const matchesStatus = filters.status ? txn.status === filters.status : true
            const matchesMode = filters.paymentMode ? txn.paymentMode === filters.paymentMode : true

            let matchesDate = true
            if (filters.paymentDate) {
                const txnDate = new Date(txn.paymentDate || txn.createdAt).toISOString().split('T')[0]
                matchesDate = txnDate === filters.paymentDate
            }

            return matchesSearch && matchesStatus && matchesMode && matchesDate
        })
    }, [transactions, filters])

    // --- Handlers ---
    const handleCloseModal = () => {
        setIsModalOpen(false)
        setStatusUpdateMode(false)
        setUpdateRemarks('')
        setSelectedStatus('')

        setTimeout(() => {
            setSingleTxn(null) // Clears the modal data when animation finishes
        }, 300)

        if (searchParams.get('receiptId')) {
            searchParams.delete('receiptId')
            setSearchParams(searchParams, { replace: true })
        }
    }

    const handleFilterChange = (key: string, value: string) => {
        setFilters(prev => ({ ...prev, [key]: value }))
    }

    const handleStatusUpdate = async () => {
        if (!selectedStatus || !singleTxn) {
            return toast.error("Please select a status to update.")
        }

        if (selectedStatus === 'bounced' || selectedStatus === 'cancelled') {
            const actionText = selectedStatus === 'bounced' ? 'bounced' : 'cancelled'
            if (!window.confirm(`Marking this transaction as ${actionText} will reverse the fee payment and update the student's dues. Continue?`)) {
                return
            }
        }

        setIsUpdating(true)
        try {
            const res = await window.api.feeTransaction.updateChequeStatus({
                // receiptId: singleTxn._id,
                id: singleTxn._id,
                status: selectedStatus,
                remarks: updateRemarks,
                // Add penalty amount logic here later if needed for bounced cheques
            })

            if (res.ok) {
                toast.success(`Transaction successfully marked as ${selectedStatus}.`)
                setStatusUpdateMode(false)
                setSelectedStatus('')
                setUpdateRemarks('')

                // Refresh data
                fetchTransactions()
                fetchSingleTransaction(singleTxn._id)
            } else {
                throw new Error(res.message)
            }
        } catch (error: any) {
            toast.error(error.message || "Failed to update transaction status.")
        } finally {
            setIsUpdating(false)
        }
    }

    // --- Options & Helpers ---
    const statusOptions = [
        { label: 'All Statuses', value: '' },
        { label: 'Success', value: 'success' },
        { label: 'Pending', value: 'pending' },
        { label: 'Bounced', value: 'bounced' },
        { label: 'Cancelled', value: 'cancelled' }
    ]

    const updateActionOptions = [
        { label: 'Cleared (Success)', value: 'success' },
        { label: 'Bounced (Failed)', value: 'bounced' },
        { label: 'Cancelled', value: 'cancelled' }
    ]

    const paymentModeOptions = [
        { label: 'All Modes', value: '' },
        { label: 'Cash', value: 'cash' },
        { label: 'UPI', value: 'upi' },
        { label: 'Cheque', value: 'cheque' },
        { label: 'Bank Transfer', value: 'bank_transfer' }
    ]

    const renderStatusBadge = (status: string) => {
        const baseClass = "px-2.5 py-1 rounded-md text-[10px] !font-bold uppercase tracking-wider border shadow-sm"
        switch (status?.toLowerCase()) {
            case 'success':
                return <span className={`${baseClass} bg-success-soft text-success border-success/20`}>Success</span>
            case 'failed':
            case 'bounced':
            case 'cancelled':
                return <span className={`${baseClass} bg-danger-soft text-danger border-danger/20`}>{status}</span>
            case 'pending':
                return <span className={`${baseClass} bg-warning-soft text-warning border-warning/20`}>Pending</span>
            case 'draft':
                return <span className={`${baseClass} bg-surface-raised text-muted border-border`}>Draft</span>
            default:
                return <span className={`${baseClass} bg-surface text-muted border-border`}>{status || 'Unknown'}</span>
        }
    }

    const renderPaymentIcon = (mode: string) => {
        switch (mode) {
            case 'cash': return <Banknote size={14} className="text-success" />
            case 'upi': return <Smartphone size={14} className="text-primary" />
            case 'cheque': return <FileSignature size={14} className="text-warning" />
            case 'bank_transfer': return <Landmark size={14} className="text-heading" />
            default: return <Receipt size={14} className="text-muted" />
        }
    }

    return (
        <div className="w-full h-full flex flex-col space-y-4 animate-in fade-in duration-300">
            {/* --- HEADER & FILTERS --- */}
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 shrink-0 pb-2">
                <div className="flex items-center gap-4">
                    <button onClick={() => navigate(-1)} className="w-10 h-10 cursor-pointer rounded-lg border border-border flex items-center justify-center text-muted hover:bg-surface-hover transition-colors">
                        <ArrowLeft size={16} />
                    </button>
                    <div>
                        <h1 className="text-2xl !font-bold text-heading flex items-center gap-3">
                            <ScrollText className="text-primary" size={28} />
                            Fee Transactions
                        </h1>
                        <p className="text-sm text-muted mt-1">Payment history and receipts for this academic record.</p>

                    </div>

                </div>

                {/* Filters */}
                <div className="flex flex-col sm:flex-row flex-wrap items-center gap-3 w-full lg:w-auto">
                    <div className="w-full sm:w-48 shrink-0">
                        <Input
                            id="searchReceipt"
                            placeholder="Search Receipt No..."
                            value={filters.searchQuery}
                            onChange={(e) => handleFilterChange('searchQuery', e.target.value)}
                        />
                    </div>
                    <div className="w-full sm:w-36 shrink-0">
                        <SearchSelect
                            label=""
                            placeholder="All Modes"
                            options={paymentModeOptions}
                            value={filters.paymentMode}
                            onChange={(opt: any) => handleFilterChange('paymentMode', String(opt?.value || ''))}
                        />
                    </div>
                    <div className="w-full sm:w-36 shrink-0">
                        <SearchSelect
                            label=""
                            placeholder="All Statuses"
                            options={statusOptions}
                            value={filters.status}
                            onChange={(opt: any) => handleFilterChange('status', String(opt?.value || ''))}
                        />
                    </div>
                    <div className="w-full sm:w-36 shrink-0">
                        <Input
                            id="paymentDate"
                            type="date"
                            value={filters.paymentDate}
                            onChange={(e) => handleFilterChange('paymentDate', e.target.value)}
                        />
                    </div>

                    {(filters.searchQuery || filters.status || filters.paymentMode || filters.paymentDate) && (
                        <button
                            onClick={() => setFilters({ searchQuery: '', status: '', paymentMode: '', paymentDate: '' })}
                            className="text-xs text-danger !font-medium hover:underline shrink-0 px-2 py-1"
                        >
                            Clear
                        </button>
                    )}
                </div>
            </div>

            {/* --- TABLE AREA --- */}
            <div className="flex-1 bg-surface border border-border rounded-xl shadow-sm overflow-hidden flex flex-col relative">
                <TableContainer className="h-full overflow-auto custom-scrollbar">
                    <table className="w-full text-left text-sm whitespace-nowrap border-collapse">
                        <THead className="sticky !cont-bold top-0 z-10 bg-background shadow-sm border-b border-border">
                            <tr>
                                <Th className="!font-medium">S.No</Th>
                                <Th className="!font-medium">Date</Th>
                                <Th className="!font-medium">Receipt No.</Th>
                                <Th className="!font-medium">Bill No</Th>
                                <Th className="!font-medium">Collected By</Th>
                                <Th className="!font-medium">Amount</Th>
                                <Th className="!font-medium">Mode</Th>
                                <Th className="!font-medium">Status</Th>
                                <Th className="text-center !font-medium">Action</Th>
                            </tr>
                        </THead>
                        <TBody>
                            {!canGet ? (

                                <tr>
                                    <td colSpan={9} className="py-24">
                                        <div className="flex flex-col items-center justify-center text-center text-muted w-full mx-auto">
                                            <div className="w-16 h-16 rounded-full bg-surface-hover border border-border flex items-center justify-center mb-4 shadow-sm">
                                                <Lock size={28} className="opacity-50" />
                                            </div>
                                            <p className="!font-bold text-heading text-lg mb-1">Access Restricted</p>
                                            <p className="text-sm">You do not have permission to view fee transactions.</p>
                                        </div>
                                    </td>
                                </tr>
                            ) :
                                isLoading ? (
                                    <tr>
                                        <td colSpan={7} className="py-20">
                                            <div className="flex flex-col items-center justify-center w-full">
                                                <Loader2 className="animate-spin text-primary mb-3" size={32} />
                                                <p className="text-sm text-muted !font-medium">Loading transactions...</p>
                                            </div>
                                        </td>
                                    </tr>
                                ) : isError ? (
                                    <tr>
                                        <td colSpan={7} className="py-20 bg-danger-soft/50">
                                            <div className="flex flex-col items-center justify-center w-full text-danger">
                                                <AlertCircle size={32} className="mb-3 opacity-80" />
                                                <p className="!font-medium">Failed to load transactions. Please try again.</p>
                                            </div>
                                        </td>
                                    </tr>
                                ) : filteredTransactions.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="py-24">
                                            <div className="flex flex-col items-center justify-center text-center text-muted w-full mx-auto">
                                                <div className="w-16 h-16 rounded-full bg-background border border-border flex items-center justify-center mb-4 shadow-sm">
                                                    <Receipt size={28} className="text-muted/50" />
                                                </div>
                                                <p className="!font-medium text-heading">No transactions found</p>
                                                <p className="text-xs mt-1">
                                                    {transactions.length > 0
                                                        ? "No transactions match your current filters."
                                                        : "There are no fee records available for this student."}
                                                </p>
                                            </div>
                                        </td>
                                    </tr>
                                ) : (
                                    filteredTransactions.map((txn: any, idx: number) => (
                                        <Tr key={txn._id} className="hover:bg-surface-hover transition-colors group">
                                            <Td className="!font-semibold text-primary">{idx + 1}</Td>

                                            <Td className="text-muted text-xs !font-medium">
                                                {new Date(txn.paymentDate || txn.createdAt).toLocaleDateString('en-IN', {
                                                    day: '2-digit', month: 'short', year: 'numeric'
                                                })}
                                            </Td>
                                            <Td className="!font-semibold text-primary">{txn.receiptNo}</Td>
                                            <Td className="!font-semibold text-body">{txn.billNo || '-'}</Td>
                                            <Td className="px-5 py-3">
                                                {txn.collectedByUser ? (
                                                    <div className="flex flex-col gap-0.5">
                                                        <span className="text-xs !font-bold text-body">
                                                            {txn.collectedByUser.userName}
                                                        </span>
                                                        {txn.collectedByUser.role && (
                                                            <span className="text-[9px] !!font-bold text-muted uppercase tracking-wider">
                                                                {txn.collectedByUser.role}
                                                            </span>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <span className="text-xs !font-medium text-muted">
                                                        {txn.collectedBy || 'System'}
                                                    </span>
                                                )}
                                            </Td>
                                            <Td className="!font-bold text-heading">₹{txn.amountPaid?.toLocaleString()}</Td>
                                            <Td>
                                                <span className="flex items-center gap-1.5 text-xs text-muted !font-medium capitalize bg-background border border-border px-2 py-1 rounded shadow-sm w-fit">
                                                    {renderPaymentIcon(txn.paymentMode)}
                                                    {txn.paymentMode ? txn.paymentMode.replace('_', ' ') : 'N/A'}
                                                </span>
                                            </Td>
                                            <Td>{renderStatusBadge(txn.status)}</Td>
                                            <Td className="text-center">
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => handleViewReceipt(txn._id)}
                                                >
                                                    View Receipt
                                                </Button>
                                            </Td>
                                        </Tr>
                                    ))
                                )}
                        </TBody>
                    </table>
                </TableContainer>
            </div>

            {/* =========================================================
                RECEIPT DETAILS MODAL
            ========================================================= */}
            <SideModal isOpen={isModalOpen} onClose={handleCloseModal} title="Transaction Details">
                <div className="flex flex-col h-full">
                    {isSingleLoading ? (
                        <div className="flex-1 flex flex-col items-center justify-center text-muted">
                            <Loader2 className="animate-spin text-primary mb-4" size={32} />
                            <p className="text-sm !font-medium">Retrieving receipt data...</p>
                        </div>
                    ) : !singleTxn ? (
                        <div className="flex-1 flex flex-col items-center justify-center text-muted text-sm">
                            <Receipt size={40} className="mb-3 opacity-30" />
                            <p>Receipt details not available.</p>
                        </div>
                    ) : (
                        <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 flex flex-col gap-3 pb-6">

                            {/* 1. Big Highlight Header */}
                            <div className="flex flex-col items-center justify-center p-6 bg-surface border border-border rounded-xl text-center shadow-sm relative ">
                                <div className="absolute top-0 right-0 w-24 h-24 bg-primary-soft rounded-bl-[100px] pointer-events-none"></div>
                                <div className="absolute bottom-0 left-0 w-16 h-16 bg-success-soft rounded-tr-[100px] pointer-events-none"></div>

                                <div className={`w-12 h-12 rounded-full flex items-center justify-center text-xl mb-3 shadow-sm ${singleTxn.status === 'success' ? 'bg-success-soft text-success border border-success/20' : 'bg-warning-soft text-warning border border-warning/20'}`}>
                                    {singleTxn.status === 'success' ? <Check size={24} /> : <AlertTriangle size={24} />}
                                </div>
                                <h3 className="text-3xl !font-bold text-heading tracking-tight">₹{singleTxn.amountPaid?.toLocaleString()}</h3>
                                <p className="text-[10px] text-muted !font-bold uppercase tracking-[0.2em] mt-1">{singleTxn.status} Payment</p>
                            </div>

                            {/* 2. Status Update Panel (Only for Pending Cheques/Transfers) */}
                            {singleTxn.status === 'pending' && (singleTxn.paymentMode === 'cheque' || singleTxn.paymentMode === 'bank_transfer') && (
                                <div className="bg-warning-soft border border-warning/30 rounded-xl p-4 shadow-sm">
                                    <h4 className="text-xs !font-bold text-warning-800 uppercase tracking-wider mb-2 flex items-center gap-2">
                                        <ListTodo size={14} /> Pending Verification
                                    </h4>
                                    <p className="text-[11px] text-warning-800/80 mb-4 !font-medium leading-relaxed">
                                        Update the status once the {singleTxn.paymentMode.replace('_', ' ')} has cleared or bounced.
                                    </p>

                                    {!statusUpdateMode ? (
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            className="w-full text-warning-800 border-warning-800 hover:bg-warning hover:text-white hover:border-warning transition-colors"
                                            onClick={() => setStatusUpdateMode(true)}
                                        >
                                            Update Status
                                        </Button>
                                    ) : (
                                        <div className="space-y-4 animate-in fade-in slide-in-from-top-2">
                                            <div className="bg-surface rounded-lg border border-border p-3 space-y-3 shadow-sm">
                                                <SearchSelect
                                                    label="Select New Status"
                                                    placeholder="Choose action..."
                                                    options={updateActionOptions}
                                                    value={selectedStatus}
                                                    onChange={(opt: any) => setSelectedStatus(opt?.value || '')}
                                                />
                                                <Input
                                                    id="statusRemarks"
                                                    label="Remarks (Optional)"
                                                    placeholder="Add reference or bounce reason..."
                                                    value={updateRemarks}
                                                    onChange={(e) => setUpdateRemarks(e.target.value)}
                                                />
                                            </div>

                                            <div className="flex gap-2">
                                                <Button
                                                    variant="primary"
                                                    size="sm"
                                                    className="flex-1"
                                                    isLoading={isUpdating}
                                                    disabled={!selectedStatus || isUpdating}
                                                    onClick={handleStatusUpdate}
                                                    leftIcon={<Save size={14} />}
                                                >
                                                    Save Update
                                                </Button>
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    className="flex-1"
                                                    onClick={() => {
                                                        setStatusUpdateMode(false)
                                                        setSelectedStatus('')
                                                        setUpdateRemarks('')
                                                    }}
                                                    disabled={isUpdating}
                                                >
                                                    Cancel
                                                </Button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* 3. Core Transaction Details Box */}
                            <div className="bg-surface border border-border rounded-xl  shadow-sm">
                                <div className="px-4 py-3 border-b border-border bg-background flex items-center gap-2">
                                    <Info size={14} className="text-muted" />
                                    <h4 className="text-[11px] !font-bold text-muted uppercase tracking-wider">Transaction Info</h4>
                                </div>
                                <div className="p-4 space-y-4 text-sm">
                                    <div className="flex justify-between items-center border-b border-border-soft pb-3">
                                        <span className="text-muted text-sm">Receipt No.</span>
                                        <span className="!font-bold text-primary bg-primary-soft px-2 py-1 rounded border border-primary/20">{singleTxn.receiptNo}</span>
                                    </div>
                                    <div className="flex justify-between items-center border-b border-border-soft pb-3">
                                        <span className="text-muted text-sm">Bill No.</span>
                                        <span className="!font-bold text-primary bg-primary-soft px-2 py-1 rounded border border-primary/20">{singleTxn.billNo || "N/A"}</span>
                                    </div>
                                    <div className="flex justify-between items-center border-b border-border-soft pb-3">
                                        <span className="text-muted text-sm">Date & Time</span>
                                        <span className="!font-medium text-heading">
                                            {new Date(singleTxn.paymentDate || singleTxn.createdAt).toLocaleString('en-IN', {
                                                dateStyle: 'medium', timeStyle: 'short'
                                            })}
                                        </span>
                                    </div>
                                    <div className="flex justify-between items-center border-b border-border-soft pb-3">
                                        <span className="text-muted text-sm">Payment Mode</span>
                                        <span className="!font-medium text-heading capitalize flex items-center gap-2">
                                            {renderPaymentIcon(singleTxn.paymentMode)}
                                            {singleTxn.paymentMode ? singleTxn.paymentMode.replace('_', ' ') : 'N/A'}
                                        </span>
                                    </div>

                                    {(singleTxn.paymentMode === 'cheque' || singleTxn.paymentMode === 'bank_transfer' || singleTxn.paymentMode === 'upi') && (
                                        <div className="bg-background border border-border p-3 rounded-lg space-y-2 mt-2">
                                            {singleTxn.referenceNumber && (
                                                <div className="flex justify-between text-sm">
                                                    <span className="text-muted">Ref/Cheque No:</span>
                                                    <span className="!font-semibold text-heading">{singleTxn.referenceNumber}</span>
                                                </div>
                                            )}
                                            {singleTxn.bankName && (
                                                <div className="flex justify-between text-sm">
                                                    <span className="text-muted">Bank Name:</span>
                                                    <span className="!font-semibold text-heading">{singleTxn.bankName}</span>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* 4. Fee Allocation Breakdown */}
                            {singleTxn.allocation && singleTxn.allocation.length > 0 && (
                                <div className="bg-surface border border-border rounded-xl  shadow-sm">
                                    <div className="px-4 py-3 border-b border-border bg-background flex items-center gap-2">
                                        <List size={14} className="text-muted" />
                                        <h4 className="text-[11px] !font-bold text-muted uppercase tracking-wider">Fee Allocation</h4>
                                    </div>
                                    <div className="p-4 space-y-3 text-sm">
                                        {singleTxn.allocation.map((alloc: any, index: number) => (
                                            <div key={index} className="flex justify-between items-center">
                                                <span className="text-muted text-sm !font-medium">{alloc.feeHead || 'General Fee'}</span>
                                                <span className="!font-medium text-heading">₹{alloc.amount?.toLocaleString()}</span>
                                            </div>
                                        ))}
                                        <div className="pt-3 mt-2 border-t border-dashed border-border flex justify-between items-center">
                                            <span className="!font-bold text-heading text-[11px] uppercase tracking-wider">Total Allocated</span>
                                            <span className="!font-bold text-primary">₹{singleTxn.amountPaid?.toLocaleString()}</span>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* 5. Uploaded Proofs */}
                            {singleTxn.proofUpload && singleTxn.proofUpload.length > 0 && (
                                <div className="bg-surface border border-border rounded-xl  shadow-sm">
                                    <div className="px-4 py-3 border-b border-border bg-background flex items-center gap-2">
                                        <Paperclip size={14} className="text-muted" />
                                        <h4 className="text-[11px] !font-bold text-muted uppercase tracking-wider">Attached Proofs</h4>
                                    </div>
                                    <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        {singleTxn.proofUpload.map((doc: any, index: number) => (
                                            <DocumentAttachment key={index} doc={doc} />
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* 6. Cash Denominations */}
                            {singleTxn.paymentMode === 'cash' && singleTxn.cashDenominations && singleTxn.cashDenominations.length > 0 && (
                                <div className="bg-surface border border-border rounded-xl shadow-sm">
                                    <div className="px-4 py-3 border-b border-border bg-background flex items-center gap-2">
                                        <Banknote size={14} className="text-muted" />
                                        <h4 className="text-[11px] !font-bold text-muted uppercase tracking-wider">Cash Breakdown</h4>
                                    </div>
                                    <div className="p-4">
                                        <div className="flex flex-wrap gap-2">
                                            {singleTxn.cashDenominations.map((denom: any, index: number) => {
                                                if (denom.count === 0) return null
                                                return (
                                                    <div key={index} className="flex items-center gap-1.5 bg-background border border-border px-2 py-1 rounded shadow-sm">
                                                        <span className="!font-semibold text-success text-[11px]">₹{denom.label}</span>
                                                        <X size={10} className="text-muted" />
                                                        <span className="!font-bold text-heading text-[11px]">{denom.count}</span>
                                                    </div>
                                                )
                                            })}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* 7. Remarks Box */}
                            {singleTxn.remarks && (
                                <div className="p-4 bg-warning-soft border border-warning/20 rounded-xl shadow-sm">
                                    <p className="text-[10px] text-warning !font-bold uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                                        <MessageSquare size={12} /> Remarks
                                    </p>
                                    <p className="text-sm text-heading !font-medium leading-relaxed">{singleTxn.remarks}</p>
                                </div>
                            )}
                        </div>
                    )}

                    {/* --- Modal Actions --- */}
                    <div className="shrink-0 pt-4 border-t border-border mt-auto flex justify-end gap-3 bg-surface z-10">
                        <Button variant="outline" onClick={handleCloseModal}>Close Details</Button>
                    </div>
                </div>
            </SideModal>
        </div>
    )
}