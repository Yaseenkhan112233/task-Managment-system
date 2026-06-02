'use client'

import { ProtectedRoute } from '@/components/ProtectedRoute'
import AdminLayout from '@/components/AdminLayout'

export default function AdminLayoutRoute({ children }) {
  return (
    <ProtectedRoute role="admin">
      <AdminLayout>{children}</AdminLayout>
    </ProtectedRoute>
  )
}
