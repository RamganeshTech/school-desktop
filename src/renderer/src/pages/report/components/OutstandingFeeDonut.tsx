// src/renderer/src/components/dashboard/components/OutstandingFeeDonut.tsx
import  { useEffect, useState, useCallback } from 'react';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Loader2, PieChart as PieChartIcon } from 'lucide-react';
import { toast } from '@renderer/shared/ui/ToastContext';
import { SearchSelect } from '@renderer/shared/ui/SearchSelect';
import { getAcademicYears } from '@renderer/lib/getAcademicYears';

const COLORS = [
    '#3b82f6', // Blue (Admission)
    '#8b5cf6', // Violet (Term 1)
    '#ec4899', // Pink (Term 2)
    '#84cc16', // Lime Green (Term 3) - Added based on your backend logic
    '#f59e0b', // Amber (Transport)
];

// Custom Tooltip for Recharts
const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
        return (
            <div className="bg-slate-900/90 text-white p-3 rounded-lg shadow-xl text-sm border border-slate-700">
                <span className="!font-semibold">{payload[0].name}:</span>{' '}
                {new Intl.NumberFormat('en-IN', {
                    style: 'currency',
                    currency: 'INR'
                }).format(payload[0].value)}
            </div>
        );
    }
    return null;
};

export default function OutstandingLiabilityWidget({ defaultYear }: { defaultYear: string }) {
    const [schoolId, setSchoolId] = useState<string | null>(null);
    const [academicYear, setAcademicYear] = useState(defaultYear);

    // Data States
    const [outstandingData, setOutstandingData] = useState<{ totalOutstanding: number; breakdown: Record<string, number> } | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    // Sync defaultYear from parent
    useEffect(() => {
        if (defaultYear) {
            setAcademicYear(defaultYear);
        }
    }, [defaultYear]);

    // 1. Fetch School ID
    useEffect(() => {
        window.api.school.getCurrent().then((school: any) => {
            if (school) setSchoolId(school._id);
        });
    }, []);

    // 2. Fetch Data via IPC
    const fetchOutstandingStats = useCallback(async () => {
        if (!schoolId || !academicYear) return;

        setIsLoading(true);
        try {
            const res = await window.api.financeLedger.getOutstandingStats({
                schoolId,
                academicYear
            });

            if (res.ok) {
                setOutstandingData(res.data);
            } else {
                throw new Error(res.message);
            }
        } catch (error: any) {
            console.error(error);
            toast.error(error.message || 'Failed to fetch outstanding stats.');
        } finally {
            setIsLoading(false);
        }
    }, [schoolId, academicYear]);

    useEffect(() => {
        if (schoolId && academicYear) {
            fetchOutstandingStats();
        }
    }, [fetchOutstandingStats, schoolId, academicYear]);

    const breakdown = outstandingData?.breakdown || {};
    const totalDue = outstandingData?.totalOutstanding || 0;

    // Convert breakdown object into an array for Recharts
    const chartData = [
        { name: 'Admission', value: breakdown.admission || 0 },
        { name: 'Term 1', value: breakdown.term1 || 0 },
        { name: 'Term 2', value: breakdown.term2 || 0 },
        { name: 'Term 3', value: breakdown.term3 || 0 },
        { name: 'Transport', value: breakdown.transport || 0 }
    ];

    return (
        <div className="bg-surface p-6 rounded-2xl border border-border flex flex-col min-h-[400px] shadow-sm">
            {/* Header Area with the Dropdown */}
            <div className="flex justify-between items-start !mb-6 shrink-0">
                <div className="flex flex-col gap-1">
                    <h3 className="!font-bold text-heading uppercase tracking-wide text-sm">
                        Outstanding Fees
                    </h3>
                    <p className="text-xs text-muted max-w-[200px] sm:max-w-xs">
                        Track pending term fees and transport dues across the school.
                    </p>
                </div>

                {/* Independent Academic Year Filter */}
                <div className="w-36 sm:w-40 shrink-0">
                    <SearchSelect
                        label=""
                        options={getAcademicYears()}
                        value={academicYear}
                        onChange={(opt) => setAcademicYear(opt.value as string)}
                        placeholder="Select Year..."
                    />
                </div>
            </div>

            {/* Chart Area */}
            <div className="flex-1 relative flex flex-col items-center justify-center min-h-0">
                {isLoading ? (
                    <div className="flex flex-col items-center gap-3 text-muted">
                        <Loader2 className="animate-spin text-primary" size={32} />
                        <span className="text-sm !font-medium">Loading Stats...</span>
                    </div>
                ) : totalDue === 0 ? (
                    <div className="flex flex-col items-center justify-center text-center gap-2 text-muted">
                        <div className="w-12 h-12 rounded-full bg-surface-hover border border-border flex items-center justify-center mx-auto text-xl shadow-sm">
                            <PieChartIcon size={24} className="opacity-50" />
                        </div>
                        <p className="text-sm !font-bold text-heading !mt-2">Zero pending liabilities.</p>
                        <p className="text-xs max-w-[220px]">
                            There are no pending student dues identified for this academic year.
                        </p>
                    </div>
                ) : (
                    <div className="w-full h-[250px] relative">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={chartData}
                                    cx="50%"
                                    cy="45%"
                                    innerRadius={70}
                                    outerRadius={90}
                                    paddingAngle={2}
                                    dataKey="value"
                                    stroke="none"
                                >
                                    {chartData.map((_entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip content={<CustomTooltip />} />
                                <Legend 
                                    verticalAlign="bottom" 
                                    iconType="circle"
                                    wrapperStyle={{ 
                                        fontFamily: 'system-ui', 
                                        fontSize: '12px', 
                                        fontWeight: 500,
                                        paddingTop: '20px'
                                    }} 
                                />
                            </PieChart>
                        </ResponsiveContainer>

                        {/* Center Text overlay */}
                        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none pb-8 gap-0.5">
                            <span className="text-[10px] !font-bold text-muted uppercase">Total Pending</span>
                            <span className="text-xl !font-bold text-danger">
                                {new Intl.NumberFormat('en-US', {
                                    notation: 'compact',
                                    maximumFractionDigits: 1
                                }).format(totalDue)}
                            </span>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}