// src/renderer/src/components/school/AdmissionRecord.tsx
import { JSX, useCallback, useEffect, useRef, useState } from 'react'
import {
  ArrowLeft, Loader2, FileText, CheckCircle, Clock, XCircle,
  Eye, GraduationCap, User, MapPin, Users, FileX
} from 'lucide-react'
import { toast } from '@renderer/shared/ui/ToastContext'
import { Button } from '@renderer/shared/ui/Button'
import { SideModal } from '@renderer/shared/ui/SideModal'
import type { AdmissionFormOutput } from '@renderer/types/admissionForm.types'
import type { AdmissionBookOutput } from '@renderer/types/admissionBook.types'

interface AdmissionRecordProps {
  admissionBook: AdmissionBookOutput
  onBack: () => void
}

export function AdmissionRecord({ admissionBook, onBack }: AdmissionRecordProps): JSX.Element {
  const [schoolId, setSchoolId] = useState<string | null>(null)
  
  // Table List State
  const [records, setRecords] = useState<AdmissionFormOutput[]>([])
  const [totalRecords, setTotalRecords] = useState(0)
  const [, setPage] = useState(1)
  const [hasNextPage, setHasNextPage] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isFetchingNextPage, setIsFetchingNextPage] = useState(false)

  // Single Modal State
  const [selectedFormId, setSelectedFormId] = useState<string | null>(null)
  const [singleFormData, setSingleFormData] = useState<AdmissionFormOutput | null>(null)
  const [isFetchingSingle, setIsFetchingSingle] = useState(false)

  const loadMoreRef = useRef<HTMLDivElement | null>(null)

  // Fetch initial school context
  useEffect(() => {
    window.api.school.getCurrent().then((school) => {
      if (school) {
        setSchoolId(school._id)
      }
    })
  }, [])

  // Fetch forms list
  const fetchForms = useCallback(async (currentPage: number, append = false) => {
    if (!schoolId) return

    try {
      if (!append) setIsLoading(true)
      else setIsFetchingNextPage(true)

      const limit = 20
      const res = await window.api.admissionForm.getAllFiltered({
        schoolId,
        academicYear: admissionBook.academicYear,
        page: currentPage,
        limit
      })

      if (res.ok && res.data) {
        // Filter locally to match the specific book since our backend filter doesn't have admissionBookId natively yet
        const bookRecords = res.data.forms.filter((f) => f.admissionBookId === admissionBook._id)
        
        setRecords(prev => append ? [...prev, ...bookRecords] : bookRecords)
        setTotalRecords(res.data.totalForms)
        setHasNextPage(res.data.hasNextPage)
      } else {
        toast.error(res.message || 'Failed to load records')
      }
    } catch {
      toast.error('An error occurred while loading forms')
    } finally {
      setIsLoading(false)
      setIsFetchingNextPage(false)
    }
  }, [schoolId, admissionBook._id, admissionBook.academicYear])

  // Initial load
  useEffect(() => {
    if (schoolId) {
      setPage(1)
      fetchForms(1, false)
    }
  }, [schoolId, fetchForms])

  // Intersection Observer for Infinite Scroll
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasNextPage && !isFetchingNextPage) {
          setPage((prev) => {
            const next = prev + 1
            fetchForms(next, true)
            return next
          })
        }
      },
      { threshold: 0.5 }
    )

    const currentRef = loadMoreRef.current
    if (currentRef) observer.observe(currentRef)

    return () => {
      if (currentRef) observer.unobserve(currentRef)
    }
  }, [hasNextPage, isFetchingNextPage, fetchForms])

  // Fetch single form for modal
  useEffect(() => {
    if (!selectedFormId) {
      setSingleFormData(null)
      return
    }

    const loadSingle = async () => {
      setIsFetchingSingle(true)
      try {
        const res = await window.api.admissionForm.getSingle({ id: selectedFormId })
        if (res.ok && res.data) {
          setSingleFormData(res.data)
        } else {
          toast.error('Failed to load form details')
        }
      } catch {
        toast.error('An error occurred')
      } finally {
        setIsFetchingSingle(false)
      }
    }

    loadSingle()
  }, [selectedFormId])

  return (
    <div className="h-full flex flex-col animate-in slide-in-from-right-4 duration-300 gap-4">
      
      {/* Header section mimicking CardHeader */}
      <div className="flex items-center justify-between bg-surface border border-border p-4 rounded-xl shadow-sm">
        <div>
          <h2 className="text-lg !font-semibold text-heading">
            Admission Book: {admissionBook.bookName}
          </h2>
          <p className="text-sm text-muted">Total Forms: {totalRecords}</p>
        </div>
        <Button variant="outline" size="sm" leftIcon={<ArrowLeft size={16} />} onClick={onBack}>
          Back to Books
        </Button>
      </div>

      {/* Main Table Area */}
      <div className="flex-1 bg-surface border border-border rounded-xl flex flex-col overflow-hidden shadow-sm min-h-[400px]">
        {isLoading ? (
          <div className="flex-1 flex items-center justify-center text-muted">
            <Loader2 className="animate-spin text-primary" size={32} />
          </div>
        ) : records.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-muted/60 py-12">
            <FileText size={48} className="!mb-3 opacity-50" />
            <p className="text-sm !font-medium">No admission forms found in this book.</p>
          </div>
        ) : (
          <div className="flex-1 overflow-auto custom-scrollbar relative flex flex-col">
            <div className="w-full overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm min-w-[900px]">
                <thead className="bg-surface sticky top-0 z-10 shadow-sm">
                  <tr>
                    <th className="px-4 py-3 !font-bold text-muted uppercase tracking-wider text-[11px] border-b border-border w-12">S.No</th>
                    <th className="px-4 py-3 !font-bold text-muted uppercase tracking-wider text-[11px] border-b border-border">Date</th>
                    <th className="px-4 py-3 !font-bold text-muted uppercase tracking-wider text-[11px] border-b border-border">Form No.</th>
                    <th className="px-4 py-3 !font-bold text-muted uppercase tracking-wider text-[11px] border-b border-border">Student Name</th>
                    <th className="px-4 py-3 !font-bold text-muted uppercase tracking-wider text-[11px] border-b border-border">Class Applied</th>
                    <th className="px-4 py-3 !font-bold text-muted uppercase tracking-wider text-[11px] border-b border-border text-center">Status</th>
                    <th className="px-4 py-3 !font-bold text-muted uppercase tracking-wider text-[11px] border-b border-border text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {records.map((record, index) => (
                    <tr key={record._id} className="hover:bg-background/50 transition-colors">
                      <td className="px-4 py-3 !font-bold text-muted whitespace-nowrap">
                        {index + 1}
                      </td>
                      <td className="px-4 py-3 text-muted text-xs !font-medium whitespace-nowrap">
                        <div className="!font-bold text-foreground">
                          {new Date(record.createdAt).toLocaleDateString('en-IN', {
                            day: '2-digit', month: 'short', year: 'numeric'
                          })}
                        </div>
                      </td>
                      <td className="px-4 py-3 !font-bold text-primary whitespace-nowrap">
                        {record.formNumber || <span className="text-muted italic">N/A</span>}
                      </td>
                      <td className="px-4 py-3">
                        <p className="!font-bold text-foreground capitalize whitespace-nowrap">
                          {record.studentName || 'Pending Completion'}
                        </p>
                        <p className="text-[11px] text-muted !font-medium whitespace-nowrap">
                          {record.mobileNumber || 'No Phone'}
                        </p>
                      </td>
                      <td className="px-4 py-3 !font-medium text-foreground whitespace-nowrap">
                        {record.admissionSoughtFor || '-'}
                      </td>
                      <td className="px-4 py-3 text-center whitespace-nowrap">
                        {record.status === 'Approved' ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] !font-bold uppercase tracking-wider bg-success/10 text-success border border-success/20">
                            <CheckCircle size={12} /> Approved
                          </span>
                        ) : record.status === 'Pending' ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] !font-bold uppercase tracking-wider bg-warning/10 text-warning border border-warning/20">
                            <Clock size={12} /> Pending
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] !font-bold uppercase tracking-wider bg-danger/10 text-danger border border-danger/20">
                            <XCircle size={12} /> {record.status || 'Unknown'}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <Button
                          variant="outline"
                          size="sm"
                          leftIcon={<Eye size={14} />}
                          onClick={() => setSelectedFormId(record._id)}
                        >
                          View
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Infinite Scroll Trigger */}
            <div ref={loadMoreRef} className="py-6 flex justify-center items-center shrink-0">
              {isFetchingNextPage ? (
                <div className="flex items-center gap-2 text-primary !font-medium text-sm">
                  <Loader2 className="animate-spin" size={16} /> Loading more...
                </div>
              ) : hasNextPage ? (
                <span className="text-xs text-muted !font-medium">Scroll down for more</span>
              ) : records.length > 0 ? (
                <span className="text-[11px] text-muted/50 !font-bold uppercase tracking-widest border-t border-border/50 pt-4 w-1/2 text-center">
                  End of Records
                </span>
              ) : null}
            </div>
          </div>
        )}
      </div>

      {/* --- SIDE MODAL FOR DETAILED VIEW --- */}
      <SideModal
        isOpen={!!selectedFormId}
        onClose={() => setSelectedFormId(null)}
        title="Admission Form Details"
      >
        <div className="flex flex-col h-full animate-in fade-in duration-200">
          {isFetchingSingle ? (
            <div className="flex-1 flex flex-col items-center justify-center text-muted">
              <Loader2 className="animate-spin text-primary !mb-4" size={32} />
              <p className="text-sm !font-medium">Loading details...</p>
            </div>
          ) : !singleFormData ? (
            <div className="flex-1 flex flex-col items-center justify-center text-muted text-sm">
              <FileX size={48} className="!mb-3 opacity-30" />
              <p>Form details not available.</p>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 space-y-5 pb-6">
              
              {/* 1. Header Overview */}
              <div className="bg-surface border border-border p-4 rounded-xl flex justify-between items-center shadow-sm">
                <div>
                  <p className="text-xs text-muted !font-bold uppercase tracking-wider">Form Number</p>
                  <p className="text-lg !font-bold text-primary">{singleFormData.formNumber}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-muted !font-bold uppercase tracking-wider !mb-1">Status</p>
                  <span className={`px-2 py-1 rounded text-[10px] !font-bold uppercase tracking-wider border ${
                    singleFormData.status === 'Approved' ? 'bg-success/10 text-success border-success/20' :
                    singleFormData.status === 'Pending' ? 'bg-warning/10 text-warning border-warning/20' :
                    'bg-danger/10 text-danger border-danger/20'
                  }`}>
                    {singleFormData.status || 'Unknown'}
                  </span>
                  {singleFormData.isSubmitted && singleFormData.submittedAt && (
                    <p className="text-[10px] text-muted !font-medium !mt-1.5">
                      Submitted: {new Date(singleFormData.submittedAt).toLocaleDateString()}
                    </p>
                  )}
                </div>
              </div>

              {/* 2. Academic Request Section */}
              <div className="bg-surface border border-border rounded-xl overflow-hidden shadow-sm">
                <div className="bg-background/50 px-4 py-2 border-b border-border flex items-center gap-2">
                  <GraduationCap className="text-muted" size={14} />
                  <h4 className="text-xs !font-bold text-muted uppercase tracking-wider">Academic Request</h4>
                </div>
                <div className="p-4 grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-xs text-muted !mb-0.5">Admission Sought For</p>
                    <p className="!font-bold text-primary">{singleFormData.admissionSoughtFor || '-'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted !mb-0.5">Previous Examination Passed</p>
                    <p className="!font-semibold text-foreground">{singleFormData.examinationPassed || '-'}</p>
                  </div>
                </div>
              </div>

              {/* 3. Personal Details Section */}
              <div className="bg-surface border border-border rounded-xl overflow-hidden shadow-sm">
                <div className="bg-background/50 px-4 py-2 border-b border-border flex items-center gap-2">
                  <User className="text-muted" size={14} />
                  <h4 className="text-xs !font-bold text-muted uppercase tracking-wider">Personal Details</h4>
                </div>
                <div className="p-4 grid grid-cols-2 gap-4 text-sm">
                  <div className="col-span-2 sm:col-span-1">
                    <p className="text-xs text-muted !mb-0.5">Student Name</p>
                    <p className="!font-bold text-foreground capitalize">{singleFormData.studentName || '-'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted !mb-0.5">Gender</p>
                    <p className="!font-semibold text-foreground capitalize">{singleFormData.gender || '-'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted !mb-0.5">Date of Birth</p>
                    <p className="!font-semibold text-foreground">
                      {singleFormData.dob ? new Date(singleFormData.dob).toLocaleDateString('en-IN') : '-'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted !mb-0.5">Age</p>
                    <p className="!font-semibold text-foreground">{singleFormData.age ? `${singleFormData.age} years` : '-'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted !mb-0.5">Religion</p>
                    <p className="!font-semibold text-foreground">{singleFormData.religion || '-'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted !mb-0.5">Community</p>
                    <p className="!font-semibold text-foreground">{singleFormData.community || '-'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted !mb-0.5">Mother Tongue</p>
                    <p className="!font-semibold text-foreground">{singleFormData.motherTongue || '-'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted !mb-0.5">EMIS Number</p>
                    <p className="!font-semibold text-foreground">{singleFormData.emisNumber || '-'}</p>
                  </div>
                </div>
              </div>

              {/* 4. Contact & Address Section */}
              <div className="bg-surface border border-border rounded-xl overflow-hidden shadow-sm">
                <div className="bg-background/50 px-4 py-2 border-b border-border flex items-center gap-2">
                  <MapPin className="text-muted" size={14} />
                  <h4 className="text-xs !font-bold text-muted uppercase tracking-wider">Contact & Address</h4>
                </div>
                <div className="p-4 grid grid-cols-1 gap-4 text-sm">
                  <div>
                    <p className="text-xs text-muted !mb-0.5">Mobile Number</p>
                    <p className="!font-semibold text-foreground">{singleFormData.mobileNumber || '-'}</p>
                  </div>
                  <div className="pt-2 border-t border-border/50">
                    <p className="text-xs text-muted !mb-1">Current Address</p>
                    <p className="!font-medium text-foreground text-sm">{singleFormData.currentAddress || '-'}</p>
                  </div>
                  <div className="pt-2 border-t border-border/50">
                    <p className="text-xs text-muted !mb-1">Permanent Address</p>
                    <p className="!font-medium text-foreground text-sm">{singleFormData.permanentAddress || '-'}</p>
                  </div>
                </div>
              </div>

              {/* 5. Parent Details Section */}
              <div className="bg-surface border border-border rounded-xl overflow-hidden shadow-sm">
                <div className="bg-background/50 px-4 py-2 border-b border-border flex items-center gap-2">
                  <Users className="text-muted" size={14} />
                  <h4 className="text-xs !font-bold text-muted uppercase tracking-wider">Parent Details</h4>
                </div>
                <div className="p-4 grid grid-cols-2 gap-y-4 gap-x-6 text-sm">
                  
                  {/* Father */}
                  <div className="col-span-2 bg-background/50 p-3 rounded-lg border border-border/50">
                    <p className="text-xs !font-bold text-muted uppercase tracking-wider !mb-2 border-b border-border pb-1">Father Info</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <p className="text-[10px] text-muted">Name</p>
                        <p className="!font-semibold text-foreground capitalize">{singleFormData.fatherName || '-'}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-muted">Education</p>
                        <p className="!font-medium text-foreground">{singleFormData.fatherEducation || '-'}</p>
                      </div>
                      <div className="sm:col-span-2">
                        <p className="text-[10px] text-muted">Occupation</p>
                        <p className="!font-medium text-foreground">{singleFormData.fatherOccupation || '-'}</p>
                      </div>
                    </div>
                  </div>

                  {/* Mother */}
                  <div className="col-span-2 bg-background/50 p-3 rounded-lg border border-border/50">
                    <p className="text-xs !font-bold text-muted uppercase tracking-wider !mb-2 border-b border-border pb-1">Mother Info</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <p className="text-[10px] text-muted">Name</p>
                        <p className="!font-semibold text-foreground capitalize">{singleFormData.motherName || '-'}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-muted">Education</p>
                        <p className="!font-medium text-foreground">{singleFormData.motherEducation || '-'}</p>
                      </div>
                      <div className="sm:col-span-2">
                        <p className="text-[10px] text-muted">Occupation</p>
                        <p className="!font-medium text-foreground">{singleFormData.motherOccupation || '-'}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          )}
          
          <div className="shrink-0 pt-4 border-t border-border !mt-auto flex justify-end">
            <Button variant="outline" onClick={() => setSelectedFormId(null)}>Close</Button>
          </div>
        </div>
      </SideModal>
    </div>
  )
}