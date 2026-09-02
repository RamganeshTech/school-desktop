// src/renderer/src/pages/FeeCollectionReport.tsx
import { useState, useEffect, useCallback, useMemo } from 'react'
import {
    Calendar,
    Clock,
    Printer,
    Banknote,
    Smartphone,
    FileSignature,
    Landmark,
    Receipt,
    Layers,
    Loader2,
    AlertCircle,
    Filter,
    CheckCircle2,
    UserRound,
    ReceiptText
} from 'lucide-react'

import { Button } from '@renderer/shared/ui/Button'
import { toast } from '@renderer/shared/ui/ToastContext'
import { DENOM_ORDER } from '../student_record/CollectFeeModal'


const MODE_BADGE: Record<string, string> = {
    cash: 'bg-success-soft text-success border-success/20',
    upi: 'bg-primary-soft text-primary border-primary/30',
    cheque: 'bg-warning-soft text-warning border-warning/20',
    bank_transfer: 'bg-secondary-soft text-secondary border-secondary/30'
}

function modeLabel(mode: string): string {
    if (mode === 'bank_transfer') return 'Bank transfer'
    if (mode === 'upi') return 'UPI'
    return mode.charAt(0).toUpperCase() + mode.slice(1)
}

const MODE_META = {
    cash: { label: 'Cash', icon: Banknote },
    upi: { label: 'UPI', icon: Smartphone },
    cheque: { label: 'Cheque', icon: FileSignature },
    bank_transfer: { label: 'Bank transfer', icon: Landmark }
} as const


function formatINR(n: number | undefined | null): string {
    return `₹${(n || 0).toLocaleString('en-IN')}`
}

// function formatTime(ts: number): string {
//     return new Date(ts).toLocaleString('en-IN', {
//         day: '2-digit',
//         month: 'short',
//         hour: '2-digit',
//         minute: '2-digit'
//     })
// }

function statusBadgeClass(status: string): string {
    if (status === 'success') return 'bg-success-soft text-success border-success/20'
    if (status === 'cancelled' || status === 'bounced') return 'bg-danger-soft text-danger border-danger/20'
    return 'bg-warning-soft text-warning border-warning/20'
}

