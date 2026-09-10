import { useEffect, useRef, useState, useCallback } from 'react';
import { ArrowLeft, Loader2, ReceiptText, CheckCircle, Clock } from 'lucide-react';

// UI Components
import { Card, CardHeader, CardContent } from '../../../shared/ui/Card';
import { Button } from '../../../shared/ui/Button';
import { toast } from '../../../shared/ui/ToastContext';

interface BillRecordsMainProps {
    billBook: any;
    schoolId: string; // 🌟 Passed from parent component
    onBack: () => void;
}

export default function BillRecordsMain({ billBook, schoolId, onBack }: BillRecordsMainProps) {

    // --- Custom Infinite Scroll State ---
    const [records, setRecords] = useState<any[]>([]);
    const [page, setPage] = useState(1);
    const [totalRecords, setTotalRecords] = useState(0);

    const [isLoading, setIsLoading] = useState(true);
    const [isError, setIsError] = useState(false);
    const [isFetchingNextPage, setIsFetchingNextPage] = useState(false);
    const [hasNextPage, setHasNextPage] = useState(false);

    // --- Data Fetching Logic ---
    const billBookId = billBook?._id;

    const fetchRecords = useCallback(async (pageNum: number) => {
        if (!schoolId || !billBookId) return;

        if (pageNum === 1) setIsLoading(true);
        else setIsFetchingNextPage(true);
        setIsError(false);

        try {
            const res = await window.api.billRecord.getBillRecords({
                schoolId,
                billBookId,
                page: pageNum,
                limit: 15
            });

            if (pageNum === 1) {
                setRecords(res.records || []);
            } else {
                setRecords(prev => [...prev, ...(res.records || [])]);
            }

            setTotalRecords(res.pagination?.totalRecords || 0);
            setHasNextPage(res.pagination?.hasNextPage || false);
            setPage(pageNum);
        } catch (error: any) {
            console.error(error);
            setIsError(true);
            toast.error("Failed to load bill records");
        } finally {
            setIsLoading(false);
            setIsFetchingNextPage(false);
        }
    }, [schoolId, billBookId]);

    // Initial Load
    useEffect(() => {
        fetchRecords(1);
    }, [fetchRecords]);

    // --- Native Intersection Observer Setup ---
    const loadMoreRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        const observer = new IntersectionObserver(
            (entries) => {
                // If the target element is visible and we can fetch more, trigger the fetch
                if (entries[0].isIntersecting && hasNextPage && !isFetchingNextPage) {
                    fetchRecords(page + 1);
                }
            },
            { threshold: 0.5 } // Triggers when 50% of the element is visible
        );

        const currentRef = loadMoreRef.current;
        if (currentRef) {
            observer.observe(currentRef);
        }

        return () => {
            if (currentRef) {
                observer.unobserve(currentRef);
            }
        };
    }, [hasNextPage, isFetchingNextPage, fetchRecords, page]);

    return (
        <Card className="h-full flex flex-col animate-in slide-in-from-right-4 duration-300">
            <CardHeader
                title={`Bill Book: ${billBook?.bookName}`}
                subtitle={`Total Bills: ${totalRecords}`}
                action={
                    <Button variant="outline" size="sm" leftIcon={<ArrowLeft size={14} />} onClick={onBack}>
                        Back to Bill Books
                    </Button>
                }
            />
            <CardContent className="flex-1 flex flex-col p-0 overflow-hidden">

                {isLoading ? (
                    <div className="flex-1 flex items-center justify-center text-muted">
                        <Loader2 className="animate-spin" size={32} />
                    </div>
                ) : isError ? (
                    <div className="flex-1 flex items-center justify-center text-danger !font-medium">
                        Failed to load ledger records.
                    </div>
                ) : records.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-muted py-12">
                        <ReceiptText size={48} className="!mb-3 opacity-20" />
                        <p className="text-sm !font-medium">No bills generated from this book yet.</p>
                    </div>
                ) : (
                    <div className="flex-1 overflow-auto custom-scrollbar relative flex flex-col">
                        {/* Responsive Table Wrapper */}
                        <div className="w-full overflow-x-auto">
                            <table className="w-full text-left border-collapse text-sm min-w-[1000px]">
                                <thead className="bg-surface sticky top-0 z-10 shadow-sm">
                                    <tr>
                                        <th className="px-5 py-3.5 !font-bold text-heading uppercase tracking-wider text-[11px] border-b border-border w-12">S.No</th>
                                        <th className="px-5 py-3.5 !font-bold text-heading uppercase tracking-wider text-[11px] border-b border-border">Date & Time</th>
                                        <th className="px-5 py-3.5 !font-bold text-heading uppercase tracking-wider text-[11px] border-b border-border">Bill No.</th>
                                        <th className="px-5 py-3.5 !font-bold text-heading uppercase tracking-wider text-[11px] border-b border-border">Receipt No.</th>
                                        <th className="px-5 py-3.5 !font-bold text-heading uppercase tracking-wider text-[11px] border-b border-border">Student Details</th>
                                        <th className="px-5 py-3.5 !font-bold text-heading uppercase tracking-wider text-[11px] border-b border-border text-right">Amount Paid</th>
                                        <th className="px-5 py-3.5 !font-bold text-heading uppercase tracking-wider text-[11px] border-b border-border text-center">Payment Mode</th>
                                        <th className="px-5 py-3.5 !font-bold text-heading uppercase tracking-wider text-[11px] border-b border-border text-center">Status</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border-soft">
                                    {records?.map((record, index) => {
                                        // 🌟 Safety mappings for offline SQLite differences
                                        const studentData = record.student || record.studentId;
                                        const receiptData = typeof record.feeReceiptId === 'object' ? record.feeReceiptId : record.feeReceipt;
                                        const displayReceiptNo = receiptData?.receiptNo || (typeof record.feeReceiptId === 'string' ? record.feeReceiptId : null);

                                        console.log("receipte data", receiptData)
                                        return (
                                            <tr key={`${record?._id}-${index}`} className="hover:bg-surface-hover transition-colors">
                                                <td className="px-5 py-3.5 !font-bold text-muted whitespace-nowrap">
                                                    {index + 1}
                                                </td>
                                                <td className="px-5 py-3.5 text-muted text-xs !font-medium whitespace-nowrap">
                                                    <div className="!font-bold text-heading">
                                                        {new Date(record?.createdAt).toLocaleDateString('en-IN', {
                                                            day: '2-digit', month: 'short', year: 'numeric'
                                                        })}
                                                    </div>
                                                    <div className="text-[11px] text-muted !mt-0.5">
                                                        {new Date(record?.createdAt).toLocaleTimeString('en-IN', {
                                                            hour: '2-digit', minute: '2-digit'
                                                        })}
                                                    </div>
                                                </td>
                                                <td className="px-5 py-3.5 !font-bold text-heading whitespace-nowrap">
                                                    {record?.billNumber}
                                                </td>
                                                <td className="px-5 py-3.5 !font-bold text-primary whitespace-nowrap">
                                                    {displayReceiptNo || <span className="text-muted !font-normal italic">N/A</span>}
                                                </td>
                                                <td className="px-5 py-3.5">
                                                    {studentData ? (
                                                        <div className="flex flex-col gap-0.5">
                                                            <p className="!font-bold text-heading capitalize whitespace-nowrap">{studentData?.studentName}</p>
                                                            <p className="text-[11px] text-muted !font-medium whitespace-nowrap">
                                                                {/* {studentData?.currentClassId || studentData?.className} {studentData?.currentSectionId && `- ${studentData?.currentSectionId}`} */}
                                                                {studentData?.className || 'Unassigned'} {studentData?.sectionName && `- ${studentData?.sectionName}`}
                                                            </p>
                                                        </div>
                                                    ) : (
                                                        <span className="text-muted italic text-xs !font-medium">Unknown Student</span>
                                                    )}
                                                </td>
                                                <td className="px-5 py-3.5 text-right whitespace-nowrap">
                                                    {receiptData?.amountPaid ? (
                                                        <span className="!font-bold text-success text-sm">₹{receiptData?.amountPaid?.toLocaleString('en-IN')}</span>
                                                    ) : (
                                                        <span className="text-muted text-xs !font-medium">N/A</span>
                                                    )}
                                                </td>
                                                <td className="px-5 py-3.5 text-center whitespace-nowrap">
                                                    {receiptData?.paymentMode ? (
                                                        <span className="text-[11px] text-muted !font-bold uppercase tracking-wider">
                                                            {receiptData?.paymentMode?.replace('_', ' ')}
                                                        </span>
                                                    ) : (
                                                        <span className="text-muted text-xs !font-medium">-</span>
                                                    )}
                                                </td>
                                                <td className="px-5 py-3.5 text-center whitespace-nowrap">
                                                    {receiptData?.status === 'success' ? (
                                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] !font-bold uppercase tracking-wider bg-success-soft text-success border border-success/20 shadow-sm">
                                                            <CheckCircle size={12} /> Paid
                                                        </span>
                                                    ) : receiptData?.status === 'pending' ? (
                                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] !font-bold uppercase tracking-wider bg-warning-soft text-warning border border-warning/20 shadow-sm">
                                                            <Clock size={12} /> Pending
                                                        </span>
                                                    ) : receiptData?.status === 'cancelled' || receiptData?.status === 'bounced' ? (
                                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] !font-bold uppercase tracking-wider bg-danger-soft text-danger border border-danger/20 shadow-sm">
                                                            {receiptData.status}
                                                        </span>
                                                    ) : receiptData?.status ? (
                                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] !font-bold uppercase tracking-wider bg-surface-raised text-muted border border-border shadow-sm">
                                                            {receiptData.status}
                                                        </span>
                                                    ) : (
                                                        <span className="text-muted text-xs !font-medium">N/A</span>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>

                        {/* --- NATIVE INFINITE SCROLL TRIGGER TARGET --- */}
                        <div ref={loadMoreRef} className="py-6 flex justify-center items-center shrink-0">
                            {isFetchingNextPage ? (
                                <div className="flex items-center gap-2 text-primary !font-medium text-sm">
                                    <Loader2 className="animate-spin" size={16} /> Loading more...
                                </div>
                            ) : hasNextPage ? (
                                <span className="text-xs text-muted !font-medium">Scroll down for more</span>
                            ) : (
                                <span className="text-[10px] text-muted !font-bold uppercase tracking-widest border-t border-border pt-4 w-1/2 text-center">
                                    End of Ledger
                                </span>
                            )}
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}