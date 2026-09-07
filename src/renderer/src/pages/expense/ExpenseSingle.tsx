// src/renderer/src/components/expense/ExpenseSingle.tsx
import  { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
    Loader2,ArrowLeft,Save,Pen,Info,Landmark,Receipt,
    Camera,FileText,Eye,Download,Trash2,Lock,CheckCircle2,
    Clock
} from 'lucide-react';

import { Button } from '@renderer/shared/ui/Button';
import { Input } from '@renderer/shared/ui/Input';
import { SearchSelect, type SelectOption } from '@renderer/shared/ui/SearchSelect';
import { Toggle } from '@renderer/shared/ui/Toggle';
import { toast } from '@renderer/shared/ui/ToastContext';

// API & Hooks
import { EXPENSE_CATEGORY_OPTIONS, PAYMENT_MODE_OPTIONS } from './ExpenseMain';
import { authStore } from '@renderer/state/authStore';
import { ImageGallery } from '@renderer/shared/ui/ImageGallery';
import { Label } from '@renderer/shared/ui/Label';
import { downloadImageUtil } from '@renderer/utils/downloadImageUtil';

export default function ExpenseSingle() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const currentUser = authStore.getUser();

    // --- Permissions ---
    // Note: Backend explicitly blocks expense updates for non-correspondents.
    const canGet = authStore.can('expense', 'get');
    const canEdit = authStore.can('expense', 'get');
    const canDelete = authStore.can('expense', 'get');

    // --- State ---
    const [schoolId, setSchoolId] = useState<string | null>(null);
    const [expense, setExpense] = useState<any>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isError, setIsError] = useState(false);

    // Form & Edit State
    const [isEditing, setIsEditing] = useState(false);
    const [editForm, setEditForm] = useState<any>({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

    // File upload states
    const [newBillProof, setNewBillProof] = useState<File[]>([]);
    const [newWorkProof, setNewWorkProof] = useState<File[]>([]);

    // --- 1. Initialization ---
    useEffect(() => {
        window.api.school.getCurrent().then((school: any) => {
            if (school) setSchoolId(school._id);
        });
    }, []);

    // --- 2. Data Fetching ---
    const fetchExpense = useCallback(async () => {
        if (!id || !schoolId) return;

        if (!canGet) {
            setIsLoading(false);
            return;
        }

        setIsLoading(true);
        setIsError(false);
        try {
            const res = await window.api.expense.getById(id);
            if (res.ok && res.data) {
                setExpense(res.data);
            } else {
                throw new Error(res.message);
            }
        } catch (error: any) {
            console.error(error);
            setIsError(true);
            toast.error(error.message || 'Failed to load expense details.');
        } finally {
            setIsLoading(false);
        }
    }, [id, schoolId, canGet]);

    useEffect(() => {
        if (schoolId) fetchExpense();
    }, [fetchExpense, schoolId]);

    // --- 3. Sync Backend Data to Local Edit Form ---
    useEffect(() => {
        if (expense && isEditing) {
            setEditForm({
                amount: expense.amount || '',
                category: expense.category || '',
                paymentMode: expense.paymentMode || '',
                date: expense.date ? new Date(expense.date).toISOString().split('T')[0] : '',
                chequeNumber: expense.chequeDetails?.chequeNumber || '',
                bankName: expense.chequeDetails?.bankName || '',
                remarks: expense.remarks || ''
            });
            // Reset file inputs when entering edit mode
            setNewBillProof([]);
            setNewWorkProof([]);
        }
    }, [expense, isEditing]);

    // --- 4. Handlers ---
    const handleFieldChange = (field: string, value: any) => {
        setEditForm((prev: any) => ({ ...prev, [field]: value }));
    };

    const handleViewDocument = async (url: string) => {
        try {
            if (!url) {
                toast.error('File location is missing.');
                return;
            }
            // Strip the media protocol and decode the raw system path
            const rawPath = decodeURIComponent(url.replace(/^media:\/\/\/?/i, ''));
            await window.api.system.openPath(rawPath);
        } catch (_err) {
            toast.error('Failed to open document on your system.');
        }
    };

    const handleSave = async () => {
        if (!id || !schoolId) return;

        setIsSubmitting(true);
        try {
            const filesPayload: any[] = [];

            // Read new Bill proofs
            for (const file of newBillProof) {
                const buffer = await file.arrayBuffer();
                filesPayload.push({
                    target: 'bill',
                    originalName: file.name,
                    mimeType: file.type,
                    path: (file as any).path || '',
                    fileBuffer: new Uint8Array(buffer)
                });
            }

            // Read new Work proofs
            for (const file of newWorkProof) {
                const buffer = await file.arrayBuffer();
                filesPayload.push({
                    target: 'workPhoto',
                    originalName: file.name,
                    mimeType: file.type,
                    path: (file as any).path || '',
                    fileBuffer: new Uint8Array(buffer)
                });
            }

            const payload = {
                schoolId,
                amount: Number(editForm.amount),
                category: editForm.category,
                paymentMode: editForm.paymentMode,
                date: editForm.date ? new Date(editForm.date).getTime() : Date.now(),
                remarks: editForm.remarks.trim() || null,
                chequeNumber: editForm.chequeNumber.trim() || null,
                bankName: editForm.bankName.trim() || null
            };

            const res = await window.api.expense.update(
                id,
                payload,
                filesPayload,
                currentUser?.role || null,
                currentUser?._id || null
            );

            if (res.ok) {
                toast.success('Updated Successfully');
                setIsEditing(false);
                fetchExpense(); // Refresh data
            } else {
                throw new Error(res.message);
            }
        } catch (error: any) {
            toast.error(error?.message || 'Failed to update expense');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleToggleVerification = async (checked: boolean) => {
        const newStatus = checked ? 'verified' : 'pending';
        setIsUpdatingStatus(true);
        try {
            const res = await window.api.expense.updateStatus(expense._id, newStatus);
            if (res.ok) {
                toast.success(`Expense successfully marked as ${newStatus}`);
                fetchExpense();
            } else {
                throw new Error(res.message);
            }
        } catch (error: any) {
            toast.error(error?.message || 'Failed to update verification status.');
        } finally {
            setIsUpdatingStatus(false);
        }
    };

    const handleDeleteProof = async (proofId: string, type: 'bill' | 'workPhoto') => {
        if (!window.confirm(`Are you sure you want to delete this ${type === 'bill' ? 'Bill' : 'Work'} proof?`)) return;
        try {
            const res = await window.api.expense.deleteProof(id!, proofId, type);
            if (res.ok) {
                toast.success('Successfully Deleted');
                fetchExpense();
            } else {
                throw new Error(res.message);
            }
        } catch (error: any) {
            toast.error(error.message || 'Failed to Delete.');
        }
    };

    // --- 5. UI Helpers ---
    const renderProofDisplay = (proofs: any[], sectionType: 'bill' | 'workPhoto') => {
        if (!proofs || proofs.length === 0) {
            return <p className="text-sm text-muted italic">No proof uploaded.</p>;
        }

        // 1. Strictly filter based on your backend database 'type' field
        const imageProofs = proofs.filter((proof: any) => proof.type === 'image' || proof.mimeType?.startsWith('image/'));
        const pdfProofs = proofs.filter((proof: any) => proof.type === 'pdf' || proof.mimeType === 'application/pdf');

        // 2. Map ONLY the images for the ImageGallery component
        const galleryImages: any[] = imageProofs.map((proof: any) => ({
            type: 'image',
            key: proof.key || proof._id,
            url: proof.url,
            originalName: proof.originalName || `${sectionType} photo`,
            uploadedAt: proof.uploadedAt || new Date()
        }));

        const handleGalleryDelete = (img: any) => {
            if (img.key) handleDeleteProof(img.key, sectionType);
        };

        return (
            <div className="flex flex-col gap-4">
                {/* --- 1. RENDER IMAGES IN GALLERY --- */}
                {galleryImages.length > 0 && (
                    <ImageGallery
                        images={galleryImages}
                        {...(canDelete ? { handleDelete: handleGalleryDelete } : {})}
                       heightClass="h-20 sm:h-24" // Drastically reduced height
                        widthClass="w-28 sm:w-32"
                    />
                )}

                {/* --- 2. RENDER PDFS SEPARATELY (LIST LAYOUT) --- */}
                {pdfProofs.length > 0 && (
                    <div className="flex flex-col gap-3 !mt-4">
                        {pdfProofs.map((pdf: any) => (
                           <div
                                key={pdf.key || pdf._id}
                                className="flex items-center justify-between p-2 sm:p-2.5 rounded-lg border border-danger/20 bg-danger/5 hover:bg-danger/10 transition-colors shadow-sm"
                            >
                                {/* Left: Icon & Details */}
                                <div className="flex items-center gap-2.5 sm:gap-3 overflow-hidden">
                                    <div className="w-8 h-8 rounded-md bg-danger/10 text-danger flex items-center justify-center shrink-0">
                                        <FileText size={16} />
                                    </div>
                                    <div className="truncate">
                                        <p className="text-xs !font-bold text-foreground truncate" title={pdf.originalName}>
                                            {pdf.originalName || `${sectionType} Document`}
                                        </p>
                                        <p className="text-[9px] sm:text-[10px] text-muted !font-semibold uppercase tracking-wider !mt-0.5">
                                            PDF Document
                                        </p>
                                    </div>
                                </div>

                                {/* Right: Action Buttons */}
                                <div className="flex items-center gap-1.5 pl-2 shrink-0">
                                    {/* View Button */}
                                   <button
                                        type="button"
                                        onClick={() => handleViewDocument(pdf.url)}
                                        className="w-7 h-7 sm:w-8 sm:h-8 rounded-md flex items-center justify-center bg-surface border border-border text-primary hover:bg-primary/10 transition-colors cursor-pointer"
                                        title="View PDF"
                                    >
                                        <Eye size={14} />
                                    </button>

                                    {/* Download Button */}
                                    <button
                                        type="button"
                                        onClick={() => downloadImageUtil({ 
                                            url: pdf.url, 
                                            originalName: pdf.originalName || 'document.pdf' 
                                        })}
                                        className="w-7 h-7 sm:w-8 sm:h-8 rounded-md flex items-center justify-center bg-surface border border-border text-primary hover:bg-primary/10 transition-colors cursor-pointer"
                                        title="Download PDF"
                                    >
                                        <Download size={14} />
                                    </button>

                                    {/* Delete Button */}
                                    {isEditing && canDelete && (
                                        <Button
                                            variant="danger"
                                            onClick={() => handleDeleteProof(pdf.key || pdf._id, sectionType)}
                                            className="w-7 h-7 sm:w-8 sm:h-8 !p-0 rounded-md flex items-center justify-center bg-danger-soft text-danger hover:bg-danger hover:text-white transition-colors border border-transparent hover:border-danger/20 !ml-1"
                                            title="Delete PDF"
                                        >
                                            <Trash2 size={13} />
                                        </Button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        );
    };

    // --- Render Guards ---
    if (isLoading) {
        return (
            <div className="flex w-full h-full justify-center items-center">
                <Loader2 className="animate-spin text-primary" size={32} />
            </div>
        );
    }

    if (!canGet) {
        return (
            <div className="flex flex-col items-center justify-center w-full h-full text-center p-8 bg-background">
                <div className="w-16 h-16 rounded-full bg-surface-hover border border-border flex items-center justify-center !mb-4 shadow-sm text-muted">
                    <Lock size={32} className="opacity-50" />
                </div>
                <h3 className="text-xl !font-bold text-heading !mb-1">Access Restricted</h3>
                <p className="text-sm text-muted max-w-sm">
                    You do not have permission to view expense details.
                </p>
            </div>
        );
    }

    if (isError || !expense) {
        return (
            <div className="flex w-full h-full justify-center items-center text-danger !font-medium">
                Failed to load expense details.
            </div>
        );
    }

    return (
        <div className="w-full h-full flex flex-col bg-background">
            {/* 1. HEADER AREA */}
            <header className="shrink-0 px-6 py-5 border-b border-border flex flex-wrap items-center justify-between gap-4 bg-surface sticky top-0 z-20">
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => navigate(-1)}
                        className="w-8 h-8 flex items-center justify-center rounded-md hover:bg-background border border-transparent hover:border-border text-muted hover:text-foreground transition-all shrink-0 cursor-pointer"
                    >
                        <ArrowLeft size={16} />
                    </button>
                    <div>
                        <div className="flex items-center gap-3">
                            <h1 className="text-xl !font-bold text-foreground">Expense Details</h1>
                            {!isEditing && (
                                <span
                                    className={`px-2 py-0.5 text-[10px] !font-bold uppercase tracking-wider rounded border flex items-center gap-1 ${
                                        expense.verificationStatus === 'verified'
                                            ? 'bg-success-soft text-success border-success/20'
                                            : 'bg-warning-soft text-warning border-warning/20'
                                    }`}
                                >
                                    {expense.verificationStatus === 'verified' ? (
                                        <CheckCircle2 size={12} />
                                    ) : (
                                        <Clock size={12} />
                                    )}
                                    {expense.verificationStatus || 'Pending'}
                                </span>
                            )}
                        </div>
                        <p className="text-xs !font-medium text-muted !mt-1 uppercase tracking-wider">
                            Ref: {expense?.expenseNo} • {new Date(expense.createdAt).toLocaleDateString()}
                        </p>
                    </div>
                </div>

                {canEdit && (
                    <div className="flex items-center gap-4">
                        {/* Verification Toggle */}
                        {!isEditing && (
                            <div className="flex items-center gap-3 pr-4 border-r border-border">
                                <span
                                    className={`text-[10px] !font-bold uppercase tracking-wider ${
                                        expense.verificationStatus === 'verified' ? 'text-success' : 'text-warning'
                                    }`}
                                >
                                    {expense.verificationStatus === 'verified' ? 'Verified' : 'Verification Pending'}
                                </span>
                                <Toggle
                                    checked={expense.verificationStatus === 'verified'}
                                    onChange={handleToggleVerification}
                                    disabled={isUpdatingStatus}
                                />
                            </div>
                        )}

                        <div className="flex items-center gap-3">
                            {isEditing ? (
                                <>
                                    <Button variant="outline" onClick={() => setIsEditing(false)}>
                                        Cancel
                                    </Button>
                                    <Button
                                        variant="primary"
                                        onClick={handleSave}
                                        isLoading={isSubmitting}
                                        leftIcon={<Save size={16} />}
                                    >
                                        Save Changes
                                    </Button>
                                </>
                            ) : (
                                <Button variant="outline" onClick={() => setIsEditing(true)} leftIcon={<Pen size={14} />}>
                                    Edit Expense
                                </Button>
                            )}
                        </div>
                    </div>
                )}
            </header>

            {/* 2. MAIN CONTENT */}
            <div className="flex-1 overflow-y-auto custom-scrollbar p-6 lg:p-8">
                <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8">
                    {/* LEFT PANE: Form Details */}
                    <div className="lg:col-span-7 flex flex-col gap-4">
                        <div className="bg-surface border border-border rounded-xl p-6 shadow-sm">
                            <h2 className="text-sm !font-bold text-muted uppercase tracking-wider !mb-6 flex items-center gap-2">
                                <Info size={16} className="text-primary" /> Basic Information
                            </h2>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5">
                                {isEditing ? (
                                    <>
                                        <Input
                                            label="Amount (₹)"
                                            type="number"
                                            value={editForm.amount}
                                            onChange={(e) => handleFieldChange('amount', e.target.value)}
                                        />
                                        <Input
                                            label="Date"
                                            type="date"
                                            value={editForm.date}
                                            onChange={(e) => handleFieldChange('date', e.target.value)}
                                        />
                                        <div className="flex flex-col gap-1.5">
                                            {/* <Label>Category</Label> */}
                                            <SearchSelect
                                                label="Category"
                                                options={EXPENSE_CATEGORY_OPTIONS}
                                                value={editForm.category}
                                                onChange={(opt: any) => handleFieldChange('category', opt?.value)}
                                            />
                                        </div>
                                        <div className="flex flex-col gap-1.5">
                                            {/* <Label>Payment Mode</Label> */}
                                            <SearchSelect
                                                label="Payment Mode"
                                                options={PAYMENT_MODE_OPTIONS as unknown as SelectOption[]}
                                                value={editForm.paymentMode}
                                                onChange={(opt: any) => handleFieldChange('paymentMode', opt?.value)}
                                            />
                                        </div>
                                    </>
                                ) : (
                                    <>
                                        <div>
                                            <p className="text-xs text-muted !mb-1 !font-medium">Amount</p>
                                            <p className="text-lg !font-bold text-foreground">
                                                ₹ {expense.amount?.toLocaleString()}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-xs text-muted !mb-1 !font-medium">Date</p>
                                            <p className="text-base !font-semibold text-foreground">
                                                {new Date(expense.date).toLocaleDateString('en-GB', {
                                                    day: '2-digit',
                                                    month: 'short',
                                                    year: 'numeric'
                                                })}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-xs text-muted !mb-1 !font-medium">Category</p>
                                            <p className="text-base !font-semibold text-foreground">{expense.category}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs text-muted !mb-1 !font-medium">Payment Mode</p>
                                            <p className="text-base !font-semibold text-foreground capitalize">
                                                {expense?.paymentMode?.replace('_', ' ')}
                                            </p>
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>

                        <div className="bg-surface border border-border rounded-xl p-6 shadow-sm">
                            <h2 className="text-sm !font-bold text-muted uppercase tracking-wider !mb-6 flex items-center gap-2">
                                <Landmark size={16} className="text-primary" /> Payment & Remarks
                            </h2>

                            <div className="flex flex-col gap-4">
                                {/* Bank Details (Conditional) */}
                                {(isEditing
                                    ? editForm.paymentMode === 'cheque' || editForm.paymentMode === 'bank_transfer'
                                    : expense.paymentMode === 'cheque' || expense.paymentMode === 'bank_transfer') && (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5 p-4 bg-background/50 rounded-lg border border-border border-dashed">
                                        {isEditing ? (
                                            <>
                                                <Input
                                                    label="Bank Name"
                                                    value={editForm.bankName}
                                                    onChange={(e) => handleFieldChange('bankName', e.target.value)}
                                                />
                                                <Input
                                                    label="Reference / Cheque No."
                                                    value={editForm.chequeNumber}
                                                    onChange={(e) => handleFieldChange('chequeNumber', e.target.value)}
                                                />
                                            </>
                                        ) : (
                                            <>
                                                <div>
                                                    <p className="text-xs text-muted !mb-1 !font-medium">Bank Name</p>
                                                    <p className="text-sm !font-semibold text-foreground">
                                                        {expense?.chequeDetails?.bankName || 'N/A'}
                                                    </p>
                                                </div>
                                                <div>
                                                    <p className="text-xs text-muted !mb-1 !font-medium">
                                                        Reference / Cheque No.
                                                    </p>
                                                    <p className="text-sm !font-semibold text-foreground">
                                                        {expense?.chequeDetails?.chequeNumber || 'N/A'}
                                                    </p>
                                                </div>
                                            </>
                                        )}
                                    </div>
                                )}

                                {isEditing ? (
                                    <Input
                                        label="Remarks / Description"
                                        value={editForm.remarks}
                                        onChange={(e) => handleFieldChange('remarks', e.target.value)}
                                    />
                                ) : (
                                    <div>
                                        <p className="text-xs text-muted !mb-1 !font-medium">Remarks / Description</p>
                                        <p className="text-sm text-foreground bg-background p-3 rounded-md border border-border min-h-[80px]">
                                            {expense.remarks || (
                                                <span className="text-muted italic">No remarks provided.</span>
                                            )}
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* RIGHT PANE: Proofs & Attachments */}
                    <div className="lg:col-span-5 flex flex-col gap-5">
                        {/* Bill Proof Section */}
                        <div className="bg-surface border border-border rounded-xl p-6 shadow-sm">
                            <h2 className="text-sm !font-bold text-muted uppercase tracking-wider !mb-4 flex items-center gap-2">
                                <Receipt size={16} className="text-primary" /> Bill / Invoice Proof
                            </h2>

                            {renderProofDisplay(expense.bill, 'bill')}

                            {isEditing && (
                                <div className="!mt-4 pt-4 border-t border-border border-dashed">
                                    <Label className="!text-xs">Upload New Bill(s) (Appends to existing)</Label>
                                    <input
                                        type="file"
                                        multiple
                                        accept="image/*,.pdf"
                                        onChange={(e) =>
                                            setNewBillProof(e.target.files ? Array.from(e.target.files) : [])
                                        }
                                        className="!mt-1 block w-full text-xs text-muted file:mr-3 file:py-1.5 file:px-3 file:rounded file:border-0 file:text-xs file:!font-bold file:bg-primary-soft file:text-primary hover:file:bg-primary/20 transition-colors border border-border rounded-lg cursor-pointer"
                                    />
                                    {newBillProof.length > 0 && (
                                        <p className="text-[10px] text-success !font-medium !mt-1">
                                            Ready to upload: {newBillProof.length} file(s) selected
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Work Proof Section */}
                        <div className="bg-surface border border-border rounded-xl p-6 shadow-sm">
                            <h2 className="text-sm !font-bold text-muted uppercase tracking-wider !mb-4 flex items-center gap-2">
                                <Camera size={16} className="text-primary" /> Work / Product Photo
                            </h2>

                            {renderProofDisplay(expense.workPhoto, 'workPhoto')}

                            {isEditing && (
                                <div className="!mt-4 pt-4 border-t border-border border-dashed">
                                    <Label className="!text-xs">Upload New Photo(s) (Appends to existing)</Label>
                                    <input
                                        type="file"
                                        multiple
                                        accept="image/*,.pdf"
                                        onChange={(e) =>
                                            setNewWorkProof(e.target.files ? Array.from(e.target.files) : [])
                                        }
                                        className="!mt-1 block w-full text-xs text-muted file:mr-3 file:py-1.5 file:px-3 file:rounded file:border-0 file:text-xs file:!font-bold file:bg-primary-soft file:text-primary hover:file:bg-primary/20 transition-colors border border-border rounded-lg cursor-pointer"
                                    />
                                    {newWorkProof.length > 0 && (
                                        <p className="text-[10px] text-success !font-medium !mt-1">
                                            Ready to upload: {newWorkProof.length} file(s) selected
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}