export default function FeeCollectionReport() {
    const [schoolId, setSchoolId] = useState<string | null>(null)
    const [schoolData, setSchoolData] = useState<any>(null)

    const todayStr = new Date().toISOString().split('T')[0]
    const [selectedDate, setSelectedDate] = useState<string>(todayStr)
    const [startTime, setStartTime] = useState<string>('08:00')
    const [endTime, setEndTime] = useState<string>('18:00')

    const [reportData, setReportData] = useState<any | null>(null)
    const [isLoading, setIsLoading] = useState<boolean>(false)

    useEffect(() => {
        window.api.school.getCurrent().then((school) => {
            if (school) {
                setSchoolId(school._id)
                setSchoolData(school)
            }
        })
    }, [])

    const handleGenerateReport = useCallback(async () => {
        if (!schoolId) return
        if (!selectedDate || !startTime || !endTime) {
            toast.error('Please select a date, start time, and end time.')
            return
        }

        const startTimestamp = new Date(`${selectedDate}T${startTime}:00`).getTime()
        const endTimestamp = new Date(`${selectedDate}T${endTime}:59`).getTime()

        if (startTimestamp > endTimestamp) {
            toast.error('Start time cannot be after end time.')
            return
        }

        setIsLoading(true)
        try {
            const res = await window.api.feeReport.generate({
                schoolId,
                startAt: startTimestamp,
                endAt: endTimestamp
            })

            if (res.ok) {
                setReportData(res.data)
            } else {
                throw new Error(res.message || 'Failed to generate report')
            }
        } catch (err: any) {
            toast.error(err?.message || 'Error generating fee report')
        } finally {
            setIsLoading(false)
        }
    }, [schoolId, selectedDate, startTime, endTime])

    useEffect(() => {
        if (schoolId) handleGenerateReport()
    }, [schoolId, handleGenerateReport])

    // --- Backend returns success rows and non-success rows separately (so totals
    // never include voided/pending money) — merge them here purely for a single
    // time-ordered table view. ---
    const allRows = useMemo(() => {
        const success = reportData?.rows || []
        const nonSuccess = reportData?.nonSuccessRows || []
        return [...success, ...nonSuccess].sort((a, b) => a.paymentDate - b.paymentDate)
    }, [reportData])


    // console.log("allrows", allRows)


    // console.log("report data", reportData)
    const summary = reportData?.summary || null

    const totalCollected = summary?.totalCollected || 0
    const totalTransactions = summary?.totalTransactions || 0

    const nonSuccessByStatus = summary?.nonSuccessByStatus || {}
    const nonSuccessAmount = Object.values(nonSuccessByStatus).reduce(
        (sum: number, s: any) => sum + (s?.amount || 0),
        0
    )
    const nonSuccessCount = Object.values(nonSuccessByStatus).reduce(
        (sum: number, s: any) => sum + (s?.count || 0),
        0
    )

    return (
        <div className="w-full h-full flex flex-col gap-4 overflow-y-auto custom-scrollbar pb-12">
            <style media="print">
                {`
          @page { size: A4 landscape; margin: 12mm; }
          body * { visibility: hidden; }
          #printable-report, #printable-report * { visibility: visible; }
          #printable-report {
            position: absolute; left: 0; top: 0; width: 100%;
            background: white !important; color: black !important;
          }
          .no-print { display: none !important; }
        `}
            </style>

            {/* --- HEADER & FILTERS --- */}
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 bg-surface p-5  border-b-2  border-border no-print">
                <div>
                    <h1 className="text-xl !font-bold text-heading flex items-center gap-2.5">
                        <ReceiptText className="text-primary" size={24} />
                        Fee Collection Report
                    </h1>
                    <p className="text-xs text-muted mt-1">
                        Time-bound fee collection breakdown, cash tally, and dues ledger.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
                    <div className="flex items-center gap-2 bg-surface-raised px-3 py-1.5 rounded-lg border border-border">
                        <Calendar size={14} className="text-muted shrink-0" />
                        <input
                            type="date"
                            value={selectedDate}
                            onChange={(e) => setSelectedDate(e.target.value)}
                            className="bg-transparent text-xs text-heading !font-medium outline-none"
                        />
                    </div>

                    <div className="flex items-center gap-2 bg-surface-raised px-3 py-1.5 rounded-lg border border-border">
                        <Clock size={14} className="text-muted shrink-0" />
                        <span className="text-[11px] text-muted !font-bold uppercase">From:</span>
                        <input
                            type="time"
                            value={startTime}
                            onChange={(e) => setStartTime(e.target.value)}
                            className="bg-transparent text-xs text-heading !font-medium outline-none"
                        />
                    </div>

                    <div className="flex items-center gap-2 bg-surface-raised px-3 py-1.5 rounded-lg border border-border">
                        <Clock size={14} className="text-muted shrink-0" />
                        <span className="text-[11px] text-muted !font-bold uppercase">To:</span>
                        <input
                            type="time"
                            value={endTime}
                            onChange={(e) => setEndTime(e.target.value)}
                            className="bg-transparent text-xs text-heading !font-medium outline-none"
                        />
                    </div>

                    <Button
                        variant="primary"
                        size="sm"
                        onClick={handleGenerateReport}
                        isLoading={isLoading}
                        leftIcon={<Filter size={14} />}
                    >
                        Generate
                    </Button>

                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => window.print()}
                        disabled={!reportData || allRows.length === 0}
                        leftIcon={<Printer size={14} />}
                    >
                        Print
                    </Button>
                </div>
            </div>

            <div id="printable-report" className="flex flex-col gap-5">
                <div className="hidden print:flex flex-col items-center justify-center border-b border-border pb-4 text-center">
                    <h2 className="text-xl !font-bold uppercase tracking-wider">
                        {schoolData?.name || 'School Fee Collection Report'}
                    </h2>
                    <p className="text-xs text-muted mt-0.5">
                        Collection Date: {selectedDate} | Time Period: {startTime} - {endTime}
                    </p>
                </div>

                {/* --- MAIN TRANSACTION TABLE (all statuses, time-ordered) --- */}
                <div className="bg-surface border border-border rounded-xl shadow-sm overflow-hidden flex flex-col">
                    <div className="p-4 border-b border-border bg-surface flex justify-between items-center">
                        <h3 className="text-xs !font-bold text-heading uppercase tracking-wider flex items-center gap-2">
                            <Layers size={14} className="text-primary" />
                            Detailed Collection Log
                        </h3>
                        <span className="text-xs !font-bold text-muted">{allRows.length} Total Records</span>
                    </div>

                    <div className="overflow-x-auto custom-scrollbar max-h-[500px]">
                        <table className="w-full text-left border-collapse text-xs whitespace-nowrap">
                            <thead className="bg-surface-hover text-muted uppercase text-[10px]  tracking-wider border-b border-border sticky top-0 z-10">
                                <tr>
                                    <th className="!px-4 !py-3.5 !font-bold">S.No</th>
                                    <th className="!px-4 !py-3.5 !font-bold">Time</th>
                                    <th className="!px-4 !py-3.5 !font-bold">Receipt / Bill</th>
                                    <th className="!px-4 !py-3.5 !font-bold">Student Details</th>
                                    <th className="!px-4 !py-3.5 !font-bold">Class - Sec</th>
                                    <th className="!px-4 !py-3.5 !font-bold">Paid Towards</th>
                                    <th className="!px-4 !py-3.5 !font-bold text-right">Amount Paid</th>
                                    <th className="!px-4 !py-3.5 !font-bold text-right text-danger">Remaining Due</th>
                                    <th className="!px-4 !py-3.5 !font-bold text-center">Mode</th>
                                    <th className="!px-4 !py-3.5 !font-bold">Cash Denomination / Reference</th>
                                    <th className="!px-4 !py-3.5 !font-bold">Collected By</th>
                                    <th className="!px-4 !py-3.5 !font-bold text-center">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border-soft">
                                {isLoading ? (
                                    <tr>
                                        <td colSpan={10} className="py-20 text-center text-muted">
                                            <Loader2 className="animate-spin text-primary inline mb-2" size={28} />
                                            <p className="text-xs !font-medium">Generating time-range report...</p>
                                        </td>
                                    </tr>
                                ) : allRows.length === 0 ? (
                                    <tr>
                                        <td colSpan={10} className="py-16 text-center text-muted">
                                            <Receipt size={36} className="opacity-20 inline mb-2" />
                                            <p className="!font-semibold text-heading text-sm">No transactions found</p>
                                            <p className="text-xs mt-0.5">
                                                No fee collections recorded between {startTime} and {endTime} on {selectedDate}.
                                            </p>
                                        </td>
                                    </tr>
                                ) : (
                                    allRows.map((row: any, idx: number) => (
                                        <tr key={row.transactionId} className="hover:bg-surface-raised transition-colors">
                                            <td className="px-4 py-3 !font-semibold text-body">{idx + 1}</td>
                                            {/* <td className="px-4 py-3 !font-semibold text-body">{formatTime(row.paymentDate)}</td> */}

                                            <td className="px-4 py-3">
                                                <p className="!font-semibold text-body">
                                                    {new Date(row.paymentDate).toLocaleDateString('en-IN', {
                                                        day: '2-digit',
                                                        month: 'short',
                                                        year: 'numeric'
                                                    })}
                                                </p>
                                                <p className="text-[10px] text-muted">
                                                    {new Date(row.paymentDate).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                                                </p>
                                            </td>

                                            <td className="px-4 py-3">
                                                <p className="!font-bold text-primary">{row.receiptNo}</p>
                                                <p className="text-[10px] text-muted">Bill: {row.billNo || 'N/A'}</p>
                                            </td>

                                            <td className="px-4 py-3 !font-bold text-heading capitalize">{row.studentName}</td>

                                            <td className="px-4 py-3 text-body !font-medium">
                                                {row.className || 'N/A'} {row.sectionName && `- ${row.sectionName}`}
                                            </td>


                                            <td className="px-4 py-3">
                                                <div className="text-[11px] leading-4">
                                                    {(row.allocation || []).map((a: any, idx: number) => (
                                                        <p key={idx} className="!font-bold text-heading capitalize">
                                                            {a.feeHead}
                                                        </p>
                                                    ))}
                                                </div>
                                            </td>

                                            <td className="px-4 py-3 text-right !font-bold text-heading text-sm">
                                                {formatINR(row.amountPaid)}
                                            </td>

                                            <td className="px-4 py-3 text-right !font-bold text-danger">
                                                {formatINR(row.outstandingDue)}
                                            </td>

                                            <td className="px-4 py-3 text-center">
                                                <span
                                                    className={`!font-bold text-[10px] px-2 py-0.5 rounded border ${MODE_BADGE[row.paymentMode] || 'bg-surface-raised text-body border-border'
                                                        }`}
                                                >
                                                    {modeLabel(row.paymentMode)}
                                                </span>
                                            </td>

                                            <td className="px-4 py-3">
                                                {row.paymentMode === 'cash' && row.cashDenominations ? (
                                                    <div className="flex flex-wrap gap-1">
                                                        {row.cashDenominations.map((d: any, idx: number) => {
                                                            if (!d.count) return null
                                                            return (
                                                                <span
                                                                    key={idx}
                                                                    className="text-[10px] bg-background border border-border px-1.5 py-0.5 rounded text-muted !font-medium"
                                                                >
                                                                    {d.label}×{d.count}
                                                                </span>
                                                            )
                                                        })}
                                                    </div>
                                                ) : row.referenceNumber || row.bankName ? (
                                                    <div className="text-[10px] text-muted">
                                                        {row.referenceNumber && (
                                                            <p className="!font-semibold text-heading">Ref: {row.referenceNumber}</p>
                                                        )}
                                                        {row.bankName && <p>{row.bankName}</p>}
                                                    </div>
                                                ) : (
                                                    <span className="text-muted text-[10px]">-</span>
                                                )}
                                            </td>

                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-1.5">
                                                    <UserRound size={12} className="text-muted shrink-0" />
                                                    <div>
                                                        <p className="!font-semibold text-body text-[11px]">
                                                            {row.collectedBy?.userName || 'Unknown'}
                                                        </p>
                                                        {row.collectedBy?.role && (
                                                            <p className="text-[10px] text-muted capitalize">{row.collectedBy.role}</p>
                                                        )}
                                                    </div>
                                                </div>
                                            </td>

                                            <td className="px-4 py-3 text-center">
                                                <span
                                                    className={`px-2 py-0.5 rounded text-[10px] !font-bold uppercase tracking-wider border ${statusBadgeClass(row.status)}`}
                                                >
                                                    {row.status}
                                                </span>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* --- SUMMARY METRICS CARDS (below the table) --- */}
                {summary && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                        <div className="bg-success-soft p-4 rounded-xl border border-success/20 shadow-sm flex flex-col justify-between">
                            <span className="text-[10px] !font-bold text-success uppercase tracking-wider flex items-center gap-1.5">
                                <CheckCircle2 size={12} /> Successful Receipts
                            </span>
                            <p className="text-lg !font-bold text-success mt-1">{formatINR(totalCollected)}</p>
                            <span className="text-[10px] text-success mt-0.5 !font-medium">
                                {totalTransactions} Transactions
                            </span>
                        </div>

                        <div className="bg-danger-soft p-4 rounded-xl border border-danger/20 shadow-sm flex flex-col justify-between">
                            <span className="text-[10px] !font-bold text-danger uppercase tracking-wider flex items-center gap-1.5">
                                <AlertCircle size={12} /> Cancelled / Bounced / Pending
                            </span>
                            <p className="text-lg !font-bold text-danger mt-1">{formatINR(nonSuccessAmount)}</p>
                            <span className="text-[10px] text-danger mt-0.5 !font-medium">
                                {nonSuccessCount} Transactions · excluded from total
                            </span>
                        </div>

                        {(Object.keys(MODE_META) as (keyof typeof MODE_META)[]).map((mode) => {
                            const Icon = MODE_META[mode].icon
                            const modeSummary = summary.byMode?.[mode]
                            return (
                                <div
                                    key={mode}
                                    className="bg-surface p-4 rounded-xl border border-border shadow-sm flex flex-col justify-between"
                                >
                                    <span className="text-[10px] !font-bold text-muted uppercase tracking-wider flex items-center gap-1">
                                        <Icon size={12} /> Total {MODE_META[mode].label}
                                    </span>
                                    <p className="text-lg !font-bold text-heading mt-1">{formatINR(modeSummary?.amount)}</p>
                                    <span className="text-[10px] text-muted mt-0.5 !font-medium">
                                        {modeSummary?.count || 0} Transactions
                                    </span>
                                </div>
                            )
                        })}
                    </div>
                )}

                {/* --- CASH DENOMINATION AGGREGATE PANEL (below summary cards) --- */}
                {/* {summary?.denominationTotals && Object.keys(summary?.denominationTotals)?.length > 0 && (
                    <div className="bg-surface border border-border rounded-xl p-4 shadow-sm w-fit !ml-auto">
                        <div className="flex items-center justify-end gap-2 border-b border-border-soft pb-2.5 mb-3">
                            <Banknote size={16} className="text-success" />
                            <h3 className="text-xs !font-bold text-heading uppercase tracking-wider">
                                Cash Denomination Breakdown
                            </h3>
                            <span className="text-[10px] text-muted ml-auto">Successful cash receipts only</span>
                        </div>
                        <div className="flex flex-wrap justify-end gap-3">
                            {DENOM_ORDER.map((label) => {
                                const item = summary.denominationTotals[label]
                                if (!item || item.count === 0) return null
                                return (
                                    <div
                                        key={label}
                                        className="flex items-center gap-2 bg-surface-raised border border-border px-3 py-1.5 rounded-lg"
                                    >
                                        <span className="!font-bold text-success text-xs">₹{label}</span>
                                        <span className="text-[11px] text-muted">× {item.count}</span>
                                        <span className="text-xs !font-bold text-heading pl-1.5 border-l border-border">
                                            = {formatINR(item.value)}
                                        </span>
                                    </div>
                                )
                            })}
                        </div>
                    </div>
                )} */}


                {/* {summary?.denominationTotals && Object.keys(summary?.denominationTotals)?.length > 0 && (
                    <div className="bg-surface border border-border rounded-xl p-4 shadow-sm w-fit !ml-auto">
                        <div className="flex items-center justify-end gap-2 border-b border-border-soft pb-2.5 mb-3">
                            <Banknote size={16} className="text-success" />
                            <h3 className="text-xs !font-bold text-heading uppercase tracking-wider !mr-auto">
                                Cash Denomination
                            </h3>
                        </div>

                        <div className="flex flex-col gap-1.5 min-w-[220px]">
                            {DENOM_ORDER.map((label) => {
                                const item = summary.denominationTotals[label]
                                if (!item || item.count === 0) return null
                                return (
                                    <div key={label} className="grid grid-cols-[56px_1fr_100px] items-center gap-2">
                                        <span className="!font-bold text-success text-xs text-left">₹{label}</span>
                                        <span className="text-[11px] text-muted text-right">× {item.count}</span>
                                        <span className="text-xs !font-bold text-heading text-right">
                                            {formatINR(item.value)}
                                        </span>
                                    </div>
                                )
                            })}

                            <div className="grid grid-cols-[56px_1fr_100px] items-center gap-2 border-t border-border-soft mt-1.5 pt-2">
                                <span className="text-xs !font-bold text-heading uppercase text-left">Total</span>
                                <span></span>
                                <span className="text-sm !font-bold text-success text-right">
                                    {formatINR(
                                        DENOM_ORDER.reduce((sum, label) => sum + (summary.denominationTotals[label]?.value || 0), 0)
                                    )}
                                </span>
                            </div>
                        </div>
                    </div>
                )} */}


                <div className="flex flex-wrap justify-end gap-4">
                    {/* --- CASH DENOMINATION BOX --- */}
                    {summary?.denominationTotals && Object.keys(summary?.denominationTotals)?.length > 0 && (
                        <div className="bg-surface border border-border rounded-xl p-4 shadow-sm w-fit">
                            <div className="flex items-center gap-2 border-b border-border-soft pb-2.5 mb-3">
                                <Banknote size={16} className="text-success" />
                                <h3 className="text-xs !font-bold text-heading uppercase tracking-wider !mr-auto">
                                    Cash Denomination
                                </h3>
                            </div>

                            <div className="flex flex-col gap-1.5 min-w-[220px]">
                                {DENOM_ORDER.map((label) => {
                                    const item = summary.denominationTotals[label]
                                    if (!item || item.count === 0) return null
                                    return (
                                        <div key={label} className="grid grid-cols-[56px_1fr_100px] items-center gap-2">
                                            <span className="!font-bold text-success text-xs text-left">₹{label}</span>
                                            <span className="text-[11px] text-muted text-right">× {item.count}</span>
                                            <span className="text-xs !font-bold text-heading text-right">
                                                {formatINR(item.value)}
                                            </span>
                                        </div>
                                    )
                                })}


                                <div className="grid grid-cols-[56px_1fr_100px] items-center gap-2 border-t border-border-soft mt-1.5 pt-2">
                                    <span className="text-xs !font-bold text-heading uppercase text-left">Total</span>
                                    <span></span>
                                    <span className="text-sm !font-bold text-success text-right">
                                        {formatINR(
                                            DENOM_ORDER.reduce((sum, label) => sum + (summary.denominationTotals[label]?.value || 0), 0)
                                        )}
                                    </span>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* --- OTHER PAYMENT MODES BOX (UPI / Cheque / Bank Transfer) --- */}
                    {summary?.byMode && (
                        <div className="bg-surface border border-border rounded-xl p-4 shadow-sm w-fit">
                            <div className="flex items-center gap-2 border-b border-border-soft pb-2.5 mb-3">
                                <Landmark size={16} className="text-primary" />
                                <h3 className="text-xs !font-bold text-heading uppercase tracking-wider !mr-auto">
                                    Other Payment Modes
                                </h3>
                            </div>

                            <div className="flex flex-col gap-1.5 min-w-[220px]">
                                {(['upi', 'cheque', 'bank_transfer'] as const).map((mode) => {
                                    const item = summary.byMode?.[mode]
                                    if (!item || item.count === 0) return null
                                    return (
                                        <div key={mode} className="grid grid-cols-[100px_1fr_100px] items-center gap-2">
                                            <span className="!font-bold text-primary text-xs text-left">
                                                {MODE_META[mode].label}
                                            </span>
                                            <span className="text-[11px] text-muted text-right">× {item.count}</span>
                                            <span className="text-xs !font-bold text-heading text-right">
                                                {formatINR(item.amount)}
                                            </span>
                                        </div>
                                    )
                                })}

                                <div className="grid grid-cols-[100px_1fr_100px] items-center gap-2 border-t border-border-soft mt-1.5 pt-2">
                                    <span className="text-xs !font-bold text-heading uppercase text-left">Total</span>
                                    <span></span>
                                    <span className="text-sm !font-bold text-primary text-right">
                                        {formatINR(
                                            (['upi', 'cheque', 'bank_transfer'] as const).reduce(
                                                (sum, mode) => sum + (summary.byMode?.[mode]?.amount || 0),
                                                0
                                            )
                                        )}
                                    </span>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}