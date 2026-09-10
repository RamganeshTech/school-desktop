import  { useEffect, useState, useCallback } from 'react';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Loader2, Coins } from 'lucide-react';
import { toast } from '@renderer/shared/ui/ToastContext';
import { SearchSelect } from '@renderer/shared/ui/SearchSelect';
import { getAcademicYears } from '@renderer/lib/getAcademicYears';

const COLORS = [
    '#10b981', // Success Green (Term 1)
    '#3b82f6', // Blue (Term 2)
    '#8b5cf6', // Purple (Term 3)
    '#f59e0b', // Orange (Other)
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

export default function CollectedFeesWidget({ defaultYear }: { defaultYear: string }) {
    const [schoolId, setSchoolId] = useState<string | null>(null);
    const [academicYear, setAcademicYear] = useState(defaultYear);

    // Data States
    const [collectedData, setCollectedData] = useState<{ totalCollected: number; breakdown: Record<string, number> } | null>(null);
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
    const fetchCollectedStats = useCallback(async () => {
        if (!schoolId || !academicYear) return;

        setIsLoading(true);
        try {
            const res = await window.api.financeLedger.getCollectedFeesStats({
                schoolId,
                academicYear
            });

            if (res.ok) {
                setCollectedData(res.data);
            } else {
                throw new Error(res.message);
            }
        } catch (error: any) {
            console.error(error);
            toast.error(error.message || 'Failed to fetch collected fees stats.');
        } finally {
            setIsLoading(false);
        }
    }, [schoolId, academicYear]);

    useEffect(() => {
        if (schoolId && academicYear) {
            fetchCollectedStats();
        }
    }, [fetchCollectedStats, schoolId, academicYear]);

    const breakdown = collectedData?.breakdown || {};
    const totalCollected = collectedData?.totalCollected || 0;

    // Convert breakdown object into an array for Recharts
    const chartData = Object.entries(breakdown).map(([name, value]) => ({
        name,
        value
    }));

    return (
        <div className="bg-surface p-6 rounded-2xl border border-border flex flex-col min-h-[400px] shadow-sm">
            {/* Header */}
            <div className="flex justify-between items-start !mb-6">
                <div>
                    <h3 className="!font-bold text-heading uppercase tracking-wide text-sm flex items-center gap-2">
                        Collected Fees
                    </h3>
                    <p className="text-xs text-muted !mt-1 max-w-[200px] sm:max-w-xs">
                        See exactly how much money has been paid across major fee categories.
                    </p>
                </div>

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
            <div className="flex-1 relative flex flex-col items-center justify-center">
                {isLoading ? (
                    <div className="flex flex-col items-center gap-3 text-muted">
                        <Loader2 className="animate-spin text-primary" size={32} />
                        <span className="text-sm !font-medium">Loading Stats...</span>
                    </div>
                ) : totalCollected === 0 ? (
                    <div className="text-center space-y-2">
                        <div className="w-12 h-12 rounded-full bg-surface-hover border border-border flex items-center justify-center mx-auto text-xl shadow-sm text-muted">
                            <Coins size={24} />
                        </div>
                        <h4 className="text-sm !font-bold text-heading !mt-3">No Collections Yet</h4>
                        <p className="text-xs text-muted max-w-[200px] mx-auto">
                            No payments have been recorded for this academic year.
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

                        {/* Center Text displaying the Total Amount */}
                        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none pb-8">
                            <span className="text-[10px] !font-bold text-muted uppercase tracking-wider">Total Received</span>
                            <span className="text-xl !font-bold text-heading">
                                {new Intl.NumberFormat('en-US', {
                                    notation: 'compact',
                                    maximumFractionDigits: 1
                                }).format(totalCollected)}
                            </span>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}