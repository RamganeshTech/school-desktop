// src/preload/index.ts
import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'
import type { AcademicTermDate, SchoolInput } from '../main/db/repositories/schoolRepo'
import type { ClassCreateInput, ClassUpdateInput } from '../main/db/repositories/classRepo'
import type { SectionCreateInput, SectionUpdateInput } from '../main/db/repositories/sectionRepo'
import type { UserCreateInput, UserUpdateInput } from '../main/db/repositories/userRepo'
import { AdmissionFormFilter, AdmissionFormOutput, AdmissionFormStatus } from '../main/db/repositories/admission_repo/admissionFormRepo'
import { CreateStudentPayload } from '../main/services/studentService'
import { StudentFilters, StudentUpdateInput } from '../main/db/repositories/studentRepo'
import { ApproveConcessionPayload, AssignStudentToClassPayload, GetAllStudentRecordsPayload, GetStudentRecordPayload, RemoveStudentFromClassPayload, RevertFeeTransactionPayload, UpdateConcessionDetailsPayload, UploadConcessionProofPayload } from '../main/types/studentrecord.types'
import { DeleteStudentRecordPayload, ToggleStudentRecordStatusPayload, UpdateStudentRecordNewOldTypePayload } from '../main/ipc/studentRecordIPC'
import { GetBillRecordsPayload } from '../main/types/billRecord.types'
import { CreateBillBookPayload, DeleteBillBookPayload, EditBillNumberPayload, UpdateBillBookPayload } from '../main/types/billbook.types'
import { GetFeeConfigPayload, UpsertFeeConfigPayload } from '../main/types/feeStructureConfig.types'
import { DeleteFeeStructurePayload, GetFeeStructureByClassPayload, SetFeeStructurePayload } from '../main/types/feeStructure.types'
import { ApplyConcessionPayload, CollectFeePayload } from '../main/types/feeCollection.types'
import { GetFeeReportPayload } from '../main/types/feeReport.types'
import { ImportStudentRecordsPayload } from '../main/services/studentRecordService'
import {
  FinanceStatsPayload, FinanceTimelinePayload,
  CollectedFeesStatsPayload,
  RecentFeeActivityPayload
} from '../main/types/financeLedger.types'
export const api = {
  school: {
    getCurrent: () => ipcRenderer.invoke('school:getCurrent'),
    getById: (id: string) => ipcRenderer.invoke('school:getById', id),
    //  create is not used instad e can se comleteOnboarding
    create: (data: SchoolInput) => ipcRenderer.invoke('school:create', data),
    completeOnboarding: (payload: { school: any; admin: any }) =>
      ipcRenderer.invoke('school:completeOnboarding', payload),
    update: (id: string, data: Partial<SchoolInput>) =>
      ipcRenderer.invoke('school:update', { id, data }),
    updateLogo: (id: string, file: { path: string; originalName: string; mimeType: string }) =>
      ipcRenderer.invoke('school:updateLogo', { id, file }),
    updateSocialPlatform: (id: string, platform: string, link: string) =>
      ipcRenderer.invoke('school:updateSocialPlatform', { id, platform, link }),
    deleteAcademicTermDates: (id: string, academicYear: string) =>
      ipcRenderer.invoke('school:deleteAcademicTermDates', { id, academicYear }),
    updateAcademicTermDates: (id: string, entry: AcademicTermDate) =>
      ipcRenderer.invoke('school:updateAcademicTermDates', { id, entry }),
    // add to schoolIpc.ts

    getSocialPlatforms: (id: string) => ipcRenderer.invoke('school:getSocialPlatforms', id),

    generateSigningKeys: (payload: { schoolId: string; force?: boolean }) => ipcRenderer.invoke('school:generateSigningKeys', payload),
    getSigningKeyInfo: (schoolId: string) => ipcRenderer.invoke('school:getSigningKeyInfo', schoolId),

    // 🌟 NEW — recovery code
    regenerateRecoveryCode: (schoolId: string) => ipcRenderer.invoke('school:regenerateRecoveryCode', schoolId),
    resetPasswordWithRecoveryCode: (payload: { schoolId: string; userName: string; recoveryCode: string; newPassword: string }) =>
      ipcRenderer.invoke('school:resetPasswordWithRecoveryCode', payload),

    delete: (id: string) => ipcRenderer.invoke('school:delete', id)
  },

  class: {
    getAll: (schoolId: string) => ipcRenderer.invoke('class:getAll', schoolId),
    getById: (id: string) => ipcRenderer.invoke('class:getById', id),
    create: (data: ClassCreateInput) => ipcRenderer.invoke('class:create', data),
    update: (id: string, data: ClassUpdateInput) =>
      ipcRenderer.invoke('class:update', { id, data }),
    delete: (id: string) => ipcRenderer.invoke('class:delete', id),
    deleteWithSections: (id: string) => ipcRenderer.invoke('class:deleteWithSections', id),
    deleteAll: (schoolId: string) => ipcRenderer.invoke('class:deleteAll', schoolId),
    importClassesExcel: (schoolId: string) =>
      ipcRenderer.invoke('class:importExcel', schoolId),
  },

  section: {
    getAllByClass: (classId: string) => ipcRenderer.invoke('section:getAllByClass', classId),
    getById: (id: string) => ipcRenderer.invoke('section:getById', id),
    create: (data: SectionCreateInput) => ipcRenderer.invoke('section:create', data),
    update: (id: string, data: SectionUpdateInput) =>
      ipcRenderer.invoke('section:update', { id, data }),
    delete: (id: string) => ipcRenderer.invoke('section:delete', id)
  },

  user: {
    create: (data: UserCreateInput) => ipcRenderer.invoke('user:create', data),
    update: (id: string, data: UserUpdateInput) =>
      ipcRenderer.invoke('user:update', { id, data }),
    updateProfileImage: (userId: string, fileData: any) => ipcRenderer.invoke('user:updateProfileImage', userId, fileData),
    resetPassword: (id: string, newPassword: string) =>
      ipcRenderer.invoke('user:resetPassword', { id, newPassword }),
    getById: (id: string) => ipcRenderer.invoke('user:getById', id),
    getAll: (schoolId: string, role?: string) =>
      ipcRenderer.invoke('user:getAll', { schoolId, role }),
    updatePermissions: (userId: string, permissions: any) =>
      ipcRenderer.invoke('user:updatePermissions', userId, permissions),
    delete: (id: string) => ipcRenderer.invoke('user:delete', id)
  },

  employeeProfile: {
    upsert: (userId: string, data: any) => ipcRenderer.invoke('employeeProfile:upsert', userId, data),
    getByUserId: (userId: string) => ipcRenderer.invoke('employeeProfile:getByUserId', userId),
    getAll: (schoolId: string, filters: any) => ipcRenderer.invoke('employeeProfile:getAll', schoolId, filters),
    deleteDoc: (userId: string, field: string) => ipcRenderer.invoke('employeeProfile:deleteDoc', userId, field),
    deleteGeneralDoc: (userId: string, docKey: string) => ipcRenderer.invoke('employeeProfile:deleteGeneralDoc', userId, docKey),
    deleteSalarySlip: (userId: string, slipId: string) => ipcRenderer.invoke('employeeProfile:deleteSalarySlip', userId, slipId)
  },

  auth: {
    login: (email: string, password: string) =>
      ipcRenderer.invoke('auth:login', { email, password }),
    logout: (token: string) => ipcRenderer.invoke('auth:logout', token),
    validateSession: (token: string) => ipcRenderer.invoke('auth:validateSession', token),
    restoreSession: () => ipcRenderer.invoke('auth:restoreSession')
  },


  admissionBook: {
    create: (data: { schoolId: string; bookName: string; startingFormNumber: string; userId: string }) =>
      ipcRenderer.invoke('admissionBook:create', data),

    getAllBySchool: (schoolId: string) =>
      ipcRenderer.invoke('admissionBook:getAllBySchool', schoolId),

    update: (data: { id: string; bookName?: string; isActive?: boolean }) =>
      ipcRenderer.invoke('admissionBook:update', data),

    editFormNumber: (data: { id: string; newFormNumber: string }) =>
      ipcRenderer.invoke('admissionBook:editFormNumber', data),

    delete: (id: string) =>
      ipcRenderer.invoke('admissionBook:delete', id)
  },

  admissionForm: {
    generateLink: (schoolId: string) =>
      ipcRenderer.invoke('admissionForm:generateLink', schoolId),

    submitPublic: (id: string, formData: Record<string, any>) =>
      ipcRenderer.invoke('admissionForm:submitPublic', { id, formData }),

    getAllFiltered: (filter: AdmissionFormFilter) =>
      ipcRenderer.invoke('admissionForm:getAllFiltered', filter),

    getDropdown: (params: { schoolId: string; academicYear?: string; search?: string }) =>
      ipcRenderer.invoke('admissionForm:getDropdown', params),

    getSingle: (params: { id?: string; studentId?: string }) =>
      ipcRenderer.invoke('admissionForm:getSingle', params),

    updateDetails: (params: {
      identifier: { id?: string; studentId?: string }
      updates: Partial<AdmissionFormOutput>
    }) => ipcRenderer.invoke('admissionForm:updateDetails', params),

    updateStatus: (params: {
      identifier: { id?: string; studentId?: string }
      status: AdmissionFormStatus
    }) => ipcRenderer.invoke('admissionForm:updateStatus', params),

    linkStudent: (params: { formId: string; studentId: string }) =>
      ipcRenderer.invoke('admissionForm:linkStudent', params),

    delete: (id: string) =>
      ipcRenderer.invoke('admissionForm:delete', id)
  },


  student: {
    create: (payload: CreateStudentPayload) => ipcRenderer.invoke('student:create', payload),

    update: (
      id: string,
      payload: StudentUpdateInput & {
        imageBuffer?: Uint8Array
        imageOriginalName?: string
        imageMimeType?: string
      }
    ) => ipcRenderer.invoke('student:update', id, payload),

    getById: (id: string) => ipcRenderer.invoke('student:getById', id),

    delete: (id: string) => ipcRenderer.invoke('student:delete', id),

    uploadDocuments: (
      studentId: string,
      files: { path: string; originalName: string; mimeType: string }[]
    ) => ipcRenderer.invoke('student:uploadDocuments', studentId, files),


    deleteDocument: (studentId: string, documentKey: string) =>
      ipcRenderer.invoke('student:deleteDocument', studentId, documentKey),

    // uploadProfileImage(studentId: string, file: { fileBuffer: Uint8Array; originalName: string; mimeType: string }) => 
    //   ipcRenderer.invoke('student:uploadProfileImage', studentId, file),

    deleteAll: (schoolId: string) => ipcRenderer.invoke('student:deleteAll', schoolId),

    uploadProfileImage: (studentId: string, file: { fileBuffer: Uint8Array; originalName: string; mimeType: string }) =>
      ipcRenderer.invoke('student:uploadProfileImage', studentId, file),

    removeProfileImage: (studentId: string) =>
      ipcRenderer.invoke('student:removeProfileImage', studentId),

    assignToParent: (parentId: string, studentId: string) =>
      ipcRenderer.invoke('student:assignToParent', parentId, studentId),

    getAll: (filters: StudentFilters) => ipcRenderer.invoke('student:getAll', filters),

    removeFromParent: (parentId: string, studentId: string) =>
      ipcRenderer.invoke('student:removeFromParent', parentId, studentId),


    pickImportFile: () => ipcRenderer.invoke('student:pickImportFile'),
    importStudents: (payload: { schoolId: string; filePath: string }) => ipcRenderer.invoke('student:import', payload)
  },


  billBook: {
    createBillBook: (payload: CreateBillBookPayload) =>
      ipcRenderer.invoke('billBook:createBillBook', payload),
    getAllBillBooks: (payload: { schoolId: string }) =>
      ipcRenderer.invoke('billBook:getAllBillBooks', payload),
    updateBillBook: (payload: UpdateBillBookPayload) =>
      ipcRenderer.invoke('billBook:updateBillBook', payload),
    editBillNumber: (payload: EditBillNumberPayload) =>
      ipcRenderer.invoke('billBook:editBillNumber', payload),
    deleteBillBook: (payload: DeleteBillBookPayload) =>
      ipcRenderer.invoke('billBook:deleteBillBook', payload)
  },

  billRecord: {
    getBillRecords: (payload: GetBillRecordsPayload) =>
      ipcRenderer.invoke('billRecord:getBillRecords', payload)
  },





  studentRecord: {
    getAll: (payload: GetAllStudentRecordsPayload) =>
      ipcRenderer.invoke('studentRecord:getAll', payload),

    getById: (payload: GetStudentRecordPayload) =>
      ipcRenderer.invoke('studentRecord:getById', payload),

    updateNewOldType: (payload: UpdateStudentRecordNewOldTypePayload) =>
      ipcRenderer.invoke('studentRecord:updateNewOldType', payload),

    deleteStudentRecord: (payload: DeleteStudentRecordPayload) =>
      ipcRenderer.invoke('studentRecord:deleteStudentRecord', payload),

    deleteAllStudentRecords: (payload: { schoolId: string }) =>
      ipcRenderer.invoke('studentRecord:deleteAllStudentRecords', payload),

    toggleStudentRecordStatus: (payload: ToggleStudentRecordStatusPayload) =>
      ipcRenderer.invoke('studentRecord:toggleStudentRecordStatus', payload),

    assignStudentToClass: (payload: AssignStudentToClassPayload) =>
      ipcRenderer.invoke('studentRecord:assignStudentToClass', payload),

    removeStudentFromClass: (payload: RemoveStudentFromClassPayload) =>
      ipcRenderer.invoke('studentRecord:removeStudentFromClass', payload),

    collectFee: (payload: CollectFeePayload) =>
      ipcRenderer.invoke('studentRecord:collectFee', payload),

    revertFeeTransaction: (payload: RevertFeeTransactionPayload) =>
      ipcRenderer.invoke('studentRecord:revertFeeTransaction', payload),

    applyConcession: (payload: ApplyConcessionPayload) =>
      ipcRenderer.invoke('studentRecord:applyConcession', payload),

    updateConcessionDetails: (payload: UpdateConcessionDetailsPayload) =>
      ipcRenderer.invoke('studentRecord:updateConcessionDetails', payload),
    uploadConcessionProof: (payload: UploadConcessionProofPayload) =>
      ipcRenderer.invoke('studentRecord:uploadConcessionProof', payload),
    approveConcession: (payload: ApproveConcessionPayload) =>
      ipcRenderer.invoke('studentRecord:approveConcession', payload),

    pickImportFile: () => ipcRenderer.invoke('studentRecord:pickImportFile'),
    importRecords: (payload: ImportStudentRecordsPayload) => ipcRenderer.invoke('studentRecord:import', payload),


    generateUnlockCode: (payload: { schoolId: string; recordId: string }) => ipcRenderer.invoke('studentRecord:generateUnlockCode', payload),
    recomputeUnlockedModules: (recordId: string) => ipcRenderer.invoke('studentRecord:recomputeUnlockedModules', recordId)

  },


  financeLedger: {
    getAll: (filters: any) => ipcRenderer.invoke('financeLedger:getAll', filters),
    getById: (id: string) => ipcRenderer.invoke('financeLedger:getById', id),
    getStats: (payload: FinanceStatsPayload) => ipcRenderer.invoke('financeLedger:getStats', payload),
    getTimeline: (payload: FinanceTimelinePayload) => ipcRenderer.invoke('financeLedger:getTimeline', payload),
    getCollectedFeesStats: (payload: CollectedFeesStatsPayload) =>
      ipcRenderer.invoke('financeLedger:getCollectedFeesStats', payload),
    getRecentActivity: (payload: RecentFeeActivityPayload) =>
      ipcRenderer.invoke('financeLedger:getRecentActivity', payload),
    getOutstandingStats: (payload: any) =>
      ipcRenderer.invoke('financeLedger:getOutstandingStats', payload),
  },

  feeReport: {
    generate: (payload: GetFeeReportPayload) => ipcRenderer.invoke('feeReport:generate', payload)
  },

  feeStructureConfig: {
    upsertFeeConfig: (payload: UpsertFeeConfigPayload) =>
      ipcRenderer.invoke('feeStructureConfig:upsertFeeConfig', payload),
    getFeeConfig: (payload: GetFeeConfigPayload) =>
      ipcRenderer.invoke('feeStructureConfig:getFeeConfig', payload)
  },


  feeStructure: {
    setFeeStructure: (payload: SetFeeStructurePayload) =>
      ipcRenderer.invoke('feeStructure:setFeeStructure', payload),
    getFeeStructureByClass: (payload: GetFeeStructureByClassPayload) =>
      ipcRenderer.invoke('feeStructure:getFeeStructureByClass', payload),
    deleteFeeStructure: (payload: DeleteFeeStructurePayload) =>
      ipcRenderer.invoke('feeStructure:deleteFeeStructure', payload)
  },

  // Add this inside your existing exposed API object in preload/index.ts
  feeTransaction: {
    getAll: (payload: any) =>
      ipcRenderer.invoke('feeTransaction:getAll', payload),

    getById: (id: string) =>
      ipcRenderer.invoke('feeTransaction:getById', id),

    updateChequeStatus: (payload: any) =>
      ipcRenderer.invoke('feeTransaction:updateChequeStatus', payload)
  },


  globalSearch: {
    search: (payload: { schoolId: string; q: string }) => ipcRenderer.invoke('globalSearch:search', payload)
  },


  expense: {
    create: (payload: any, files: any[], userRole: string | null) =>
      ipcRenderer.invoke('expense:create', payload, files, userRole),
    getById: (id: string) => ipcRenderer.invoke('expense:getById', id),
    getAll: (filters: any) => ipcRenderer.invoke('expense:getAll', filters),
    update: (id: string, payload: any, files: any[], userRole: string | null, updatedBy: string | null) =>
      ipcRenderer.invoke('expense:update', id, payload, files, userRole, updatedBy),
    updateStatus: (id: string, status: 'pending' | 'verified') =>
      ipcRenderer.invoke('expense:updateStatus', id, status),
    deleteProof: (expenseId: string, fileKey: string, type: 'bill' | 'workPhoto') =>
      ipcRenderer.invoke('expense:deleteProof', expenseId, fileKey, type),
    delete: (id: string) => ipcRenderer.invoke('expense:delete', id)
  },


  bus: {
    create: (payload: any, files: any[]) => ipcRenderer.invoke('bus:create', payload, files),
    getAll: (filters: any) => ipcRenderer.invoke('bus:getAll', filters),
    getDropdown: (schoolId: string) => ipcRenderer.invoke('bus:getDropdown', schoolId),
    getById: (id: string) => ipcRenderer.invoke('bus:getById', id),
    update: (id: string, payload: any, files: any[]) => ipcRenderer.invoke('bus:update', id, payload, files),
    delete: (id: string) => ipcRenderer.invoke('bus:delete', id),
    deleteDocumentAttachment: (busId: string, documentId: string, fileKey: string) =>
      ipcRenderer.invoke('bus:deleteDocumentAttachment', busId, documentId, fileKey)
  },

  busRoute: {
    create: (payload: any) => ipcRenderer.invoke('busRoute:create', payload),
    addAssignments: (routeId: string, schoolId: string, assignments: any[]) =>
      ipcRenderer.invoke('busRoute:addAssignments', routeId, schoolId, assignments),
    updateAssignment: (routeId: string, schoolId: string, assignmentId: string, payload: any) =>
      ipcRenderer.invoke('busRoute:updateAssignment', routeId, schoolId, assignmentId, payload),
    removeAssignment: (routeId: string, schoolId: string, assignmentId: string) =>
      ipcRenderer.invoke('busRoute:removeAssignment', routeId, schoolId, assignmentId),
    update: (routeId: string, schoolId: string, payload: any) =>
      ipcRenderer.invoke('busRoute:update', routeId, schoolId, payload),
    getAll: (filters: any) => ipcRenderer.invoke('busRoute:getAll', filters),
    getDropdown: (schoolId: string) => ipcRenderer.invoke('busRoute:getDropdown', schoolId),
    getById: (routeId: string) => ipcRenderer.invoke('busRoute:getById', routeId),
    delete: (routeId: string) => ipcRenderer.invoke('busRoute:delete', routeId)
  },

  system: {
    openPath: (path: string) => ipcRenderer.invoke('system:openPath', path)
  },

  dialog: {
    selectFile: (filters?: { name: string; extensions: string[] }[]) =>
      ipcRenderer.invoke('dialog:selectFile', filters),

    // 🌟 ADD THIS
    saveFile: (sourcePath: string, defaultName: string) =>
      ipcRenderer.invoke('dialog:saveFile', sourcePath, defaultName)

  }
}

// Expose APIs
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI
  // @ts-ignore (define in dts)
  window.api = api
}