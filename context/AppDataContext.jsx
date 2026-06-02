'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'

const AppDataContext = createContext(null)

export function AppDataProvider({ children }) {
  const { user, profile, isAdmin } = useAuth()
  const [employees, setEmployees] = useState([])
  const [tasks, setTasks] = useState([])
  const [logs, setLogs] = useState([])
  const [statusMessage, setStatusMessage] = useState('')
  const [loading, setLoading] = useState(false)

  const loadAllData = useCallback(async () => {
    setLoading(true)
    try {
      const [employeesResponse, tasksResponse, logsResponse] = await Promise.all([
        api.getEmployees(),
        api.getTasks(),
        api.getLogs(),
      ])
      setEmployees(employeesResponse)
      setTasks(tasksResponse)
      setLogs(logsResponse)
    } finally {
      setLoading(false)
    }
  }, [])

  const loadEmployeeTasks = useCallback(async () => {
    setLoading(true)
    try {
      const myTasks = await api.getMyTasks()
      setTasks(myTasks)
      setEmployees([])
      setLogs([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!user || !profile) {
      setEmployees([])
      setTasks([])
      setLogs([])
      return
    }
    if (profile.role === 'admin') {
      loadAllData().catch((error) => setStatusMessage(error.message))
    } else if (profile.role === 'employee') {
      loadEmployeeTasks().catch((error) => setStatusMessage(error.message))
    }
  }, [user, profile, loadAllData, loadEmployeeTasks])

  const employeeById = useMemo(
    () => Object.fromEntries(employees.map((employee) => [employee.id, employee])),
    [employees],
  )

  const stats = useMemo(() => {
    const available = employees.filter((e) => e.available).length
    const activeTasks = tasks.filter((t) => t.status !== 'Completed').length
    const completedTasks = tasks.filter((t) => t.status === 'Completed').length
    return {
      totalEmployees: employees.length,
      availableEmployees: available,
      activeTasks,
      completedTasks,
    }
  }, [employees, tasks])

  const value = {
    employees,
    tasks,
    logs,
    employeeById,
    stats,
    loading,
    statusMessage,
    setStatusMessage,
    loadAllData,
    loadEmployeeTasks,
    isAdmin,
  }

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>
}

export function useAppData() {
  const ctx = useContext(AppDataContext)
  if (!ctx) throw new Error('useAppData must be used within AppDataProvider')
  return ctx
}
