import { useState, useMemo, useEffect, useCallback } from 'react';
import {
    LineChart as RechartsLineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer
} from 'recharts';
import { Calendar, LineChart as LineChartIcon, Loader2 } from 'lucide-react';
import { toast } from '@renderer/shared/ui/ToastContext';

interface TimelinePoint {
    date: string;
    income: number;
    expense: number;
}

// Formatters
const formatDate = (date: Date) => date.toISOString().split('T')[0];
const displayFormat = (dateStr: string) => {
    if (!dateStr) return 'mm/dd/yyyy';
    const [year, month, day] = dateStr.split('-');
    return `${day}/${month}/${year}`;
};

// Zero-Padding Engine
const generatePaddedData = (data: any[], range: string, customStart: string, customEnd: string) => {
    if (!data || data.length === 0) return [];

    let start = new Date();
    let end = new Date();
    let isMonthFormat = false;

    switch (range) {
        case '30d':
            start.setDate(end.getDate() - 30);
            break;
        case 'year':
            start = new Date(end.getFullYear(), 0, 1);
            isMonthFormat = true;
            break;
        case 'month':
            start = new Date(end.getFullYear(), end.getMonth(), 1);
            break;
        case 'all':
            start = new Date(data[0].dateLabel || data[0].date);
            isMonthFormat = true;
            break;
        case 'custom': {
            start = new Date(customStart);
            end = new Date(customEnd);
            const diffDays = Math.ceil(Math.abs(end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
            if (diffDays > 90) isMonthFormat = true;
            break;
        }
    }

    // const dataMap = new Map(data.map((item) => [item.date, item]));
    // const paddedData = [];


    const dataMap = new Map<string, TimelinePoint>(
        data.map((item: any) => [item.date || item.dateLabel, item])
    );
    const paddedData: TimelinePoint[] = [];

    let current = new Date(start);
    if (isMonthFormat) current.setDate(1);

    while (
        current <= end ||
        (isMonthFormat && current.getFullYear() === end.getFullYear() && current.getMonth() === end.getMonth())
    ) {
        const yyyy = current.getFullYear();
        const mm = String(current.getMonth() + 1).padStart(2, '0');
        const dd = String(current.getDate()).padStart(2, '0');

        const dateKey = isMonthFormat ? `${yyyy}-${mm}` : `${yyyy}-${mm}-${dd}`;

        paddedData.push(
            dataMap.get(dateKey) || { date: dateKey, income: 0, expense: 0 }
        );

        if (isMonthFormat) {
            current.setMonth(current.getMonth() + 1);
        } else {
            current.setDate(current.getDate() + 1);
        }
    }

    return paddedData;
};

// Custom Tooltip for Recharts
const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
        return (
            <div className="bg-slate-900/90 text-white p-3 rounded-lg shadow-xl text-sm border border-slate-700">
                <p className="!font-bold !mb-2 border-b border-slate-700 pb-1">{label}</p>
                {payload.map((entry: any, index: number) => (
                    <div key={index} className="flex items-center gap-2 !mt-1">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }}></div>
                        <span className="text-slate-300">{entry.name}:</span>
                        <span className="!font-semibold">
                            {new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(entry.value)}
                        </span>
                    </div>
                ))}
            </div>
        );
    }
    return null;
};

