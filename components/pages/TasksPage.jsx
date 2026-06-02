'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { api } from '@/lib/api'
import { useAppData } from '@/context/AppDataContext'
import { cardClassName, inputClassName } from '@/components/ui'

const priorities = ['Low', 'Medium', 'High']
const DRAFT_KEY = 'taskmaster_task_draft'

const emptyForm = {
  title: '',
  description: '',
  skills: [],
  estimatedHours: 2,
  priority: 'Medium',
  dueDate: '',
  assignedEmployeeId: '',
}

const AVATAR_GRADIENTS = [
  'from-blue-500 to-indigo-600',
  'from-violet-500 to-purple-600',
  'from-emerald-500 to-teal-600',
  'from-amber-500 to-orange-600',
]

function avatarGradient(name = '') {
  const code = name.split('').reduce((sum, c) => sum + c.charCodeAt(0), 0)
  return AVATAR_GRADIENTS[code % AVATAR_GRADIENTS.length]
}

function initials(name = '') {
  return name.split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase()
}

function getWorkloadPct(employee, tasks) {
  const capacity = Number(employee.dailyCapacityHours || 1)
  const activeHours = tasks
    .filter((t) => t.status !== 'Completed' && t.assignedEmployeeId === employee.id)
    .reduce((sum, t) => sum + Number(t.estimatedHours || 0), 0)
  return Math.min(100, Math.round((activeHours / capacity) * 100))
}

function getMatchPct(candidate, requiredSkills, topScore) {
  if (requiredSkills.length) {
    return Math.round((candidate.matchedSkills.length / requiredSkills.length) * 100)
  }
  return topScore > 0 ? Math.min(100, Math.round((candidate.score / topScore) * 100)) : 0
}

function SkillsTagInput({ skills, onChange }) {
  const [input, setInput] = useState('')

  function addSkill(raw) {
    const skill = raw.trim()
    if (!skill || skills.includes(skill)) return
    onChange([...skills, skill])
    setInput('')
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      addSkill(input)
    } else if (e.key === 'Backspace' && !input && skills.length) {
      onChange(skills.slice(0, -1))
    }
  }

  return (
    <div className="min-h-[44px] rounded-lg border border-slate-200 bg-white px-2 py-1.5 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100">
      <div className="flex flex-wrap gap-1.5">
        {skills.map((skill) => (
          <span
            key={skill}
            className="inline-flex items-center gap-1 rounded-md bg-violet-50 px-2 py-0.5 text-xs font-medium text-violet-700"
          >
            {skill}
            <button
              type="button"
              onClick={() => onChange(skills.filter((s) => s !== skill))}
              className="text-violet-400 hover:text-violet-700"
              aria-label={`Remove ${skill}`}
            >
              ×
            </button>
          </span>
        ))}
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={() => input.trim() && addSkill(input)}
          placeholder={skills.length ? '' : 'Add skill...'}
          className="min-w-[100px] flex-1 border-0 bg-transparent py-1 text-sm outline-none placeholder:text-slate-400"
        />
      </div>
    </div>
  )
}

function DescriptionEditor({ value, onChange }) {
  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100">
      <div className="flex items-center gap-1 border-b border-slate-100 px-2 py-1.5">
        {['B', 'I', '≡', '🔗'].map((icon) => (
          <button
            key={icon}
            type="button"
            className="rounded px-2 py-0.5 text-xs font-medium text-slate-500 hover:bg-slate-100"
            tabIndex={-1}
          >
            {icon}
          </button>
        ))}
      </div>
      <textarea
        rows={4}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Provide context and objectives..."
        className="w-full resize-none border-0 px-3 py-2.5 text-sm text-slate-800 outline-none placeholder:text-slate-400"
      />
    </div>
  )
}

