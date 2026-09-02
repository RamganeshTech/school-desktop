


import { useState } from 'react';
import {
    Loader2, Briefcase, IdCard, Check, AlertCircle, Maximize2,
    Trash2, FileText, FileX, CloudUpload, Image as ImageIcon,
    X, FolderOpen
} from 'lucide-react';
import { Button } from '../../../shared/ui/Button';
import { toast } from '../../../shared/ui/ToastContext';
import { ImageGallery } from '@renderer/shared/ui/ImageGallery';

interface DocumentsTabProps {
    userId: string;
    schoolId: string | any; // 🌟 Accept string or populated object
    hasProfile?: boolean;
    documents: any[];
    panDocument?: any;
    aadhaarDocument?: any;
    appointmentLetter?: any;
    refetch: () => void;
}

export function DocumentsTab({
    userId,
    schoolId,
    documents,
    refetch,
    panDocument,
    aadhaarDocument,
    appointmentLetter
}: DocumentsTabProps) {

    // --- Loading States ---
    const [isUploadingDocs, setIsUploadingDocs] = useState(false);
    const [isDeletingDoc, setIsDeletingDoc] = useState(false);
    const [loadingDocKey, setLoadingDocKey] = useState<string | null>(null);

    // --- UI States ---
    const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
    const [previewImage, setPreviewImage] = useState<string | null>(null);

    // --- Data Parsing ---
    const allDocs = documents || [];
    const imageDocs = allDocs.filter((doc: any) => doc?.type === 'image');
    const pdfDocs = allDocs.filter((doc: any) => doc?.type === 'pdf');

    const galleryImages: any[] = imageDocs.map((doc: any) => ({
        type: 'image',
        key: doc.key,
        url: doc.url,
        originalName: doc.originalName || 'Document photo',
        uploadedAt: doc.uploadedAt || new Date(),
        _id: doc.key // Using key as the unique identifier for deletion
    }));

    // --- General Documents Handlers ---
    const handleDocumentUpload = async () => {
        if (selectedFiles.length === 0) return;
        setIsUploadingDocs(true);

        try {
            // 🌟 Prepare files for Electron IPC by converting to standard array
            const newDocuments = await Promise.all(selectedFiles.map(async (file) => {
                const arrayBuffer = await file.arrayBuffer();
                return {
                    fileBuffer: Array.from(new Uint8Array(arrayBuffer)),
                    originalName: file.name,
                    mimeType: file.type
                };
            }));

            // 🌟 Ensure schoolId is explicitly a string
            const resolvedSchoolId = typeof schoolId === 'object' && schoolId !== null
                ? schoolId._id
                : schoolId;

            const payload = {
                schoolId: resolvedSchoolId,
                newDocuments
            };

            // Strip any non-serializable objects before hitting IPC
            const cleanPayload = JSON.parse(JSON.stringify(payload));

            await window.api.employeeProfile.upsert(userId, cleanPayload);

            toast.success("Documents uploaded successfully!");
            setSelectedFiles([]);
            refetch();
        } catch (error: any) {
            toast.error(error.message || "Failed to upload documents");
        } finally {
            setIsUploadingDocs(false);
        }
    };



    const handleDocumentDelete = async (docKey: string) => {
        setIsDeletingDoc(true);
        try {
            await window.api.employeeProfile.deleteGeneralDoc(userId, docKey);
            toast.success("Document deleted.");
            refetch();
        } catch (error: any) {
            toast.error(error.message || "Failed to delete document");
        } finally {
            setIsDeletingDoc(false);
        }
    };

    const handleGalleryDelete = (image: any) => {
        handleDocumentDelete(image.key);
    };

    // --- Specific Identity Documents Handlers ---
    const handleSpecificDocUpload = async (file: File | null, fieldName: 'panDocument' | 'aadhaarDocument' | 'appointmentLetter') => {
        if (!file) return;
        setLoadingDocKey(fieldName);

        try {
            const arrayBuffer = await file.arrayBuffer();
            const fileData = {
                fileBuffer: Array.from(new Uint8Array(arrayBuffer)),
                originalName: file.name,
                mimeType: file.type
            };

            // Map frontend field names to backend expected keys
            let payloadKey = '';
            if (fieldName === 'panDocument') payloadKey = 'panFile';
            if (fieldName === 'aadhaarDocument') payloadKey = 'aadhaarFile';
            if (fieldName === 'appointmentLetter') payloadKey = 'appointmentLetterFile';

            const resolvedSchoolId = typeof schoolId === 'object' && schoolId !== null
                ? schoolId._id
                : schoolId;

            const payload = {
                schoolId: resolvedSchoolId,
                [payloadKey]: fileData
            };

            const cleanPayload = JSON.parse(JSON.stringify(payload));

            await window.api.employeeProfile.upsert(userId, cleanPayload);

            toast.success("Document uploaded successfully!");
            refetch();
        } catch (error: any) {
            toast.error(error.message || "Failed to upload document");
        } finally {
            setLoadingDocKey(null);
        }
    };

    const handleSpecificDocDelete = async (fieldKey: string) => {
        setLoadingDocKey(fieldKey);
        try {
            await window.api.employeeProfile.deleteDoc(userId, fieldKey);
            toast.success("Document removed successfully.");
            refetch();
        } catch (error: any) {
            toast.error(error.message || "Failed to remove document");
        } finally {
            setLoadingDocKey(null);
        }
    };

    // --- Native Viewing ---
    const handleViewDocument = async (url: string) => {
        try {
            const rawPath = decodeURIComponent(url.replace(/^media:\/\/\/?/i, ''));
            await window.api.system.openPath(rawPath);
        } catch (_err) {
            toast.error('Failed to open document on your system.');
        }
    };

    const specificDocs = [
        { label: 'PAN Card', key: 'panDocument', data: panDocument },
        { label: 'Aadhaar Card', key: 'aadhaarDocument', data: aadhaarDocument },
        { label: 'Appointment Letter', key: 'appointmentLetter', data: appointmentLetter }
    ];

    return (
        <div className="bg-surface border border-border rounded-xl p-6 shadow-sm max-w-7xl animate-in fade-in duration-200">
            <div className="flex justify-between items-start !mb-6">
                <div>
                    <h2 className="text-lg !font-bold text-foreground">Upload Documents</h2>
                    <p className="text-xs text-muted !mt-1">Upload educational and other employee records.</p>
                </div>
            </div>

            <section>
                {/* 🌟 IDENTITY DOCUMENTS SECTION */}
                <div className="!mb-8 border-b border-border pb-8">
                    <p className="text-xs !font-bold text-muted uppercase tracking-wider !mb-4">
                        Identity & Employment Documents
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                        {specificDocs.map((doc) => (
                            <div key={doc.key} className="relative border border-border rounded-xl p-4 bg-surface-raised flex flex-col gap-3 shadow-sm hover:border-primary/30 transition-colors">

                                {/* LOADING OVERLAY */}
                                {loadingDocKey === doc.key && (
                                    <div className="absolute inset-0 bg-surface-raised/60 backdrop-blur-[2px] z-20 flex items-center justify-center rounded-xl">
                                        <Loader2 className="animate-spin text-primary" size={28} />
                                    </div>
                                )}

                                {/* Header */}
                                <div className="flex justify-between items-center border-b border-border/50 pb-2">
                                    <span className="text-sm !font-bold text-foreground flex items-center gap-2">
                                        {doc.key === 'appointmentLetter' ? (
                                            <Briefcase className="text-muted" size={14} />
                                        ) : (
                                            <IdCard className="text-muted" size={14} />
                                        )}
                                        {doc.label}
                                    </span>
                                    {doc.data ? (
                                        <span className="w-6 h-6 rounded-full bg-success/10 text-success flex items-center justify-center" title="Uploaded">
                                            <Check size={12} />
                                        </span>
                                    ) : (
                                        <span className="w-6 h-6 rounded-full bg-warning/10 text-warning flex items-center justify-center" title="Missing">
                                            <AlertCircle size={12} />
                                        </span>
                                    )}
                                </div>

                                {/* Body */}
                                {doc.data ? (
                                    doc.data.type === 'image' ? (
                                        <div className="flex flex-col gap-2 !mt-auto h-full justify-end">
                                            <div
                                                className="relative w-full h-32 rounded-lg overflow-hidden border border-border cursor-pointer group"
                                                onClick={() => setPreviewImage(doc.data.url)}
                                                title="Click to view full size"
                                            >
                                                <img src={doc.data.url} alt={doc.label} className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" />
                                                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center">
                                                    <Maximize2 className="text-white opacity-0 group-hover:opacity-100 drop-shadow-md transition-opacity" size={20} />
                                                </div>
                                            </div>
                                            <div className="flex justify-between items-center px-1 !mt-1">
                                                <span className="text-xs !font-medium text-muted truncate pr-2" title={doc.data.originalName}>{doc.data.originalName}</span>
                                                <button onClick={() => handleSpecificDocDelete(doc.key)} disabled={loadingDocKey === doc.key} className="text-muted hover:text-danger shrink-0 bg-surface w-7 h-7 rounded flex items-center justify-center border border-border transition-colors">
                                                    <Trash2 size={14} />
                                                </button>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="flex flex-col gap-2 !mt-auto h-full justify-end">
                                            <div className="flex flex-col items-center justify-center bg-surface border border-border p-4 rounded-lg h-32">
                                                <FileText className="text-danger !mb-2" size={32} />
                                                <button onClick={() => handleViewDocument(doc.data.url)} className="text-xs !font-medium text-primary hover:underline truncate w-full text-center">
                                                    View PDF Native
                                                </button>
                                            </div>
                                            <div className="flex justify-between items-center px-1 !mt-1">
                                                <span className="text-xs !font-medium text-muted truncate pr-2">{doc.data.originalName}</span>
                                                <button onClick={() => handleSpecificDocDelete(doc.key)} disabled={loadingDocKey === doc.key} className="text-muted hover:text-danger shrink-0 bg-surface w-7 h-7 rounded flex items-center justify-center border border-border transition-colors">
                                                    <Trash2 size={14} />
                                                </button>
                                            </div>
                                        </div>
                                    )
                                ) : (
                                    <div className="flex flex-col items-center justify-center bg-surface/50 border border-dashed border-border rounded-lg p-4 !mt-auto h-full min-h-[140px]">
                                        <div className="w-10 h-10 rounded-full bg-surface-raised border border-border flex items-center justify-center text-muted !mb-2 shadow-sm">
                                            <FileX size={18} />
                                        </div>
                                        <p className="text-xs text-muted !mb-3 !font-medium">Not uploaded yet</p>
                                        <label className="flex items-center justify-center gap-2 bg-primary/10 text-primary px-4 py-2 rounded-md cursor-pointer hover:bg-primary hover:text-white transition-colors text-xs !font-bold w-full">
                                            <CloudUpload size={14} /> Upload {doc.label}
                                            <input
                                                type="file"
                                                className="hidden"
                                                accept=".pdf,image/*"
                                                onChange={(e) => handleSpecificDocUpload(e.target.files?.[0] || null, doc.key as any)}
                                            />
                                        </label>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            <div className="flex flex-col gap-6">

                {/* 🌟 BULK UPLOAD DROPZONE */}
                <label
                    htmlFor="document-upload-input"
                    className="group flex flex-col items-center justify-center gap-3 border-2 border-dashed border-border rounded-xl px-6 py-10 cursor-pointer transition-colors hover:border-primary hover:bg-primary-soft/30 bg-surface-raised"
                >
                    <div className="w-12 h-12 rounded-full bg-surface-raised border border-border shadow-sm flex items-center justify-center text-primary text-lg group-hover:scale-105 transition-transform">
                        <CloudUpload size={24} />
                    </div>
                    <div className="text-center">
                        <p className="text-sm !font-semibold text-foreground">Click to upload general files</p>
                        <p className="text-xs text-muted !mt-1">PDF or image files, multiple files supported</p>
                    </div>
                    <input
                        id="document-upload-input"
                        type="file"
                        multiple
                        accept=".pdf,image/*"
                        onChange={(e) => setSelectedFiles(e.target.files ? Array.from(e.target.files) : [])}
                        onClick={(e) => { (e.target as HTMLInputElement).value = '' }}
                        className="hidden"
                    />
                </label>

                {/* 🌟 SELECTED FILES PREVIEW */}
                {selectedFiles.length > 0 && (
                    <div className="border border-border rounded-lg p-4 flex flex-col gap-3 bg-surface-raised shadow-inner">
                        <div className="flex items-center justify-between border-b border-border pb-2">
                            <p className="text-xs !font-bold text-muted uppercase tracking-wider">
                                {selectedFiles.length} file{selectedFiles.length > 1 ? 's' : ''} selected
                            </p>
                            <button onClick={() => setSelectedFiles([])} className="text-xs text-muted hover:text-danger transition-colors !font-semibold">
                                Clear all
                            </button>
                        </div>
                        <div className="flex flex-col gap-2">
                            {selectedFiles.map((file, idx) => (
                                <div key={idx} className="flex items-center justify-between gap-2 bg-surface-raised border border-border rounded-lg px-3 py-2 shadow-sm">
                                    <div className="flex items-center gap-3 min-w-0">
                                        {file.type.startsWith('image/') ? (
                                            <ImageIcon className="text-primary shrink-0" size={16} />
                                        ) : (
                                            <FileText className="text-primary shrink-0" size={16} />
                                        )}
                                        <span className="text-sm text-foreground !font-medium truncate">{file.name}</span>
                                        <span className="text-[10px] !font-bold text-muted shrink-0 bg-surface px-1.5 py-0.5 rounded">{(file.size / 1024).toFixed(0)} KB</span>
                                    </div>
                                    <button onClick={() => setSelectedFiles(selectedFiles.filter((_, i) => i !== idx))} className="text-muted hover:text-danger shrink-0 transition-colors">
                                        <X size={16} />
                                    </button>
                                </div>
                            ))}
                        </div>
                        <div className="flex justify-end pt-2">
                            <Button variant="primary" size="sm" isLoading={isUploadingDocs} onClick={handleDocumentUpload}>
                                Upload {selectedFiles.length} File{selectedFiles.length > 1 ? 's' : ''}
                            </Button>
                        </div>
                    </div>
                )}

                {/* 🌟 GENERAL DOCUMENTS LIST */}
                <div>
                    <p className="text-xs !font-bold text-muted uppercase tracking-wider !mb-3">
                        Educational & Additional Documents {allDocs.length ? `(${allDocs.length})` : ''}
                    </p>

                    {allDocs.length === 0 ? (
                        <div className="flex flex-col items-center justify-center gap-2 py-12 border border-dashed border-border rounded-xl text-center bg-surface-raised/50">
                            <div className="w-10 h-10 rounded-full bg-surface border border-border flex items-center justify-center text-muted shadow-sm">
                                <FolderOpen size={20} />
                            </div>
                            <p className="text-sm !font-medium text-foreground !mt-1">No educational or extra documents uploaded</p>
                            <p className="text-xs text-muted">Files you upload above will appear here.</p>
                        </div>
                    ) : (
                        <div className="flex flex-col gap-5">
                            {galleryImages.length > 0 && (
                                <div>
                                    <p className="text-[10px] !font-bold text-muted uppercase tracking-wider !mb-2">Images</p>
                                    <ImageGallery
                                        images={galleryImages}
                                        {...(!isDeletingDoc ? { handleDelete: handleGalleryDelete } : {})}
                                        // handleDelete={(image) => handleDocumentDelete(image.key)}
                                        handleDelete={(image) => {
                                            if (image.key) {
                                                handleDocumentDelete(image.key);
                                            }
                                        }}
                                        heightClass="h-32 sm:h-40"
                                        widthClass="w-full sm:w-48 md:w-52"
                                    />
                                </div>
                            )}

                            {pdfDocs.length > 0 && (
                                <div>
                                    <p className="text-[10px] !font-bold text-muted uppercase tracking-wider !mb-2 !mt-2">PDFs</p>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                                        {pdfDocs.map((doc: any) => (
                                            <div key={doc.key} className="group border border-border bg-surface-raised rounded-lg p-3 flex items-center justify-between gap-2 hover:border-primary/40 hover:shadow-sm transition-all">
                                                <button
                                                    onClick={() => handleViewDocument(doc.url)}
                                                    className="flex items-center gap-3 min-w-0 text-sm text-foreground hover:text-primary transition-colors text-left flex-1"
                                                >
                                                    <span className="w-8 h-8 shrink-0 rounded-md bg-danger/10 border border-danger/20 flex items-center justify-center text-danger">
                                                        <FileText size={16} />
                                                    </span>
                                                    <span className="truncate !font-medium flex-1">{doc.originalName}</span>
                                                </button>
                                                <button disabled={isDeletingDoc} onClick={() => handleDocumentDelete(doc.key)} className="w-7 h-7 rounded-full flex items-center justify-center text-muted hover:bg-danger-soft hover:text-danger transition-colors shrink-0 border border-transparent hover:border-danger/30">
                                                    <Trash2 size={14} />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* 🌟 IMAGE PREVIEW MODAL */}
            {previewImage && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
                    <div
                        className="absolute inset-0 cursor-zoom-out"
                        onClick={() => setPreviewImage(null)}
                    ></div>
                    <button
                        onClick={() => setPreviewImage(null)}
                        className="absolute top-4 right-4 sm:top-6 sm:right-6 z-10 w-10 h-10 bg-white/10 hover:bg-white/20 border border-white/20 text-white rounded-full flex items-center justify-center transition-colors"
                        title="Close"
                    >
                        <X size={20} />
                    </button>

                    <div className="relative z-10 max-w-full max-h-full">
                        <img
                            src={previewImage}
                            alt="Document Preview"
                            className="max-w-full max-h-[90vh] rounded-xl shadow-2xl object-contain border border-white/20"
                        />
                    </div>
                </div>
            )}
        </div>
    );
}