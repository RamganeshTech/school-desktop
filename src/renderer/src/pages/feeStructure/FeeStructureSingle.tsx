import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2, UserPlus, GraduationCap, AlertCircle, Lock } from 'lucide-react';

import { toast } from '../../shared/ui/ToastContext';
import { Input } from '../../shared/ui/Input';
import { Button } from '../../shared/ui/Button';
import { authStore } from '@renderer/state/authStore';

// Define the type locally since we aren't importing the API hook anymore
interface FeeHeadItem {
    feeHead: string;
    associatedTerm: 'firstTerm' | 'secondTerm' | 'thirdTerm' | null;
    isTerm: boolean;
}

export default function FeeStructureSingle() {
    const { classId } = useParams();
    const navigate = useNavigate();

    const canGet = authStore.can('feeStructureConfig', 'get');
    const canCreate = authStore.can('feeStructureConfig', 'create');
    const canUpdate = authStore.can('feeStructureConfig', 'update');
    const canEdit = canCreate || canUpdate;

    // In the desktop app, the primary user is usually the admin. 
    // You can integrate your offline role store here if needed.

    // --- State ---
    const [schoolId, setSchoolId] = useState<string | null>(null);
    const [classesData, setClassesData] = useState<any[]>([]);
    const [globalFeeHeads, setGlobalFeeHeads] = useState<FeeHeadItem[]>([]);
    const [feeStructures, setFeeStructures] = useState<any[]>([]);

    // Loading States
    const [isPageLoading, setIsPageLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);

    // --- UI State ---
    const [activeTab, setActiveTab] = useState<'new' | 'old'>('new');
    const [feeData, setFeeData] = useState<Record<string, string>>({});

    // --- Data Fetching ---
    const loadClassFeeData = useCallback(async (sId: string, cId: string) => {
        try {
            const data = await window.api.feeStructure.getFeeStructureByClass({ schoolId: sId, classId: cId });
            setFeeStructures(data || []);
        } catch (error) {
            console.error(error);
            setFeeStructures([]);
        }
    }, []);

    useEffect(() => {
        let mounted = true;

        if (!authStore.can('feeStructureConfig', 'get')) {
            setIsPageLoading(false);
            return;
        }

        window.api.school.getCurrent().then(async (school: any) => {
            if (!mounted || !school || !classId) {
                setIsPageLoading(false);
                return;
            }
            setSchoolId(school._id);

            try {
                // Fetch Classes, Config, and Fee Structures concurrently for speed
                const [classesRes, configRes] = await Promise.all([
                    window.api.class.getAll(school._id).catch(() => []),
                    window.api.feeStructureConfig.getFeeConfig({ schoolId: school._id }).catch(() => null)
                ]);

                if (mounted) {
                    setClassesData(classesRes || []);
                    setGlobalFeeHeads(configRes?.feeHeads || []);
                }

                // Fetch specific class structures
                await loadClassFeeData(school._id, classId);

            } catch (error) {
                console.error("Error loading initial data", error);
                if (mounted) toast.error("Failed to load required configuration.");
            } finally {
                if (mounted) setIsPageLoading(false);
            }
        });

        return () => { mounted = false; };
    }, [classId, loadClassFeeData]);

    // --- Class Name Helper ---
    const className = useMemo(() => {
        return classesData?.find((c: any) => c._id === classId)?.name || 'Unknown Class';
    }, [classesData, classId]);

    // --- Sync Data when switching tabs or loading ---
    useEffect(() => {
        if (globalFeeHeads.length > 0) {
            const targetData = feeStructures?.find((f: any) => f.type === activeTab);
            const newFeeData: Record<string, string> = {};

            // Safely look for feeHeads property
            const savedHeads = targetData?.feeHeads || {};

            globalFeeHeads.forEach(headObj => {
                const headName = headObj.feeHead;
                newFeeData[headName] = savedHeads[headName] !== undefined ? savedHeads[headName].toString() : '';
            });

            setFeeData(newFeeData);
        }
    }, [feeStructures, activeTab, globalFeeHeads]);

    // --- Handlers ---
    const handleInputChange = (field: string, value: string) => {
        // Only allow empty strings or numeric digits
        if (value === '' || /^\d+$/.test(value)) {
            setFeeData(prev => ({ ...prev, [field]: value }));
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!schoolId || !classId) return;
        if (globalFeeHeads.length === 0) return toast.error("Global fee configuration is empty.");

        // Build the dynamic payload object based strictly on global heads
        const submittedFeeHeads: Record<string, number> = {};

        globalFeeHeads.forEach(headObj => {
            const headName = headObj?.feeHead;
            submittedFeeHeads[headName] = Number(feeData[headName]) || 0;
        });

        setIsSaving(true);
        try {
            await window.api.feeStructure.setFeeStructure({
                schoolId,
                classId,
                type: activeTab,
                feeHead: submittedFeeHeads
            });

            toast.success(`Fee structure for ${activeTab.toUpperCase()} students saved!`);

            // Reload structures to ensure local state matches DB
            await loadClassFeeData(schoolId, classId);
        } catch (error: any) {
            toast.error(error?.message || "Failed to save fee structure");
        } finally {
            setIsSaving(false);
        }
    };

    // Auto-calculate preview total dynamically
    const previewTotal = useMemo(() => {
        return Object.values(feeData).reduce((sum, val) => sum + (Number(val) || 0), 0);
    }, [feeData]);

    // Helper to format labels cleanly on the UI
    const toTitleCase = (str: string) => str.toLowerCase().split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

    if (isPageLoading) {
        return (
            <div className="w-full h-full flex flex-col items-center justify-center bg-background">
                <Loader2 className="animate-spin text-primary mb-4" size={32} />
                <p className="text-sm !font-bold text-muted uppercase tracking-widest">Loading Configuration...</p>
            </div>
        );
    }

    if (!canGet) {
        return (
            <div className="w-full h-full flex flex-col items-center justify-center bg-background text-center text-muted">
                <div className="w-16 h-16 rounded-full bg-surface-hover border border-border flex items-center justify-center mb-4 shadow-sm">
                    <Lock size={28} className="opacity-50" />
                </div>
                <p className="!font-bold text-heading text-lg mb-1">Access Restricted</p>
                <p className="text-sm">You do not have permission to view this class fee structure.</p>
            </div>
        );
    }

    return (
        <div className="w-full h-full flex flex-col bg-surface overflow-hidden">

            {/* --- Header --- */}
            <header className="shrink-0 px-4 sm:px-6 py-4 border-b border-border flex items-center justify-between bg-surface z-10 shadow-sm">
                <div className="flex items-center gap-3 sm:gap-4">
                    <button
                        onClick={() => navigate(-1)}
                        className="w-9 h-9 flex items-center justify-center rounded-lg border border-border text-muted hover:bg-surface-hover hover:text-heading transition-colors cursor-pointer shrink-0 shadow-sm"
                    >
                        <ArrowLeft size={18} />
                    </button>
                    <div className="flex flex-col gap-0.5">
                        <h1 className="text-lg sm:text-xl !font-bold text-heading line-clamp-1">Manage Fees: Class {className}</h1>
                        <p className="text-[10px] sm:text-xs !font-bold text-muted tracking-widest uppercase">
                            Configure master limits and templates
                        </p>
                    </div>
                </div>
            </header>

            {/* --- Main Content --- */}
            <main className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-8 custom-scrollbar">
                <div className="max-w-4xl mx-auto flex flex-col gap-5 sm:gap-6">

                    {/* Tab Navigation (Uniform Design) */}
                    <div className="flex bg-surface p-1.5 rounded-xl border border-border shadow-sm w-full max-w-md mx-auto md:mx-0">
                        <button
                            onClick={() => setActiveTab('new')}
                            className={`flex-1 py-2 sm:py-2.5 rounded-lg text-xs sm:text-sm !font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${activeTab === 'new' ? 'bg-primary-soft text-primary shadow-sm border border-primary/20' : 'text-muted hover:text-heading hover:bg-surface-hover'
                                }`}
                        >
                            <UserPlus size={16} /> NEW Students
                        </button>
                        <button
                            onClick={() => setActiveTab('old')}
                            className={`flex-1 py-2 sm:py-2.5 rounded-lg text-xs sm:text-sm !font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${activeTab === 'old' ? 'bg-primary-soft text-primary shadow-sm border border-primary/20' : 'text-muted hover:text-heading hover:bg-surface-hover'
                                }`}
                        >
                            <GraduationCap size={16} /> OLD Students
                        </button>
                    </div>

                    <div className="bg-surface border border-border rounded-2xl shadow-sm overflow-hidden flex flex-col md:flex-row">

                        {/* FORM SECTION */}
                        <form onSubmit={handleSubmit} className="flex-1 p-5 sm:p-6 md:p-8 border-b md:border-b-0 md:border-r border-border flex flex-col gap-6">
                            <h3 className="text-base sm:text-lg !font-bold text-heading">
                                Define {activeTab.toUpperCase()} Student Heads
                            </h3>

                            <div className="flex flex-col gap-4 sm:gap-5">
                                {/* 🌟 Dynamic Inputs Grid OR Fallback */}
                                {globalFeeHeads.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center py-10 px-4 text-center bg-background border border-dashed border-border-strong rounded-xl">
                                        <AlertCircle className="text-muted/40 mb-3" size={36} />
                                        <p className="text-sm font-bold text-heading">No Fee Configuration Found</p>
                                        <p className="text-xs text-muted font-medium mt-1 max-w-sm">
                                            You must define the master fee categories in the <strong>School Configuration</strong> before assigning amounts to specific classes.
                                        </p>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        {globalFeeHeads.map((headObj, index) => {
                                            const headName = headObj.feeHead;
                                            return (
                                                <Input
                                                    key={`${headName}-${index}`}
                                                    label={`${toTitleCase(headName)} (₹)`}
                                                    value={feeData[headName] || ''}
                                                    onChange={(e) => handleInputChange(headName, e.target.value)}
                                                    placeholder="0"
                                                    disabled={!canEdit}
                                                />
                                            );
                                        })}
                                    </div>
                                )}
                            </div>

                            {canEdit && (
                                <div className="mt-2 sm:mt-4 border-t border-border pt-6">
                                    <Button
                                        type="submit"
                                        variant="primary"
                                        className="w-full py-3 sm:py-3.5 cursor-pointer text-sm sm:text-base !font-bold tracking-wide shadow-md"
                                        isLoading={isSaving}
                                    >
                                        Save {activeTab.toUpperCase()} Configuration
                                    </Button>
                                </div>
                            )}
                        </form>

                        {/* PREVIEW SUMMARY SECTION */}
                        <div className="flex-1 max-w-full md:max-w-[35%] lg:max-w-[33%] bg-surface-raised p-5 sm:p-6 md:p-8 flex flex-col gap-4">
                            <h3 className="text-[10px] sm:text-xs !font-bold text-muted uppercase tracking-widest">Live Preview</h3>

                            <div className="flex-1 flex flex-col gap-3 sm:gap-4 text-xs sm:text-sm">
                                {/* 🌟 Dynamic Preview Rows */}
                                {globalFeeHeads.length === 0 ? (
                                    <div className="flex-1 flex flex-col items-center justify-center text-muted/50 py-10 text-center gap-3">
                                        <AlertCircle size={32} className="opacity-40" />
                                        <p className="text-xs font-bold tracking-wide">No preview available.</p>
                                    </div>
                                ) : (
                                    <>
                                        <div className="flex-1 flex flex-col gap-3 sm:gap-4 text-xs sm:text-sm">
                                            {/* 🌟 Dynamic Preview Rows */}
                                            {globalFeeHeads.map((headObj, index) => {
                                                const headName = headObj.feeHead;
                                                return (
                                                    <div key={`prev-${headName}-${index}`} className="flex justify-between items-center text-body border-b border-border-soft pb-2 last:border-0">
                                                        <span className="!font-semibold capitalize">{headName}</span>
                                                        <span className="!font-bold text-heading">
                                                            ₹{Number(feeData[headName] || 0).toLocaleString('en-IN')}
                                                        </span>
                                                    </div>
                                                );
                                            })}
                                        </div>

                                        <div className="mt-auto pt-4 sm:pt-5 border-t-2 border-dashed border-border-strong flex flex-col gap-1">
                                            <p className="text-[9px] sm:text-[10px] text-muted !font-bold uppercase tracking-widest">Calculated Total</p>
                                            <p className="text-2xl sm:text-3xl !font-black text-primary">
                                                ₹{previewTotal.toLocaleString('en-IN')}
                                            </p>
                                        </div>
                                    </>
                                )}
                            </div>

                            <div className="mt-auto pt-4 sm:pt-5 border-t-2 border-dashed border-border-strong flex flex-col gap-1">
                                <p className="text-[9px] sm:text-[10px] text-muted !font-bold uppercase tracking-widest">Calculated Total</p>
                                <p className="text-2xl sm:text-3xl !font-black text-primary">
                                    ₹{previewTotal.toLocaleString('en-IN')}
                                </p>
                            </div>
                        </div>

                    </div>
                </div>
            </main>
        </div>
    );
}