import React, { useState, useCallback, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
    BookOpen, Filter, X, Receipt, ArrowUp, ArrowDown,
    Banknote, Smartphone, FileSignature, Landmark,
    AlertTriangle, Loader2, Info, Paperclip, FileText,
    Image as ImageIcon, Calendar, User,
    Lock
} from 'lucide-react'

import { Input } from '@renderer/shared/ui/Input'
import { Button } from '@renderer/shared/ui/Button'
import { SearchSelect } from '@renderer/shared/ui/SearchSelect'
import { TableContainer, THead, Th, TBody, Tr, Td } from '@renderer/shared/ui/Table'
import { SideModal } from '@renderer/shared/ui/SideModal'
import { toast } from '@renderer/shared/ui/ToastContext'
import useDebounce from '@renderer/hooks/useDebounce'
import { getAcademicYears } from '@renderer/lib/getAcademicYears'
import { Label } from '@renderer/shared/ui/Label'
import { authStore } from '@renderer/state/authStore'

const TXN_TYPES = [
    { label: 'All Types', value: '' },
    { label: 'Credit (Income)', value: 'CREDIT' },
    { label: 'Debit (Expense)', value: 'DEBIT' }
]

const ACCOUNT_TYPES = [
    { label: 'All Accounts', value: '' },
    { label: 'Cash in Hand', value: 'CASH_IN_HAND' },
    { label: 'Bank Account', value: 'BANK_ACCOUNT' }
]

const STATUS_OPTIONS = [
    { label: 'All Statuses', value: '' },
    { label: 'Active', value: 'active' },
    { label: 'Cancelled', value: 'cancelled' },
    { label: 'Bounced', value: 'bounced' }
]

