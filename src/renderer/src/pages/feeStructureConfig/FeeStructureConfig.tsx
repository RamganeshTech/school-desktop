import React, { useState, useEffect, useCallback } from 'react';
import {
    Settings2, Save, PenTool, Keyboard, Plus, Zap, Check,
    School, Receipt, X, Loader2,
    ShieldCheck
} from 'lucide-react';

import { toast } from '../../shared/ui/ToastContext';
import { Button } from '../../shared/ui/Button';
import { SearchSelect } from '../../shared/ui/SearchSelect';
import { AVAILABLE_MODULES } from '@renderer/constants/constants';

// Define strict types matching your backend
type AllowedTerm = 'firstTerm' | 'secondTerm' | 'thirdTerm';

interface FeeHeadItem {
    feeHead: string;
    associatedTerm: AllowedTerm | null;
    isTerm: boolean;
    modules?: string[]; // <-- ADD THIS LINE
}



// Common suggestions for a better UX
const SUGGESTED_HEADS = [
    "admission fee", "first term fee", "second term fee", "transport fee",
    "library fee", "examination fee", "activity fee"
];

const toTitleCase = (str: string) => {
    return str
        .toLowerCase()
        .split(' ')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
};

const TERM_OPTIONS = [
    { label: 'First Term', value: 'firstTerm' },
    { label: 'Second Term', value: 'secondTerm' },
    { label: 'Third Term', value: 'thirdTerm' }
];

