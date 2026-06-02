import { randomUUID } from 'node:crypto'

import { isDevMemoryAllowed } from './database'

const NOT_CONFIGURED = 'Firestore is not configured. Add firebase-service-account.json to .env — see SETUP_FIRESTORE.md'

function createUnavailableStore() {
  const fail = async () => {
    throw new Error(NOT_CONFIGURED)
  }
  return {
    getUserProfile: fail,
    upsertUserProfile: fail,
    syncEmployeeProfile: fail,
    setUserProfile: fail,
    findUserByEmail: fail,
    listUsersByRole: fail,
    deleteUserProfile: fail,
    listEmployees: fail,
    createEmployee: fail,
    updateEmployee: fail,
    deleteEmployee: fail,
    getEmployeeById: fail,
    listTasks: fail,
    createTask: fail,
    updateTask: fail,
    addAssignmentLog: fail,
    listAssignmentLogs: fail,
    findEmployeeByEmail: fail,
    seed: fail,
  }
}

function withId(item) {
  return { id: item.id || randomUUID(), ...item }
}

function normalizeEmployee(payload) {
  return withId({
    name: payload.name?.trim(),
    email: payload.email?.trim().toLowerCase(),
    skills: payload.skills || [],
    dailyCapacityHours: Number(payload.dailyCapacityHours || 0),
    available: Boolean(payload.available),
    createdAt: payload.createdAt || new Date().toISOString(),
  })
}

function normalizeTask(payload) {
  return withId({
    title: payload.title?.trim(),
    description: payload.description?.trim() || '',
    requiredSkills: payload.requiredSkills || [],
    estimatedHours: Number(payload.estimatedHours || 0),
    priority: payload.priority || 'Medium',
    dueDate: payload.dueDate,
    status: payload.status || 'Pending',
    assignedEmployeeId: payload.assignedEmployeeId || null,
    suggestion: payload.suggestion || null,
    warning: payload.warning || null,
    createdAt: payload.createdAt || new Date().toISOString(),
  })
}

