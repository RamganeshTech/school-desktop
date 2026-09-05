import React, { useState, useEffect, useCallback } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Map, Filter, Plus, Search, Loader2, Eye, Trash2, Route as RouteIcon, X, Lock } from 'lucide-react';

// UI Components
import { Button } from '../../../shared/ui/Button';
import { Input } from '../../../shared/ui/Input';
import { TableContainer, TBody, Td, Th, THead, Tr } from '@renderer/shared/ui/Table';
import { toast } from '../../../shared/ui/ToastContext';

import BusRouteCreateModal from './BusRouteCreateModal';
import { authStore } from '@renderer/state/authStore';

export default function BusRouteMain() {
    const navigate = useNavigate();
    const location = useLocation();

    // --- Core State ---
    const [schoolId, setSchoolId] = useState<string | null>(null);
    const [busRoutes, setBusRoutes] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isError, setIsError] = useState(false);

    // --- Pagination State ---
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(false);
    const [isFetchingNextPage, setIsFetchingNextPage] = useState(false);

    // --- Search & Filter State ---
    const [filters, setFilters] = useState({
        search: '',
        minFee: '',
        maxFee: '',
    });
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

    // In desktop app, user usually has full admin privileges
    // const canCreate = true;
    // const canDelete = true;
    // const canView = true;


    const canGet = authStore.can('busRoute', 'get');
    const canCreate = authStore.can('busRoute', 'create');
    const canDelete = authStore.can('busRoute', 'delete');
    const canView = canGet; // If they can list, they can view details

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
    const fetchRoutes = useCallback(async (pageNum: number, isLoadMore = false) => {
        if (!schoolId) return;

        if (!authStore.can('busRoute', 'get')) {
            setIsLoading(false);
            setIsFetchingNextPage(false);
            return;
        }

        if (!isLoadMore) setIsLoading(true);
        else setIsFetchingNextPage(true);
        setIsError(false);

        try {
            const response = await window.api.busRoute.getAll({
                schoolId,
                search: debouncedSearch || undefined,
                minFee: filters.minFee ? Number(filters.minFee) : undefined,
                maxFee: filters.maxFee ? Number(filters.maxFee) : undefined,
                page: pageNum,
                limit: 30
            });

            if (response.ok) {
                // Safely default to an empty array if data is missing
                const fetchedData = response.data || [];

                if (isLoadMore) {
                    setBusRoutes(prev => [...prev, ...fetchedData]);
                } else {
                    setBusRoutes(fetchedData);
                }

                // Safely access pagination using optional chaining (?)
                setHasMore(response.pagination?.hasMore || false);
                setPage(pageNum);
            } else {
                throw new Error(response.message);
            }
        } catch (error: any) {
            console.error("Error fetching bus routes:", error);
            setIsError(true);
            toast.error(error.message || "Failed to load routes.");
        } finally {
            setIsLoading(false);
            setIsFetchingNextPage(false);
        }
    }, [schoolId, debouncedSearch, filters]);

    // Re-fetch whenever filters, search, or schoolId changes (reset to page 1)
    useEffect(() => {
        if (schoolId) {
            fetchRoutes(1, false);
        }
    }, [fetchRoutes, schoolId]);

    // console.log("bus route data" , busRoutes)

    // --- Handlers ---
    const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
        const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
        if (scrollHeight - scrollTop <= clientHeight + 50) {
            if (hasMore && !isFetchingNextPage && !isLoading) {
                fetchRoutes(page + 1, true);
            }
        }
    };

    const handleFilterChange = (key: keyof typeof filters, value: string) => {
        setFilters(prev => ({ ...prev, [key]: value }));
    };

    const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value;
        handleFilterChange('search', val);
        const timeoutId = setTimeout(() => setDebouncedSearch(val), 500);
        return () => clearTimeout(timeoutId);
    };

    const clearFilters = () => {
        setFilters({ search: '', minFee: '', maxFee: '' });
        setDebouncedSearch('');
    };

    const handleDelete = async (id: string, routeName: string) => {
        if (window.confirm(`Are you sure you want to delete the route "${routeName}"? This will remove all associated assignments.`)) {
            try {
                const response = await (window as any).api.busRoute.delete(id);
                if (response.ok) {
                    toast.success("Bus Route Deleted Successfully!");
                    fetchRoutes(1, false); // Refresh the list
                } else {
                    throw new Error(response.message);
                }
            } catch (error: any) {
                toast.error(error.message || "Failed to delete bus route");
            }
        }
    };

    // --- Render Guards ---
    const isChild = location.pathname.includes('/single');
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
        <div className="w-full h-full p-2 flex flex-col gap-3  overflow-hidden">

            {/* --- Header Section --- */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0 px-2">
                <div>
                    <h1 className="text-xl lg:text-2xl !font-bold text-foreground flex items-center gap-3">
                        <Map className="text-primary" />
                        Bus Routes & Stops
                    </h1>
                    <p className="text-xs lg:text-sm text-muted !mt-1">Manage transport routes, boarding stops, and route fee structures.</p>
                </div>

                <div className='flex gap-2 justify-between items-center'>
                    <div className="w-full sm:w-auto lg:hidden">
                        <Button variant="outline" className="w-full justify-center" leftIcon={<Filter size={16} />} onClick={() => setIsMobileFilterOpen(true)}>
                            Filters
                        </Button>
                    </div>

                    {canCreate && (
                        <div className="block">
                            <Button onClick={() => setIsCreateModalOpen(true)} leftIcon={<Plus size={16} />} variant="primary">
                                <span className='hidden md:block'>Create Route</span>
                                <span className='block md:hidden'>Route</span>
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
                            <Filter className="text-muted" size={18} /> Route Filters
                        </h3>
                        <button className="lg:hidden text-muted" onClick={() => setIsMobileFilterOpen(false)}>
                            <X size={20} />
                        </button>
                    </div>

                    <div className="flex flex-col gap-4">
                        {/* Search Filter */}
                        <div className="flex flex-col gap-1.5">
                            <label className="text-xs !font-semibold text-muted uppercase">Search Routes</label>
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" size={16} />
                                <input
                                    type="text"
                                    placeholder="Route No or Name..."
                                    value={filters.search}
                                    onChange={handleSearch}
                                    className="w-full rounded-lg border border-border bg-background pl-9 pr-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                                />
                            </div>
                        </div>

                        {/* Fee Filters */}
                        <div className="grid grid-cols-2 gap-3">
                            <div className="flex flex-col gap-1.5">
                                <label className="text-xs !font-semibold text-muted uppercase">Min Fee (₹)</label>
                                <Input
                                    id="minFee"
                                    type="number"
                                    placeholder="0"
                                    value={filters.minFee}
                                    onChange={(e) => handleFilterChange('minFee', e.target.value)}
                                />
                            </div>
                            <div className="flex flex-col gap-1.5">
                                <label className="text-xs !font-semibold text-muted uppercase">Max Fee (₹)</label>
                                <Input
                                    id="maxFee"
                                    type="number"
                                    placeholder="Any"
                                    value={filters.maxFee}
                                    onChange={(e) => handleFilterChange('maxFee', e.target.value)}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="!mt-auto pt-4 border-t border-border">
                        <Button variant="outline" className="w-full" onClick={clearFilters}>Clear Filters</Button>
                        <Button variant="primary" className="w-full lg:hidden !mt-2" onClick={() => setIsMobileFilterOpen(false)}>Apply</Button>
                    </div>
                </div>

                {/* RIGHT PANEL: Data Table (70%) */}
                <div className="flex-1 bg-surface border border-border rounded-xl shadow-sm flex flex-col overflow-hidden">
                    <TableContainer className="h-full overflow-y-auto" onScroll={handleScroll}>
                        <THead className="sticky top-0 z-10 bg-background after:absolute after:bottom-0 after:left-0 after:right-0">
                            <tr>
                                <Th className="!font-bold w-16 text-center">S.No</Th>
                                <Th className="!font-bold">Route Info</Th>
                                <Th className="!font-bold">Stops Mapping</Th>
                                <Th className="!font-bold">Route Fee</Th>
                                <Th className="!font-bold text-center">Actions</Th>
                            </tr>
                        </THead>
                        <TBody>
                            {!canGet ? (
                                <tr>
                                    <td colSpan={5} className="py-24">
                                        <div className="flex flex-col items-center justify-center text-center text-muted w-full mx-auto">
                                            <div className="w-16 h-16 rounded-full bg-surface-hover border border-border flex items-center justify-center mb-4 shadow-sm">
                                                <Lock size={28} className="opacity-50" />
                                            </div>
                                            <p className="!font-bold text-heading text-lg mb-1">Access Restricted</p>
                                            <p className="text-sm">You do not have permission to view bus routes.</p>
                                        </div>
                                    </td>
                                </tr>
                            ) :
                            isLoading ? (
                                <tr>
                                    <td colSpan={5} className="py-16 text-center">
                                        <div className="flex flex-col items-center justify-center">
                                            <Loader2 className="fa-spin text-primary text-3xl !mb-4" />
                                            <p className="text-muted text-sm !font-medium">Loading bus routes...</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : isError ? (
                                <tr>
                                    <td colSpan={5} className="py-16">
                                        <div className="flex justify-center items-center w-full">
                                            <div className="bg-danger/10 border border-danger/20 rounded-xl p-6 text-center max-w-md">
                                                <p className="text-danger !font-medium">Failed to load bus routes. Please check console.</p>
                                            </div>
                                        </div>
                                    </td>
                                </tr>
                            ) : busRoutes.length > 0 ? (
                                <>
                                    {busRoutes.map((route: any, index: number) => {
                                        const stopsArray = route.stops || [];
                                        const stopCount = stopsArray.length;
                                        const startStop = stopCount > 0 ? stopsArray[0].stopName : 'N/A';
                                        const endStop = stopCount > 1 ? stopsArray[stopCount - 1].stopName : '';

                                        return (
                                            <Tr key={route._id} className="group hover:bg-background/50 transition-colors">
                                                <Td className="text-center !font-medium text-muted">
                                                    {index + 1}
                                                </Td>

                                                {/* Route Info */}
                                                <Td>
                                                    <p className="!font-bold text-foreground">
                                                        {route.routeName}
                                                    </p>
                                                    {route.routeNo && (
                                                        <p className="text-xs text-muted !font-bold !mt-0.5">
                                                            ID: {route.routeNo}
                                                        </p>
                                                    )}
                                                </Td>

                                                {/* Stops Details */}
                                                <Td>
                                                    <div className="flex items-center gap-2">
                                                        <span className="bg-primary/10 text-primary !font-bold px-2 py-0.5 rounded text-xs">
                                                            {stopCount} Stops
                                                        </span>
                                                        <p className="text-xs text-muted max-w-[150px] truncate" title={`${startStop} ${endStop ? '➔ ' + endStop : ''}`}>
                                                            {startStop} {endStop && `➔ ${endStop}`}
                                                        </p>
                                                    </div>
                                                </Td>

                                                {/* Fee Amount */}
                                                <Td>
                                                    {route.feeAmount ? (
                                                        <span className="!font-semibold text-foreground">
                                                            ₹{route.feeAmount.toLocaleString('en-IN')}
                                                        </span>
                                                    ) : (
                                                        <span className="text-xs text-muted italic">Not Configured</span>
                                                    )}
                                                </Td>

                                                {/* Actions */}
                                                <Td className="">
                                                    <div className="flex items-center justify-center gap-2">
                                                        {canView && (
                                                            <Button variant="secondary" size="sm" onClick={() => navigate(`single/${route._id}`)} title="View / Edit Route">
                                                                <Eye className="" size={16} />
                                                            </Button>
                                                        )}

                                                        {canDelete && (
                                                            <Button
                                                                variant="danger"
                                                                size="sm"
                                                                className="hover:text-danger text-white hover:bg-danger/10"
                                                                onClick={() => handleDelete(route._id, route.routeName)}
                                                                title="Delete Route"
                                                            >
                                                                <Trash2 size={16} />
                                                            </Button>
                                                        )}
                                                    </div>
                                                </Td>
                                            </Tr>
                                        );
                                    })}

                                    {/* Infinite Scroll Loading Indicator */}
                                    {isFetchingNextPage && (
                                        <tr>
                                            <td colSpan={5} className="py-6 text-center">
                                                <Loader2 className="fa-spin text-primary text-xl mx-auto !mb-2" />
                                                <p className="text-xs text-muted !mt-2">Loading more routes...</p>
                                            </td>
                                        </tr>
                                    )}
                                </>
                            ) : (
                                <tr>
                                    <td colSpan={5} className="py-16 text-center">
                                        <div className="flex flex-col items-center justify-center">
                                            <div className="w-16 h-16 rounded-full bg-background border border-border flex items-center justify-center !mb-4 text-muted shadow-sm">
                                                <RouteIcon size={32} className="opacity-50" />
                                            </div>
                                            <h3 className="text-lg !font-medium text-foreground !mb-2">No Routes Found</h3>
                                            <p className="text-muted text-sm max-w-md">
                                                Adjust your filters or create a new bus route.
                                            </p>
                                        </div>
                                    </td>
                                </tr>
                            )}
                        </TBody>
                    </TableContainer>
                </div>
            </div>

            <BusRouteCreateModal
                isOpen={isCreateModalOpen}
                onClose={() => {
                    setIsCreateModalOpen(false);
                    fetchRoutes(1, false); // Refresh list if a route was created
                }}
            />

        </div>
    );
}