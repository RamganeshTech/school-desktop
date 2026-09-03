import React, { useEffect, useRef, useState } from 'react'
import { AlertCircle, FileText, ImageIcon, Paperclip, Wallet, X } from 'lucide-react'

// UI Components
import { SideModal } from '@renderer/shared/ui/SideModal'
import { Input } from '@renderer/shared/ui/Input'
import { Button } from '@renderer/shared/ui/Button'
import { Toggle } from '@renderer/shared/ui/Toggle'
import { toast } from '@renderer/shared/ui/ToastContext'
// import { Label } from '@renderer/shared/ui/Label'
import { authStore } from '@renderer/state/authStore'
import { PaymentModeType } from '@renderer/types/studentrecord.types'
import { SearchSelect } from '@renderer/shared/ui/SearchSelect'

interface FeeHeadItem {
    feeHead: string;
    associatedTerm: string | null;
    isTerm: boolean;
}

interface CollectFeeModalProps {
    isOpen: boolean
    onClose: () => void
    selectedAcademicYear: string
    schoolId: string
    // studentId: string
    record: any
    refetch: () => void
    feeConfig: { feeHeads: FeeHeadItem[] } | null
}

interface FeeFormState {
        amount: string
        paymentMode: PaymentModeType
        referenceNumber: string
        bankName: string
        chequeDate: string
        remarks: string
        manualDueAllocation: boolean
        paidHeads: Record<string, number>
    }

export const BUS_FEE_HEADS = ["bus first term", "bus second term", "bus third term"]

const PAYMENT_MODE_OPTIONS = [
  { label: 'Cash', value: 'cash' },
  { label: 'Bank Transfer', value: 'bank_transfer' },
  { label: 'Cheque', value: 'cheque' },
  { label: 'UPI', value: 'upi' }
]
export const DENOM_ORDER = ['500', '200', '100', '50', '20', '10']

