import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Edit, List, Trash2, Info, Loader2, Lock } from 'lucide-react';

// UI Components
import { Card, CardHeader, CardContent } from '../../../shared/ui/Card';
import { Button } from '../../../shared/ui/Button';
import { Input } from '../../../shared/ui/Input';
import { toast } from '../../../shared/ui/ToastContext';
import { Toggle } from '../../../shared/ui/Toggle';
import { SideModal } from '../../../shared/ui/SideModal';
import BillRecordsMain from './BillRecordsMain';
import { authStore } from '@renderer/state/authStore';

// Global Store

export default function BillBookConfig() {
    // Read user from your custom auth store
    const user = authStore.getUser();

    // --- Local State ---
    const [schoolId, setSchoolId] = useState<string | null>(null);
    const [billBooks, setBillBooks] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isCreating, setIsCreating] = useState(false);
    const [isUpdating, setIsUpdating] = useState(false);
    const [deletingId, setDeletingId] = useState<string | null>(null);

    const [formData, setFormData] = useState({
        bookName: '',
        startingBillNumber: ''
    });

    const [selectedBookForRecords, setSelectedBookForRecords] = useState<any>(null);
    const [searchParams, setSearchParams] = useSearchParams();

    // --- Edit Modal State ---
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [editingBook, setEditingBook] = useState<any>(null);
    const [editForm, setEditForm] = useState({
        bookName: '',
        billNumber: '',
        isActive: false
    });

    const canGet = authStore.can('billBook', 'get');
    const canCreate = authStore.can('billBook', 'create');
    const canUpdate = authStore.can('billBook', 'update');
    const canDelete = authStore.can('billBook', 'delete');

    // --- Data Fetching ---
    const loadBillBooks = useCallback(async (currentSchoolId: string) => {
        if (!currentSchoolId) return;

        if (!authStore.can('billBook', 'get')) {
            setIsLoading(false);
            return;
        }

        setIsLoading(true);
        try {
            const data = await window.api.billBook.getAllBillBooks({ schoolId: currentSchoolId });
            setBillBooks(data || []);
        } catch (error: any) {
            toast.error(error?.message || "Failed to load bill books");
        } finally {
            setIsLoading(false);
        }
    }, []);

    // 🌟 Load School ID on Mount
    useEffect(() => {
        window.api.school.getCurrent().then((school: any) => {
            if (!school) {
                setIsLoading(false);
                return;
            }
            setSchoolId(school._id);
            loadBillBooks(school._id);
        });
    }, [loadBillBooks]);

    // Listen for billBookId and open the records view once data is loaded
    useEffect(() => {
        const billBookId = searchParams.get('billBookId');
        if (billBookId && billBooks && billBooks.length > 0) {
            const foundBook = billBooks.find((b: any) => b._id === billBookId);
            if (foundBook && !selectedBookForRecords) {
                setSelectedBookForRecords(foundBook);
            }
        }
    }, [searchParams, billBooks, selectedBookForRecords]);

    // --- Handlers ---
    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!schoolId) {
            toast.error("School ID is missing.");
            return;
        }

        setIsCreating(true);
        try {
            await window.api.billBook.createBillBook({
                schoolId,
                bookName: formData.bookName,
                billNumber: formData.startingBillNumber.trim(),
                createdBy: user?.userName || 'Admin' // Fallback to Admin if user object is missing
            });

            toast.success("Bill Book created and activated!");
            setFormData({ bookName: '', startingBillNumber: '' });
            loadBillBooks(schoolId); // Refresh list
        } catch (error: any) {
            toast.error(error?.message || "Failed to create Bill Book");
        } finally {
            setIsCreating(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (!window.confirm("Are you sure you want to delete this bill book? This cannot be undone.")) return;

        setDeletingId(id);
        try {
            await window.api.billBook.deleteBillBook({ id }); // Backend only needs ID
            toast.success("Bill book deleted successfully!");
            if (schoolId) loadBillBooks(schoolId); // Refresh list
        } catch (error: any) {
            toast.error(error?.message || "Failed to delete bill book");
        } finally {
            setDeletingId(null);
        }
    };

    const handleOpenEdit = (book: any) => {
        setEditingBook(book);
        setEditForm({
            bookName: book.bookName,
            billNumber: book.billNumber,
            isActive: book.isActive
        });
        setIsEditModalOpen(true);
    };

    const handleCloseEdit = () => {
        setIsEditModalOpen(false);
        setTimeout(() => setEditingBook(null), 300); // Clear after animation
    };

    const handleEditSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!schoolId || !editingBook) return;

        setIsUpdating(true);
        try {
            let needsRefresh = false;

            // 1. Update Name/Status if changed
            if (editForm.bookName !== editingBook.bookName || editForm.isActive !== editingBook.isActive) {
                await window.api.billBook.updateBillBook({
                    id: editingBook._id,
                    bookName: editForm.bookName,
                    isActive: editForm.isActive
                });
                needsRefresh = true;
            }

            // 2. Update Sequence if changed
            const currentSeq = editingBook.billNumber;
            if (editForm.billNumber !== currentSeq) {
                await window.api.billBook.editBillNumber({
                    id: editingBook._id,
                    newBillNumber: editForm.billNumber.trim()
                });
                needsRefresh = true;
            }

            toast.success("Bill Book updated successfully!");
            handleCloseEdit();

            if (needsRefresh) loadBillBooks(schoolId);

        } catch (error: any) {
            toast.error(error?.message || "Failed to update Bill Book");
        } finally {
            setIsUpdating(false);
        }
    };

    // View Switcher Logic
    if (selectedBookForRecords && schoolId) {
        return (
            <div className="h-full">
                <BillRecordsMain
                    billBook={selectedBookForRecords}
                    schoolId={schoolId} // 🌟 Passed smoothly to child
                    onBack={() => {
                        setSelectedBookForRecords(null);

                        // Clear the URL params so it doesn't get stuck
                        if (searchParams.get('billBookId')) {
                            searchParams.delete('billBookId');
                            searchParams.delete('type');
                            setSearchParams(searchParams, { replace: true });
                        }
                    }}
                />
            </div>
        );
    }

    return (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 h-full">
            {/* Left Col: Create New Book */}
            <Card className="md:col-span-1 h-fit">
                <CardHeader title="New Bill Book" subtitle="Create a new active sequence." />
                <CardContent>
                    {canCreate ? (
                        <form onSubmit={handleCreate} className="flex flex-col gap-4">
                            <Input
                                id="bookName"
                                label="Bill Book Name"
                                placeholder="e.g., Main Book 1"
                                value={formData.bookName}
                                onChange={(e) => setFormData({ ...formData, bookName: e.target.value })}
                                required
                            />
                            <Input
                                id="startingBillNumber"
                                type="text"
                                label="Starting Receipt Number"
                                placeholder="e.g., REC-001 or 1001"
                                value={formData.startingBillNumber}
                                onChange={(e) => setFormData({ ...formData, startingBillNumber: e.target.value })}
                                required
                            />
                            <Button
                                type="submit"
                                variant="primary"
                                fullWidth
                                isLoading={isCreating}
                            >
                                Create & Activate
                            </Button>
                        </form>
                    ) : (
                        <div className="text-center py-8 text-sm text-muted bg-surface-hover rounded-xl border border-border">
                            You do not have permission to create new bill books.
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Right Col: List of Books */}
            <Card className="md:col-span-2">
                <CardHeader title="Bill Book History" subtitle="Manage previously created receipt sequences." />
                <CardContent className='h-full'>
                    {!canGet ? (
                        <div className="flex flex-col items-center justify-center text-center text-muted py-12">
                            <div className="w-16 h-16 rounded-full bg-surface-hover border border-border flex items-center justify-center !mb-4 shadow-sm">
                                <Lock size={28} className="opacity-50" />
                            </div>
                            <p className="!font-bold text-heading text-lg !mb-1">Access Restricted</p>
                            <p className="text-sm">You do not have permission to view the bill books history.</p>
                        </div>
                    ) :
                        isLoading ? (
                            <div className="flex items-center gap-2 text-sm text-muted">
                                <Loader2 className="animate-spin" size={16} /> Loading bill books...
                            </div>
                        ) : billBooks?.length === 0 ? (
                            <p className="text-sm text-muted">No bill books found for this academic year.</p>
                        ) : (
                            <div className="flex flex-col gap-3 overflow-y-auto max-h-[350px] md:max-h-[500px] pr-2 custom-scrollbar">
                                {billBooks?.map((book: any) => (
                                    <div key={book._id} className="flex flex-col md:flex-row md:items-center justify-between gap-3 md:gap-0 p-3 border border-border rounded-lg bg-surface transition-colors hover:border-primary/30 shadow-sm">
                                        <div className="flex flex-col gap-1">
                                            <h4 className="!font-semibold text-heading text-sm flex items-center gap-2">
                                                {book.bookName}
                                                {book.isActive && <span className="px-2 py-0.5 bg-success-soft text-success text-[10px] uppercase rounded border border-success/20 !font-bold shadow-sm">Active</span>}
                                            </h4>
                                            <p className="text-xs text-muted">
                                                Next Sequence: <span className="!font-bold text-heading bg-background px-1.5 py-0.5 rounded border border-border">#{book?.billNumber || "N/A"}</span>
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-2 shrink-0 w-full md:w-auto flex-wrap sm:flex-nowrap">
                                            {canUpdate && (
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    leftIcon={<Edit size={14} />}
                                                    onClick={() => handleOpenEdit(book)}
                                                >
                                                    Edit
                                                </Button>
                                            )}

                                            <Button
                                                variant="outline"
                                                size="sm"
                                                leftIcon={<List size={14} />}
                                                onClick={() => setSelectedBookForRecords(book)}
                                            >
                                                Records
                                            </Button>

                                            {/* DELETE BUTTON (Hidden if active) */}
                                            {(!book.isActive && canDelete) && (
                                                <Button
                                                    variant="danger"
                                                    size="sm"
                                                    onClick={() => handleDelete(book._id)}
                                                    isLoading={deletingId === book._id}
                                                    className="px-2 bg-danger-soft text-danger hover:bg-danger/20 border-danger/20"
                                                    title="Delete Bill Book"
                                                >
                                                    <Trash2 size={16} />
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                </CardContent>
            </Card>

            {/* --- EDIT MODAL --- */}
            <SideModal isOpen={isEditModalOpen} onClose={handleCloseEdit} title="Edit Bill Book">
                <form onSubmit={handleEditSubmit} className="flex flex-col h-full gap-6">
                    <div className="flex flex-col gap-5 overflow-y-auto custom-scrollbar pr-2 pb-4">

                        <div className="bg-primary-soft/50 border border-primary/20 rounded-xl p-4 flex items-start gap-3 shadow-sm">
                            <Info className="text-primary !mt-0.5 shrink-0" size={16} />
                            <p className="text-xs text-muted leading-relaxed !font-medium">
                                Updating the sequence number will immediately affect the next receipt generated. Deactivating this book requires another book to be active.
                            </p>
                        </div>

                        <Input
                            id="editBookName"
                            label="Bill Book Name"
                            value={editForm.bookName}
                            onChange={(e) => setEditForm({ ...editForm, bookName: e.target.value })}
                            required
                        />

                        <Input
                            id="editBillNumber"
                            type="text"
                            label="Next Receipt Number"
                            value={editForm.billNumber}
                            onChange={(e) => setEditForm({ ...editForm, billNumber: e.target.value })}
                            required
                        />

                        <div className="bg-surface border border-border rounded-xl p-4 shadow-sm">
                            <Toggle
                                checked={editForm.isActive}
                                onChange={(checked) => setEditForm({ ...editForm, isActive: checked })}
                                label="Active Status"
                            // description={editForm.isActive
                            //     ? "This is the current active book."
                            //     : "Activating this will deactivate the current active book."}
                            />
                        </div>
                    </div>

                    <div className="!mt-auto pt-5 flex justify-end gap-3 border-t border-border shrink-0">
                        <Button type="button" variant="outline" onClick={handleCloseEdit} disabled={isUpdating}>
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            variant="primary"
                            isLoading={isUpdating}
                        >
                            Save Changes
                        </Button>
                    </div>
                </form>
            </SideModal>
        </div>
    );
}