import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation, Outlet } from 'react-router-dom';
import {
    Coins, Layers, X, Loader2, School, Edit,
    UserPlus, GraduationCap, AlertCircle,
    Lock
} from 'lucide-react';
import { authStore } from '@renderer/state/authStore';

// Define the type locally since we aren't importing the API hook anymore
interface FeeHeadItem {
    feeHead: string;
    associatedTerm: 'firstTerm' | 'secondTerm' | 'thirdTerm' | null;
    isTerm: boolean;
}

export default function FeeStructureMain() {
    const navigate = useNavigate();
    const location = useLocation();

    const canGet = authStore.can('feeStructureConfig', 'get');
    const canCreate = authStore.can('feeStructureConfig', 'create');
    const canUpdate = authStore.can('feeStructureConfig', 'update');
    const canEdit = canCreate || canUpdate;

    // --- State ---
    const [schoolId, setSchoolId] = useState<string | null>(null);
    const [classesData, setClassesData] = useState<any[]>([]);
    const [globalFeeHeads, setGlobalFeeHeads] = useState<FeeHeadItem[]>([]);

    const [selectedClassId, setSelectedClassId] = useState<string>('');
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

    const [feeStructures, setFeeStructures] = useState<any[]>([]);

    // Loading States
    const [isClassesLoading, setIsClassesLoading] = useState(true);
    const [isFeesLoading, setIsFeesLoading] = useState(false);

    // --- Initial Data Fetching (School, Classes, Master Config) ---
    useEffect(() => {
        let mounted = true;

        if (!authStore.can('feeStructureConfig', 'get')) {
            setIsClassesLoading(false);
            return;
        }

        window.api.school.getCurrent().then((school: any) => {
            if (!mounted || !school) {
                setIsClassesLoading(false);
                return;
            }
            setSchoolId(school._id);

            // Fetch Classes
            window.api.class.getAll(school._id)
                .then((classes: any[]) => {
                    if (mounted) {
                        setClassesData(classes || []);
                        if (classes && classes.length > 0) {
                            setSelectedClassId(classes[0]._id);
                        }
                    }
                })
                .catch(() => console.error("Failed to load classes"))
                .finally(() => {
                    if (mounted) setIsClassesLoading(false);
                });

            // Fetch Master Fee Config
            window.api.feeStructureConfig.getFeeConfig({ schoolId: school._id })
                .then((config: any) => {
                    if (mounted) setGlobalFeeHeads(config?.feeHeads || []);
                })
                .catch(() => {
                    // It's normal for this to fail if no config exists yet
                    if (mounted) setGlobalFeeHeads([]);
                });
        });

        return () => { mounted = false; };
    }, []);

    // --- Fetch Fee Structures on Class Selection ---
    useEffect(() => {
        if (!schoolId || !selectedClassId) return;
        if (location.pathname.includes('single')) return; // don't refetch while child route is active


        let mounted = true;
        setIsFeesLoading(true);

        window.api.feeStructure.getFeeStructureByClass({ schoolId, classId: selectedClassId })
            .then((data: any) => {
                if (mounted) setFeeStructures(data || []);
            })
            .catch((err: any) => {
                console.error(err);
                if (mounted) setFeeStructures([]);
            })
            .finally(() => {
                if (mounted) setIsFeesLoading(false);
            });

        return () => { mounted = false; };
        }, [schoolId, selectedClassId, location?.pathname]);

    // 🌟 Prevent .find() crashes if the backend returns an empty object instead of an array
    const newFeeData = useMemo(() => Array.isArray(feeStructures) ? feeStructures.find((f: any) => f.type === 'new') : null, [feeStructures]);
    const oldFeeData = useMemo(() => Array.isArray(feeStructures) ? feeStructures.find((f: any) => f.type === 'old') : null, [feeStructures]);

    const isChild = location.pathname.includes("single");
    if (isChild) {
        return <Outlet />;
    }

    return (
        <div className="w-full h-full flex flex-col p-2 gap-4 overflow-hidden">

            {/* --- Header --- */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 shrink-0 px-2">
                <div className="flex flex-col gap-1">
                    <h1 className="text-xl lg:text-2xl !font-bold text-heading flex items-center gap-3">
                        <Coins className="text-primary" size={24} />
                        Fee Structure Configuration
                    </h1>
                    <p className="text-xs lg:text-sm text-muted !font-medium mt-1">
                        Manage academic fee structures per class for New and Old students.
                    </p>
                </div>

                {/* Mobile Class Selector Toggle Button */}
                <div className="w-full sm:w-auto lg:hidden">
                    <button
                        className="w-full flex items-center justify-center gap-2 px-4 py-2 border border-border rounded-lg text-sm !font-bold text-heading bg-surface hover:bg-surface-hover transition-colors shadow-sm"
                        onClick={() => setIsMobileMenuOpen(true)}
                    >
                        <Layers size={16} />
                        Select Class
                    </button>
                </div>
            </div>

            {/* --- 80/20 Main Layout --- */}
            {!canGet ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center text-muted h-[calc(100%-80px)]">
                    <div className="w-16 h-16 rounded-full bg-surface-hover border border-border flex items-center justify-center mb-4 shadow-sm">
                        <Lock size={28} className="opacity-50" />
                    </div>
                    <p className="!font-bold text-heading text-lg mb-1">Access Restricted</p>
                    <p className="text-sm">You do not have permission to view class fee structures.</p>
                </div>
            ) : (
                <div className="flex flex-col lg:flex-row gap-4 sm:gap-5 h-[calc(100%-80px)] relative">

                    {/* MOBILE OVERLAY */}
                    {isMobileMenuOpen && (
                        <div
                            className="fixed inset-0 bg-black/40 z-30 lg:hidden backdrop-blur-sm transition-opacity"
                            onClick={() => setIsMobileMenuOpen(false)}
                        />
                    )}

                    {/* LEFT PANEL (20%): Class List */}
                    <div className={`
                    fixed inset-y-0 left-0 z-30 w-[280px] bg-surface border-r border-border shadow-2xl flex flex-col transition-transform duration-300 ease-in-out
                    lg:static lg:w-1/4 xl:w-1/5 lg:shrink-0 lg:rounded-xl lg:shadow-sm lg:translate-x-0 lg:border
                    ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
                `}>
                        <div className="p-4 border-b border-border bg-surface-raised flex justify-between items-center lg:block shrink-0">
                            <h3 className="!font-bold text-heading text-sm uppercase tracking-wider">Select Class</h3>
                            <button
                                className="lg:hidden text-muted hover:text-danger p-1 transition-colors"
                                onClick={() => setIsMobileMenuOpen(false)}
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto custom-scrollbar p-2 flex flex-col gap-1">
                            {isClassesLoading ? (
                                <div className="flex justify-center py-10">
                                    <Loader2 className="animate-spin text-primary" size={24} />
                                </div>
                            ) : (
                                classesData?.map((cls: any) => (
                                    <button
                                        key={cls._id}
                                        onClick={() => {
                                            setSelectedClassId(cls._id);
                                            setIsMobileMenuOpen(false);
                                        }}
                                        className={`w-full text-left px-3 sm:px-4 py-2.5 sm:py-3 rounded-lg text-sm !font-semibold transition-all cursor-pointer ${selectedClassId === cls._id
                                            ? 'bg-primary-soft text-primary border border-primary/30 shadow-sm'
                                            : 'text-muted hover:text-heading hover:bg-surface-hover border border-transparent'
                                            }`}
                                    >
                                        Class {cls.name}
                                    </button>
                                ))
                            )}
                        </div>
                    </div>

                    {/* RIGHT PANEL (80%): Fee Details */}
                    <div className="flex-1 w-full lg:w-3/4 xl:w-4/5 bg-surface border border-border rounded-xl shadow-sm flex flex-col overflow-hidden">
                        {!selectedClassId ? (
                            <div className="flex-1 flex flex-col items-center justify-center text-muted p-4 text-center">
                                <School size={48} className="mb-3 opacity-20" />
                                <p className="text-sm !font-medium">Select a class from the menu to view fee structures.</p>
                            </div>
                        ) : isFeesLoading ? (
                            <div className="flex-1 flex items-center justify-center">
                                <Loader2 className="animate-spin text-primary" size={32} />
                            </div>
                        ) : (
                            <div className="flex flex-col h-full overflow-hidden">

                                {/* COMPACT RIGHT HEADER */}
                                <div className="p-4 sm:p-5 border-b border-border flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-surface-raised shrink-0">
                                    <div className="flex flex-col gap-0.5">
                                        <h2 className="text-lg sm:text-xl !font-bold text-heading">
                                            Class {classesData?.find((c: any) => c._id === selectedClassId)?.name || 'Data'}
                                        </h2>
                                        <p className="text-[11px] sm:text-xs text-muted !font-medium">Current mapped fee structures for this academic level.</p>
                                    </div>
                                    {canEdit && (
                                        <button
                                            onClick={() => navigate(`single/${selectedClassId}`)}
                                            className="flex items-center justify-center gap-2 px-4 py-2.5 bg-primary text-white rounded-lg text-xs sm:text-sm !font-bold shadow-sm w-full sm:w-auto hover:bg-primary/90 transition-colors shrink-0"
                                        >
                                            <Edit size={16} />
                                            Manage Structure
                                        </button>
                                    )}
                                </div>

                                {/* --- COMPACT CARD GRID --- */}
                                <div className="flex-1 overflow-y-auto p-4 sm:p-6 custom-scrollbar">
                                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-6 h-auto">
                                        <FeeCard
                                            type="New"
                                            data={newFeeData}
                                            globalFeeHeads={globalFeeHeads}
                                            icon={<UserPlus size={16} />}
                                            colorClass="text-primary"
                                            bgClass="bg-primary-soft"
                                        />
                                        <FeeCard
                                            type="Old"
                                            data={oldFeeData}
                                            globalFeeHeads={globalFeeHeads}
                                            icon={<GraduationCap size={16} />}
                                            colorClass="text-primary"
                                            bgClass="bg-primary-soft"
                                        />
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

// --- Helper Component: Compact & Scrollable FeeCard ---
interface FeeCardProps {
    type: string;
    data: any;
    icon: React.ReactNode;
    colorClass: string;
    bgClass: string;
    globalFeeHeads: FeeHeadItem[];
}

function FeeCard({ type, data, icon, colorClass, bgClass, globalFeeHeads }: FeeCardProps) {
    const hasConfiguredHeads = globalFeeHeads.length > 0;

    return (
        <div className="border border-border rounded-xl flex flex-col shadow-sm bg-surface max-h-[450px] xl:max-h-none h-fit xl:h-full overflow-hidden">

            <div className={`p-3 sm:p-4 border-b border-border flex items-center gap-3 shrink-0 ${bgClass}`}>
                <div className={`w-8 h-8 rounded-full bg-surface flex items-center justify-center shadow-sm ${colorClass}`}>
                    {icon}
                </div>
                <div className="flex flex-col">
                    <h3 className={`!font-bold text-sm sm:text-base uppercase tracking-wider ${colorClass}`}>{type} Students</h3>
                    <p className="text-[10px] text-muted !font-bold tracking-wider mt-0.5">FEE BREAKDOWN</p>
                </div>
            </div>

            {/* Inner scroll area just in case fee list is massive */}
            <div className="p-3 sm:p-5 flex-1 flex flex-col overflow-y-auto custom-scrollbar">
                {!hasConfiguredHeads ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-muted py-6 gap-2">
                        <AlertCircle size={24} className="opacity-40" />
                        <p className="text-sm !font-bold tracking-wide">Not Configured Yet</p>
                    </div>
                ) : (
                    <div className="flex flex-col h-full gap-4">
                        <div className="flex flex-col">
                            {/* 🌟 Loop through GLOBAL heads, not the class data directly */}
                            {globalFeeHeads.map((headObj, index) => {
                                const headName = headObj.feeHead;
                                // Match the amount from the class data, default to 0 if it doesn't exist
                                const amount = data?.feeHeads?.[headName] || 0;

                                return (
                                    <FeeRow
                                        key={`${headName}-${index}`} // Safe key
                                        label={headName}
                                        amount={amount}
                                    />
                                );
                            })}
                        </div>

                        <div className="mt-auto pt-3 border-t-2 border-border-strong flex justify-between items-center shrink-0">
                            <span className="!font-bold text-heading uppercase text-[10px] sm:text-xs tracking-widest">Total Master Fee</span>
                            <span className="text-lg sm:text-xl !font-black text-heading">
                                ₹{(data?.totalAmount || 0)?.toLocaleString('en-IN')}
                            </span>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

// --- Helper Component: Improved FeeRow with Dividers ---
function FeeRow({ label, amount }: { label: string, amount: number }) {
    return (
        <div className="flex justify-between items-center py-2.5 border-b border-border-soft last:border-0">
            <span className="text-xs sm:text-sm text-body !font-semibold capitalize">{label}</span>
            <span className="text-xs sm:text-sm !font-bold text-heading">
                ₹{(amount || 0).toLocaleString('en-IN')}
            </span>
        </div>
    );
}