export default function FinanceLedgerMain() {
    // const navigate = useNavigate()
    const [searchParams, setSearchParams] = useSearchParams()

    // --- States ---
    const [schoolId, setSchoolId] = useState<string | null>(null)
    const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false)
    const academicYearOptions = getAcademicYears()

    const [filters, setFilters] = useState({
        transactionType: '',
        accountType: '',
        search: '',
        academicYear: '',
        status: 'active',
        fromDate: '',
        toDate: ''
    })

    const canGet = authStore.can('financeLedger', 'get')

    const debouncedSearch = useDebounce(filters.search, 500)

    // Data States
    const [transactions, setTransactions] = useState<any[]>([])
    const [page, setPage] = useState(1)
    const [hasNextPage, setHasNextPage] = useState(false)
    const [isListLoading, setIsListLoading] = useState(false)
    const [isFetchingNextPage, setIsFetchingNextPage] = useState(false)

    // Modal States
    const [isModalOpen, setIsModalOpen] = useState(false)
    // const [selectedTxnId, setSelectedTxnId] = useState<string | null>(null)
    const [singleTxnData, setSingleTxnData] = useState<any | null>(null)
    const [isSingleLoading, setIsSingleLoading] = useState(false)

    // --- Initial Setup ---
    useEffect(() => {
        window.api.school.getCurrent().then(school => {
            if (school) {
                setSchoolId(school._id)
                setFilters(prev => ({ ...prev, academicYear: school.currentAcademicYear || '' }))
            }
        })
    }, [])

    // --- IPC Fetching Logic ---
    const fetchTransactions = useCallback(async (currentPage = 1, isAppend = false) => {
        if (!schoolId) return

        if (!authStore.can('financeLedger', 'get')) {
            setIsListLoading(false)
            setIsFetchingNextPage(false)
            return
        }

        isAppend ? setIsFetchingNextPage(true) : setIsListLoading(true)
        try {
            const res = await window.api.financeLedger.getAll({
                schoolId,
                page: currentPage,
                limit: 20,
                search: debouncedSearch || undefined,
                transactionType: filters.transactionType || undefined,
                accountType: filters.accountType || undefined,
                status: filters.status || undefined,
                academicYear: filters.academicYear || undefined,
                fromDate: filters.fromDate || undefined,
                toDate: filters.toDate || undefined
            })

            if (res.ok) {
                if (isAppend) {
                    setTransactions(prev => [...prev, ...res.data])
                } else {
                    setTransactions(res.data)
                }
                setHasNextPage(res.pagination.currentPage < res.pagination.totalPages)
            } else {
                toast.error(res.message || "Failed to load ledger records")
            }
        } catch (_error) {
            toast.error("Error connecting to database")
        } finally {
            setIsListLoading(false)
            setIsFetchingNextPage(false)
        }
    }, [schoolId, debouncedSearch, filters])

    // Trigger List Fetch
    useEffect(() => {
        setPage(1)
        fetchTransactions(1, false)
    }, [fetchTransactions])

    const handleCloseModal = () => {
        setIsModalOpen(false)
        if (searchParams.has('ledgerId')) {
            searchParams.delete('ledgerId')
            setSearchParams(searchParams, { replace: true })
        }
        // setTimeout(() => setSingleTxnData(null), 300)
    }

    // Fetch Single Details
    const fetchSingleTransaction = useCallback(async (id: string) => {

        if (!authStore.can('financeLedger', 'get')) {
            setIsSingleLoading(false)
            handleCloseModal()
            return
        }

        setIsSingleLoading(true)
        try {
            const res = await window.api.financeLedger.getById(id)
            if (res.ok) {
                setSingleTxnData(res.data)
            } else {
                toast.error(res.message || "Failed to load details")
                handleCloseModal()
            }
        } catch (_error) {
            toast.error("Error loading transaction details")
        } finally {
            setIsSingleLoading(false)
        }
    }, [])

    // Check URL Params
    useEffect(() => {
        const ledgerIdFromUrl = searchParams.get('ledgerId')
        if (ledgerIdFromUrl) {
            // setSelectedTxnId(ledgerIdFromUrl)
            setIsModalOpen(true)
            fetchSingleTransaction(ledgerIdFromUrl)
        }
    }, [searchParams, fetchSingleTransaction])

    // --- Handlers ---
    const handleFilterChange = (field: string, value: string) => {
        setFilters(prev => ({ ...prev, [field]: value }))
    }

    const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
        const { scrollTop, scrollHeight, clientHeight } = e.currentTarget
        if (scrollHeight - scrollTop <= clientHeight + 50) {
            if (hasNextPage && !isFetchingNextPage) {
                const nextPage = page + 1
                setPage(nextPage)
                fetchTransactions(nextPage, true)
            }
        }
    }, [fetchTransactions, hasNextPage, isFetchingNextPage, page])

    const handleViewDetails = (id: string) => {
        // setSelectedTxnId(id)
        setIsModalOpen(true)
        fetchSingleTransaction(id)
        setSearchParams({ ledgerId: id })
    }



    // --- UI Helpers ---
    const renderPaymentIcon = (mode?: string | null) => {
        switch (mode?.toLowerCase()) {
            case 'cash': return <Banknote size={14} className="text-success" />
            case 'upi': return <Smartphone size={14} className="text-primary" />
            case 'cheque': return <FileSignature size={14} className="text-warning" />
            case 'bank_transfer': return <Landmark size={14} className="text-heading" />
            default: return <Receipt size={14} className="text-muted" />
        }
    }

    return (
        <div className="w-full h-full flex flex-col gap-3 bg-background overflow-hidden">
            {/* HEADER */}
            <header className="shrink-0 px-4 lg:px-6 py-2 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-surface z-10 shadow-sm">
                <div>
                    <h1 className="text-xl lg:text-2xl !font-bold text-foreground flex items-center gap-3">
                        <BookOpen className="text-primary" size={24} />
                        Finance Ledger
                    </h1>
                    <p className="text-xs lg:text-sm text-muted mt-1">Master record of all credits, debits, and adjustments.</p>
                </div>
                <div className="w-full sm:w-auto lg:hidden">
                    <Button variant="outline" className="w-full justify-center" leftIcon={<Filter size={14} />} onClick={() => setIsMobileFilterOpen(true)}>
                        Filters
                    </Button>
                </div>
            </header>

            {/* MAIN LAYOUT */}
            <div className="flex-1 flex flex-col lg:flex-row overflow-hidden relative">
                {isMobileFilterOpen && (
                    <div className="fixed inset-0 bg-black/40 z-30 lg:hidden backdrop-blur-sm" onClick={() => setIsMobileFilterOpen(false)} />
                )}

                {/* 20% LEFT: FILTERS PANE */}
                <aside className={`fixed inset-y-0 left-0 z-31 w-[280px] bg-surface p-4 flex flex-col gap-6 shadow-2xl transition-transform duration-300 ease-in-out lg:static lg:w-[20%] lg:shrink-0 lg:border-r lg:border-border lg:bg-surface/50 lg:p-4 lg:shadow-none lg:translate-x-0 ${isMobileFilterOpen ? 'translate-x-0' : '-translate-x-full'} overflow-y-auto custom-scrollbar`}>
                    <div className="flex items-center justify-between lg:block">
                        <h2 className="text-sm !font-bold text-foreground uppercase tracking-wider flex items-center gap-2">
                            <Filter size={16} className="text-primary" /> Filter Records
                        </h2>
                        <button className="lg:hidden text-muted hover:text-danger p-1" onClick={() => setIsMobileFilterOpen(false)}>
                            <X size={20} />
                        </button>
                    </div>

                    <div className="flex flex-col gap-3">
                        <Input id="search" type="text" label="Search Ref No" placeholder="e.g. FL-2026..." value={filters.search} onChange={(e) => handleFilterChange('search', e.target.value)} />
                        <SearchSelect label='Transaction Type' options={TXN_TYPES} value={filters.transactionType} onChange={(opt: any) => handleFilterChange('transactionType', opt?.value || '')} />
                        <SearchSelect label='Account Type' options={ACCOUNT_TYPES} value={filters.accountType} onChange={(opt: any) => handleFilterChange('accountType', opt?.value || '')} />
                        <SearchSelect label='Status' options={STATUS_OPTIONS} value={filters.status} onChange={(opt: any) => handleFilterChange('status', opt?.value || '')} />
                        <SearchSelect label="Academic Year" options={academicYearOptions} value={filters.academicYear} onChange={(opt: any) => handleFilterChange('academicYear', String(opt?.value))} placeholder="Select Year..." />

                        <div className="pt-2 border-t border-border flex flex-col gap-2">
                            <Label className="uppercase text-[10px] tracking-wider text-muted">Date Range</Label>
                            <Input id="fromDate" type="date" label="From Date" value={filters.fromDate} onChange={(e) => handleFilterChange('fromDate', e.target.value)} />
                            <Input id="toDate" type="date" label="To Date" value={filters.toDate} onChange={(e) => handleFilterChange('toDate', e.target.value)} />
                        </div>

                        <Button variant="outline" className="w-full mt-2" onClick={() => setFilters({ search: "", transactionType: '', accountType: '', status: 'active', fromDate: '', toDate: '', academicYear: "" })}>
                            Reset Filters
                        </Button>
                        <Button variant="primary" className="w-full lg:hidden mt-2" onClick={() => setIsMobileFilterOpen(false)}>
                            Apply Filters
                        </Button>
                    </div>
                </aside>

                {/* 80% RIGHT: TABLE LIST PANE */}
                <main className="flex-1 w-full lg:w-[80%] px-2 lg:px-6 py-3 flex flex-col overflow-hidden bg-background">
                    {!canGet ? (
                        <tr>
                            <td colSpan={7} className="py-24">
                                <div className="flex flex-col items-center justify-center text-center text-muted w-full mx-auto">
                                    <div className="w-16 h-16 rounded-full bg-surface-hover border border-border flex items-center justify-center mb-4 shadow-sm">
                                        <Lock size={28} className="opacity-50" />
                                    </div>
                                    <p className="!font-bold text-heading text-lg mb-1">Access Restricted</p>
                                    <p className="text-sm">You do not have permission to view the finance ledger.</p>
                                </div>
                            </td>
                        </tr>
                    ) :
                        isListLoading ? (
                            // <div className="flex flex-1 justify-center items-center">
                            //     <Loader2 className="animate-spin text-primary" size={32} />
                            // </div>

                            <tr>
                                <td colSpan={7} className="py-20">
                                    <div className="flex flex-col items-center justify-center w-full">
                                        <Loader2 className="animate-spin text-primary mb-3" size={32} />
                                        <p className="text-sm text-muted !font-medium">Loading ledger records...</p>
                                    </div>
                                </td>
                            </tr>
                        ) : transactions.length === 0 ? (
                            <div className="flex flex-1 flex-col items-center justify-center text-muted">
                                <Receipt size={48} className="opacity-30 mb-4" />
                                <h2 className="text-lg !font-bold text-foreground">No Ledger Records Found</h2>
                                <p className="text-sm mt-1 text-center">Adjust your filters to see more results.</p>
                            </div>
                        ) : (
                            <TableContainer onScroll={handleScroll} className="h-full custom-scrollbar overscroll-none">
                                <THead className="sticky top-0 z-10 shadow-sm border-b border-border">
                                    <tr>
                                        <Th>S.No</Th>
                                        <Th>Ref No</Th>
                                        <Th>Date</Th>
                                        <Th>Type</Th>
                                        <Th>Mode</Th>
                                        <Th className="text-right">Amount</Th>
                                        <Th className="text-center pr-6">Action</Th>
                                    </tr>
                                </THead>
                                <TBody>
                                    {transactions.map((txn, idx) => (
                                        <Tr key={txn._id} className="hover:bg-primary-soft/20 transition-colors">
                                            <Td className="!font-medium whitespace-nowrap text-muted">{idx + 1}</Td>
                                            <Td className="!font-medium whitespace-nowrap text-muted">{txn.referenceNo || "N/A"}</Td>
                                            <Td className="whitespace-nowrap !font-medium text-foreground">
                                                {new Date(txn.date).toLocaleDateString('en-GB')}
                                            </Td>
                                            <Td>
                                                <span className={`px-2 py-1 text-[9px] rounded uppercase !font-bold tracking-wider inline-flex items-center gap-1.5 border ${txn.transactionType === 'CREDIT' ? 'bg-success/10 text-success border-success/20' : 'bg-danger/10 text-danger border-danger/20'}`}>
                                                    {txn.transactionType === 'CREDIT' ? <ArrowDown size={10} /> : <ArrowUp size={10} />}
                                                    {txn.transactionType}
                                                </span>
                                            </Td>
                                            <Td>
                                                <span className="flex items-center gap-1.5 text-[10px] !font-bold text-muted uppercase tracking-wider">
                                                    {renderPaymentIcon(txn.unifiedSourceDetails?.paymentMode)}
                                                    {txn.unifiedSourceDetails?.paymentMode?.replace(/_/g, ' ') || 'N/A'}
                                                </span>
                                            </Td>
                                            <Td className={`text-right !font-bold whitespace-nowrap ${txn.status !== 'active' ? 'line-through opacity-50' : 'text-foreground'}`}>
                                                ₹ {txn.amount?.toLocaleString('en-IN')}
                                            </Td>
                                            <Td>
                                                <div className="flex items-center justify-end pr-2">
                                                    <Button variant="outline" size="sm" onClick={() => handleViewDetails(txn._id)}>
                                                        View
                                                    </Button>
                                                </div>
                                            </Td>
                                        </Tr>
                                    ))}
                                    {isFetchingNextPage && (
                                        <tr>
                                            <td colSpan={7} className="py-6 text-center">
                                                <Loader2 className="animate-spin text-primary mx-auto mb-2" size={20} />
                                                <p className="text-xs text-muted">Loading older records...</p>
                                            </td>
                                        </tr>
                                    )}
                                </TBody>
                            </TableContainer>
                        )}
                </main>
            </div>

            {/* SIDE MODAL: DETAILS */}
            <SideModal isOpen={isModalOpen} onClose={handleCloseModal} title="Ledger Details">
                <div className="flex flex-col h-full pr-2">
                    {isSingleLoading || !singleTxnData ? (
                        <div className="flex flex-1 justify-center items-center">
                            <Loader2 className="animate-spin text-primary" size={32} />
                        </div>
                    ) : (
                        <div className="flex flex-col gap-3 flex-1 overflow-y-auto custom-scrollbar pb-6 animate-in fade-in duration-200">

                            {/* Top Status & Amount Banner */}
                            <div className={`p-5 rounded-xl border relative overflow-hidden ${singleTxnData.status !== 'active' ? 'bg-surface border-border opacity-70' : singleTxnData.transactionType === 'CREDIT' ? 'bg-success/5 border-success/20' : 'bg-danger/5 border-danger/20'}`}>
                                <div className="flex justify-between items-start mb-2 relative z-10">
                                    <span className={`text-[10px] !font-bold uppercase tracking-wider px-2 py-1 rounded border ${singleTxnData.status !== 'active' ? 'bg-surface text-muted border-border' : singleTxnData.transactionType === 'CREDIT' ? 'bg-success/10 text-success border-success/20' : 'bg-danger/10 text-danger border-danger/20'}`}>
                                        {singleTxnData.status !== 'active' ? singleTxnData.status.toUpperCase() : singleTxnData.transactionType}
                                    </span>
                                </div>
                                <div className="relative z-10">
                                    <p className="text-sm !font-bold text-muted !mb-1">Total Amount</p>
                                    <h2 className={`text-3xl !font-bold tracking-tight ${singleTxnData.status !== 'active' ? 'line-through text-muted' : 'text-foreground'}`}>
                                        ₹ {singleTxnData.amount?.toLocaleString('en-IN', { minimumFractionDigits: 2 }) || '0.00'}
                                    </h2>
                                </div>
                            </div>

                            {/* Core Ledger Grid */}
                            <div className="bg-surface border border-border rounded-xl p-0 overflow-hidden shadow-sm">
                                <div className="grid grid-cols-2 divide-x divide-y sm:divide-y-0 divide-border">
                                    <div className="p-4 border-b sm:border-b-0 border-border">
                                        <p className="text-[10px] !font-bold text-muted uppercase tracking-wider !mb-1 flex items-center gap-1.5"><Calendar size={12} /> Date</p>
                                        <p className="text-sm !font-medium text-foreground">{new Date(singleTxnData.date).toLocaleDateString('en-GB')}</p>
                                    </div>
                                    <div className="p-4 border-b sm:border-b-0 border-border">
                                        <p className="text-[10px] !font-bold text-muted uppercase tracking-wider !mb-1 flex items-center gap-1.5"><Landmark size={12} /> Account</p>
                                        <p className="text-sm !font-medium text-foreground capitalize">{singleTxnData.accountType?.replace(/_/g, ' ')}</p>
                                    </div>
                                    <div className="p-4 col-span-2 border-t border-border">
                                        <p className="text-[10px] !font-bold text-muted uppercase  tracking-wider !mb-1 flex items-center gap-1.5"><Info size={12} /> Reference Number</p>
                                        <p className="text-xs !font-mono text-primary px-2 py-1 rounded w-fit border border-primary/20">
                                            {singleTxnData.referenceNo}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Unified Source Details (Document Ref) */}
                            {singleTxnData.unifiedSourceDetails && (
                                <div className="bg-surface border border-border rounded-xl p-4 flex flex-col gap-3 shadow-sm">
                                    <h4 className="text-xs !font-bold text-foreground uppercase tracking-wider border-b border-border pb-2 mb-2 flex items-center gap-2">
                                        <FileText size={14} className="text-primary" /> Source Details
                                    </h4>

                                    <div className="grid grid-cols-2 gap-4">
                                        {singleTxnData.unifiedSourceDetails.documentType && (
                                            <div>
                                                <p className="text-[10px] !font-bold text-muted uppercase tracking-wider !mb-1">Document Type</p>
                                                <p className="text-sm !font-medium text-foreground capitalize">
                                                    {singleTxnData.unifiedSourceDetails.documentType.replace(/_/g, ' ')}
                                                </p>
                                            </div>
                                        )}
                                        {singleTxnData.unifiedSourceDetails.documentNumber && (
                                            <div>
                                                <p className="text-[10px] !font-bold text-muted uppercase tracking-wider !mb-1">Source Doc No.</p>
                                                <p className="text-sm !font-medium text-foreground">{singleTxnData.unifiedSourceDetails.documentNumber}</p>
                                            </div>
                                        )}
                                        {singleTxnData.unifiedSourceDetails.billNo && (
                                            <div>
                                                <p className="text-[10px] !font-bold text-muted uppercase tracking-wider !mb-1">Bill No</p>
                                                <p className="text-sm !font-medium text-foreground">{singleTxnData.unifiedSourceDetails.billNo}</p>
                                            </div>
                                        )}
                                        {singleTxnData.unifiedSourceDetails.paymentMode && (
                                            <div>
                                                <p className="text-[10px] !font-bold text-muted uppercase tracking-wider !mb-1">Payment Mode</p>
                                                <p className="text-sm !font-medium text-foreground capitalize flex items-center gap-1.5">
                                                    {renderPaymentIcon(singleTxnData.unifiedSourceDetails.paymentMode)}
                                                    {singleTxnData.unifiedSourceDetails.paymentMode.replace(/_/g, ' ')}
                                                </p>
                                            </div>
                                        )}
                                    </div>

                                    {/* Bank Details */}
                                    {singleTxnData.unifiedSourceDetails.bankDetails && (
                                        <div className="pt-3 border-t border-border mt-3">
                                            <h5 className="text-[10px] !font-bold text-muted uppercase tracking-wider mb-2">Bank Details</h5>
                                            <div className="grid grid-cols-2 gap-3 text-sm bg-background p-3 rounded border border-border">
                                                <div>
                                                    <span className="text-[10px] uppercase !font-bold text-muted block">Ref/Cheque No</span>
                                                    <span className="!font-medium text-foreground">{singleTxnData.unifiedSourceDetails.bankDetails.referenceNumber || 'N/A'}</span>
                                                </div>
                                                <div>
                                                    <span className="text-[10px] uppercase !font-bold text-muted block">Bank Name</span>
                                                    <span className="!font-medium text-foreground">{singleTxnData.unifiedSourceDetails.bankDetails.bankName || 'N/A'}</span>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {/* Attachments */}
                                    {singleTxnData.unifiedSourceDetails.attachments?.length > 0 && (
                                        <div className="pt-3 border-t border-border mt-3">
                                            <h5 className="text-[10px] !font-bold text-muted uppercase tracking-wider mb-2 flex items-center gap-1.5">
                                                <Paperclip size={12} /> Attachments ({singleTxnData.unifiedSourceDetails.attachments.length})
                                            </h5>
                                            <div className="flex flex-wrap gap-2">
                                                {singleTxnData.unifiedSourceDetails.attachments.map((file: any, i: number) => (
                                                    <a key={i} href={file.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-xs bg-primary-soft text-primary px-3 py-1.5 rounded border border-primary/20 hover:bg-primary hover:text-white transition-colors shadow-sm">
                                                        {file.type === 'pdf' ? <FileText size={14} /> : <ImageIcon size={14} />}
                                                        <span className="truncate max-w-[150px]">{file.originalName || `Document ${i + 1}`}</span>
                                                    </a>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Audit Trail */}
                            <div className="flex flex-col gap-3">
                                <h4 className="text-xs !font-bold text-foreground uppercase tracking-wider">Audit Trail</h4>
                                <div className="bg-background border border-border rounded-lg p-4 flex flex-col gap-2 text-sm">
                                    <div className="flex justify-between items-start">
                                        <div className="flex flex-col gap-2">
                                            <span className="text-xs text-muted flex items-center gap-1"><User size={12} /> Recorded By</span>
                                            <span className="!font-medium text-foreground">{singleTxnData.createdByUser?.userName || 'System'}</span>
                                        </div>
                                        <span className="text-[10px] text-muted text-right ml-2">{new Date(singleTxnData.createdAt).toLocaleString()}</span>
                                    </div>
                                    {singleTxnData.status !== 'active' && singleTxnData.cancelledByUser && (
                                        <div className="flex justify-between items-start pt-3 border-t border-border">
                                            <div className="flex flex-col">
                                                <span className="text-xs text-danger !font-bold flex items-center gap-1"><AlertTriangle size={12} /> {singleTxnData.status.toUpperCase()} BY</span>
                                                <span className="!font-medium text-foreground">{singleTxnData.cancelledByUser.userName}</span>
                                            </div>
                                            <span className="text-[10px] text-muted text-right ml-2">{new Date(singleTxnData.updatedAt).toLocaleString()}</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                    <div className="shrink-0 pt-4 border-t border-border mt-auto flex justify-end gap-3 bg-surface z-10">
                        <Button variant="outline" onClick={handleCloseModal}>Close Details</Button>
                    </div>
                </div>
            </SideModal>
        </div>
    )
}