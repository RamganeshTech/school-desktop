import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
    Loader2, AlertTriangle, ArrowLeft, Edit, Plus,
    MapPin, Building, Bus, IdCard, Trash2, ClipboardList, X,
    Lock
} from 'lucide-react';

// UI Components
import { Button } from '../../../shared/ui/Button';
import { Input } from '../../../shared/ui/Input';
import { SideModal } from '../../../shared/ui/SideModal';
import { SearchSelect } from '../../../shared/ui/SearchSelect';
import { toast } from '../../../shared/ui/ToastContext';
import { formatTime12Hour } from '@renderer/utils/utils';
import { Label } from '@renderer/shared/ui/Label';
import { authStore } from '@renderer/state/authStore';

// Helper

export default function BusRouteSingle() {
    const { routeId } = useParams<{ routeId: string }>();
    const navigate = useNavigate();

    // Core State
    const [schoolId, setSchoolId] = useState<string | null>(null);
    const [route, setRoute] = useState<any>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isError, setIsError] = useState(false);
    const [isRemovingAssignment, setIsRemovingAssignment] = useState<string | null>(null);

    // Desktop app usually runs with admin privileges
    const canGet = authStore.can('busRoute', 'get');
    // const canUpdate = authStore.can('busRoute', 'update');

    const canEdit = true;

    // Modals State
    const [isEditRouteOpen, setIsEditRouteOpen] = useState(false);
    const [isAssignmentModalOpen, setIsAssignmentModalOpen] = useState(false);
    const [selectedAssignment, setSelectedAssignment] = useState<any>(null);

    // --- 1. Initialization ---
    useEffect(() => {
        window.api.school.getCurrent()
            .then((school: any) => {
                if (school) setSchoolId(school._id);
                else { setIsError(true); setIsLoading(false); }
            })
            .catch(() => { setIsError(true); setIsLoading(false); });
    }, []);

    // --- 2. Fetch Route Data ---
    const fetchRouteData = useCallback(async () => {
        if (!routeId || !schoolId) return;

        if (!authStore.can('busRoute', 'get')) {
            setIsLoading(false);
            return;
        }

        setIsLoading(true);
        setIsError(false);
        try {
            const response = await (window as any).api.busRoute.getById(routeId);
            if (response.ok) {
                setRoute(response.data);
            } else {
                throw new Error(response.message);
            }
        } catch (error: any) {
            console.error(error);
            setIsError(true);
            toast.error(error.message || "Failed to load route details.");
        } finally {
            setIsLoading(false);
        }
    }, [routeId, schoolId]);

    useEffect(() => {
        if (schoolId) fetchRouteData();
    }, [fetchRouteData, schoolId]);

    // --- 3. Handlers ---
    const handleRemoveAssignment = async (assignmentId: string) => {
        if (window.confirm("Are you sure you want to remove this bus assignment?")) {
            setIsRemovingAssignment(assignmentId);
            try {
                const response = await (window as any).api.busRoute.removeAssignment(routeId!, schoolId!, assignmentId);
                if (response.ok) {
                    toast.success("Assignment removed successfully!");
                    fetchRouteData();
                } else {
                    throw new Error(response.message);
                }
            } catch (error: any) {
                toast.error(error.message || "Failed to remove assignment.");
            } finally {
                setIsRemovingAssignment(null);
            }
        }
    };

    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center h-full w-full">
                <Loader2 className="animate-spin text-primary !mb-4" size={36} />
                <p className="text-muted !font-medium">Loading Route Details...</p>
            </div>
        );
    }
    
    if (!canGet) {
        return (
            <div className="w-full h-full flex flex-col items-center justify-center text-center text-muted">
                <div className="w-16 h-16 rounded-full bg-surface-hover border border-border flex items-center justify-center mb-4 shadow-sm">
                    <Lock size={28} className="opacity-50" />
                </div>
                <p className="!font-bold text-heading text-lg mb-1">Access Restricted</p>
                <p className="text-sm">You do not have permission to view bus route details.</p>
            </div>
        );
    }

    if (isError || !route) {
        return (
            <div className="flex flex-col items-center justify-center h-full w-full">
                <div className="bg-danger/10 border border-danger/20 p-6 rounded-xl max-w-md text-center flex flex-col items-center">
                    <AlertTriangle className="text-danger !mb-3" size={36} />
                    <h3 className="text-lg !font-bold text-foreground">Route Not Found</h3>
                    <p className="text-muted text-sm !mt-2 !mb-4">The route you are looking for does not exist or has been deleted.</p>
                    <Button onClick={() => navigate('..')} variant="outline">Go Back</Button>
                </div>
            </div>
        );
    }

    return (
        <div className="w-full h-full flex flex-col p-2 gap-4 overflow-hidden">
            {/* --- Header Section --- */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0 px-2 border-b border-border pb-4">
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => navigate('..')}
                        className="w-8 h-8 cursor-pointer flex items-center justify-center rounded-full bg-surface border border-border text-muted hover:text-foreground hover:bg-background transition-colors"
                    >
                        <ArrowLeft size={16} />
                    </button>
                    <div>
                        <h1 className="text-xl lg:text-2xl !font-bold text-foreground flex items-center gap-2">
                            {route.routeName}
                            {route.routeNo && <span className="bg-primary/10 text-primary text-xs px-2 py-1 rounded !font-bold !ml-2">ID: {route.routeNo}</span>}
                        </h1>
                        <p className="text-xs lg:text-sm text-muted !mt-1">
                            Fee: <span className="!font-semibold text-foreground">₹{route.feeAmount || 'Not Set'}</span> • {route.stops?.length || 0} Stops
                        </p>
                    </div>
                </div>

                {canEdit && (
                    <div className="flex items-center gap-2 w-full sm:w-auto">
                        <Button variant="outline" className="flex-1 sm:flex-none justify-center" leftIcon={<Edit size={16} />} onClick={() => setIsEditRouteOpen(true)}>
                            Edit Route
                        </Button>
                        <Button variant="primary" className="flex-1 sm:flex-none justify-center" leftIcon={<Plus size={16} />} onClick={() => {
                            setSelectedAssignment(null);
                            setIsAssignmentModalOpen(true);
                        }}>
                            Assign Bus
                        </Button>
                    </div>
                )}
            </div>

            {/* --- Main Content Layout --- */}
            <div className="flex-1 overflow-y-auto custom-scrollbar px-2 pb-4">
                <div className="flex flex-col lg:flex-row gap-6">

                    {/* LEFT PANEL: Stops Timeline (35%) */}
                    <div className="w-full lg:w-[35%] bg-surface border border-border rounded-xl shadow-sm p-5 h-fit">
                        <h3 className="text-sm !font-bold text-foreground flex items-center gap-2 border-b border-border pb-3 !mb-5">
                            <MapPin className="text-primary" size={16} /> Route Journey
                        </h3>

                        <div className="relative border-l-2 border-primary/20 !ml-3 flex flex-col gap-4 pb-2">
                            {route.stops && route.stops.length > 0 ? route.stops.map((stop: any, index: number) => (
                                <div key={stop._id || index} className="relative pl-6">
                                    {/* Timeline Dot */}
                                    <div className={`absolute -left-[9px] top-1 w-4 h-4 rounded-full border-2 border-background ${index === 0 ? 'bg-success' : index === route.stops.length - 1 ? 'bg-danger' : 'bg-primary'}`}></div>

                                    <h4 className="text-sm !font-bold text-foreground leading-none">{stop.stopName}</h4>
                                    {stop.landmark && (
                                        <p className="text-xs text-muted !mt-1 flex items-center gap-1">
                                            <Building size={12} className="opacity-50" /> {stop.landmark}
                                        </p>
                                    )}
                                    {(stop.latitude && stop.longitude) && (
                                        <p className="text-[10px] text-muted/70  !font-bold !mt-1">
                                            {stop.latitude}, {stop.longitude}
                                        </p>
                                    )}
                                </div>
                            )) : (
                                <p className="text-sm text-muted italic pl-4">No stops configured for this route.</p>
                            )}
                        </div>
                    </div>

                    {/* RIGHT PANEL: Assignments (65%) */}
                    <div className="w-full lg:w-[65%] flex flex-col gap-4">
                        <h3 className="text-sm !font-bold text-foreground flex items-center gap-2">
                            <Bus className="text-primary" size={16} /> Active Assignments
                        </h3>

                        {route.assignments && route.assignments.length > 0 ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {route.assignments.map((assignment: any, index: number) => (
                                    <div key={index} className="bg-surface border border-border rounded-xl p-4 shadow-sm relative overflow-hidden group">
                                        <div className="absolute top-0 right-0 bg-primary/10 text-primary text-[10px] !font-bold px-3 py-1 rounded-bl-lg uppercase tracking-wider">
                                            {assignment.shift} Shift
                                        </div>

                                        <div className="flex items-start justify-between !mb-4">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary border border-primary/20 shrink-0">
                                                    <Bus size={18} />
                                                </div>
                                                <div>
                                                    <p className="text-xs text-muted uppercase">Assigned Bus</p>
                                                    <p className="text-sm !font-bold text-foreground pr-2">
                                                        {assignment.busId?.registrationNo || assignment.busId || 'Unknown Bus'}
                                                    </p>
                                                </div>
                                            </div>

                                            {/* ACTION BUTTONS */}
                                            {canEdit && (
                                                <div className="flex items-center gap-1 !mt-2 !mr-1 shrink-0">
                                                    <button
                                                        onClick={() => {
                                                            setSelectedAssignment(assignment);
                                                            setIsAssignmentModalOpen(true);
                                                        }}
                                                        className="w-8 h-8 flex items-center justify-center rounded bg-primary/10 text-primary hover:bg-primary hover:text-white transition-colors"
                                                        title="Edit Assignment"
                                                    >
                                                        <Edit size={14} />
                                                    </button>
                                                    <button
                                                        onClick={() => handleRemoveAssignment(assignment._id)}
                                                        disabled={isRemovingAssignment === assignment._id}
                                                        className="w-8 h-8 flex items-center justify-center rounded bg-danger/10 text-danger hover:bg-danger hover:text-white transition-colors"
                                                        title="Remove Assignment"
                                                    >
                                                        {isRemovingAssignment === assignment._id
                                                            ? <Loader2 className="animate-spin" size={14} />
                                                            : <Trash2 size={14} />
                                                        }
                                                    </button>
                                                </div>
                                            )}
                                        </div>

                                        <div className="flex items-center gap-2 text-sm text-muted !mb-4 pb-4 border-b border-border/50">
                                            <IdCard size={14} />
                                            <span>Driver ID: <span className="!font-semibold text-foreground">{assignment.driverId?.name || assignment.driverId || 'N/A'}</span></span>
                                        </div>

                                        {/* Stop Timings Preview */}
                                        <div className="flex flex-col gap-2">
                                            <p className="text-xs !font-semibold text-muted uppercase !mb-2">Stop Timings</p>
                                            <div className="max-h-[120px] overflow-y-auto custom-scrollbar pr-2 flex flex-col gap-1.5">
                                                {assignment.stopTimings?.map((timing: any, tIdx: number) => (
                                                    <div key={tIdx} className="flex justify-between items-center text-xs bg-background border border-border/50 px-2 py-1.5 rounded">
                                                        <span className="text-foreground truncate pr-2" title={timing.stopName}>{timing.stopName}</span>
                                                        <span className="!font-mono !font-semibold text-primary shrink-0">
                                                            {formatTime12Hour(timing.time)}
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="bg-surface border border-border rounded-xl p-10 flex flex-col items-center justify-center text-center">
                                <div className="w-16 h-16 rounded-full bg-background border border-border flex items-center justify-center !mb-3 text-muted shadow-sm">
                                    <ClipboardList size={32} />
                                </div>
                                <h3 className="text-md !font-medium text-foreground !mb-1">No Buses Assigned</h3>
                                <p className="text-muted text-sm max-w-sm !mb-4">
                                    There are currently no buses running on this route. Assign a bus and driver to generate the manifest.
                                </p>
                                {canEdit && (
                                    <Button variant="outline" size="sm" leftIcon={<Plus size={14} />}
                                        onClick={() => {
                                            setSelectedAssignment(null);
                                            setIsAssignmentModalOpen(true);
                                        }}>
                                        Assign Bus Now
                                    </Button>
                                )}
                            </div>
                        )}
                    </div>

                </div>
            </div>

            {/* Modals */}
            <EditRouteModal
                isOpen={isEditRouteOpen}
                onClose={() => setIsEditRouteOpen(false)}
                routeData={route}
                schoolId={schoolId!}
                onSuccess={fetchRouteData}
            />

            <AssignmentModal
                isOpen={isAssignmentModalOpen}
                onClose={() => setIsAssignmentModalOpen(false)}
                routeData={route}
                schoolId={schoolId!}
                assignmentData={selectedAssignment}
                onSuccess={fetchRouteData}
            />
        </div>
    );
}

// ============================================================================
// 1. EDIT ROUTE MODAL (Inline Component)
// ============================================================================
function EditRouteModal({ isOpen, onClose, routeData, schoolId, onSuccess }: { isOpen: boolean, onClose: () => void, routeData: any, schoolId: string, onSuccess: () => void }) {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [routeName, setRouteName] = useState(routeData.routeName || '');
    const [routeNo, setRouteNo] = useState(routeData.routeNo || ''); // <-- ADD THIS
    const [feeAmount, setFeeAmount] = useState(routeData.feeAmount?.toString() || '');

    // Map existing stops for editing
    const [stops, setStops] = useState<any[]>(() => {
        if (routeData.stops && routeData.stops.length > 0) {
            return routeData.stops.map((s: any) => ({
                id: s._id || Date.now().toString() + Math.random(),
                stopName: s.stopName || '',
                landmark: s.landmark || '',
                latitude: s.latitude?.toString() || '',
                longitude: s.longitude?.toString() || '',
            }));
        }
        return [{ id: Date.now().toString(), stopName: '', landmark: '', latitude: '', longitude: '' }];
    });

    const handleStopChange = (id: string, field: string, value: string) => {
        setStops(prev => prev.map(stop => stop.id === id ? { ...stop, [field]: value } : stop));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (!routeName.trim() || stops.length === 0) return toast.error("Name and at least one stop required.");

            setIsSubmitting(true);
            const formattedStops = stops.map((stop, index) => ({
                stopName: stop.stopName.trim(),
                landmark: stop.landmark.trim() || undefined,
                order: index + 1,
                latitude: stop.latitude ? Number(stop.latitude) : undefined,
                longitude: stop.longitude ? Number(stop.longitude) : undefined,
            }));

            const payload: any = { routeName: routeName.trim(), stops: formattedStops };
            // ADD THIS
            if (routeNo.trim() !== undefined) {
                payload.routeNo = routeNo.trim();
            }
            if (feeAmount) payload.feeAmount = Number(feeAmount);

            const response = await (window as any).api.busRoute.update(routeData._id, schoolId, payload);
            if (response.ok) {
                toast.success("Route Updated Successfully!");
                onSuccess();
                onClose();
            } else {
                throw new Error(response.message);
            }
        } catch (error: any) {
            toast.error(error.message || "Update Failed.");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <SideModal isOpen={isOpen} onClose={onClose} title="Edit Bus Route">
            <form onSubmit={handleSubmit} className="flex flex-col h-full gap-6">
                <div className="flex-col gap-4 overflow-y-auto custom-scrollbar pr-2 flex-1 pb-4 !mt-2">
                    {/* Basic Info */}
                    <div className="bg-surface/50 p-4 rounded-xl border border-border/50 grid grid-cols-1 gap-4">
                        <Input id="editRouteName" label="Route Name *" value={routeName} onChange={(e) => setRouteName(e.target.value)} required />
                        <Input id="editRouteNo" label="Route Number" value={routeNo} onChange={(e) => setRouteNo(e.target.value)} />
                        <Input id="editFee" label="Fee Amount (₹)" type="number" value={feeAmount} onChange={(e) => setFeeAmount(e.target.value)} />
                    </div>

                    {/* Stops List */}
                    <div className="bg-surface/50 p-4 rounded-xl border border-border/50 flex flex-col gap-4">
                        <div className="flex justify-between items-center border-b border-border pb-2">
                            <Label>Manage Stops</Label>
                            <Button type="button" variant="outline" size="sm" onClick={() => setStops(prev => [...prev, { id: Date.now().toString(), stopName: '', landmark: '', latitude: '', longitude: '' }])}>Add Stop</Button>
                        </div>
                        {stops.map((stop, index) => (
                            <div key={stop.id} className="p-3 border border-border/60 bg-background rounded-lg relative">
                                <button type="button" onClick={() => stops.length > 1 && setStops(s => s.filter(x => x.id !== stop.id))} className="absolute top-2 right-2 text-danger/70 hover:text-danger">
                                    <X size={16} />
                                </button>
                                <p className="text-xs !font-bold text-primary !mb-2">Stop #{index + 1}</p>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <Input id={`sName_${stop.id}`} placeholder="Stop Name *" value={stop.stopName} onChange={(e) => handleStopChange(stop.id, 'stopName', e.target.value)} required />
                                    <Input id={`sMark_${stop.id}`} placeholder="Landmark" value={stop.landmark} onChange={(e) => handleStopChange(stop.id, 'landmark', e.target.value)} />
                                    <Input
                                        id={`sLat_${stop.id}`} type="number" step="any" placeholder="Latitude (Optional)"
                                        value={stop.latitude} onChange={(e) => handleStopChange(stop.id, 'latitude', e.target.value)}
                                    />
                                    <Input
                                        id={`sLon_${stop.id}`} type="number" step="any" placeholder="Longitude (Optional)"
                                        value={stop.longitude} onChange={(e) => handleStopChange(stop.id, 'longitude', e.target.value)}
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
                <div className="!mt-auto pt-4 flex justify-end gap-3 border-t border-border shrink-0">
                    <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
                    <Button type="submit" variant="primary" isLoading={isSubmitting}>Save Changes</Button>
                </div>
            </form>
        </SideModal>
    );
}



// ============================================================================
// 2. ASSIGNMENT MODAL (Handles both Create & Edit)
// ============================================================================
function AssignmentModal({ isOpen, onClose, routeData, schoolId, assignmentData, onSuccess }: { isOpen: boolean, onClose: () => void, routeData: any, schoolId: string, assignmentData?: any, onSuccess: () => void }) {
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Dropdown Data
    const [busOptions, setBusOptions] = useState<{ label: string, value: string }[]>([]);
    const [driverOptions, setDriverOptions] = useState<{ label: string, value: string }[]>([]);

    useEffect(() => {
        if (isOpen && schoolId) {
            // Fetch Buses
            (window as any).api.bus.getDropdown(schoolId).then((res: any) => {
                if (res.ok) setBusOptions(res.data.map((b: any) => ({ label: b.registrationNo, value: b._id })));
            });
            // Fetch Drivers (Assuming similar IPC exists based on your setup)
            if ((window as any).api.driver?.getDropdown) {
                (window as any).api.driver.getDropdown(schoolId).then((res: any) => {
                    if (res.ok) setDriverOptions(res.data.map((d: any) => ({ label: d.driverName || d.name, value: d._id })));
                });
            }
        }
    }, [isOpen, schoolId]);

    // Form State
    const [busId, setBusId] = useState('');
    const [driverId, setDriverId] = useState('');
    const [shift, setShift] = useState('pickup');
    const [stopTimings, setStopTimings] = useState<{ stopName: string, time: string }[]>([]);

    // Pre-fill state on open
    useEffect(() => {
        if (isOpen) {
            setBusId(assignmentData?.busId?._id || assignmentData?.busId || '');
            setDriverId(assignmentData?.driverId?._id || assignmentData?.driverId || '');
            setShift(assignmentData?.shift || 'pickup');

            setStopTimings(routeData.stops?.map((s: any) => {
                const existingTiming = assignmentData?.stopTimings?.find((t: any) => t.stopName === s.stopName || t.stopId === s._id);
                return { stopName: s.stopName, time: existingTiming?.time || '' };
            }) || []);
        }
    }, [isOpen, assignmentData, routeData]);

    const handleTimeChange = (index: number, val: string) => {
        setStopTimings(prev => {
            const updated = [...prev];
            updated[index].time = val;
            return updated;
        });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (!busId) return toast.error("Bus are mandatory.");

            const missingTime = stopTimings.find(t => !t.time);
            if (missingTime) return toast.error(`Please provide a time for stop: ${missingTime.stopName}`);

            setIsSubmitting(true);

            if (assignmentData) {
                // UPDATE Mode
                const payload = { busId, driverId, shift, stopTimings };
                const response = await (window as any).api.busRoute.updateAssignment(routeData._id, schoolId, assignmentData._id, payload);
                if (!response.ok) throw new Error(response.message);
                toast.success("Assignment Updated Successfully!");
            } else {
                // CREATE Mode
                const assignments = [{ busId, driverId, shift, stopTimings }];
                const response = await (window as any).api.busRoute.addAssignments(routeData._id, schoolId, assignments);
                if (!response.ok) throw new Error(response.message);
                toast.success("Assignment Added Successfully!");
            }
            onSuccess();
            onClose();
        } catch (error: any) {
            toast.error(error.message || "Failed to process assignment.");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <SideModal isOpen={isOpen} onClose={onClose} title={assignmentData ? "Edit Bus Assignment" : "Assign Bus to Route"}>
            <form onSubmit={handleSubmit} className="flex flex-col h-full gap-4">
                <div className="flex flex-col gap-4 overflow-y-auto custom-scrollbar pr-2 flex-1 pb-4 !mt-2">

                    <div className="bg-surface/50 p-4 rounded-xl border border-border/50 grid grid-cols-1 gap-4">
                        <div className="flex flex-col gap-1.5">
                            <Label>Select Bus *</Label>
                            <SearchSelect options={busOptions} value={busId} onChange={(opt) => setBusId(String(opt.value))} placeholder="Search Bus..." />
                        </div>
                        <div className=" flex-col gap-1.5 hidden">
                            <Label>Select Driver</Label>
                            <SearchSelect options={driverOptions} value={driverId} onChange={(opt) => setDriverId(String(opt.value))} placeholder="Search Driver..." />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label>Shift *</Label>
                            <SearchSelect
                                options={[
                                    { label: 'Pick Up', value: 'pickup' },
                                    { label: 'Drop', value: 'drop' }
                                ]}
                                value={shift}
                                onChange={(opt) => setShift(String(opt.value))}
                                placeholder="Select Shift..."
                            />
                        </div>
                    </div>

                    <div className="bg-surface/50 p-4 rounded-xl border border-border/50 flex flex-col gap-4">
                        <div>
                            <Label>Stop Timings Config</Label>
                            <p className="text-xs text-muted !mt-0.5">Set the expected arrival time for each stop on this route.</p>
                        </div>

                        <div className="flex flex-col gap-2.5">
                            {stopTimings.map((stop, idx) => (
                                <div
                                    key={idx}
                                    className="flex items-center justify-between gap-4 bg-background border border-border p-2.5 rounded-lg shadow-sm"
                                >
                                    <p className="text-sm !font-semibold text-foreground truncate flex-1">
                                        {stop.stopName}
                                    </p>

                                    <input
                                        type="time"
                                        value={stop.time}
                                        onChange={(e) => handleTimeChange(idx, e.target.value)}
                                        className="rounded-lg border border-border bg-background px-3 py-1.5 text-sm !font-medium text-foreground [color-scheme:light] focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-colors w-[130px]"
                                        required
                                    />
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
                <div className="!mt-auto pt-4 flex justify-end gap-3 border-t border-border shrink-0">
                    <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>Cancel</Button>
                    <Button type="submit" variant="primary" isLoading={isSubmitting}>{assignmentData ? "Save Changes" : "Add Assignment"}</Button>
                </div>
            </form>
        </SideModal>
    );
}