export default function FeeStructureConfig() {
    // --- Local State ---
    const [schoolId, setSchoolId] = useState<string | null>(null);
    const [isFetching, setIsFetching] = useState(true);
    const [isSaving, setIsSaving] = useState(false);

    const [editingModulesFor, setEditingModulesFor] = useState<number | null>(null);
    const [feeHeads, setFeeHeads] = useState<FeeHeadItem[]>([]);
    const [newFeeHead, setNewFeeHead] = useState('');

    // --- Data Fetching ---
    const loadConfig = useCallback(async (currentSchoolId: string) => {
        setIsFetching(true);
        try {
            const config = await window.api.feeStructureConfig.getFeeConfig({ schoolId: currentSchoolId });
            setFeeHeads(config?.feeHeads || []);
        } catch (_error: any) {
            // Backend throws an error if config doesn't exist yet. We just silently catch and start fresh.
            setFeeHeads([]);
        } finally {
            setIsFetching(false);
        }
    }, []);

    useEffect(() => {
        window.api.school.getCurrent().then((school: any) => {
            if (!school) {
                setIsFetching(false);
                return;
            }
            setSchoolId(school._id);
            loadConfig(school._id);
        });
    }, [loadConfig]);

    // --- Handlers ---
    const handleAddFeeHead = (headToAdd: string) => {
        const trimmed = headToAdd.trim();
        if (!trimmed) return;

        // Prevent exact duplicates (case-insensitive check)
        const isDuplicate = feeHeads.some(item => item.feeHead.toLowerCase() === trimmed.toLowerCase());
        if (isDuplicate) {
            toast.error(`"${trimmed}" is already in the template.`);
            return;
        }

        // setFeeHeads(prev => [...prev, { feeHead: trimmed, isTerm: false, associatedTerm: null }]);
        setFeeHeads(prev => [...prev, { feeHead: trimmed, isTerm: false, associatedTerm: null, modules: [] }]);
        setNewFeeHead('');
    };

    const handleToggleModule = (headIndex: number, moduleValue: string) => {
        const updated = [...feeHeads];
        const currentModules = updated[headIndex].modules || [];

        if (currentModules.includes(moduleValue)) {
            // Remove if already selected
            updated[headIndex].modules = currentModules.filter(m => m !== moduleValue);
        } else {
            // Add if not selected
            updated[headIndex].modules = [...currentModules, moduleValue];
        }
        setFeeHeads(updated);
    };

    const handleFormSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        handleAddFeeHead(newFeeHead);
    };

    const handleRemoveFeeHead = (indexToRemove: number) => {
        setFeeHeads(prev => prev.filter((_, idx) => idx !== indexToRemove));
    };

    const handleSaveConfig = async () => {
        if (!schoolId) {
            toast.error("School ID is missing.");
            return;
        }

        if (feeHeads.length === 0) {
            if (!window.confirm("You are saving a template with zero fee heads. Proceed?")) return;
        }

        setIsSaving(true);
        try {
            await window.api.feeStructureConfig.upsertFeeConfig({
                schoolId,
                feeHeads,
            });
            toast.success("Fee Structure Template saved successfully!");
            loadConfig(schoolId); // Reload state to ensure sync
        } catch (error: any) {
            toast.error(error?.message || "Failed to save template.");
        } finally {
            setIsSaving(false);
        }
    };

    if (isFetching) {
        return (
            <div className="w-full h-[60vh] flex flex-col items-center justify-center text-muted gap-4">
                <Loader2 className="animate-spin text-primary" size={32} />
                <p className="text-sm !font-bold tracking-wider uppercase animate-pulse">Loading Template...</p>
            </div>
        );
    }

    // return (
    //     <div className="w-full max-w-full mx-auto flex flex-col gap-">

    //         {/* --- HEADER --- */}
    //         <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
    //             <div className="flex flex-col gap-1">
    //                 <h1 className="text-xl !font-bold text-heading flex items-center gap-3">
    //                     <div className="w-9 h-9 rounded-lg bg-primary-soft text-primary flex items-center justify-center shrink-0 border border-primary/20 shadow-sm">
    //                         <Settings2 size={18} />
    //                     </div>
    //                     Fee Structure Configuration
    //                 </h1>
    //                 <p className="text-xs !font-medium text-muted !mt-0.5">
    //                     Design the standard fee receipt structure that will be applied to all classes.
    //                 </p>
    //             </div>

    //             <div className="shrink-0">
    //                 <Button
    //                     variant="primary"
    //                     onClick={handleSaveConfig}
    //                     isLoading={isSaving}
    //                     leftIcon={<Save size={16} />}
    //                     className="w-full md:w-auto shadow-sm"
    //                 >
    //                     Save Template
    //                 </Button>
    //             </div>
    //         </header>

    //         <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start !mt-2">

    //             {/* --- LEFT COLUMN: THE BUILDER --- */}
    //             <div className="lg:col-span-5 flex flex-col gap-6">

    //                 <div className="bg-surface border border-border rounded-xl p-6 shadow-sm flex flex-col gap-6">
    //                     <h3 className="text-xs !font-bold text-heading uppercase tracking-wider flex items-center gap-2">
    //                         <PenTool size={14} className="text-muted" /> Add Category
    //                     </h3>

    //                     <form onSubmit={handleFormSubmit} className="flex flex-col gap-3">
    //                         <div className="relative">
    //                             <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
    //                                 <Keyboard size={16} className="text-muted" />
    //                             </div>
    //                             <input
    //                                 type="text"
    //                                 placeholder="Type custom fee head..."
    //                                 value={newFeeHead}
    //                                 onChange={(e) => setNewFeeHead(e.target.value)}
    //                                 className="w-full bg-background border border-border text-heading !font-medium rounded-lg pl-10 pr-12 py-2.5 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all shadow-inner"
    //                             />
    //                             <button
    //                                 type="submit"
    //                                 disabled={!newFeeHead.trim()}
    //                                 className="absolute inset-y-1.5 right-1.5 w-8 h-8 flex items-center justify-center bg-primary text-white rounded-md hover:bg-primary/90 disabled:opacity-50 transition-colors cursor-pointer"
    //                             >
    //                                 <Plus size={16} />
    //                             </button>
    //                         </div>
    //                     </form>

    //                     {/* Quick Add Chips */}
    //                     <div className="flex flex-col gap-3">
    //                         <p className="text-[10px] !font-bold text-muted uppercase tracking-wider flex items-center gap-1.5">
    //                             <Zap size={12} className="text-amber-500 fill-amber-500" /> Quick Add
    //                         </p>
    //                         <div className="flex flex-wrap gap-2">
    //                             {SUGGESTED_HEADS.map(head => {
    //                                 const isAdded = feeHeads.some(h => h?.feeHead?.toLowerCase() === head.toLowerCase());
    //                                 return (
    //                                     <button
    //                                         key={head}
    //                                         type="button"
    //                                         disabled={isAdded}
    //                                         onClick={() => handleAddFeeHead(head)}
    //                                         className={`flex items-center gap-1.5 px-3 py-1.5 text-xs !font-bold rounded-full border transition-all ${isAdded
    //                                             ? 'bg-background border-border-soft text-muted/40 cursor-not-allowed'
    //                                             : 'bg-surface border-border text-body hover:border-primary hover:text-primary cursor-pointer shadow-sm'
    //                                             }`}
    //                                     >
    //                                         {isAdded ? <Check size={12} /> : <Plus size={12} className="opacity-50" />}
    //                                         {toTitleCase(head)}
    //                                     </button>
    //                                 );
    //                             })}
    //                         </div>
    //                     </div>

    //                 </div>
    //             </div>

    //             {/* --- RIGHT COLUMN: LIVE RECEIPT PREVIEW --- */}
    //             <div className="lg:col-span-7">

    //                 {/* The "Receipt" Card */}
    //                 <div className="bg-surface rounded-xl shadow-md border border-border overflow-hidden relative flex flex-col">

    //                     {/* Decorative Top Border (Like a ticket) */}
    //                     <div className="h-1.5 w-full bg-primary/80 absolute top-0 left-0"></div>

    //                     {/* Receipt Header */}
    //                     <div className="pt-8 pb-5 px-8 border-b border-dashed border-border-strong bg-surface-raised flex items-center justify-between">
    //                         <div className="flex flex-col gap-1">
    //                             <h2 className="text-lg !font-bold text-heading uppercase tracking-wider">Fee Structure</h2>
    //                             <p className="text-[10px] text-muted !font-bold tracking-widest uppercase">STANDARD TEMPLATE PREVIEW</p>
    //                         </div>
    //                         <div className="w-12 h-12 rounded-full border-2 border-border flex items-center justify-center bg-background text-muted/30">
    //                             <School size={20} />
    //                         </div>
    //                     </div>

    //                     {/* Receipt Body (Line Items) */}
    //                     <div className="p-6 min-h-[300px] flex flex-col gap-4">

    //                         <div className="flex items-center justify-between pb-2 border-b-2 border-border-strong">
    //                             <span className="text-[10px] !font-bold text-muted uppercase tracking-widest">Fee Heads</span>
    //                             <span className="text-[10px] !font-bold text-muted uppercase tracking-widest">Configuration</span>
    //                         </div>

    //                         {feeHeads.length === 0 ? (
    //                             <div className="flex-1 flex flex-col items-center justify-center text-muted/40 py-12">
    //                                 <Receipt size={48} className="!mb-4 opacity-20" />
    //                                 <p className="text-sm !font-bold tracking-wide">Template is empty. Add categories from the left.</p>
    //                             </div>
    //                         ) : (
    //                             <div className="flex flex-col gap-3">
    //                                 {feeHeads.map((head, index) => (
    //                                     <div
    //                                         key={`${head.feeHead}-${index}`}
    //                                         className="group relative flex flex-col gap-3 py-3.5 px-4 bg-background border border-border rounded-xl transition-colors hover:border-primary/30 shadow-sm"
    //                                     >
    //                                         {/* --- TOP ROW: Dot, Title, and Delete Button --- */}
    //                                         <div className="flex items-center justify-between">
    //                                             <div className="flex items-center gap-3">
    //                                                 <span className="w-1.5 h-1.5 rounded-full bg-primary/50 shrink-0"></span>
    //                                                 <span className="text-sm !font-bold text-heading">
    //                                                     {toTitleCase(head?.feeHead || "")}
    //                                                 </span>
    //                                             </div>

    //                                             <button
    //                                                 onClick={() => handleRemoveFeeHead(index)}
    //                                                 className="cursor-pointer w-7 h-7 flex items-center justify-center bg-danger-soft text-danger border border-danger/10 rounded-md hover:bg-danger hover:text-white transition-all shadow-sm shrink-0"
    //                                                 title="Remove from template"
    //                                             >
    //                                                 <X size={14} />
    //                                             </button>
    //                                         </div>

    //                                         {/* --- BOTTOM ROW: Controls (Checkbox & Dropdown) --- */}
    //                                         <div className="flex flex-col sm:flex-row sm:items-center gap-4 pl-4 border-l-2 border-border-soft ml-0.5 !mt-1">

    //                                             {/* 1. Variable Color Checkbox */}
    //                                             <label className="flex items-center gap-2.5 cursor-pointer text-[11px] !font-bold text-muted uppercase tracking-wider select-none shrink-0">
    //                                                 <input
    //                                                     type="checkbox"
    //                                                     checked={head.isTerm}
    //                                                     onChange={(e) => {
    //                                                         const updated = [...feeHeads];
    //                                                         updated[index].isTerm = e.target.checked;
    //                                                         if (!e.target.checked) updated[index].associatedTerm = null;
    //                                                         setFeeHeads(updated);
    //                                                     }}
    //                                                     className="w-4 h-4 rounded text-primary bg-surface border-border accent-primary focus:ring-primary/20 transition-all cursor-pointer"
    //                                                 />
    //                                                 Term Based Fee
    //                                             </label>

    //                                             {/* 2. Search Select (Only shows if checked) */}
    //                                             {head.isTerm && (
    //                                                 <div className="w-full sm:w-48 animate-in fade-in slide-in-from-left-2 duration-200">
    //                                                     <SearchSelect
    //                                                         label=""
    //                                                         options={TERM_OPTIONS}
    //                                                         value={head.associatedTerm || ""}
    //                                                         onChange={(opt: any) => {
    //                                                             const updated = [...feeHeads];
    //                                                             updated[index].associatedTerm = opt?.value || null;
    //                                                             setFeeHeads(updated);
    //                                                         }}
    //                                                         placeholder="Select Term..."
    //                                                     />
    //                                                 </div>
    //                                             )}
    //                                         </div>

    //                                         {/* --- MODULES SELECTION ROW --- */}
    //                                         <div className="flex flex-col gap-2 mt-2 pt-3 border-t border-border-soft">
    //                                             <div className="flex items-center justify-between">
    //                                                 <div className="flex items-center gap-1.5 text-[11px] !font-bold text-muted uppercase tracking-wider">
    //                                                     <ShieldCheck size={14} className="text-primary" />
    //                                                     Unlocked Modules
    //                                                 </div>
    //                                                 <button
    //                                                     type="button"
    //                                                     onClick={() => setEditingModulesFor(editingModulesFor === index ? null : index)}
    //                                                     className="flex items-center gap-1 text-[10px] !font-bold uppercase tracking-wider text-muted hover:text-primary transition-colors cursor-pointer"
    //                                                 >
    //                                                     {editingModulesFor === index ? (
    //                                                         <>Done <Check size={12} /></>
    //                                                     ) : (
    //                                                         <>Edit <PenTool size={12} /></>
    //                                                     )}
    //                                                 </button>
    //                                             </div>

    //                                             {editingModulesFor === index ? (
    //                                                 <div className="flex flex-wrap gap-2 animate-in fade-in zoom-in-95 duration-150">
    //                                                     {AVAILABLE_MODULES.map((mod) => {
    //                                                         const isSelected = (head.modules || []).includes(mod.value);
    //                                                         return (
    //                                                             <button
    //                                                                 key={mod.value}
    //                                                                 type="button"
    //                                                                 onClick={() => handleToggleModule(index, mod.value)}
    //                                                                 className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold tracking-wide uppercase border transition-all cursor-pointer shadow-xs ${isSelected
    //                                                                         ? 'bg-primary text-primary-foreground border-primary shadow-sm'
    //                                                                         : 'bg-surface-raised border-border text-muted-foreground hover:border-primary/50 hover:text-foreground'
    //                                                                     }`}
    //                                                             >
    //                                                                 {isSelected && <Check size={12} className="stroke-[3]" />}
    //                                                                 {mod.label}
    //                                                             </button>
    //                                                         );
    //                                                     })}
    //                                                 </div>
    //                                             ) : (
    //                                                 <div className="flex flex-wrap gap-1.5">
    //                                                     {(!head.modules || head.modules.length === 0) ? (
    //                                                         <span className="text-[10px] text-muted !font-medium">No modules selected</span>
    //                                                     ) : (
    //                                                         head.modules.map(modValue => {
    //                                                             const modLabel = AVAILABLE_MODULES.find(m => m.value === modValue)?.label || modValue;
    //                                                             return (
    //                                                                 <span key={modValue} className="px-2 py-0.5 rounded text-[9px] !font-bold uppercase tracking-wider bg-surface-raised border border-border text-heading shadow-sm">
    //                                                                     {modLabel}
    //                                                                 </span>
    //                                                             )
    //                                                         })
    //                                                     )}
    //                                                 </div>
    //                                             )}
    //                                         </div>
    //                                     </div>
    //                                 ))}
    //                             </div>
    //                         )}
    //                     </div>

    //                     {/* Receipt Footer */}
    //                     <div className="bg-surface-raised border-t border-border p-6 flex items-center justify-between !mt-auto">
    //                         <span className="text-[11px] !font-bold text-muted uppercase tracking-widest">Total Categories</span>
    //                         <span className="text-xl !font-bold text-heading">{feeHeads.length}</span>
    //                     </div>

    //                 </div>
    //             </div>

    //         </div>
    //     </div>
    // );



    return (
    <div className="w-full max-w-full mx-auto flex flex-col gap-6">

        {/* --- HEADER --- */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-col gap-1">
                <h1 className="text-xl !font-bold text-heading flex items-center gap-3">
                    <div className="w-9 h-9 rounded-md bg-primary-soft text-primary flex items-center justify-center shrink-0 border border-border">
                        <Settings2 size={18} />
                    </div>
                    Fee Structure Configuration
                </h1>
                <p className="text-xs !font-medium text-muted !mt-0.5">
                    Design the standard fee receipt structure that will be applied to all classes.
                </p>
            </div>

            <div className="shrink-0">
                <Button
                    variant="primary"
                    onClick={handleSaveConfig}
                    isLoading={isSaving}
                    leftIcon={<Save size={16} />}
                    className="w-full md:w-auto"
                >
                    Save Template
                </Button>
            </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

            {/* --- LEFT COLUMN: THE BUILDER --- */}
            <div className="lg:col-span-5 flex flex-col gap-6">

                <div className="bg-surface border border-border rounded-md p-5 flex flex-col gap-5">
                    <h3 className="text-xs !font-bold text-heading uppercase tracking-wider flex items-center gap-2">
                        <PenTool size={13} className="text-muted" /> Add Category
                    </h3>

                    <form onSubmit={handleFormSubmit} className="flex flex-col gap-3">
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <Keyboard size={16} className="text-muted" />
                            </div>
                            <input
                                type="text"
                                placeholder="Type custom fee head..."
                                value={newFeeHead}
                                onChange={(e) => setNewFeeHead(e.target.value)}
                                className="w-full bg-surface border border-border text-heading !font-medium rounded-md pl-10 pr-12 py-2.5 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
                            />
                            <button
                                type="submit"
                                disabled={!newFeeHead.trim()}
                                className="absolute inset-y-1.5 right-1.5 w-8 h-8 flex items-center justify-center bg-primary text-inverse rounded disabled:opacity-40 hover:bg-primary-hover transition-colors cursor-pointer"
                            >
                                <Plus size={16} />
                            </button>
                        </div>
                    </form>

                    {/* Quick Add Chips */}
                    <div className="flex flex-col gap-3">
                        <p className="text-[10px] !font-bold text-muted uppercase tracking-wider flex items-center gap-1.5">
                            <Zap size={12} className="text-warning" /> Quick Add
                        </p>
                        <div className="flex flex-wrap gap-2">
                            {SUGGESTED_HEADS.map(head => {
                                const isAdded = feeHeads.some(h => h?.feeHead?.toLowerCase() === head.toLowerCase());
                                return (
                                    <button
                                        key={head}
                                        type="button"
                                        disabled={isAdded}
                                        onClick={() => handleAddFeeHead(head)}
                                        className={`flex items-center gap-1.5 px-2.5 py-1 text-xs !font-semibold rounded border transition-colors ${isAdded
                                            ? 'bg-surface border-border-soft text-subtle cursor-not-allowed'
                                            : 'bg-surface border-border text-body hover:border-primary hover:text-primary cursor-pointer'
                                            }`}
                                    >
                                        {isAdded ? <Check size={11} /> : <Plus size={11} className="opacity-50" />}
                                        {toTitleCase(head)}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                </div>
            </div>

            {/* --- RIGHT COLUMN: LIVE RECEIPT PREVIEW --- */}
            <div className="lg:col-span-7">

                <div className="bg-surface rounded-md border border-border overflow-hidden relative flex flex-col">

                    <div className="h-1 w-full bg-primary absolute top-0 left-0"></div>

                    {/* Header */}
                    <div className="pt-7 pb-4 px-6 border-b border-border bg-surface flex items-center justify-between">
                        <div className="flex flex-col gap-1">
                            <h2 className="text-base !font-bold text-heading uppercase tracking-wide">Fee Structure</h2>
                            <p className="text-[10px] text-muted !font-semibold tracking-widest uppercase">Standard Template Preview</p>
                        </div>
                        <div className="w-10 h-10 rounded border border-border flex items-center justify-center bg-surface text-subtle">
                            <School size={18} />
                        </div>
                    </div>

                    {/* Body */}
                    <div className="p-5 min-h-[300px] flex flex-col gap-3">

                        <div className="flex items-center justify-between pb-2 border-b border-border">
                            <span className="text-[10px] !font-bold text-muted uppercase tracking-widest">Fee Heads</span>
                            <span className="text-[10px] !font-bold text-muted uppercase tracking-widest">Configuration</span>
                        </div>

                        {feeHeads.length === 0 ? (
                            <div className="flex-1 flex flex-col items-center justify-center text-subtle py-12">
                                <Receipt size={40} className="!mb-3 opacity-30" />
                                <p className="text-sm !font-semibold">Template is empty. Add categories from the left.</p>
                            </div>
                        ) : (
                            <div className="flex flex-col gap-2.5">
                                {feeHeads.map((head, index) => (
                                    <div
                                        key={`${head.feeHead}-${index}`}
                                        className="group relative flex flex-col gap-3 py-3.5 px-4 bg-surface border border-border rounded-md transition-colors hover:border-primary/40"
                                    >
                                        {/* Title row */}
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-2.5">
                                                <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0"></span>
                                                <span className="text-sm !font-bold text-heading">
                                                    {toTitleCase(head?.feeHead || "")}
                                                </span>
                                            </div>

                                            <button
                                                onClick={() => handleRemoveFeeHead(index)}
                                                className="cursor-pointer w-6 h-6 flex items-center justify-center bg-surface text-danger border border-border rounded hover:bg-danger-soft hover:border-danger/30 transition-colors shrink-0"
                                                title="Remove from template"
                                            >
                                                <X size={13} />
                                            </button>
                                        </div>

                                        {/* Controls row */}
                                        <div className="flex flex-col sm:flex-row sm:items-center gap-4 pl-4 border-l-2 border-border-soft ml-0.5">
                                            <label className="flex items-center gap-2 cursor-pointer text-[11px] !font-bold text-muted uppercase tracking-wider select-none shrink-0">
                                                <input
                                                    type="checkbox"
                                                    checked={head.isTerm}
                                                    onChange={(e) => {
                                                        const updated = [...feeHeads];
                                                        updated[index].isTerm = e.target.checked;
                                                        if (!e.target.checked) updated[index].associatedTerm = null;
                                                        setFeeHeads(updated);
                                                    }}
                                                    className="w-3.5 h-3.5 rounded text-primary bg-surface border-border accent-primary cursor-pointer"
                                                />
                                                Term Based Fee
                                            </label>

                                            {head.isTerm && (
                                                <div className="w-full sm:w-48">
                                                    <SearchSelect
                                                        label=""
                                                        options={TERM_OPTIONS}
                                                        value={head.associatedTerm || ""}
                                                        onChange={(opt: any) => {
                                                            const updated = [...feeHeads];
                                                            updated[index].associatedTerm = opt?.value || null;
                                                            setFeeHeads(updated);
                                                        }}
                                                        placeholder="Select Term..."
                                                    />
                                                </div>
                                            )}
                                        </div>

                                        {/* --- MODULES — Atlassian/Jira-style labels --- */}
                                        <div className="flex flex-col gap-2 mt-1 pt-3 border-t border-border-soft">
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-1.5 text-[11px] !font-bold text-muted uppercase tracking-wider">
                                                    <ShieldCheck size={13} className="text-primary" />
                                                    Unlocked Modules
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => setEditingModulesFor(editingModulesFor === index ? null : index)}
                                                    className="flex items-center gap-1 text-[10px] !font-bold uppercase tracking-wider text-muted hover:text-primary transition-colors cursor-pointer"
                                                >
                                                    {editingModulesFor === index ? (
                                                        <>Done <Check size={11} /></>
                                                    ) : (
                                                        <>Edit <PenTool size={11} /></>
                                                    )}
                                                </button>
                                            </div>

                                            {editingModulesFor === index ? (
                                                <div className="flex flex-wrap gap-1.5">
                                                    {AVAILABLE_MODULES.map((mod) => {
                                                        const isSelected = (head.modules || []).includes(mod.value);
                                                        return (
                                                            <button
                                                                key={mod.value}
                                                                type="button"
                                                                onClick={() => handleToggleModule(index, mod.value)}
                                                                className={`flex items-center gap-1 px-2 py-1 rounded-sm text-[10px] !font-bold tracking-wide uppercase border transition-colors cursor-pointer ${isSelected
                                                                        ? 'bg-primary text-inverse border-primary'
                                                                        : 'bg-surface border-border text-muted hover:border-primary/50 hover:text-primary'
                                                                    }`}
                                                            >
                                                                {isSelected && <Check size={10} className="stroke-[3]" />}
                                                                {mod.label}
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            ) : (
                                                <div className="flex flex-wrap gap-1.5">
                                                    {(!head.modules || head.modules.length === 0) ? (
                                                        <span className="text-[10px] text-subtle !font-medium">No modules selected</span>
                                                    ) : (
                                                        head.modules.map(modValue => {
                                                            const modLabel = AVAILABLE_MODULES.find(m => m.value === modValue)?.label || modValue;
                                                            return (
                                                                <span
                                                                    key={modValue}
                                                                    className="px-2 py-0.5 rounded-sm text-[10px] !font-bold uppercase tracking-wide bg-primary-soft text-primary border border-primary/20"
                                                                >
                                                                    {modLabel}
                                                                </span>
                                                            )
                                                        })
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Footer */}
                    <div className="bg-surface border-t border-border p-5 flex items-center justify-between !mt-auto">
                        <span className="text-[11px] !font-bold text-muted uppercase tracking-widest">Total Categories</span>
                        <span className="text-xl !font-bold text-heading">{feeHeads.length}</span>
                    </div>

                </div>
            </div>

        </div>
    </div>
);
}