// src/renderer/src/components/dashboard/FinanceDashboardMain.tsx
import  { useState, useEffect } from 'react';
import { PieChart } from 'lucide-react';
import { SearchSelect } from '@renderer/shared/ui/SearchSelect';
import { getAcademicYears } from '@renderer/lib/getAcademicYears';

// --- Created Components ---
import CashFlowTimelineWidget from './components/CashFlowTimelineWidget';
import CollectedFeesWidget from './components/CollectedFeesWidget';
import RecentFeeActivityWidget from './components/RecentFeeActivityWidget';
import FinanceKPICards from './components/FinanceKPICards';
import OutstandingLiabilityWidget from './components/OutstandingFeeDonut';

// --- Uncreated Components (Commented out as requested) ---
// import FinanceKPICards from './FinanceKPICards';
// import OutstandingLiabilityWidget from './OutstandingFeeDonut';
// import ExpenseReportWidget from './dashboards/ExpenseDashboard';
// import ClassFeeDuesAnalytics from './ClassFeeDuesAnalytics';
// import AttendanceSchoolWideYearlyAnalytics from '../attendance/components/AttendaceSchoolWideYearlyAnalytics';
// import AttendanceClassSpecificYearlyAnalytics from '../attendance/components/AttendanceClassSpecificYearlyAnalytics';

type RangeValue = 'today' | 'month' | 'year' | 'custom' | '30d' | 'all';

const RANGE_OPTIONS = [
    { label: 'Today Summary', value: 'today' },
    { label: 'This Active Month (MTD)', value: 'month' },
    { label: 'This Calendar Year (YTD)', value: 'year' }
];

export default function FinanceDashboardMain() {
    // --- State Management ---
    const [schoolId, setSchoolId] = useState<string | null>(null);
    const [academicYear, setAcademicYear] = useState<string>('');
    const [range, setRange] = useState<RangeValue>('month');
    // const [activeTab, setActiveTab] = useState<'finance' | 'attendance'>('finance');

    // --- Stats State (Ready for FinanceKPICards) ---
    const [stats, setStats] = useState<any>(null);
    const [isStatsLoading, setIsStatsLoading] = useState(false);

    // 1. Fetch Master School Context
    useEffect(() => {
        window.api.school.getCurrent().then((school: any) => {
            if (school) {
                setSchoolId(school._id);
                if (!academicYear && school.currentAcademicYear) {
                    setAcademicYear(school.currentAcademicYear);
                }
            }
        });
    }, [academicYear]);

    // 2. Fetch Finance Stats (Ready for when FinanceKPICards is built)
    useEffect(() => {
        if (schoolId && range) {
            setIsStatsLoading(true);
            window.api.financeLedger.getStats({ schoolId, range }).then((res) => {
                if (res.ok) setStats(res.data);
            }).finally(() => setIsStatsLoading(false));
        }
    }, [schoolId, range]);

    return (
        <div className="w-full h-full flex flex-col gap-6  overflow-y-auto custom-scrollbar p-2 bg-surface">
            {/* Master Header Board */}
            <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-5 shrink-0">
                <div>
                    <h2 className="text-2xl !font-bold text-heading flex items-center gap-3">
                        <PieChart className="text-primary" size={24} />
                        Institutional Finance Matrix
                    </h2>
                    <p className="text-sm text-muted mt-1">
                        Real-time macro financial telemetry, operational expense logs, and fee audits.
                    </p>
                </div>

                {/* Dashboard Global Configuration Selectors */}
                <div className="flex flex-wrap items-center gap-3">
                    {/* {activeTab === 'finance' && ( */}
                        <div className="w-44">
                            <SearchSelect
                                label=""
                                options={RANGE_OPTIONS}
                                value={range || ''}
                                onChange={(opt) => setRange(opt.value as RangeValue)}
                                placeholder="Data Scope Timeline"
                            />
                        </div>
                    {/* )} */}
                    <div className="w-48">
                        <SearchSelect
                            label=""
                            options={getAcademicYears()}
                            value={academicYear}
                            onChange={(opt) => setAcademicYear(String(opt.value))}
                            placeholder="Target Ledger Year"
                        />
                    </div>
                </div>
            </header>

            {/* PROFESSIONAL CHIP NAVIGATION */}
            {/* <div className="flex items-center gap-3 border-b border-border/50 pb-4 shrink-0">
                <button
                    onClick={() => setActiveTab('finance')}
                    className={`cursor-pointer flex items-center gap-2 px-5 py-2.5 rounded-full text-sm !font-bold transition-all duration-200 ${
                        activeTab === 'finance'
                            ? 'bg-primary-soft text-primary border border-primary/20 shadow-sm'
                            : 'bg-surface text-muted hover:bg-surface-hover hover:text-heading border border-border/60'
                    }`}
                >
                    <Wallet size={16} /> Finance Ledger
                </button>
            </div> */}

            {/* {activeTab === 'finance' && ( */}
                <section className="w-full h-full flex flex-col gap-6 animate-in fade-in zoom-in-95 duration-300">
                    
                    {/* Matrix Segment 1: KPI Statistics Panels */}
                    <FinanceKPICards data={stats} isLoading={isStatsLoading} />

                    {/* Matrix Segment 2: Advanced Data Graphs Grid */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        
                        <div className="lg:col-span-3">
                            <CashFlowTimelineWidget />
                        </div>

                        <div className="lg:col-span-1">
                            {academicYear && <CollectedFeesWidget defaultYear={academicYear} />}
                        </div>

                        <div className="lg:col-span-1">
                            <OutstandingLiabilityWidget defaultYear={academicYear} />
                        </div>

                        <div className="lg:col-span-1">
                            <RecentFeeActivityWidget />
                        </div>

                        <div className="lg:col-span-3">
                            {/* <ClassFeeDuesAnalytics schoolId={schoolId!} academicYear={academicYear} /> */}
                        </div>

                        <div className="lg:col-span-3">
                            {/* <ExpenseReportWidget key={academicYear} defaultYear={academicYear} /> */}
                        </div>

                    </div>
                </section>
            {/* )} */}
        </div>
    );
}