export default function CollectFeeModal({
    isOpen,
    onClose,
    selectedAcademicYear,
    schoolId,
    // studentId,
    record,
    refetch,
    feeConfig
}: CollectFeeModalProps) {




    const user = authStore.getUser()
    const [isSubmitting, setIsSubmitting] = useState(false)

    // --- Safe ID Extraction ---
    const actualStudentId = typeof record?.studentId === 'object' ? record?.studentId?._id : record?.studentId
    const actualClassId = typeof record?.classId === 'object' ? record?.classId?._id : record?.classId
    const actualSectionId = typeof record?.sectionId === 'object' ? record?.sectionId?._id : record?.sectionId

    const fDues = record?.dues || {}

    // --- State Management ---
    const [feeData, setFeeData] = useState<FeeFormState>({
        amount: '',
        paymentMode: 'cash',
        referenceNumber: '',
        bankName: '',
        chequeDate: '',
        remarks: '',
        manualDueAllocation: false,
        paidHeads: {} as Record<string, number>
    })

    const [denominations, setDenominations] = useState({
        notes500: 0, notes200: 0, notes100: 0, notes50: 0, notes20: 0, notes10: 0
    })
    const [proofFiles, setProofFiles] = useState<File[]>([])

    // --- Transport States ---
    const [isBusApplicable, setIsBusApplicable] = useState(false);
    const [busPoint, setBusPoint] = useState<string>('');
    const [busRouteOptions, setBusRouteOptions] = useState<any[]>([]);


    const fileInputRef = useRef<HTMLInputElement>(null)


    
    useEffect(() => {
        if (isOpen && schoolId) {
            (window as any).api.busRoute.getDropdown(schoolId).then((res: any) => {
                if (res.ok) {
                    setBusRouteOptions(res.data.map((route: any) => ({
                        value: route._id,
                        label: route.routeName,
                        feeAmount: route.feeAmount
                    })));
                }
            });
        }
    }, [isOpen, schoolId]);

    useEffect(() => {
        if (isOpen && record) {
            setIsBusApplicable(record.isBusApplicable || false);
            setBusPoint(record.busPoint?._id || record.busPoint || '');
        }
    }, [isOpen, record]);

   

    // --- Validations & Calculations ---
    const calculatedManualTotal = Object.values(feeData.paidHeads).reduce((a, b) => a + (Number(b) || 0), 0)
    const isManualValid = feeData.manualDueAllocation ? calculatedManualTotal === Number(feeData.amount) : true

    const calculatedCashTotal =
        (denominations.notes500 * 500) +
        (denominations.notes200 * 200) +
        (denominations.notes100 * 100) +
        (denominations.notes50 * 50) +
        (denominations.notes20 * 20) +
        (denominations.notes10 * 10)

    const isCashValid = feeData.paymentMode === 'cash' ? calculatedCashTotal === Number(feeData.amount) : true

    const canSubmit = Number(feeData.amount) > 0 && isManualValid && isCashValid && actualClassId

    // --- Dynamic Heads Calculation ---
    const effectiveHeadsToRender = [...(feeConfig?.feeHeads?.map(h => h.feeHead) || [])]
    if (isBusApplicable) {
        effectiveHeadsToRender.push(...BUS_FEE_HEADS);
    }

    const totalDues = effectiveHeadsToRender.reduce((sum, headName) => sum + Number(fDues?.[headName] ?? 0), 0) ?? 0

    // Fee amount lookup for manual allocation fallback
    const selectedRouteFeeAmount = Number(busRouteOptions.find((opt) => opt.value === busPoint)?.feeAmount || 0);

    // --- Submit Handler ---
    const handleFeeSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        if (!schoolId || !actualStudentId || !actualClassId) {
            toast.error("Missing required IDs (School, Student, or Class).")
            return
        }

        if (!selectedAcademicYear) {
            toast.error("Select the Academic Year")
            return
        }

        setIsSubmitting(true)

        try {
            // 1. Format Cash Denominations
            let cashArray: any[] = []
            if (feeData.paymentMode === 'cash') {
                cashArray = [
                    { label: "500", count: denominations.notes500 || 0 },
                    { label: "200", count: denominations.notes200 || 0 },
                    { label: "100", count: denominations.notes100 || 0 },
                    { label: "50", count: denominations.notes50 || 0 },
                    { label: "20", count: denominations.notes20 || 0 },
                    { label: "10", count: denominations.notes10 || 0 },
                ]
            }

            // 2. Process Files for IPC
            let processedFiles: any[] = []
            if (proofFiles.length > 0) {
                processedFiles = await Promise.all(proofFiles.map(async (file) => {
                    const fileBuffer = await file.arrayBuffer()
                    return {
                        path: (file as any).path || '',
                        fileBuffer: new Uint8Array(fileBuffer),
                        originalName: file.name,
                        mimeType: file.type,
                        size: file.size
                    }
                }))
            }

            // 2. Build JSON Payload for IPC
            const payload = {
                schoolId,
                studentId: actualStudentId,
                studentName: record?.studentName || null, // Backend accepts string | null
                classId: actualClassId,
                sectionId: actualSectionId || null,
                amount: Number(feeData.amount),
                paymentMode: feeData.paymentMode,
                remarks: feeData.remarks || undefined,
                newOld: record?.newOld || 'new',
                academicYear: selectedAcademicYear,
                
                // isBusApplicable: false, 
                // busPoint: null,

                // Add these below academicYear
                isBusApplicable: isBusApplicable, 
                busPoint: isBusApplicable && busPoint ? busPoint : null,

                manualDueAllocation: feeData.manualDueAllocation,
                paidHeads: feeData.manualDueAllocation ? feeData.paidHeads : undefined, // Backend expects undefined if not manual

                // Only send cash denominations if payment mode is cash
                cashDenominations: feeData.paymentMode === 'cash' ? cashArray : undefined,
                
                // Only send reference info if it's NOT cash
                referenceNumber: feeData.paymentMode !== 'cash' ? feeData.referenceNumber : undefined,
                bankName: feeData.paymentMode !== 'cash' ? feeData.bankName : undefined,
                chequeDate: feeData.paymentMode === 'cheque' ? feeData.chequeDate : undefined,
                
                collectedBy: user?._id || 'admin', // Fallback to 'admin' to prevent undefined errors
                // files: undefined // Backend processes files, passing undefined safely skips it
                files: processedFiles.length > 0 ? processedFiles : undefined // Attach processed files
            }

            // 3. Trigger Backend
            await window.api.studentRecord.collectFee(payload)

            // 4. Reset & Close
            setFeeData({
                amount: '', paymentMode: 'cash', referenceNumber: '', bankName: '', chequeDate: '', remarks: '', manualDueAllocation: false, paidHeads: {}
            })
            setDenominations({ notes500: 0, notes200: 0, notes100: 0, notes50: 0, notes20: 0, notes10: 0 })
            
            toast.success("Fee collected successfully!")
            refetch()
            onClose()
        } catch (err: any) {
            console.log("err", err)
            toast.error(err?.message || "Fee collection failed. Please try again.")
        } finally {
            setIsSubmitting(false)
        }
    }


     const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            const newFiles = Array.from(e.target.files)
            setProofFiles(prev => [...prev, ...newFiles])
        }
        if (fileInputRef.current) fileInputRef.current.value = ''
    }

    const removeFile = (index: number) => {
        setProofFiles(prev => prev.filter((_, i) => i !== index))
    }

    return (
        <SideModal isOpen={isOpen} onClose={onClose} title="Collect Fee">
            <form onSubmit={handleFeeSubmit} className="flex flex-col h-full gap-6 pr-2">
                <div className="flex-1 overflow-y-auto custom-scrollbar flex flex-col gap-5 pr-2">

                    {/* Summary Box */}
                    <div className="flex items-center gap-3 bg-primary-soft/50 border border-primary/20 rounded-xl p-4 shadow-sm">
                        <Wallet className="text-primary" size={24} />
                        <div className="flex flex-col">
                            <p className="text-xs text-primary font-bold uppercase tracking-wider">Total Dues Available</p>
                            <p className="text-xl font-bold text-heading">
                                ₹{totalDues}
                            </p>
                        </div>
                    </div>

                    {/* Amount Input */}
                    <Input
                        id="amount" type="number" label="Amount Received (₹)"
                        value={feeData.amount} onChange={(e) => setFeeData({ ...feeData, amount: e.target.value })}
                        required min="1" placeholder="e.g., 5000"
                    />

                    {/* --- MANUAL ALLOCATION TOGGLE & UI --- */}
                    <div className="bg-surface border border-border rounded-xl p-4 flex flex-col gap-4 shadow-sm">
                        <Toggle
                            checked={feeData.manualDueAllocation}
                            onChange={(checked) => setFeeData({ ...feeData, manualDueAllocation: checked })}
                            label="Manual Fee Allocation"
                            // description="Turn off for Auto-FIFO (pays oldest dues first)."
                        />

                        {feeData.manualDueAllocation && (
                            <div className="pt-4 border-t border-border-soft flex flex-col gap-3">
                                <div className="flex justify-between items-center mb-1">
                                    <h4 className="text-xs font-bold text-muted uppercase tracking-wider">Allocate to Heads</h4>
                                    <span className={`text-xs font-bold px-2.5 py-1 rounded-md shadow-sm border ${isManualValid && feeData.amount ? 'bg-success-soft text-success border-success/20' : 'bg-danger-soft text-danger border-danger/20'}`}>
                                        Allocated: ₹{calculatedManualTotal} / ₹{feeData.amount || 0}
                                    </span>
                                </div>

                                {effectiveHeadsToRender.map((headName, index) => {

                                    const isBusHead = BUS_FEE_HEADS.includes(headName);
                                    // Uses local feeStructure (offline table mapping)
                                    const hasExistingStructure = Number(record?.feeStructure?.[headName] ?? 0) > 0;

                                    // const due = Number(fDues?.[headName] ?? 0)

                                    const due = (isBusHead && !hasExistingStructure)
                                        ? selectedRouteFeeAmount
                                        : Number(fDues?.[headName] ?? 0);

                                    return (
                                        <Input
                                            key={`${headName}-${index}`}
                                            id={`m_${headName.replace(/\s+/g, '_')}`}
                                            type="number"
                                            label={`${headName} (Max ₹${due})`}
                                            value={feeData.paidHeads[headName] || ''}
                                            onChange={(e) => setFeeData({
                                                ...feeData,
                                                paidHeads: {
                                                    ...feeData.paidHeads,
                                                    [headName]: Math.max(0, Number(e.target.value))
                                                }
                                            })}
                                            max={due}
                                        />
                                    )
                                })}

                                {!isManualValid && feeData.amount && (
                                    <div className="flex items-center gap-2 mt-1 text-xs text-danger bg-danger-soft p-2.5 rounded-lg border border-danger/20">
                                        <AlertCircle size={14} />
                                        <p className="font-medium">Allocation total does not match Amount Received.</p>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* --- TRANSPORT / BUS APPLICABLE TOGGLE & UI --- */}
                    <div className="bg-surface border border-border rounded-xl p-4 space-y-4 shadow-sm">
                        <Toggle
                            checked={isBusApplicable}
                            onChange={(checked) => {
                                setIsBusApplicable(checked);
                                if (!checked) {
                                    setFeeData((prev) => {
                                        const newPaidHeads = { ...prev.paidHeads };
                                        BUS_FEE_HEADS.forEach((head) => delete newPaidHeads[head]);
                                        return { ...prev, paidHeads: newPaidHeads };
                                    });
                                    setBusPoint('');
                                }
                            }}
                            label="Bus / Transport Applicable"
                            // description="Enable to assign a bus point and include transport dues."
                        />

                        {isBusApplicable && (
                            <div className="pt-3 border-t border-border">
                                <SearchSelect
                                label='Bus Route Point'
                                    options={busRouteOptions}
                                    value={busPoint}
                                    onChange={(selected: any) => setBusPoint(selected?.value || '')}
                                    placeholder="Select Bus Route..."
                                />
                                {!busPoint && (
                                    <p className="text-xs text-danger mt-1.5 flex items-center gap-1">
                                        <AlertCircle size={12} /> Please select a bus point to proceed.
                                    </p>
                                )}
                            </div>
                        )}
                    </div>

                    {/* --- PAYMENT MODE SELECTION --- */}
                    <div className="flex flex-col gap-1.5 pt-2">
                        <SearchSelect
                            label="Payment Mode"
                            options={PAYMENT_MODE_OPTIONS}
                            value={feeData.paymentMode}
                            onChange={(opt: any) => {
                                const selectedMode = (opt?.value || 'cash') as 'cash' | 'cheque' | 'upi' | 'bank_transfer'
                                setFeeData((prev) => ({
                                    ...prev,
                                    paymentMode: selectedMode
                                }))
                            }}
                            placeholder="Select Payment Mode..."
                        />
                    </div>

                    {/* --- CASH DENOMINATIONS UI --- */}
                    {feeData.paymentMode === 'cash' && (
                        <div className="bg-surface border border-border rounded-xl p-4 flex flex-col gap-4 shadow-sm">
                            <div className="flex justify-between items-center border-b border-border-soft pb-3">
                                <h4 className="text-xs font-bold text-heading uppercase tracking-wider">Cash Denominations</h4>
                                <span className={`text-xs font-bold px-2.5 py-1 rounded-md shadow-sm border ${isCashValid && feeData.amount ? 'bg-success-soft text-success border-success/20' : 'bg-danger-soft text-danger border-danger/20'}`}>
                                    Total: ₹{calculatedCashTotal} / ₹{feeData.amount || 0}
                                </span>
                            </div>
                            
                            <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                                {DENOM_ORDER.map((note) => (
                                    <div key={note} className="flex items-center gap-3 bg-background border border-border px-3 py-2 rounded-lg">
                                        <span className="text-xs font-bold text-muted w-10 shrink-0">₹{note}</span>
                                        <span className="text-xs text-muted">x</span>
                                        <input
                                            type="number" min="0" placeholder="0"
                                            className="w-full bg-transparent text-sm text-heading outline-none text-right font-medium"
                                            value={denominations[`notes${note}` as keyof typeof denominations] || ''}
                                            onChange={(e) => setDenominations({ ...denominations, [`notes${note}`]: Number(e.target.value) || 0 })}
                                        />
                                    </div>
                                ))}
                            </div>

                            {!isCashValid && feeData.amount && (
                                <div className="flex items-center gap-2 mt-1 text-xs text-danger bg-danger-soft p-2.5 rounded-lg border border-danger/20">
                                    <AlertCircle size={14} />
                                    <p className="font-medium">Denomination total does not match Amount Received.</p>
                                </div>
                            )}
                        </div>
                    )}

                    {/* --- BANK / CHEQUE UI --- */}
                    {(feeData.paymentMode === 'bank_transfer' || feeData.paymentMode === 'upi' || feeData.paymentMode === 'cheque') && (
                        <div className="bg-surface border border-border rounded-xl p-4 flex flex-col gap-4 shadow-sm">
                            <Input 
                                id="referenceNumber" 
                                label={feeData.paymentMode === 'upi' ? "UPI Reference ID" : "Reference / Cheque Number"} 
                                value={feeData.referenceNumber} 
                                onChange={(e) => setFeeData({ ...feeData, referenceNumber: e.target.value })} 
                                required 
                            />
                            <Input 
                                id="bankName" 
                                label="Bank Name" 
                                value={feeData.bankName} 
                                onChange={(e) => setFeeData({ ...feeData, bankName: e.target.value })} 
                                required 
                            />

                            {feeData.paymentMode === 'cheque' && (
                                <Input 
                                    id="chequeDate" 
                                    type="date" 
                                    label="Cheque Date" 
                                    value={feeData.chequeDate} 
                                    onChange={(e) => setFeeData({ ...feeData, chequeDate: e.target.value })} 
                                    required 
                                />
                            )}
                        </div>
                    )}

                    {/* --- REMARKS --- */}
                    <div className="flex flex-col gap-1.5 pt-2">
                        <Input 
                            id="remarks" 
                            label="Remarks / Note (Optional)" 
                            value={feeData.remarks} 
                            onChange={(e) => setFeeData({ ...feeData, remarks: e.target.value })} 
                        />
                    </div>


                    {/* --- PROOF UPLOAD --- */}
                    <div className="flex flex-col gap-3 pt-2">
                        <div className="flex items-center justify-between border-t border-border-soft pt-4">
                            <h4 className="text-xs font-bold text-heading uppercase tracking-wider flex items-center gap-1.5">
                                <Paperclip size={14} className="text-primary"/> Attach Proof
                            </h4>
                            <Button 
                                type="button" 
                                variant="outline" 
                                size="sm" 
                                onClick={() => fileInputRef.current?.click()}
                                className="h-7 text-[10px]"
                            >
                                Browse Files
                            </Button>
                            <input 
                                type="file" 
                                ref={fileInputRef} 
                                className="hidden" 
                                multiple 
                                accept=".pdf,.png,.jpg,.jpeg" 
                                onChange={handleFileChange} 
                            />
                        </div>
                        
                        {proofFiles.length > 0 && (
                            <div className="flex flex-col gap-2">
                                {proofFiles.map((file, idx) => (
                                    <div key={idx} className="flex items-center justify-between bg-surface-raised border border-border p-2 rounded-lg shadow-sm">
                                        <div className="flex items-center gap-2 overflow-hidden">
                                            <div className="w-8 h-8 rounded bg-primary-soft text-primary flex items-center justify-center shrink-0">
                                                {file.type.includes('pdf') ? <FileText size={14} /> : <ImageIcon size={14} />}
                                            </div>
                                            <div className="truncate flex flex-col">
                                                <span className="text-[11px] font-semibold text-heading truncate">{file.name}</span>
                                                <span className="text-[9px] text-muted font-bold uppercase tracking-wider">{(file.size / 1024).toFixed(1)} KB</span>
                                            </div>
                                        </div>
                                        <button 
                                            type="button" 
                                            onClick={() => removeFile(idx)} 
                                            className="w-6 h-6 flex items-center justify-center text-muted hover:text-danger hover:bg-danger-soft rounded transition-colors shrink-0 cursor-pointer"
                                        >
                                            <X size={14} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>


                

                {/* --- SUBMIT FOOTER --- */}
                <div className="mt-auto pt-5 flex justify-end gap-3 border-t border-border shrink-0">
                    <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
                        Cancel
                    </Button>
                    <Button 
                        type="submit" 
                        variant="primary" 
                        isLoading={isSubmitting} 
                        disabled={!canSubmit || isSubmitting}
                        title={!actualClassId ? "Disabled: Student is not assigned to a class" : ""}
                    >
                        Process Payment
                    </Button>
                </div>
            </form>
        </SideModal>
    )
}