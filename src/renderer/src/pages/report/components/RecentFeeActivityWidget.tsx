import  { useState, useEffect, useCallback } from 'react';
import { Zap, Loader2, Receipt, ArrowDownRight, Clock } from 'lucide-react';
import { toast } from '@renderer/shared/ui/ToastContext';

// Helper to format time (e.g., "Today, 2:30 PM" or "Jun 4, 2026")
const formatActivityTime = (dateValue: number | string) => {
    if (!dateValue) return '';
    const date = new Date(dateValue);
    return new Intl.DateTimeFormat('en-IN', {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
    }).format(date);
};

export default function RecentFeeActivityWidget() {
    const [schoolId, setSchoolId] = useState<string | null>(null);
    const [activities, setActivities] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    // 1. Fetch School ID
    useEffect(() => {
        window.api.school.getCurrent().then((school: any) => {
            if (school) setSchoolId(school._id);
        });
    }, []);

    // 2. Fetch Recent Activity Data via IPC
    const fetchActivity = useCallback(async () => {
        if (!schoolId) return;
        setIsLoading(true);
        try {
            const res = await window.api.financeLedger.getRecentActivity({ schoolId });
            if (res.ok) {
                setActivities(res.data || []);
            } else {
                throw new Error(res.message);
            }
        } catch (error: any) {
            console.error(error);
            toast.error(error.message || 'Failed to fetch recent fee activity.');
        } finally {
            setIsLoading(false);
        }
    }, [schoolId]);

    useEffect(() => {
        if (schoolId) fetchActivity();
    }, [fetchActivity, schoolId]);

    return (
        <div className="bg-surface p-6 rounded-2xl border border-border flex flex-col h-[400px] shadow-sm">
            
            {/* Header with Live Indicator */}
            <div className="!mb-6 flex justify-between items-start shrink-0">
                <div>
                    <h3 className="!font-bold text-heading uppercase tracking-wide text-sm flex items-center gap-2">
                        <Zap className="text-warning" size={16} />
                        Recent Payments
                    </h3>
                    <p className="text-xs text-muted !mt-1">Real-time feed of recent fee collections</p>
                </div>
            </div>

            {/* Activity Feed List */}
            <div className="flex-1 overflow-y-auto min-h-0 pr-2 custom-scrollbar">
                {isLoading ? (
                    <div className="flex flex-col justify-center items-center h-full gap-3 text-muted">
                        <Loader2 className="animate-spin text-primary" size={28} />
                        <span className="text-sm !font-medium">Loading feed...</span>
                    </div>
                ) : activities.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-center gap-2">
                        <div className="w-12 h-12 rounded-full bg-surface-hover border border-border flex items-center justify-center text-muted shadow-sm">
                            <Receipt size={20} />
                        </div>
                        <span className="text-sm !font-bold text-heading !mt-2">No Recent Activity</span>
                        <span className="text-xs text-muted">Awaiting new transactions.</span>
                    </div>
                ) : (
                    <div className="flex flex-col gap-4 pb-2">
                        {activities.map((item: any, index: number) => (
                            <div key={item.id || index} className="flex items-center justify-between group">
                                
                                {/* Left Side: Icon & Details */}
                                <div className="flex items-center gap-3">
                                    <div className="w-9 h-9 rounded-full bg-success-soft flex items-center justify-center shrink-0 border border-success/20 group-hover:scale-105 transition-transform">
                                        <ArrowDownRight className="text-success" size={16} />
                                    </div>
                                    <div className="flex flex-col">
                                        <span className="text-sm !font-bold text-heading capitalize truncate max-w-[140px] sm:max-w-[180px]">
                                            {item.title}
                                        </span>
                                        <span className="text-[11px] text-muted flex items-center gap-1.5 !mt-0.5">
                                            <Clock size={10} />
                                            {formatActivityTime(item.date)}
                                        </span>
                                    </div>
                                </div>

                                {/* Right Side: Amount */}
                                <div className="text-right flex flex-col shrink-0">
                                    <span className="text-sm !font-bold text-success">
                                        +{new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(item.amount)}
                                    </span>
                                    <span className="text-[10px] text-muted uppercase tracking-wider truncate max-w-[90px] !mt-0.5">
                                        {item.description}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}