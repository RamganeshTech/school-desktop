// src/renderer/src/App.tsx
import { JSX, useEffect, useState } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import SchoolRegistrationPage from './pages/school/SchoolRegistrationPage'
import { SchoolConfiguration } from './pages/school/SchoolConfiguration'

import { schoolEvents } from './events/schoolEvents'
import { ClassList } from './pages/class/ClassList'
import { AppLayout } from './layout/AppLayout'

function App(): JSX.Element {
  const [hasSchool, setHasSchool] = useState<boolean | null>(null)

  const checkSchool = (): void => {
    window.api.school
      .getCurrent()
      .then((school) => setHasSchool(!!school))
      .catch(() => setHasSchool(false))
  }

  useEffect(() => {
    checkSchool()
    const unsubscribe = schoolEvents.onSchoolCreated(checkSchool)
    return unsubscribe
  }, [])

  if (hasSchool === null) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-muted">
        Loading...
      </div>
    )
  }

  if (!hasSchool) {
    return <SchoolRegistrationPage />
  }

  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<Navigate to="/school" replace />} />
        <Route path="/school" element={<SchoolConfiguration />} />
        <Route path="/classes" element={<ClassList />} />
      </Route>
    </Routes>
  )
}

export default App