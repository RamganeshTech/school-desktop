import { useState } from 'react';
import { Button } from '../../../shared/ui/Button';
import { Input } from '../../../shared/ui/Input';
import { toast } from '../../../shared/ui/ToastContext';

interface SalarySlipsTabProps {
    userId: string;
    schoolId: string; // 🌟 Required for upsert payload
    hasProfile: boolean;
    salarySlips: any[];
    refetch: () => void;
    canEdit?: boolean;
}

export function SalarySlipsTab({ 
    userId, 
    schoolId,
    // hasProfile, 
    salarySlips, 
    refetch, 
    canEdit = true 
}: SalarySlipsTabProps) {
    
    // --- State ---
    const [amount, setAmount] = useState('');
    const [salaryDate, setSalaryDate] = useState('');
    const [file, setFile] = useState<File | null>(null);
    
    const [isAdding, setIsAdding] = useState(false);
    const [deletingId, setDeletingId] = useState<string | null>(null);

    // Sort slips by newest first
    const sortedSlips = [...(salarySlips || [])].sort((a, b) => {
        const dateA = a.salaryDate ? new Date(a.salaryDate).getTime() : 0;
        const dateB = b.salaryDate ? new Date(b.salaryDate).getTime() : 0;
        return dateB - dateA;
    });

    // --- Handlers ---
    const handleUpload = async () => {
        const hasTextData = amount || salaryDate;

        if (!hasTextData && !file) {
            toast.error("Please provide both Amount & Date, OR upload a file.");
            return;
        }

        if (!file) {
            toast.error("Please upload a file.");
            return;
        }

        setIsAdding(true);
        try {
            // Convert file to raw buffer for Electron IPC
            const arrayBuffer = await file.arrayBuffer();
            
            const payload: any = {
                schoolId,
                salaryAmount: amount ? Number(amount) : null,
                salaryDate: salaryDate || null,
                salarySlipFile: {
                    fileBuffer: new Uint8Array(arrayBuffer),
                    originalName: file.name,
                    mimeType: file.type
                }
            };

            // Call standard upsert to attach the salary slip to the profile
            const res = await window.api.employeeProfile.upsert(userId, payload);
            
            if (res.ok) {
                toast.success("Salary slip added successfully!");
                setAmount('');
                setSalaryDate('');
                setFile(null);
                refetch();
            } else {
                throw new Error(res.message);
            }
        } catch (error: any) {
            toast.error(error.message || "Failed to add salary slip");
        } finally {
            setIsAdding(false);
        }
    };

    const handleDelete = async (slipId: string) => {
        setDeletingId(slipId);
        try {
            // Call the dedicated IPC delete endpoint
            const res = await window.api.employeeProfile.deleteSalarySlip(userId, slipId);
            
            if (res.ok) {
                toast.success("Salary slip deleted.");
                refetch();
            } else {
                throw new Error(res.message);
            }
        } catch (error: any) {
            toast.error(error.message || "Failed to delete salary slip");
        } finally {
            setDeletingId(null);
        }
    };

    const handleViewSlip = async (url: string) => {
        try {
            // Strip the media protocol and open via local OS
            const rawPath = decodeURIComponent(url.replace(/^media:\/\/\/?/i, ''));
            await window.api.system.openPath(rawPath);
        } catch (_err) {
            toast.error('Failed to open document on your system.');
        }
    };

    return (
        <div className="bg-surface border border-border rounded-xl p-6 shadow-sm max-w-7xl animate-in fade-in duration-200">
            <div className="flex justify-between items-start mb-6">
                <div>
                    <h2 className="text-lg font-bold text-foreground">Salary Slips</h2>
                    <p className="text-xs text-muted mt-1">Monthly salary slips with amount and payment date for quick reference.</p>
                </div>
            </div>

            {/* ADD SLIP SECTION */}
            {canEdit && (
                <div className="border border-border rounded-xl p-4 mb-6 bg-surface-raised shadow-inner">
                    <p className="text-xs font-bold text-muted uppercase tracking-wider mb-3">Add New Salary Slip</p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                        <Input 
                            label="Amount (₹)" 
                            type="number" 
                            min="0" 
                            value={amount} 
                            onChange={(e) => setAmount(e.target.value)} 
                            placeholder="e.g. 25000"
                        />
                        <Input 
                            label="Salary Month / Date" 
                            type="date" 
                            value={salaryDate} 
                            onChange={(e) => setSalaryDate(e.target.value)} 
                        />
                        
                        {/* Custom File Input */}
                        <div className="flex flex-col gap-1.5">
                            <label className="text-[11px] !font-bold text-muted uppercase tracking-wider">
                                Upload Document
                            </label>
                            <label
                                htmlFor="salary-slip-file-input"
                                className="flex items-center gap-2 border border-border bg-background rounded-lg px-3 py-2 cursor-pointer hover:border-primary/50 transition-colors text-sm h-10"
                            >
                                <i className={`fas fa-paperclip ${file ? 'text-primary' : 'text-muted'}`}></i>
                                <span className={`truncate ${file ? 'text-foreground font-medium' : 'text-muted'}`}>
                                    {file ? file.name : "Choose PDF or Image"}
                                </span>
                                <input
                                    id="salary-slip-file-input"
                                    type="file"
                                    accept=".pdf,image/*"
                                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                                    onClick={(e) => { (e.target as HTMLInputElement).value = '' }}
                                    className="hidden"
                                />
                            </label>
                        </div>
                    </div>
                    <div className="flex justify-end mt-4 pt-4 border-t border-border">
                        <Button 
                            variant="primary" 
                            size="sm" 
                            isLoading={isAdding} 
                            onClick={handleUpload}
                        >
                            Add Salary Slip
                        </Button>
                    </div>
                </div>
            )}

            {/* SLIPS GRID */}
            {sortedSlips.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-2 py-12 border border-dashed border-border rounded-xl text-center bg-background/50">
                    <div className="w-12 h-12 rounded-full bg-surface flex items-center justify-center border border-border shadow-sm text-muted">
                        <i className="far fa-file-lines text-xl"></i>
                    </div>
                    <p className="text-sm font-medium text-foreground mt-2">No salary slips uploaded yet</p>
                    <p className="text-xs text-muted">Slips added above will appear here, sorted by latest first.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                    {sortedSlips.map((slip: any) => (
                        <div key={slip._id} className="group border border-border bg-surface-raised rounded-xl p-4 hover:border-primary/40 hover:shadow-md transition-all flex flex-col">
                            
                            <div className="flex items-start justify-between gap-2 mb-3">
                                <div className="w-10 h-10 rounded-lg bg-primary-soft/50 border border-primary/10 flex items-center justify-center text-primary text-lg shrink-0 shadow-inner">
                                    <i className="fas fa-file-invoice-dollar"></i>
                                </div>
                                {canEdit && (
                                    <button
                                        disabled={deletingId === slip._id}
                                        onClick={() => handleDelete(slip._id)}
                                        className="w-8 h-8 rounded-full bg-surface border border-border flex items-center justify-center text-muted hover:bg-danger-soft hover:text-danger hover:border-danger/30 transition-all shrink-0"
                                        title="Delete Slip"
                                    >
                                        {deletingId === slip._id ? (
                                            <i className="fas fa-spinner fa-spin text-xs"></i>
                                        ) : (
                                            <i className="fas fa-trash text-xs"></i>
                                        )}
                                    </button>
                                )}
                            </div>

                            <p className="text-xl font-bold text-foreground mt-auto">
                                {slip.amount != null ? `₹${slip.amount.toLocaleString('en-IN')}` : '-'}
                            </p>
                            <p className="text-xs font-semibold text-muted mb-4 uppercase tracking-wide">
                                {slip.salaryDate ? new Date(slip.salaryDate).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) : '-'}
                            </p>

                            {slip.file?.url && (
                                <div className="pt-3 border-t border-border mt-auto">
                                    <button
                                        onClick={() => handleViewSlip(slip.file.url)}
                                        className="text-xs font-bold text-primary hover:text-primary-hover hover:underline inline-flex items-center gap-1.5 cursor-pointer"
                                    >
                                        <i className="fas fa-external-link-alt"></i> View Document Native
                                    </button>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}