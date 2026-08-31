// src/renderer/src/App.tsx
import { JSX, useEffect, useState } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import SchoolRegistrationPage from './pages/school/SchoolRegistrationPage'
import { SchoolConfiguration } from './pages/school/SchoolConfiguration'

import { schoolEvents } from './events/schoolEvents'
import { ClassList } from './pages/class/ClassList'
import { AppLayout } from './layout/AppLayout'
import { SectionList } from './pages/section/SectionList'
import { AdmissionFormMain } from './pages/admission/AdmissionFormMain'
import { UserListMain } from './pages/user/UserListMain'
import { authStore } from './state/authStore'
import { LoginPage } from './pages/login/LoginPage'
import { SchoolOutput } from './types/school.types'
import StudentProfile from './pages/student/StudentProfile'
import StudentMain from './pages/student/StudentMain'
import AdmissionFormSingle from './pages/admission/AdmissionSingle'
import StudentRecordMain from './pages/student_record/StudentRecordMain'
import StudentRecordSingle from './pages/student_record/StudentRecordSingle'
import FeeStructureConfig from './pages/feeStructureConfig/FeeStructureConfig'
import FeeStructureMain from './pages/feeStructure/FeeStructureMain'
import FeeStructureSingle from './pages/feeStructure/FeeStructureSingle'
import FeeTransactionMain from './pages/student_record/fee_transaction/FeeTransactionMain'
import FeeCollectionReport from './pages/report/FeeCollectionReport'
import FinanceLedgerMain from './pages/finance_ledger/FinanceLedgerMain'
import UserPermissionsEditor from './pages/user/UserPermissionsEditor'
import UserSingle from './pages/user/UserSingle'
import UserProfile from './pages/user/UserProfile'

type AppStatus = 'checking' | 'no-school' | 'needs-login' | 'ready'

function App(): JSX.Element {
  // const [hasSchool, setHasSchool] = useState<boolean | null>(null)

  // const checkSchool = (): void => {
  //   window.api.school
  //     .getCurrent()
  //     .then((school) => setHasSchool(!!school))
  //     .catch(() => setHasSchool(false))
  // }

  // useEffect(() => {
  //   checkSchool()
  //   const unsubscribe = schoolEvents.onSchoolCreated(checkSchool)
  //   return unsubscribe
  // }, [])

  const [status, setStatus] = useState<AppStatus>('checking')
  const [school, setSchool] = useState<SchoolOutput | null>(null)

  const bootstrap = async (): Promise<void> => {
    const currentSchool = await window.api.school.getCurrent().catch(() => null)
    setSchool(currentSchool)

    if (!currentSchool) {
      setStatus('no-school')
      return
    }

    const restored = await window.api.auth.restoreSession().catch(() => ({ success: false }))
    if (restored.success && restored.user && restored.token) {
      authStore.setSession(restored.token, {
        _id: restored.user._id,
        userName: restored.user.userName,
        role: restored.user.role
      })
      setStatus('ready')
    } else {
      setStatus('needs-login')
    }
  }

  useEffect(() => {
    bootstrap()
    const unsubscribeSchool = schoolEvents.onSchoolCreated(bootstrap)
    const unsubscribeAuth = authStore.subscribe(() => {
      setStatus(authStore.getUser() ? 'ready' : 'needs-login')
    })
    return () => {
      unsubscribeSchool()
      unsubscribeAuth()
    }
  }, [])


  // if (hasSchool === null) {
  //   return (
  //     <div className="min-h-screen flex items-center justify-center text-sm text-muted">
  //       Loading...
  //     </div>
  //   )
  // }

  // if (!hasSchool) {
  //   return <SchoolRegistrationPage />
  // }

  if (status === 'checking') {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-muted">
        Loading...
      </div>
    )
  }

  if (status === 'no-school') {
    return <SchoolRegistrationPage />
  }

  if (status === 'needs-login') {
    return <LoginPage school={school} onLoginSuccess={() => setStatus('ready')} />
  }

  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<Navigate to="/school" replace />} />
        <Route path="/school" element={<SchoolConfiguration />} />
        <Route path="/classes" element={<ClassList />} />
        <Route path="/sections" element={<SectionList />} />
        <Route path="/feestructure-config" element={<FeeStructureConfig />} />

        <Route path="/feestructure" element={<FeeStructureMain />} >
          <Route path="single/:classId" element={<FeeStructureSingle />} />
        </Route>

        <Route path="/fee-collection-report" element={<FeeCollectionReport />} />
        <Route path="/admission" element={<AdmissionFormMain />} >
          {/* <Route path="single/:id" element={<AdmissionFormSingle />} /> */}
          <Route path="single/:id" element={<AdmissionFormSingle isAdmin={true} />} />
        </Route>
        <Route path="/user-profile" element={<UserProfile />} />
        <Route path="/users" element={<UserListMain />} >
          <Route path="permission/:userId" element={<UserPermissionsEditor />} />
          <Route path="single/:userId" element={<UserSingle />} />
        </Route>
        <Route path="/student-record" element={<StudentRecordMain />} >
          <Route path="single/:studentId" element={<StudentRecordSingle />} >
            <Route path="fee-transaction/:studentRecordId" element={<FeeTransactionMain />} />
          </Route>
        </Route>
        <Route path="/finance-ledger" element={<FinanceLedgerMain />} />
        <Route path="/students" element={<StudentMain />} >
          <Route path="profile/:studentId" element={<StudentProfile />} />
        </Route>
        <Route path="*" element={<div>no page found</div>} />
      </Route>
    </Routes>
  )
}

export default App