// src/renderer/src/components/school/AdmissionFormSingle.tsx
import { JSX, useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Save, CheckCircle, XCircle, Clock, Loader2 } from 'lucide-react'
import { toast } from '@renderer/shared/ui/ToastContext'
import { Button } from '@renderer/shared/ui/Button'
import { Input } from '@renderer/shared/ui/Input'
import { SearchSelect } from '@renderer/shared/ui/SearchSelect'
import type { AdmissionFormOutput, AdmissionFormStatus } from '@renderer/types/admissionForm.types'
import { Card } from '@renderer/shared/ui/Card'

const GENDER_OPTIONS = [
  { label: 'Male', value: 'Male' },
  { label: 'Female', value: 'Female' },
  { label: 'Other', value: 'Other' }
]

export function AdmissionFormSingle(): JSX.Element {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false)

  // Base form data from DB
  const [originalData, setOriginalData] = useState<AdmissionFormOutput | null>(null)

  // Editable form state
  const [formData, setFormData] = useState<Partial<AdmissionFormOutput>>({})

  // 1. Fetch Form Data
  useEffect(() => {
    if (!id) return

    const loadForm = async () => {
      setIsLoading(true)
      try {
        const res = await window.api.admissionForm.getSingle({ id })
        if (res.ok && res.data) {
          setOriginalData(res.data)
          setFormData(res.data)
        } else {
          toast.error(res.message || 'Failed to load form details')
          navigate(-1) // Safe back navigation
        }
      } catch (error: any) {
        toast.error(error?.message || 'An error occurred while fetching the form')
        navigate(-1)
      } finally {
        setIsLoading(false)
      }
    }

    loadForm()
  }, [id, navigate])

  // 2. Handlers
  const handleChange = (field: keyof AdmissionFormOutput, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!id) return

    setIsSaving(true)
    try {
      const res = await window.api.admissionForm.updateDetails({
        identifier: { id },
        updates: formData
      })

      if (res.ok && res.data) {
        toast.success(res.message || 'Application details updated!')
        setOriginalData(res.data)
        setFormData(res.data)
      } else {
        toast.error(res.message || 'Failed to update details')
      }
    } catch (error:any) {
      toast.error(error?.message || 'An error occurred while saving')
    } finally {
      setIsSaving(false)
    }
  }

  const handleUpdateStatus = async (status: AdmissionFormStatus) => {
    if (!id) return

    if (status === 'Rejected' && !window.confirm('Are you sure you want to reject this application?')) {
      return
    }

    setIsUpdatingStatus(true)
    try {
      const res = await window.api.admissionForm.updateStatus({
        identifier: { id },
        status
      })

      if (res.ok && res.data) {
        toast.success(res.message || `Application marked as ${status}!`)
        setOriginalData(res.data)
        setFormData((prev) => ({ ...prev, status: res.data!.status }))
      } else {
        toast.error(res.message || 'Failed to update status')
      }
    } catch {
      toast.error('An error occurred while updating status')
    } finally {
      setIsUpdatingStatus(false)
    }
  }

  if (isLoading) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center text-muted">
        <Loader2 className="animate-spin text-primary mb-4" size={32} />
        <p className="text-sm font-medium">Loading Application...</p>
      </div>
    )
  }

  if (!originalData) return <div />

  return (
    <div className="w-full max-w-full mx-auto animate-in fade-in duration-300 pb-12">
      
      {/* HEADER SECTION - Clean and Professional */}
      <header className="flex flex-col md:flex-row md:items-center justify-between bg-surface border border-border p-5 rounded-xl shadow-sm gap-4 !mb-6">
        <div className="flex items-center gap-4">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => navigate(-1)} 
            leftIcon={<ArrowLeft size={16} />}
            className="shrink-0"
          >
            Back
          </Button>
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-xl font-bold text-heading">
                Application #{originalData.formNumber}
              </h2>
              {/* Dynamic Status Pill */}
              <span className={`px-2.5 py-1 text-[11px] rounded-full uppercase font-bold tracking-wider border ${
                formData.status === 'Approved' ? 'bg-success-soft text-success border-success/20' :
                formData.status === 'Rejected' ? 'bg-danger-soft text-danger border-danger/20' :
                'bg-warning-soft text-warning border-warning/20'
              }`}>
                {formData.status}
              </span>
            </div>
            <p className="text-sm text-muted mt-0.5">
              Generated on {new Date(originalData.createdAt).toLocaleDateString('en-IN', {
                day: 'numeric', month: 'long', year: 'numeric'
              })}
            </p>
          </div>
        </div>

        {/* STATUS ACTIONS */}
        <div className="flex items-center gap-2 bg-surface-raised p-1.5 rounded-lg border border-border">
          <Button
            variant={formData.status === 'Approved' ? 'primary' : 'ghost'}
            size="sm"
            leftIcon={<CheckCircle size={15} className={formData.status === 'Approved' ? 'text-surface' : 'text-success'} />}
            onClick={() => handleUpdateStatus('Approved')}
            disabled={isUpdatingStatus}
          >
            Approve
          </Button>
          <Button
            variant={formData.status === 'Pending' ? 'primary' : 'ghost'}
            size="sm"
            leftIcon={<Clock size={15} className={formData.status === 'Pending' ? 'text-surface' : 'text-warning'} />}
            onClick={() => handleUpdateStatus('Pending')}
            disabled={isUpdatingStatus}
          >
            Pending
          </Button>
          <Button
            variant={formData.status === 'Rejected' ? 'primary' : 'ghost'}
            size="sm"
            leftIcon={<XCircle size={15} className={formData.status === 'Rejected' ? 'text-surface' : 'text-danger'} />}
            onClick={() => handleUpdateStatus('Rejected')}
            disabled={isUpdatingStatus}
          >
            Reject
          </Button>
        </div>
      </header>

      {/* FORM BODY */}
      <form onSubmit={handleSaveDetails} className="flex flex-col gap-6">

        {/* 1. Academic Request */}
        <Card className="bg-surface border border-border rounded-xl shadow-sm mb-6">
          <div className="px-6 py-4 border-b border-border bg-surface-raised/50 rounded-t-xl">
            <h3 className="text-sm font-bold text-heading uppercase tracking-wider">Academic Request</h3>
          </div>
          {/* 5-Column Grid */}
          <div className="p-6 grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-4 md:gap-6">
            <div className="xl:col-span-2">
              <Input
                label="Admission Sought For (Class/Grade)"
                value={formData.admissionSoughtFor || ''}
                onChange={(e) => handleChange('admissionSoughtFor', e.target.value)}
                placeholder="e.g., Grade 1"
              />
            </div>
            <div className="xl:col-span-3">
              <Input
                label="Previous Examination Passed"
                value={formData.examinationPassed || ''}
                onChange={(e) => handleChange('examinationPassed', e.target.value)}
                placeholder="e.g., UKG"
              />
            </div>
          </div>
        </Card>

        {/* 2. Personal Details */}
        <section className="bg-surface border border-border rounded-xl shadow-sm mb-6">
          <div className="px-6 py-4 border-b border-border bg-surface-raised/50 rounded-t-xl">
            <h3 className="text-sm font-bold text-heading uppercase tracking-wider">Personal Details</h3>
          </div>
          {/* 5-Column Grid */}
          <div className="p-6 grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-6">
            <div className="md:col-span-2 xl:col-span-2">
              <Input
                label="Student Name"
                value={formData.studentName || ''}
                onChange={(e) => handleChange('studentName', e.target.value)}
                required
              />
            </div>
            <div className="xl:col-span-1">
              <Input
                label="Date of Birth"
                type="date"
                value={formData.dob ? formData.dob.split('T')[0] : ''}
                onChange={(e) => handleChange('dob', e.target.value)}
              />
            </div>
            <div className="xl:col-span-1">
              <Input
                label="Age"
                type="number"
                value={formData.age || ''}
                onChange={(e) => handleChange('age', parseInt(e.target.value))}
              />
            </div>
            <div className="xl:col-span-1">
              <SearchSelect
                label="Gender"
                options={GENDER_OPTIONS}
                value={formData.gender || null}
                onChange={(opt) => handleChange('gender', opt?.value || null)}
                placeholder="Select gender"
              />
            </div>
            
            {/* Row 2 */}
            <div className="xl:col-span-1">
              <Input
                label="Mother Tongue"
                value={formData.motherTongue || ''}
                onChange={(e) => handleChange('motherTongue', e.target.value)}
              />
            </div>
            <div className="xl:col-span-1">
              <Input
                label="Religion"
                value={formData.religion || ''}
                onChange={(e) => handleChange('religion', e.target.value)}
              />
            </div>
            <div className="xl:col-span-1">
              <Input
                label="Community / Category"
                value={formData.community || ''}
                onChange={(e) => handleChange('community', e.target.value)}
              />
            </div>
            <div className="md:col-span-2 xl:col-span-2">
              <Input
                label="EMIS / Education Number"
                value={formData.emisNumber || ''}
                onChange={(e) => handleChange('emisNumber', e.target.value)}
              />
            </div>
          </div>
        </section>

        {/* 3. Contact & Address */}
        <section className="bg-surface border border-border rounded-xl shadow-sm mb-6">
          <div className="px-6 py-4 border-b border-border bg-surface-raised/50 rounded-t-xl">
            <h3 className="text-sm font-bold text-heading uppercase tracking-wider">Contact & Address</h3>
          </div>
          {/* 5-Column Grid */}
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4 md:gap-6">
            <div className="xl:col-span-1">
              <Input
                label="Primary Mobile Number"
                type="tel"
                value={formData.mobileNumber || ''}
                onChange={(e) => handleChange('mobileNumber', e.target.value)}
              />
            </div>
            <div className="xl:col-span-2">
              <Input
                label="Current Address"
                value={formData.currentAddress || ''}
                onChange={(e) => handleChange('currentAddress', e.target.value)}
              />
            </div>
            <div className="xl:col-span-2">
              <Input
                label="Permanent Address"
                value={formData.permanentAddress || ''}
                onChange={(e) => handleChange('permanentAddress', e.target.value)}
              />
            </div>
          </div>
        </section>

        {/* 4. Parent Details */}
        <section className="bg-surface border border-border rounded-xl shadow-sm mb-6">
          <div className="px-6 py-4 border-b border-border bg-surface-raised/50 rounded-t-xl">
            <h3 className="text-sm font-bold text-heading uppercase tracking-wider">Parent Details</h3>
          </div>
          
          <div className="p-6 flex flex-col gap-8">
            {/* Father Details */}
            <div className="bg-background/50 p-5 rounded-lg border border-border/50 shadow-inner">
              <h4 className="text-xs font-bold text-primary uppercase tracking-widest border-b border-border pb-2 mb-4">
                Father&apos;s Information
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-4 md:gap-6">
                <div className="xl:col-span-2">
                  <Input
                    label="Father's Name"
                    value={formData.fatherName || ''}
                    onChange={(e) => handleChange('fatherName', e.target.value)}
                  />
                </div>
                <div className="xl:col-span-1">
                  <Input
                    label="Education"
                    value={formData.fatherEducation || ''}
                    onChange={(e) => handleChange('fatherEducation', e.target.value)}
                  />
                </div>
                <div className="xl:col-span-2">
                  <Input
                    label="Occupation"
                    value={formData.fatherOccupation || ''}
                    onChange={(e) => handleChange('fatherOccupation', e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* Mother Details */}
            <div className="bg-background/50 p-5 rounded-lg border border-border/50 shadow-inner">
              <h4 className="text-xs font-bold text-primary uppercase tracking-widest border-b border-border pb-2 mb-4">
                Mother&apos;s Information
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-4 md:gap-6">
                <div className="xl:col-span-2">
                  <Input
                    label="Mother's Name"
                    value={formData.motherName || ''}
                    onChange={(e) => handleChange('motherName', e.target.value)}
                  />
                </div>
                <div className="xl:col-span-1">
                  <Input
                    label="Education"
                    value={formData.motherEducation || ''}
                    onChange={(e) => handleChange('motherEducation', e.target.value)}
                  />
                </div>
                <div className="xl:col-span-2">
                  <Input
                    label="Occupation"
                    value={formData.motherOccupation || ''}
                    onChange={(e) => handleChange('motherOccupation', e.target.value)}
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Form Actions Footer */}
        <div className="flex justify-end gap-3 bg-surface p-4 rounded-xl border border-border shadow-sm mt-2">
          <Button type="button" variant="outline" onClick={() => navigate(-1)}>
            Discard Changes
          </Button>
          <Button type="submit" variant="primary" leftIcon={<Save size={16} />} isLoading={isSaving}>
            Save Application Details
          </Button>
        </div>

      </form>
    </div>
  )
}