export function createStore({ firestore, usingFirestore }) {
  if (!usingFirestore && !isDevMemoryAllowed()) {
    return createUnavailableStore()
  }

  if (!usingFirestore) {
    const memory = {
      employees: [],
      tasks: [],
      assignmentLogs: [],
      users: {},
    }

    return {
      async getUserProfile(uid) {
        return memory.users[uid] || null
      },
      async upsertUserProfile(uid, payload) {
        const existing = memory.users[uid]
        if (existing) {
          return this.syncEmployeeProfile(uid) ?? existing
        }

        let employeeId = null
        if (payload.role === 'employee') {
          const employee = await this.findEmployeeByEmail(payload.email)
          employeeId = employee?.id || null
        }

        const profile = {
          uid,
          email: payload.email,
          displayName: payload.displayName,
          role: payload.role,
          employeeId,
          createdAt: new Date().toISOString(),
        }
        memory.users[uid] = profile
        return profile
      },
      async syncEmployeeProfile(uid) {
        const profile = memory.users[uid]
        if (!profile || profile.role !== 'employee' || profile.employeeId) return profile

        const employee = await this.findEmployeeByEmail(profile.email)
        if (!employee) return profile

        const updated = { ...profile, employeeId: employee.id }
        memory.users[uid] = updated
        return updated
      },
      async setUserProfile(uid, payload) {
        let employeeId = payload.employeeId ?? null
        if (payload.role === 'employee' && !employeeId) {
          const employee = await this.findEmployeeByEmail(payload.email)
          employeeId = employee?.id || null
        }

        const profile = {
          uid,
          email: payload.email?.toLowerCase(),
          displayName: payload.displayName,
          role: payload.role,
          employeeId,
          createdAt: payload.createdAt || new Date().toISOString(),
        }
        memory.users[uid] = profile
        return profile
      },
      async findUserByEmail(email) {
        const normalized = email?.toLowerCase()
        return Object.values(memory.users).find((user) => user.email === normalized) || null
      },
      async listUsersByRole(role) {
        return Object.values(memory.users).filter((user) => user.role === role)
      },
      async deleteUserProfile(uid) {
        delete memory.users[uid]
        return true
      },
      async listEmployees() {
        return [...memory.employees]
      },
      async createEmployee(payload) {
        const employee = normalizeEmployee(payload)
        memory.employees.push(employee)
        return employee
      },
      async getEmployeeById(id) {
        return memory.employees.find((item) => item.id === id) || null
      },
      async updateEmployee(id, payload) {
        const index = memory.employees.findIndex((item) => item.id === id)
        if (index < 0) return null

        const existing = memory.employees[index]
        const updated = {
          ...existing,
          name: payload.name?.trim() ?? existing.name,
          email: payload.email?.trim().toLowerCase() ?? existing.email,
          skills: payload.skills ?? existing.skills,
          dailyCapacityHours: Number(payload.dailyCapacityHours ?? existing.dailyCapacityHours),
          available: payload.available !== undefined ? Boolean(payload.available) : existing.available,
        }
        memory.employees[index] = updated
        return updated
      },
      async deleteEmployee(id) {
        const hasActiveTasks = memory.tasks.some(
          (task) => task.assignedEmployeeId === id && task.status !== 'Completed',
        )
        if (hasActiveTasks) {
          throw new Error('Cannot delete employee with active assigned tasks. Reassign tasks first.')
        }

        const index = memory.employees.findIndex((item) => item.id === id)
        if (index < 0) return false
        memory.employees.splice(index, 1)
        return true
      },
      async listTasks() {
        return [...memory.tasks]
      },
      async createTask(payload) {
        const task = normalizeTask(payload)
        memory.tasks.push(task)
        return task
      },
      async updateTask(id, update) {
        const index = memory.tasks.findIndex((item) => item.id === id)
        if (index < 0) return null
        memory.tasks[index] = { ...memory.tasks[index], ...update }
        return memory.tasks[index]
      },
      async addAssignmentLog(payload) {
        const log = withId({
          ...payload,
          createdAt: new Date().toISOString(),
        })
        memory.assignmentLogs.push(log)
        return log
      },
      async listAssignmentLogs() {
        return [...memory.assignmentLogs]
      },
      async findEmployeeByEmail(email) {
        const normalized = email?.toLowerCase()
        return memory.employees.find((item) => item.email === normalized) || null
      },
      async seed(seedPayload) {
        memory.employees = seedPayload.employees.map((item) => normalizeEmployee(item))
        memory.tasks = seedPayload.tasks.map((item) => normalizeTask(item))
      },
    }
  }

  const employeeCollection = firestore.collection('employees')
  const taskCollection = firestore.collection('tasks')
  const logCollection = firestore.collection('assignmentLogs')
  const userCollection = firestore.collection('users')

  return {
    async getUserProfile(uid) {
      const doc = await userCollection.doc(uid).get()
      if (!doc.exists) return null
      return { uid: doc.id, ...doc.data() }
    },
    async upsertUserProfile(uid, payload) {
      const existing = await userCollection.doc(uid).get()
      if (existing.exists) {
        return this.syncEmployeeProfile(uid) ?? { uid, ...existing.data() }
      }

      let employeeId = null
      if (payload.role === 'employee') {
        const employee = await this.findEmployeeByEmail(payload.email)
        employeeId = employee?.id || null
      }

      const profile = {
        uid,
        email: payload.email,
        displayName: payload.displayName,
        role: payload.role,
        employeeId,
        createdAt: new Date().toISOString(),
      }
      await userCollection.doc(uid).set(profile)
      return profile
    },
    async syncEmployeeProfile(uid) {
      const doc = await userCollection.doc(uid).get()
      if (!doc.exists) return null

      const profile = { uid: doc.id, ...doc.data() }
      if (profile.role !== 'employee' || profile.employeeId) return profile

      const employee = await this.findEmployeeByEmail(profile.email)
      if (!employee) return profile

      await userCollection.doc(uid).set({ employeeId: employee.id }, { merge: true })
      return { ...profile, employeeId: employee.id }
    },
    async setUserProfile(uid, payload) {
      let employeeId = payload.employeeId ?? null
      if (payload.role === 'employee' && !employeeId) {
        const employee = await this.findEmployeeByEmail(payload.email)
        employeeId = employee?.id || null
      }

      const profile = {
        uid,
        email: payload.email?.toLowerCase(),
        displayName: payload.displayName,
        role: payload.role,
        employeeId,
        createdAt: payload.createdAt || new Date().toISOString(),
      }
      await userCollection.doc(uid).set(profile)
      return profile
    },
    async findUserByEmail(email) {
      const normalized = email?.toLowerCase()
      const snapshot = await userCollection.where('email', '==', normalized).limit(1).get()
      if (snapshot.empty) return null
      const docSnap = snapshot.docs[0]
      return { uid: docSnap.id, ...docSnap.data() }
    },
    async listUsersByRole(role) {
      const snapshot = await userCollection.where('role', '==', role).get()
      return snapshot.docs.map((doc) => ({ uid: doc.id, ...doc.data() }))
    },
    async deleteUserProfile(uid) {
      await userCollection.doc(uid).delete()
      return true
    },
    async listEmployees() {
      const snapshot = await employeeCollection.get()
      return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }))
    },
    async createEmployee(payload) {
      const employee = normalizeEmployee(payload)
      const id = employee.id
      await employeeCollection.doc(id).set(employee)
      return employee
    },
    async getEmployeeById(id) {
      const doc = await employeeCollection.doc(id).get()
      if (!doc.exists) return null
      return { id: doc.id, ...doc.data() }
    },
    async updateEmployee(id, payload) {
      const doc = await employeeCollection.doc(id).get()
      if (!doc.exists) return null

      const existing = doc.data()
      const updated = {
        ...existing,
        name: payload.name?.trim() ?? existing.name,
        email: payload.email?.trim().toLowerCase() ?? existing.email,
        skills: payload.skills ?? existing.skills,
        dailyCapacityHours: Number(payload.dailyCapacityHours ?? existing.dailyCapacityHours),
        available: payload.available !== undefined ? Boolean(payload.available) : existing.available,
      }
      await employeeCollection.doc(id).set(updated)
      return { id, ...updated }
    },
    async deleteEmployee(id) {
      const tasks = await this.listTasks()
      const hasActiveTasks = tasks.some(
        (task) => task.assignedEmployeeId === id && task.status !== 'Completed',
      )
      if (hasActiveTasks) {
        throw new Error('Cannot delete employee with active assigned tasks. Reassign tasks first.')
      }

      const doc = await employeeCollection.doc(id).get()
      if (!doc.exists) return false
      await employeeCollection.doc(id).delete()
      return true
    },
    async listTasks() {
      const snapshot = await taskCollection.get()
      return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }))
    },
    async createTask(payload) {
      const task = normalizeTask(payload)
      const id = task.id
      await taskCollection.doc(id).set(task)
      return task
    },
    async updateTask(id, update) {
      await taskCollection.doc(id).set(update, { merge: true })
      const doc = await taskCollection.doc(id).get()
      if (!doc.exists) return null
      return { id: doc.id, ...doc.data() }
    },
    async addAssignmentLog(payload) {
      const log = withId({
        ...payload,
        createdAt: new Date().toISOString(),
      })
      await logCollection.doc(log.id).set(log)
      return log
    },
    async listAssignmentLogs() {
      const snapshot = await logCollection.orderBy('createdAt', 'desc').get()
      return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }))
    },
    async findEmployeeByEmail(email) {
      const normalized = email?.toLowerCase()
      const snapshot = await employeeCollection.where('email', '==', normalized).limit(1).get()
      if (snapshot.empty) return null
      const docSnap = snapshot.docs[0]
      return { id: docSnap.id, ...docSnap.data() }
    },
    async seed(seedPayload) {
      const batch = firestore.batch()
      for (const item of seedPayload.employees.map((employee) => normalizeEmployee(employee))) {
        batch.set(employeeCollection.doc(item.id), item)
      }
      for (const item of seedPayload.tasks.map((task) => normalizeTask(task))) {
        batch.set(taskCollection.doc(item.id), item)
      }
      await batch.commit()
    },
  }
}