function EmployeeAvatar({ name }) {
  return (
    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${avatarGradient(name)} text-xs font-semibold text-white`}>
      {initials(name)}
    </div>
  )
}

function SmartRecommendationPanel({
  suggestion,
  employees,
  tasks,
  requiredSkills,
  loading,
  onAutoAssign,
  onManualAssign,
}) {
  const topRanked = suggestion?.ranked?.[0]
  const topEmployee = topRanked ? employees.find((e) => e.id === topRanked.employeeId) : null
  const alternatives = suggestion?.ranked?.slice(1, 4) || []
  const topScore = suggestion?.ranked?.[0]?.score || 1

  const conflictNotes = useMemo(() => {
    if (!suggestion?.ranked) return []
    const notes = []
    for (const candidate of suggestion.ranked.slice(0, 5)) {
      const emp = employees.find((e) => e.id === candidate.employeeId)
      if (!emp) continue
      if (candidate.missingSkills?.length) {
        notes.push({ type: 'warning', text: `${emp.name.split(' ')[0]} is missing: ${candidate.missingSkills.join(', ')}` })
      }
      if (!emp.available) {
        notes.push({ type: 'info', text: `${emp.name.split(' ')[0]} is unavailable` })
      }
    }
    return notes.slice(0, 3)
  }, [suggestion, employees])

  if (loading) {
    return (
      <div className={`${cardClassName} flex h-full min-h-[480px] items-center justify-center`}>
        <p className="text-sm text-slate-500">Analyzing best matches...</p>
      </div>
    )
  }

  if (!suggestion || !topEmployee) {
    return (
      <div className={`${cardClassName} flex h-full min-h-[480px] flex-col items-center justify-center text-center`}>
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-violet-50 text-violet-600">
          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
          </svg>
        </div>
        <p className="font-medium text-slate-900">Smart Recommendation</p>
        <p className="mt-1 max-w-xs text-sm text-slate-500">
          Fill in task details to get AI-powered employee matching suggestions.
        </p>
      </div>
    )
  }

  const matchPct = getMatchPct(topRanked, requiredSkills, topScore)
  const workloadPct = getWorkloadPct(topEmployee, tasks)

  return (
    <div className={cardClassName}>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-base font-semibold text-slate-900">Smart Recommendation</h2>
        <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-violet-700">
          AI Powered
        </span>
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
        <div className="flex items-start gap-3">
          <EmployeeAvatar name={topEmployee.name} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-semibold text-slate-900">{topEmployee.name}</p>
                <p className="text-xs text-slate-500">{(topEmployee.skills || []).slice(0, 2).join(' · ') || 'Team Member'}</p>
              </div>
              <span className="rounded-full bg-violet-600 px-2.5 py-0.5 text-xs font-bold text-white">
                {matchPct}% Match
              </span>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
              <span className={`inline-flex items-center gap-1 font-medium ${topEmployee.available ? 'text-emerald-600' : 'text-rose-600'}`}>
                <span className={`h-1.5 w-1.5 rounded-full ${topEmployee.available ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                {topEmployee.available ? 'Available' : 'Unavailable'}
              </span>
              <span className="text-slate-500">{topRanked.remainingCapacityHours}h Today</span>
            </div>

            <div className="mt-3">
              <div className="mb-1 flex justify-between text-xs">
                <span className="text-slate-500">Workload</span>
                <span className="font-semibold text-slate-700">{workloadPct}% Capacity</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-slate-200">
                <div
                  className={`h-full rounded-full ${workloadPct >= 90 ? 'bg-violet-600' : 'bg-blue-900'}`}
                  style={{ width: `${workloadPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {suggestion.reason && (
        <div className="mt-4 rounded-lg border border-violet-100 bg-violet-50 px-3 py-2.5 text-sm text-violet-900">
          <span className="font-semibold">AI Insight: </span>
          {suggestion.reason}
        </div>
      )}

      {alternatives.length > 0 && (
        <div className="mt-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Alternative Matches</p>
          <div className="space-y-2">
            {alternatives.map((alt) => {
              const emp = employees.find((e) => e.id === alt.employeeId)
              if (!emp) return null
              const pct = getMatchPct(alt, requiredSkills, topScore)
              return (
                <div key={alt.employeeId} className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 text-sm">
                  <span className="font-medium text-slate-800">{emp.name}</span>
                  <span className="text-xs text-slate-500">
                    {pct}% Match · {emp.available ? 'Available' : 'Busy'}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {conflictNotes.length > 0 && (
        <div className="mt-4 space-y-1.5">
          {conflictNotes.map((note, i) => (
            <p key={i} className={`text-xs ${note.type === 'warning' ? 'text-rose-600' : 'text-slate-500'}`}>
              {note.type === 'warning' ? '⚠ ' : '📅 '}{note.text}
            </p>
          ))}
        </div>
      )}

      <div className="mt-5 space-y-2">
        <button
          type="button"
          onClick={onAutoAssign}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-900 py-2.5 text-sm font-semibold text-white hover:bg-blue-950"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
          </svg>
          Auto Assign {topEmployee.name.split(' ')[0]}
        </button>
        <button
          type="button"
          onClick={onManualAssign}
          className="w-full rounded-lg border border-slate-200 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Manual Assign...
        </button>
      </div>
    </div>
  )
}

function ManualAssignModal({ open, employees, onClose, onSelect }) {
  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button type="button" className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={onClose} aria-label="Close" />
      <div className="relative max-h-[80vh] w-full max-w-md overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
        <h2 className="text-lg font-bold text-slate-900">Manual Assign</h2>
        <p className="mt-1 text-sm text-slate-500">Choose an employee for this task.</p>
        <div className="mt-4 space-y-2">
          {employees.map((emp) => (
            <button
              key={emp.id}
              type="button"
              onClick={() => onSelect(emp.id)}
              className="flex w-full items-center gap-3 rounded-lg border border-slate-100 p-3 text-left hover:border-blue-200 hover:bg-blue-50/50"
            >
              <EmployeeAvatar name={emp.name} />
              <div>
                <p className="font-medium text-slate-900">{emp.name}</p>
                <p className="text-xs text-slate-500">{emp.email}</p>
              </div>
              <span className={`ml-auto text-xs font-medium ${emp.available ? 'text-emerald-600' : 'text-rose-600'}`}>
                {emp.available ? 'Available' : 'Busy'}
              </span>
            </button>
          ))}
          {!employees.length && <p className="text-sm text-slate-500">No employees available.</p>}
        </div>
      </div>
    </div>
  )
}

export default function TasksPage() {
  const { employees, tasks, employeeById, loadAllData, setStatusMessage } = useAppData()
  const [form, setForm] = useState(emptyForm)
  const [suggestion, setSuggestion] = useState(null)
  const [suggestLoading, setSuggestLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [manualAssignOpen, setManualAssignOpen] = useState(false)
  const [showTaskList, setShowTaskList] = useState(true)
  const [filters, setFilters] = useState({ priority: '', status: '' })

  const filtered = tasks.filter((t) => {
    if (filters.priority && t.priority !== filters.priority) return false
    if (filters.status && t.status !== filters.status) return false
    return true
  })

  const canSuggest = form.title && form.dueDate && form.estimatedHours

  const fetchSuggestion = useCallback(async () => {
    if (!canSuggest) {
      setSuggestion(null)
      return
    }
    setSuggestLoading(true)
    try {
      const data = await api.suggestTask({
        title: form.title,
        description: form.description,
        requiredSkills: form.skills,
        estimatedHours: Number(form.estimatedHours),
        priority: form.priority,
        dueDate: form.dueDate,
      })
      setSuggestion(data)
    } catch {
      setSuggestion(null)
    } finally {
      setSuggestLoading(false)
    }
  }, [canSuggest, form])

  useEffect(() => {
    const timer = setTimeout(fetchSuggestion, 600)
    return () => clearTimeout(timer)
  }, [fetchSuggestion])

  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY)
      if (raw) {
        const draft = JSON.parse(raw)
        setForm((prev) => ({ ...prev, ...draft, skills: draft.skills || [] }))
      }
    } catch {
      /* ignore */
    }
  }, [])

  function saveDraft() {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(form))
    setStatusMessage('Draft saved.')
  }

  function discardDraft() {
    localStorage.removeItem(DRAFT_KEY)
    setForm(emptyForm)
    setSuggestion(null)
    setStatusMessage('Draft discarded.')
  }

  async function createTask(assignEmployeeId = form.assignedEmployeeId) {
    if (!form.title || !form.dueDate || !form.estimatedHours) {
      setStatusMessage('Title, due date, and estimated hours are required.')
      return
    }

    setSubmitting(true)
    try {
      await api.createTask({
        title: form.title,
        description: form.description,
        requiredSkills: form.skills,
        estimatedHours: Number(form.estimatedHours),
        priority: form.priority,
        dueDate: form.dueDate,
        assignedEmployeeId: assignEmployeeId || null,
      })
      localStorage.removeItem(DRAFT_KEY)
      setForm(emptyForm)
      setSuggestion(null)
      await loadAllData()
      setStatusMessage(assignEmployeeId ? 'Task created and assigned.' : 'Task created successfully.')
    } catch (error) {
      setStatusMessage(error.message)
    } finally {
      setSubmitting(false)
    }
  }

  async function handleAutoAssign() {
    const bestId = suggestion?.best?.employeeId
    if (!bestId) return
    setForm((p) => ({ ...p, assignedEmployeeId: bestId }))
    await createTask(bestId)
  }

  function handleManualSelect(employeeId) {
    setForm((p) => ({ ...p, assignedEmployeeId: employeeId }))
    setManualAssignOpen(false)
    createTask(employeeId)
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Create New Task</h1>
        <p className="mt-1 text-sm text-slate-500">
          Configure details and leverage AI for optimal employee matching.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
        <section className={`${cardClassName} xl:col-span-3`}>
          <div className="space-y-5">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Task Title</label>
              <input
                className={inputClassName}
                placeholder="e.g., Q3 Financial Audit Review"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Description</label>
              <DescriptionEditor
                value={form.description}
                onChange={(v) => setForm((p) => ({ ...p, description: v }))}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Required Skills</label>
              <SkillsTagInput
                skills={form.skills}
                onChange={(skills) => setForm((p) => ({ ...p, skills }))}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Estimated Hours</label>
                <div className="relative">
                  <input
                    className={inputClassName}
                    type="number"
                    min="1"
                    value={form.estimatedHours}
                    onChange={(e) => setForm((p) => ({ ...p, estimatedHours: e.target.value }))}
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">hrs</span>
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Priority</label>
                <select
                  className={inputClassName}
                  value={form.priority}
                  onChange={(e) => setForm((p) => ({ ...p, priority: e.target.value }))}
                >
                  {priorities.map((p) => <option key={p}>{p}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Due Date</label>
                <input
                  className={inputClassName}
                  type="date"
                  value={form.dueDate}
                  onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))}
                />
              </div>
            </div>
          </div>
        </section>

        <div className="xl:col-span-2">
          <SmartRecommendationPanel
            suggestion={suggestion}
            employees={employees}
            tasks={tasks}
            requiredSkills={form.skills}
            loading={suggestLoading}
            onAutoAssign={handleAutoAssign}
            onManualAssign={() => setManualAssignOpen(true)}
          />
        </div>
      </div>

      <div className="mt-6 flex flex-col-reverse items-stretch justify-between gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:items-center">
        <button
          type="button"
          onClick={discardDraft}
          className="text-sm font-medium text-slate-500 hover:text-slate-800"
        >
          Discard Draft
        </button>
        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={saveDraft}
            className="rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Save as Draft
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={() => createTask()}
            className="rounded-lg bg-blue-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-950 disabled:opacity-60"
          >
            {submitting ? 'Creating...' : 'Create Task Only'}
          </button>
        </div>
      </div>

      <ManualAssignModal
        open={manualAssignOpen}
        employees={employees}
        onClose={() => setManualAssignOpen(false)}
        onSelect={handleManualSelect}
      />

      <section className={`${cardClassName} mt-8`}>
        <button
          type="button"
          onClick={() => setShowTaskList((v) => !v)}
          className="mb-4 flex w-full items-center justify-between text-left"
        >
          <h2 className="text-base font-semibold text-slate-900">All Tasks ({tasks.length})</h2>
          <span className="text-sm text-slate-500">{showTaskList ? 'Hide' : 'Show'}</span>
        </button>

        {showTaskList && (
          <>
            <div className="mb-4 flex flex-wrap gap-2">
              <select className={`${inputClassName} w-auto py-1.5`} value={filters.priority} onChange={(e) => setFilters((p) => ({ ...p, priority: e.target.value }))}>
                <option value="">All priorities</option>
                {priorities.map((p) => <option key={p}>{p}</option>)}
              </select>
              <select className={`${inputClassName} w-auto py-1.5`} value={filters.status} onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))}>
                <option value="">All statuses</option>
                <option>Pending</option>
                <option>In Progress</option>
                <option>Completed</option>
              </select>
            </div>
            <div className="max-h-[360px] space-y-2 overflow-y-auto">
              {filtered.map((task) => (
                <article key={task.id} className="rounded-lg border border-slate-100 bg-slate-50/80 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-slate-900">{task.title}</h3>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${
                      task.priority === 'High' ? 'bg-rose-50 text-rose-700' : task.priority === 'Medium' ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-600'
                    }`}>{task.priority}</span>
                  </div>
                  <p className="mt-1 text-sm text-slate-600 line-clamp-2">{task.description}</p>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {(task.requiredSkills || []).map((s) => (
                      <span key={s} className="rounded bg-violet-50 px-1.5 py-0.5 text-[10px] text-violet-700">{s}</span>
                    ))}
                  </div>
                  <p className="mt-2 text-xs text-slate-500">
                    {task.status} · Due {task.dueDate} · {task.estimatedHours}h · {employeeById[task.assignedEmployeeId]?.name || 'Unassigned'}
                  </p>
                </article>
              ))}
              {!filtered.length && (
                <p className="py-6 text-center text-sm text-slate-500">No tasks yet. Create one above.</p>
              )}
            </div>
          </>
        )}
      </section>
    </div>
  )
}
