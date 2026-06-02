'use client'

import { ProtectedRoute } from '@/components/ProtectedRoute'
import EmployeeLayout from '@/components/EmployeeLayout'

export default function EmployeeLayoutRoute({ children }) {
  return (
    <ProtectedRoute role="employee">
      <EmployeeLayout>{children}</EmployeeLayout>
    </ProtectedRoute>
  )
}
