import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Loader2, ArrowLeft, Save, Edit, Bus, FolderOpen, FileText, Trash2, Lock } from 'lucide-react';

// UI Components
import { Button } from '../../shared/ui/Button'; // Adjust paths as needed
import { Input } from '../../shared/ui/Input';
import { SearchSelect } from '../../shared/ui/SearchSelect';
import { toast } from '../../shared/ui/ToastContext';
import { operationalOptions } from './BusCreateModel'; // Ensure this is exported from BusCreateModel
import { ImageGallery } from '@renderer/shared/ui/ImageGallery';
import { authStore } from '@renderer/state/authStore';

// Fixed set — every bus must have exactly these 5 statutory documents
const ALLOWED_BUS_DOCUMENT_NAMES = [
    "FC",
    "Insurance",
    "Permit",
    "Pollution",
    "Road Tax"
];

export default function BusSingle() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();

    // --- Core State ---
    const [schoolId, setSchoolId] = useState<string | null>(null);
    const [busData, setBusData] = useState<any>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isError, setIsError] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // In desktop app, user usually has full admin privileges, bypass web roles
    // const canEdit = true;

    // 🌟 Strict Store-Based Permissions
    const canGet = authStore.can('bus', 'get');
    const canUpdate = authStore.can('bus', 'update');
    const canDelete = authStore.can('bus', 'delete');

    // Combining for UI simplification
    const canEdit = canUpdate;


    // --- Local Form State ---
    const [isEditMode, setIsEditMode] = useState(false);

    // Hardcoded empty array for now to prevent "setDriverOptions is unused" warning.
    const driverOptions: { label: string, value: string }[] = [];

    const [formData, setFormData] = useState({
        busNumber: '', registrationNo: '', makeModel: '', year: '',
        seatingCapacity: '', fuelType: '', chassisNo: '', engineNo: '',
        purchaseDate: '', rcOwner: '', nextServiceDate: '', lastServiceDate: '',
        operationalStatus: 'active', assignedDriverId: ''
    });

    const [documentForms, setDocumentForms] = useState<any[]>([]);

    // --- Helpers: Date Conversions ---
    // SQLite stores Epoch ms; HTML inputs need YYYY-MM-DD strings
    const toYMD = (epochMs?: number | null) => {
        if (!epochMs) return '';
        return new Date(epochMs).toISOString().split('T')[0];
    };

    const toEpoch = (dateString?: string) => {
        if (!dateString) return null;
        return new Date(dateString).getTime();
    };

    // --- 1. Initialization (Get School ID) ---
    useEffect(() => {
        window.api.school.getCurrent()
            .then((school: any) => {
                if (!school) {
                    setIsError(true);
                    setIsLoading(false);
                    return;
                }
                setSchoolId(school._id);
            })
            .catch((error: any) => {
                console.error("Failed to fetch school:", error);
                setIsError(true);
                setIsLoading(false);
            });
    }, []);

    // --- 2. Fetch Data via IPC ---
    const fetchBusData = useCallback(async () => {
        if (!id || !schoolId) return;

        if (!authStore.can('bus', 'get')) {
            setIsLoading(false);
            return;
        }

        setIsLoading(true);
        setIsError(false);

        try {
            const response = await window.api.bus.getById(id);
            if (response.ok) {
                setBusData(response.data);
            } else {
                throw new Error(response.message);
            }
        } catch (error: any) {
            console.error("Error fetching bus data:", error);
            setIsError(true);
            toast.error(error.message || "Failed to load bus details.");
        } finally {
            setIsLoading(false);
        }
    }, [id, schoolId]);

    useEffect(() => {
        if (schoolId) {
            fetchBusData();
        }
    }, [fetchBusData, schoolId]);

    // --- Sync Data on Load or Cancel ---
    useEffect(() => {
        if (busData) {
            setFormData({
                busNumber: busData.busNumber || '',
                registrationNo: busData.registrationNo || '',
                makeModel: busData.makeModel || '',
                year: busData.year?.toString() || '',
                seatingCapacity: busData.seatingCapacity?.toString() || '',
                fuelType: busData.fuelType || '',
                chassisNo: busData.chassisNo || '',
                engineNo: busData.engineNo || '',
                purchaseDate: toYMD(busData.purchaseDate),
                rcOwner: busData.rcOwner || '',
                nextServiceDate: toYMD(busData.nextServiceDate),
                lastServiceDate: toYMD(busData.lastServiceDate),
                operationalStatus: busData.operationalStatus || 'active',
                assignedDriverId: busData.assignedDriverId || '',
            });

            // Map the standard 5 documents and merge with existing DB data
            const mergedDocs = ALLOWED_BUS_DOCUMENT_NAMES.map((docName, index) => {
                const existing = busData.statutoryDocuments?.find((d: any) => d.documentName === docName);
                return {
                    id: existing?._id || `default_${index}`,
                    documentName: docName,
                    lastCost: existing?.lastCost?.toString() || '',
                    expiry: toYMD(existing?.expiry),
                    status: existing?.status || 'valid',
                    existingFiles: existing?.files || [],
                    newFiles: []
                };
            });
            setDocumentForms(mergedDocs);
        }
    }, [busData, isEditMode]);

    // --- Handlers ---
    const handleCancel = () => setIsEditMode(false);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { id, value } = e.target;
        setFormData(prev => ({ ...prev, [id]: value }));
    };

    const handleSelectChange = (key: string, value: string) => {
        setFormData(prev => ({ ...prev, [key]: value }));
    };

    // --- Delete Existing Document File Handler ---
    const handleDeleteFileClick = async (e: React.MouseEvent, documentId: string, fileKey: string) => {
        e.preventDefault();
        if (window.confirm("Are you sure you want to delete this file? This cannot be undone.")) {
            try {
                const response = await window.api.bus.deleteDocumentAttachment(id!, documentId, fileKey);
                if (response.ok) {
                    toast.success("File deleted successfully");
                    fetchBusData();
                } else {
                    throw new Error(response.message);
                }
            } catch (error: any) {
                toast.error(error.message || "Failed to delete file");
            }
        }
    };

    // --- Native Viewing ---
    const handleViewDocument = async (url: string) => {
        try {
            if (!url) {
                toast.error('File location is missing.');
                return;
            }
            const rawPath = decodeURIComponent(url.replace(/^media:\/\/\/?/i, ''));
            await window.api.system.openPath(rawPath);
        } catch (_err) {
            toast.error('Failed to open document on your system.');
        }
    };

    // --- Save Handler ---
    const handleSave = async () => {
        try {
            if (!formData.registrationNo?.trim()) {
                toast.error("Registration Number is mandatory.");
                return;
            }

            setIsSubmitting(true);

            // 1. Core Text Fields (Convert numerics and dates)
            const payload: any = {
                schoolId: schoolId,
                registrationNo: formData.registrationNo.trim(),
                busNumber: formData.busNumber.trim() || null,
                makeModel: formData.makeModel.trim() || null,
                year: formData.year ? parseInt(formData.year) : null,
                seatingCapacity: formData.seatingCapacity ? parseInt(formData.seatingCapacity) : null,
                fuelType: formData.fuelType || null,
                chassisNo: formData.chassisNo.trim() || null,
                engineNo: formData.engineNo.trim() || null,
                rcOwner: formData.rcOwner.trim() || null,
                operationalStatus: formData.operationalStatus,
                assignedDriverId: formData.assignedDriverId || null,
                purchaseDate: toEpoch(formData.purchaseDate),
                lastServiceDate: toEpoch(formData.lastServiceDate),
                nextServiceDate: toEpoch(formData.nextServiceDate),
            };

            // 2. Statutory Documents Metadata & Files
            const activeDocs = documentForms.filter(doc =>
                (doc.newFiles && doc.newFiles.length > 0) || doc.lastCost || doc.expiry
            );

            const filesPayload: any[] = [];
            const docMeta: any[] = [];

            if (activeDocs.length > 0) {
                for (let i = 0; i < activeDocs.length; i++) {
                    const doc = activeDocs[i];

                    const payloadDoc: any = {
                        documentName: doc.documentName,
                        status: doc.status || 'valid'
                    };

                    if (doc.lastCost) payloadDoc.lastCost = Number(doc.lastCost);
                    if (doc.expiry) payloadDoc.expiry = toEpoch(doc.expiry);

                    // If this document already exists in the DB, send its _id so the backend UPDATES it
                    if (!doc.id.startsWith('default_')) {
                        payloadDoc._id = doc.id;
                    }

                    docMeta.push(payloadDoc);

                    // Prepare files for IPC transfer
                    if (doc.newFiles && doc.newFiles.length > 0) {
                        for (const file of doc.newFiles) {
                            const arrayBuffer = await file.arrayBuffer();
                            filesPayload.push({
                                documentIndex: i, // Matches the index in docMeta array
                                originalName: file.name,
                                mimeType: file.type,
                                fileBuffer: arrayBuffer,
                                path: (file as any).path
                            });
                        }
                    }
                }
            }

            payload.statutoryDocuments = docMeta;

            // 3. Send over IPC
            const response = await window.api.bus.update(id!, payload, filesPayload);

            if (response.ok) {
                toast.success("Bus Profile Updated Successfully!");
                setIsEditMode(false);
                fetchBusData();
            } else {
                throw new Error(response.message);
            }

        } catch (error: any) {
            console.error("Update Bus Error:", error);
            toast.error(error.message || "Failed to update bus profile");
        } finally {
            setIsSubmitting(false);
        }
    };


    // console.log("record data", busData)

    // --- Render Options ---
    const fuelOptions = [
        { label: 'Diesel', value: 'diesel' }, { label: 'Petrol', value: 'petrol' },
        { label: 'CNG', value: 'cng' }, { label: 'Electric', value: 'electric' }
    ];

    // --- Loading & Error States ---
    if (isLoading) return (
        <div className="p-8 flex items-center justify-center text-muted">
            <Loader2 className="fa-spin text-2xl" />
        </div>
    );

    if (!canGet) {
        return (
            <div className="w-full h-full flex flex-col items-center justify-center text-center text-muted">
                <div className="w-16 h-16 rounded-full bg-surface-hover border border-border flex items-center justify-center mb-4 shadow-sm">
                    <Lock size={28} className="opacity-50" />
                </div>
                <p className="!font-bold text-heading text-lg mb-1">Access Restricted</p>
                <p className="text-sm">You do not have permission to view bus details.</p>
            </div>
        );
    }

    if (isError || !busData) return <div className="p-8 text-center text-danger">Failed to load bus details.</div>;

    return (
        <div className="w-full h-full flex flex-col p-2 gap-3 overflow-y-auto custom-scrollbar">

            {/* Header Actions */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-surface p-4 rounded-xl border border-border shadow-sm">
                <div className="flex items-center gap-3">
                    <Button variant="ghost" size="sm" onClick={() => navigate(-1)}>
                        <ArrowLeft size={16} />
                    </Button>
                    <div>
                        <h2 className="text-xl !font-bold text-foreground">Bus Details</h2>
                        <p className="text-xs text-muted !font-mono">{busData.registrationNo || 'No Registration Data'}</p>
                    </div>
                </div>

                {canEdit && (
                    <div className="flex gap-2">
                        {isEditMode ? (
                            <>
                                <Button variant="outline" onClick={handleCancel} disabled={isSubmitting}>Cancel</Button>
                                <Button variant="primary" onClick={handleSave} isLoading={isSubmitting} leftIcon={<Save size={16} />}>
                                    Save Changes
                                </Button>
                            </>
                        ) : (
                            <Button variant="primary" onClick={() => setIsEditMode(true)} leftIcon={<Edit size={16} />}>
                                Edit Details
                            </Button>
                        )}
                    </div>
                )}
            </div>

            {/* Core Vehicle Details Card */}
            <div className="bg-surface rounded-xl border border-border p-5 shadow-sm">
                <h4 className="!font-semibold text-foreground border-b border-border pb-3 !mb-4 flex items-center gap-2">
                    <Bus className="text-muted" size={18} /> Vehicle & Operational Specifications
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-4">
                    <InfoField label="Registration No" isEdit={isEditMode}>
                        {isEditMode ? <Input id="registrationNo" value={formData.registrationNo} onChange={handleInputChange} /> : <p className="!font-medium text-foreground">{busData.registrationNo || 'N/A'}</p>}
                    </InfoField>

                    <InfoField label="Internal Bus No" isEdit={isEditMode}>
                        {isEditMode ? <Input id="busNumber" value={formData.busNumber} onChange={handleInputChange} /> : <p className="!font-medium text-foreground">{busData.busNumber || 'N/A'}</p>}
                    </InfoField>

                    <InfoField label="Operational Status" isEdit={isEditMode}>
                        {isEditMode ? (
                            <SearchSelect
                                options={operationalOptions}
                                value={formData.operationalStatus}
                                onChange={(opt) => handleSelectChange('operationalStatus', String(opt.value))}
                                placeholder="Status"
                            />
                        ) : (
                            <span className="inline-flex text-foreground !font-medium capitalize mt-1">
                                {busData.operationalStatus?.replace('_', ' ') || 'Unknown'}
                            </span>
                        )}
                    </InfoField>

                    <InfoField label="Make & Model" isEdit={isEditMode}>
                        {isEditMode ? <Input id="makeModel" value={formData.makeModel} onChange={handleInputChange} /> : <p className="!font-medium text-foreground">{busData.makeModel || 'N/A'}</p>}
                    </InfoField>

                    <InfoField label="Manufacture Year" isEdit={isEditMode}>
                        {isEditMode ? <Input id="year" type="number" value={formData.year} onChange={handleInputChange} /> : <p className="!font-medium text-foreground">{busData.year || 'N/A'}</p>}
                    </InfoField>

                    <InfoField label="Fuel Type" isEdit={isEditMode}>
                        {isEditMode ? (
                            <SearchSelect
                                options={fuelOptions}
                                value={formData.fuelType}
                                onChange={(opt) => handleSelectChange('fuelType', String(opt.value))}
                                placeholder="Fuel Type"
                            />
                        ) : (
                            <p className="!font-medium text-foreground capitalize">{busData.fuelType || 'N/A'}</p>
                        )}
                    </InfoField>

                    <InfoField label="Seating Capacity" isEdit={isEditMode}>
                        {isEditMode ? <Input id="seatingCapacity" type="number" value={formData.seatingCapacity} onChange={handleInputChange} /> : <p className="!font-medium text-foreground">{busData.seatingCapacity || 'N/A'}</p>}
                    </InfoField>

                    <InfoField label="Chassis No" isEdit={isEditMode}>
                        {isEditMode ? <Input id="chassisNo" value={formData.chassisNo} onChange={handleInputChange} /> : <p className="!font-medium text-foreground !font-mono text-sm">{busData.chassisNo || 'N/A'}</p>}
                    </InfoField>

                    <InfoField label="Engine No" isEdit={isEditMode}>
                        {isEditMode ? <Input id="engineNo" value={formData.engineNo} onChange={handleInputChange} /> : <p className="!font-medium text-foreground !font-mono text-sm">{busData.engineNo || 'N/A'}</p>}
                    </InfoField>

                    <InfoField label="RC Owner" isEdit={isEditMode}>
                        {isEditMode ? <Input id="rcOwner" value={formData.rcOwner} onChange={handleInputChange} /> : <p className="!font-medium text-foreground">{busData.rcOwner || 'N/A'}</p>}
                    </InfoField>

                    <InfoField label="Purchase Date" isEdit={isEditMode}>
                        {isEditMode ? <Input id="purchaseDate" type="date" value={formData.purchaseDate} onChange={handleInputChange} /> : <p className="!font-medium text-foreground">{busData.purchaseDate ? new Date(busData.purchaseDate).toLocaleDateString() : 'N/A'}</p>}
                    </InfoField>

                    <InfoField label="Last Service Date" isEdit={isEditMode}>
                        {isEditMode ? <Input id="lastServiceDate" type="date" value={formData.lastServiceDate} onChange={handleInputChange} /> : <p className="!font-medium text-foreground">{busData.lastServiceDate ? new Date(busData.lastServiceDate).toLocaleDateString() : 'N/A'}</p>}
                    </InfoField>

                    <InfoField label="Next Service Date" isEdit={isEditMode}>
                        {isEditMode ? <Input id="nextServiceDate" type="date" value={formData.nextServiceDate} onChange={handleInputChange} /> : <p className="!font-medium text-foreground">{busData.nextServiceDate ? new Date(busData.nextServiceDate).toLocaleDateString() : 'N/A'}</p>}
                    </InfoField>

                    <InfoField label="Assigned Driver" isEdit={isEditMode}>
                        {isEditMode ? (
                            <SearchSelect
                                options={driverOptions}
                                value={formData.assignedDriverId}
                                onChange={(opt) => handleSelectChange('assignedDriverId', String(opt.value))}
                                placeholder="Search & Select Driver..."
                            />
                        ) : (
                            <p className="!font-medium text-foreground">
                                {
                                    driverOptions.find((opt: any) => opt.value === formData.assignedDriverId)?.label ||
                                    busData.assignedDriverId ||
                                    'Not Assigned'
                                }
                            </p>
                        )}
                    </InfoField>
                </div>
            </div>

            {/* FULL WIDTH: Statutory Documents List */}
            <div className="bg-surface rounded-xl border border-border p-5 shadow-sm mt-4">
                <h4 className="!font-semibold text-foreground border-b border-border pb-3 !mb-4 flex items-center gap-2">
                    <FolderOpen className="text-muted" size={18} /> Statutory Documents & Renewals
                </h4>

                <div className="flex flex-col gap-4">
                    {documentForms.map((doc) => (
                        <div key={doc.id} className="border border-border/60 bg-background rounded-lg p-4">
                            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">

                                {/* Document Type */}
                                <div>
                                    <p className="text-xs !font-bold text-muted uppercase tracking-wide">Document Type</p>
                                    <p className="!font-semibold text-foreground mt-1">{doc.documentName}</p>
                                </div>

                                {/* Details & Expiry */}
                                <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <InfoField label="Renewal Cost (₹)" isEdit={isEditMode}>
                                        {isEditMode ? (
                                            <Input
                                                type="number"
                                                value={doc.lastCost}
                                                onChange={(e) => setDocumentForms(prev => prev.map(d => d.id === doc.id ? { ...d, lastCost: e.target.value } : d))}
                                                placeholder="Amount..."
                                            />
                                        ) : (
                                            <p className="text-sm text-foreground !font-medium mt-1">{doc.lastCost ? `₹${doc.lastCost}` : 'N/A'}</p>
                                        )}
                                    </InfoField>

                                    <InfoField label="Expiry / Validity Date" isEdit={isEditMode}>
                                        {isEditMode ? (
                                            <Input
                                                type="date"
                                                value={doc.expiry}
                                                onChange={(e) => setDocumentForms(prev => prev.map(d => d.id === doc.id ? { ...d, expiry: e.target.value } : d))}
                                            />
                                        ) : (
                                            <p className="text-sm  text-foreground  !font-medium mt-1">{doc.expiry ? new Date(toEpoch(doc.expiry)!).toLocaleDateString() : 'N/A'}</p>
                                        )}
                                    </InfoField>
                                </div>

                                {/* Files Upload & Preview */}
                                {/* Files Upload & Preview */}
                                <div>
                                    <p className="text-xs !font-bold text-muted uppercase tracking-wide mb-2">Attached Files</p>

                                    {doc.existingFiles.length > 0 ? (
                                        <div className="flex flex-col gap-3 mb-3">
                                            {/* 1. Images Gallery */}
                                            {(() => {
                                                const imageDocs = doc.existingFiles.filter((f: any) => f.type === 'image');
                                                if (imageDocs.length === 0) return null;

                                                const galleryImages = imageDocs.map((file: any) => ({
                                                    type: 'image',
                                                    key: file.key,
                                                    url: file.url,
                                                    originalName: file.originalName || 'Document photo',
                                                    _id: file.key
                                                }));

                                                return (
                                                    <div>
                                                        <p className="text-[10px] !font-bold text-muted uppercase tracking-wider !mb-2">Images</p>
                                                        <ImageGallery
                                                            images={galleryImages}
                                                            handleDelete={(image: any) => {
                                                                if (image.key) handleDeleteFileClick({ preventDefault: () => { } } as any, doc.id, image.key);
                                                            }
                                                            }
                                                            heightClass="h-16"
                                                            widthClass="w-full sm:w-16"
                                                        />
                                                    </div>
                                                );
                                            })()}

                                            {/* 2. PDFs */}
                                            {(() => {
                                                const pdfDocs = doc.existingFiles.filter((f: any) => f.type !== 'image');
                                                if (pdfDocs.length === 0) return null;

                                                return (
                                                    <div>
                                                        <p className="text-[10px] !font-bold text-muted uppercase tracking-wider !mb-2">PDFs</p>
                                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                                            {pdfDocs.map((file: any) => (
                                                                <div key={file.key} className="border border-border bg-surface rounded-lg p-2 flex items-center justify-between gap-2 hover:border-primary/40 transition-all">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => handleViewDocument(file.url)}
                                                                        className="flex items-center gap-2 min-w-0 text-xs text-foreground hover:text-primary transition-colors text-left flex-1 cursor-pointer bg-transparent border-none"
                                                                    >
                                                                        <span className="w-7 h-7 shrink-0 rounded bg-danger/10 border border-danger/20 flex items-center justify-center text-danger">
                                                                            <FileText size={14} />
                                                                        </span>
                                                                        <span className="truncate !font-medium flex-1">{file.originalName || 'Document File'}</span>
                                                                    </button>

                                                                    {/* Delete Button (Edit Mode Only) */}
                                                                    {canDelete && <button
                                                                        type="button"
                                                                        onClick={(e) => handleDeleteFileClick(e, doc.id, file.key)}
                                                                        className="w-7 h-7 rounded flex items-center justify-center text-danger bg-danger/10 border border-danger/20 hover:bg-danger hover:text-white transition-colors shrink-0 cursor-pointer"
                                                                        title="Delete File"
                                                                    >
                                                                        <Trash2 size={13} />
                                                                    </button>
                                                                    }
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </div>
                                                );
                                            })()}
                                        </div>
                                    ) : (
                                        !isEditMode && <p className="text-xs text-muted italic mb-2">Not Uploaded</p>
                                    )}

                                    {/* New File Uploader (Edit Mode Only) */}
                                    {isEditMode && (
                                        <div className="mt-1 flex flex-col gap-1">
                                            <input
                                                type="file"
                                                multiple
                                                accept="image/*,application/pdf"
                                                onChange={(e) => {
                                                    if (e.target.files) {
                                                        const filesArr = Array.from(e.target.files);
                                                        setDocumentForms(prev => prev.map(d => d.id === doc.id ? { ...d, newFiles: filesArr } : d));
                                                    }
                                                }}
                                                className="w-full text-[10px] text-muted file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:bg-primary-soft file:text-primary cursor-pointer border border-border"
                                            />
                                            <p className="text-[10px] text-muted italic ml-1">PDF or Images only</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

// Small UI Helper for Grid Alignment
const InfoField = ({ label, isEdit, children }: { label: string, isEdit: boolean, children: React.ReactNode }) => (
    <div className={`flex flex-col ${isEdit ? 'gap-1' : 'gap-0.5'}`}>
        <label className="text-xs !font-medium text-muted uppercase tracking-wide">{label}</label>
        {children}
    </div>
);