export default function CashFlowTimelineWidget() {
    const [schoolId, setSchoolId] = useState<string | null>(null);
    const [range, setRange] = useState<'all' | '30d' | 'month' | 'year' | 'custom'>('month');

    // Custom Date States
    const today = new Date();
    const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
    const [startDate, setStartDate] = useState(formatDate(firstDay));
    const [endDate, setEndDate] = useState(formatDate(today));

    // Data States
    const [timelinePayload, setTimelinePayload] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    // 1. Fetch School ID
    useEffect(() => {
        window.api.school.getCurrent().then((school: any) => {
            if (school) setSchoolId(school._id);
        });
    }, []);

    // 2. Fetch Timeline Data via IPC
    const fetchTimeline = useCallback(async () => {
        if (!schoolId) return;

        setIsLoading(true);
        try {
            const payload = {
                schoolId,
                range,
                ...(range === 'custom' ? { startDate, endDate } : {})
            };

            const res = await window.api.financeLedger.getTimeline(payload);
            if (res.ok) {
                setTimelinePayload(res.data || []);
            } else {
                throw new Error(res.message);
            }
        } catch (error: any) {
            console.error(error);
            toast.error(error.message || 'Failed to fetch timeline data.');
        } finally {
            setIsLoading(false);
        }
    }, [schoolId, range, startDate, endDate]);

    useEffect(() => {
        if (schoolId) fetchTimeline();
    }, [fetchTimeline, schoolId]);

    // 3. Apply Zero-Padding
    const timelineData = useMemo(() => {
        return generatePaddedData(timelinePayload, range, startDate, endDate);
    }, [timelinePayload, range, startDate, endDate]);

    return (
        <div className="bg-surface p-6 rounded-2xl border border-border flex flex-col h-[500px] shadow-sm">
            {/* Header Row */}
            <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center mb-6 gap-4">
                <div className="flex items-center gap-3">
                    <div className="w-1 h-6 bg-primary rounded-full"></div>
                    <h3 className="!font-bold text-heading uppercase tracking-wide text-sm">
                        Cash Flow (Timeline)
                    </h3>
                </div>

                {/* Filters */}
                <div className="flex flex-col items-end gap-3 w-full xl:w-auto">
                    {/* Range Chips */}
                    <div className="flex items-center bg-surface-hover p-1 rounded-xl border border-border shrink-0 w-full xl:w-auto justify-between xl:justify-start">
                        {['All', '30D', 'Month', 'Year', 'Custom'].map((r) => {
                            const val = r.toLowerCase();
                            return (
                                <button
                                    key={r}
                                    onClick={() => setRange(val as any)}
                                    className={`px-4 py-1.5 text-xs !font-bold rounded-lg transition-all ${range === val
                                            ? 'bg-surface text-primary shadow-sm border border-border/50'
                                            : 'text-muted hover:text-heading hover:bg-surface/50'
                                        }`}
                                >
                                    {r}
                                </button>
                            );
                        })}
                    </div>

                    {/* Custom Date Picker Overlay */}
                    {range === 'custom' && (
                        <div className="flex items-center gap-2 bg-primary-soft/30 border border-primary/20 rounded-xl p-1.5 shadow-sm animate-in fade-in slide-in-from-top-2">
                            <div className="relative flex items-center px-3 cursor-pointer hover:bg-primary/10 rounded-lg transition-colors h-8">
                                <span className="text-xs !font-bold text-primary !mr-7 pointer-events-none">
                                    {displayFormat(startDate)}
                                </span>
                                <Calendar className="text-primary/70 absolute right-3 pointer-events-none" size={14} />
                                <input
                                    type="date"
                                    value={startDate}
                                    max={endDate}
                                    onChange={(e) => setStartDate(e.target.value)}
                                    className="absolute inset-0 opacity-0 cursor-pointer w-full"
                                />
                            </div>
                            <span className="text-primary/30 !font-bold">—</span>
                            <div className="relative flex items-center px-3 cursor-pointer hover:bg-primary/10 rounded-lg transition-colors h-8">
                                <span className="text-xs !font-bold text-primary !mr-7 pointer-events-none">
                                    {displayFormat(endDate)}
                                </span>
                                <Calendar className="text-primary/70 absolute right-3 pointer-events-none" size={14} />
                                <input
                                    type="date"
                                    value={endDate}
                                    min={startDate}
                                    onChange={(e) => setEndDate(e.target.value)}
                                    className="absolute inset-0 opacity-0 cursor-pointer w-full"
                                />
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Chart Container */}
            <div className="flex-1 relative w-full h-full pb-2">
                {isLoading ? (
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-muted gap-3">
                        <Loader2 className="animate-spin text-primary" size={32} />
                        <span className="text-sm !font-medium">Generating Timeline...</span>
                    </div>
                ) : timelineData.length === 0 ? (
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-muted">
                        <LineChartIcon size={36} className="!mb-3 opacity-30" />
                        <span className="text-sm !font-medium">No data available for this range.</span>
                    </div>
                ) : (
                    <ResponsiveContainer width="100%" height="100%">
                        <RechartsLineChart data={timelineData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(156, 163, 175, 0.2)" />
                            <XAxis
                                dataKey="date"
                                axisLine={false}
                                tickLine={false}
                                tick={{ fill: '#6b7280', fontSize: 11 }}
                                dy={10}
                            />
                            <YAxis
                                axisLine={false}
                                tickLine={false}
                                tick={{ fill: '#6b7280', fontSize: 11 }}
                                tickFormatter={(val) => `₹${val >= 1000 ? (val / 1000).toFixed(0) + 'k' : val}`}
                            />
                            <Tooltip content={<CustomTooltip />} />
                            <Legend
                                verticalAlign="top"
                                iconType="circle"
                                wrapperStyle={{ paddingBottom: '20px', fontFamily: 'system-ui', fontSize: '12px', fontWeight: 'bold' }}
                            />
                            <Line
                                type="monotone"
                                dataKey="income"
                                name="Inflows (Credits)"
                                stroke="#10b981"
                                strokeWidth={3}
                                dot={{ r: 4, strokeWidth: 2, fill: '#ffffff' }}
                                activeDot={{ r: 6 }}
                            />
                            <Line
                                type="monotone"
                                dataKey="expense"
                                name="Outflows (Debits)"
                                stroke="#f43f5e"
                                strokeWidth={3}
                                dot={{ r: 4, strokeWidth: 2, fill: '#ffffff' }}
                                activeDot={{ r: 6 }}
                            />
                        </RechartsLineChart>
                    </ResponsiveContainer>
                )}
            </div>
        </div>
    );
}