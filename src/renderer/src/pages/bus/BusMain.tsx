import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, Outlet, useLocation } from 'react-router-dom';
import { Loader2, Bus, Filter, Plus, X, Search, Circle, Eye, Trash2, Lock } from 'lucide-react';

// UI Components
import { Button } from '../../shared/ui/Button'; // Adjust path
import { Input } from '../../shared/ui/Input';
// import { TableContainer, THead, Th, TBody, Tr, Td } from '../../shared/ui/TableLayout';
import { SearchSelect } from '../../shared/ui/SearchSelect';
import { toast } from '../../shared/ui/ToastContext';

// Hooks
import useDebounce from '../../hooks/useDebounce';
import BusCreateModel from './BusCreateModel';
import { TableContainer, TBody, Td, Th, THead, Tr } from '@renderer/shared/ui/Table';
import { authStore } from '@renderer/state/authStore';

export default function BusMain() {
    const navigate = useNavigate();
    const location = useLocation();

    // --- Core State ---
    const [schoolId, setSchoolId] = useState<string | null>(null);
    const [buses, setBuses] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isError, setIsError] = useState(false);

    // --- Search & Filter State ---
    const [searchInput, setSearchInput] = useState('');
    const debouncedSearch = useDebounce(searchInput, 500);

    const [filters, setFilters] = useState({
        operationalStatus: '',
        nextServiceFrom: '',
        nextServiceTo: '',
    });

    const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);
    const [isFormOpen, setIsFormOpen] = useState(false);

    // Desktop apps typically run with full admin privileges locally,
    // but you can reconnect your role check here if your desktop app supports multi-user login.
    // const canCreate = true;
    // const canDelete = true;


    // 🌟 Strict Store-Based Permissions
    const canGet = authStore.can('bus', 'get');
    const canCreate = authStore.can('bus', 'create');
    const canDelete = authStore.can('bus', 'delete');

    // --- 1. Initialization (Get School ID from Desktop Storage) ---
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

    // --- 2. Data Fetching via IPC ---
    const fetchBuses = useCallback(async () => {
        if (!schoolId) return;


        if (!authStore.can('bus', 'get')) {
            setIsLoading(false);
            return;
        }

        setIsLoading(true);
        setIsError(false);

        try {
            // Convert string dates (YYYY-MM-DD) to Epoch Milliseconds for SQLite
            const nextServiceFromEpoch = filters.nextServiceFrom ? new Date(filters.nextServiceFrom).getTime() : undefined;
            const nextServiceToEpoch = filters.nextServiceTo ? new Date(`${filters.nextServiceTo}T23:59:59.999Z`).getTime() : undefined;

            // CHANGED: window.electron.bus -> window.api.bus
            const response = await (window as any).api.bus.getAll({
                schoolId,
                search: debouncedSearch || undefined,
                operationalStatus: filters.operationalStatus || undefined,
                nextServiceFrom: nextServiceFromEpoch,
                nextServiceTo: nextServiceToEpoch
            });

            if (response.ok) {
                setBuses(response.data);
            } else {
                throw new Error(response.message);
            }
        } catch (error: any) {
            console.error("Error fetching buses:", error);
            setIsError(true);
            toast.error(error.message || "Failed to load fleet data.");
        } finally {
            setIsLoading(false);
        }
    }, [schoolId, debouncedSearch, filters]);

    // Re-fetch whenever filters, search, or schoolId changes
    useEffect(() => {
        if (schoolId) {
            fetchBuses();
        }
    }, [fetchBuses, schoolId]);


    // --- 3. Handlers ---
    const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => setSearchInput(e.target.value);

    const handleFilterChange = (key: keyof typeof filters, value: string) => {
        setFilters(prev => ({ ...prev, [key]: value }));
    };

    const clearFilters = () => {
        setSearchInput('');
        setFilters({
            operationalStatus: '',
            nextServiceFrom: '',
            nextServiceTo: '',
        });
    };

    const handleDelete = async (id: string, registrationNo: string) => {
        if (window.confirm(`Are you sure you want to delete the bus with Reg No: "${registrationNo}"?`)) {
            try {
                const response = await window.api.bus.delete(id);
                if (response.ok) {
                    toast.success("Bus Deleted Successfully!");
                    fetchBuses(); // Refresh the list
                } else {
                    throw new Error(response.message);
                }
            } catch (error: any) {
                toast.error(error.message || "Failed to delete bus");
            }
        }
    };

    // Helper for formatting epoch ms to readable date
    const formatEpochDate = (epochMs?: number | null) => {
        if (!epochMs) return 'N/A';
        return new Date(epochMs).toLocaleDateString('en-IN', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    };

    // --- 4. Render Guards ---
    const isChild = location.pathname.includes("single");
    if (isChild) {
        return <Outlet />;
    }

    if (!schoolId && !isError) {
        return (
            <div className="w-full h-full flex items-center justify-center">
                <Loader2 className="fa-spin text-primary text-3xl" />
            </div>
        );
    }

    return (
        <div className="w-full h-full flex flex-col p-2 gap-3 overflow-hidden">
            {/* --- Header Section --- */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0 px-2">
                <div>
                    <h1 className="text-xl lg:text-2xl !font-bold text-foreground flex items-center gap-3">
                        <Bus className="text-primary" />
                        Fleet Directory
                    </h1>
                    <p className="text-xs lg:text-sm text-muted mt-1">Manage school buses, technical details, and current statuses.</p>
                </div>

                <div className='flex gap-2 justify-between items-center'>
                    <div className="w-full sm:w-auto lg:hidden">
                        <Button variant="outline" className="w-full justify-center" leftIcon={<Filter size={16} />} onClick={() => setIsMobileFilterOpen(true)}>
                            Filters
                        </Button>
                    </div>

                    {canCreate && (
                        <div className="block">
                            <Button onClick={() => setIsFormOpen(true)} leftIcon={<Plus size={16} />} variant="primary">
                                <span className='hidden md:block'>Register Bus</span>
                                <span className='block md:hidden'>Register</span>
                            </Button>
                        </div>
                    )}
                </div>
            </div>

            {/* --- Main Content Layout --- */}
            <div className="flex-1 flex flex-col lg:flex-row gap-4 h-[calc(100%-80px)] relative">

                {/* MOBILE OVERLAY */}
                {isMobileFilterOpen && (
                    <div className="fixed inset-0 bg-black/40 z-40 lg:hidden backdrop-blur-sm transition-opacity" onClick={() => setIsMobileFilterOpen(false)} />
                )}

                {/* LEFT PANEL: Filters (30%) */}
                <div className={`
                    fixed inset-y-0 left-0 z-50 w-[280px] bg-surface border border-border rounded-xl p-5 flex flex-col gap-5 shadow-2xl transition-transform duration-300 ease-in-out
                    lg:static lg:w-[30%] lg:min-w-[280px] lg:max-w-[350px] lg:shrink-0 lg:rounded-xl lg:shadow-sm lg:translate-x-0 lg:border lg:z-auto
                    ${isMobileFilterOpen ? 'translate-x-0' : '-translate-x-full'}
                    overflow-y-auto custom-scrollbar
                `}>
                    <div className="flex items-center justify-between lg:block border-b border-border pb-2">
                        <h3 className="!font-semibold text-foreground flex items-center gap-2">
                            <Filter className="text-muted" size={18} /> Fleet Filters
                        </h3>
                        <button className="lg:hidden text-muted" onClick={() => setIsMobileFilterOpen(false)}>
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    <div className="flex flex-col gap-4">
                        <Input
                            id="search"
                            label="Search Fleet"
                            placeholder="Reg No, Chassis No, Engine No..."
                            leftIcon={<Search size={16} className="text-muted" />}
                            value={searchInput}
                            onChange={handleSearchChange}
                        />

                        <div className="grid grid-cols-1 gap-4">
                            <SearchSelect
                                label="Operational Status"
                                options={[
                                    { label: 'Active', value: 'active' },
                                    { label: 'In Service / Maintenance', value: 'in_service' },
                                    { label: 'On Trip', value: 'on_trip' },
                                    { label: 'Inactive', value: 'inactive' }
                                ]}
                                value={filters.operationalStatus}
                                onChange={(opt) => handleFilterChange('operationalStatus', String(opt.value))}
                                placeholder="Select Status..."
                            />

                            <div className="flex flex-col gap-3">
                                <label className="text-xs !font-semibold text-muted uppercase tracking-wide">Next Service Date</label>
                                <div className="grid grid-cols-2 gap-2">
                                    <Input
                                        type="date"
                                        value={filters.nextServiceFrom}
                                        onChange={(e) => setFilters(prev => ({ ...prev, nextServiceFrom: e.target.value }))}
                                        placeholder="From"
                                    />
                                    <Input
                                        type="date"
                                        value={filters.nextServiceTo}
                                        onChange={(e) => setFilters(prev => ({ ...prev, nextServiceTo: e.target.value }))}
                                        placeholder="To"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="mt-auto pt-4 border-t border-border">
                        <Button variant="outline" className="w-full" onClick={clearFilters}>Clear Filters</Button>
                        <Button variant="primary" className="w-full lg:hidden mt-2" onClick={() => setIsMobileFilterOpen(false)}>Apply</Button>
                    </div>
                </div>

                {/* RIGHT PANEL: Data Table (70%) */}
                <div className="flex-1 bg-surface border border-border rounded-xl shadow-sm flex flex-col overflow-hidden">
                    <TableContainer className="h-full overflow-y-auto">
                        <THead className="sticky top-0 z-10 bg-background after:absolute after:bottom-0 after:left-0 after:right-0">
                            <tr>
                                <Th className="!font-bold w-16 text-center">S.No</Th>
                                <Th className="!font-bold">Identification</Th>
                                <Th className="!font-bold">Vehicle Details</Th>
                                <Th className="!font-bold">Specs</Th>
                                <Th className="!font-bold">Status</Th>
                                <Th className="!font-bold">Next Service</Th>
                                <Th className="!font-bold text-center">Actions</Th>
                            </tr>
                        </THead>
                        <TBody>
                            {!canGet ? (
                                <tr>
                                    <td colSpan={7} className="py-24">
                                        <div className="flex flex-col items-center justify-center text-center text-muted w-full mx-auto">
                                            <div className="w-16 h-16 rounded-full bg-surface-hover border border-border flex items-center justify-center mb-4 shadow-sm">
                                                <Lock size={28} className="opacity-50" />
                                            </div>
                                            <p className="!font-bold text-heading text-lg !mb-1">Access Restricted</p>
                                            <p className="text-sm">You do not have permission to view the fleet directory.</p>
                                        </div>
                                    </td>
                                </tr>
                            ) :
                            isLoading ? (
                                <tr>
                                    <td colSpan={7} className="py-16 text-center">
                                        <div className="flex flex-col items-center justify-center">
                                            <Loader2 className="fa-spin text-primary text-3xl mb-4" />
                                            <p className="text-muted text-sm !font-medium">Loading fleet data...</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : isError ? (
                                <tr>
                                    <td colSpan={7} className="py-16 text-center">
                                        <div className="bg-danger/10 border border-danger/20 rounded-xl p-6 mx-auto max-w-md">
                                            <p className="text-danger !font-medium">Failed to load buses. Please try again.</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : buses.length > 0 ? (
                                buses.map((bus: any, index: number) => (
                                    <Tr key={bus._id} className="group hover:bg-background/50 transition-colors">
                                        <Td className="text-center !font-medium text-muted">
                                            {index + 1}
                                        </Td>

                                        {/* Identification */}
                                        <Td className="whitespace-normal">
                                            <div className="min-w-0">
                                                <p className="!font-semibold text-foreground break-words leading-tight">
                                                    {bus.registrationNo || 'No Reg No'}
                                                </p>
                                                <p className="text-xs text-muted truncate mt-0.5 !font-mono">
                                                    ID: {bus.busNumber || 'N/A'}
                                                </p>
                                            </div>
                                        </Td>

                                        {/* Vehicle Details */}
                                        <Td>
                                            <p className="text-sm !font-medium text-foreground">
                                                {bus.makeModel || 'N/A'}
                                            </p>
                                            <p className="text-xs text-muted mt-0.5">
                                                Year: {bus.year || 'Unknown'}
                                            </p>
                                        </Td>

                                        {/* Specs (Capacity & Fuel) */}
                                        <Td>
                                            <p className="text-sm text-foreground">
                                                {bus.seatingCapacity ? `${bus.seatingCapacity} Seats` : 'N/A'}
                                            </p>
                                            <p className="text-xs text-muted mt-0.5 capitalize">
                                                {bus.fuelType || 'Unknown'}
                                            </p>
                                        </Td>

                                        {/* Status */}
                                        <Td>
                                            {(() => {
                                                const statusMap: Record<string, { label: string; classes: string }> = {
                                                    active: { label: 'Active', classes: 'bg-success-soft border-success/20 text-success' },
                                                    in_service: { label: 'In Service', classes: 'bg-warning-soft border-warning/20 text-warning' },
                                                    on_trip: { label: 'On Trip', classes: 'bg-primary-soft border-primary/20 text-primary' },
                                                    inactive: { label: 'Inactive', classes: 'bg-danger-soft border-danger/20 text-danger' }
                                                };
                                                const config = statusMap[bus.operationalStatus] || { label: 'Unknown', classes: 'bg-background text-muted border-border' };

                                                return (
                                                    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-sm  !font-medium border leading-tight ${config.classes}`}>
                                                        <Circle size={6} className="fill-current" />
                                                        {config.label}
                                                    </span>
                                                );
                                            })()}
                                        </Td>

                                        <Td>
                                            <p className="text-sm text-foreground">
                                                {formatEpochDate(bus.nextServiceDate)}
                                            </p>
                                        </Td>

                                        {/* Actions */}
                                        <Td className="text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                <Button variant="secondary" size="sm" onClick={() => navigate(`single/${bus._id}`)} title="View Bus Profile">
                                                    <Eye className="text-muted hover:text-foreground" size={16} />
                                                </Button>

                                                {canDelete && (
                                                    <Button
                                                        variant="danger"
                                                        size="sm"
                                                        className="hover:text-danger text-white hover:bg-danger/10"
                                                        onClick={() => handleDelete(bus._id, bus.registrationNo || 'Unknown')}
                                                        title="Delete Bus"
                                                    >
                                                        <Trash2 size={16} />
                                                    </Button>
                                                )}
                                            </div>
                                        </Td>
                                    </Tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={7} className="py-16 text-center">
                                        <div className="flex flex-col items-center justify-center">
                                            <div className="w-16 h-16 rounded-full bg-background border border-border flex items-center justify-center mb-4 text-muted text-2xl shadow-sm">
                                                <Bus className="opacity-50" size={32} />
                                            </div>
                                            <h3 className="text-lg !font-medium text-foreground mb-2">No Buses Found</h3>
                                            <p className="text-muted text-sm max-w-md">
                                                Adjust your filters or register a new bus to see data here.
                                            </p>
                                        </div>
                                    </td>
                                </tr>
                            )}
                        </TBody>
                    </TableContainer>
                </div>
            </div>

            <BusCreateModel
                isOpen={isFormOpen}
                onClose={() => {
                    setIsFormOpen(false);
                    fetchBuses(); // Refresh table if a new bus was created
                }}
                schoolId={schoolId!}
            />
        </div>
    );
}