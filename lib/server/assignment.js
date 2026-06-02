const PRIORITY_WEIGHT = {
  Low: 1,
  Medium: 2,
  High: 3,
}

export function validateManualAssignment(employee, task, remainingCapacityHours) {
  const warnings = []
  const requiredSkills = task.requiredSkills || []
  const employeeSkills = employee.skills || []
  const missingSkills = requiredSkills.filter((skill) => !employeeSkills.includes(skill))

  if (!employee.available) {
    warnings.push('Employee is unavailable')
  }

  if (missingSkills.length) {
    warnings.push(`Employee missing skills: ${missingSkills.join(', ')}`)
  }

  if (remainingCapacityHours < task.estimatedHours) {
    warnings.push('Employee does not have enough remaining capacity')
  }

  return warnings
}

function scoreEmployee(employee, task, taskLoadByEmployeeId) {
  const requiredSkills = task.requiredSkills || []
  const employeeSkills = employee.skills || []
  const matchedSkills = requiredSkills.filter((skill) => employeeSkills.includes(skill))
  const skillScore = requiredSkills.length
    ? matchedSkills.length / requiredSkills.length
    : 1

  const remainingCapacity = Math.max(0, employee.dailyCapacityHours - (taskLoadByEmployeeId[employee.id] || 0))
  const capacityFitScore = task.estimatedHours <= 0
    ? 1
    : Math.min(1, remainingCapacity / task.estimatedHours)

  const workloadPenalty = Math.min(1, (taskLoadByEmployeeId[employee.id] || 0) / Math.max(1, employee.dailyCapacityHours))
  const availabilityScore = employee.available ? 1 : 0
  const priorityMultiplier = PRIORITY_WEIGHT[task.priority] || 1

  const finalScore = (
    skillScore * 45 +
    availabilityScore * 25 +
    capacityFitScore * 20 +
    (1 - workloadPenalty) * 10
  ) * priorityMultiplier

  const warnings = []
  if (!employee.available) warnings.push('Employee is unavailable')
  if (matchedSkills.length < requiredSkills.length) warnings.push('Employee does not have all required skills')
  if (remainingCapacity < task.estimatedHours) warnings.push('Employee does not have enough remaining capacity')

  return {
    employeeId: employee.id,
    score: Number(finalScore.toFixed(2)),
    matchedSkills,
    missingSkills: requiredSkills.filter((skill) => !matchedSkills.includes(skill)),
    remainingCapacityHours: Number(remainingCapacity.toFixed(2)),
    warnings,
  }
}

export function suggestBestEmployee(task, employees, allTasks) {
  if (!employees.length) {
    return {
      best: null,
      reason: 'No employees exist in the system.',
      warning: 'Create employees first.',
      ranked: [],
    }
  }

  const taskLoadByEmployeeId = allTasks
    .filter((item) => item.status !== 'Completed')
    .reduce((acc, item) => {
      if (!item.assignedEmployeeId) return acc
      acc[item.assignedEmployeeId] = (acc[item.assignedEmployeeId] || 0) + Number(item.estimatedHours || 0)
      return acc
    }, {})

  const ranked = employees
    .map((employee) => scoreEmployee(employee, task, taskLoadByEmployeeId))
    .sort((a, b) => b.score - a.score)

  const top = ranked[0]
  if (!top) {
    return {
      best: null,
      reason: 'No employees are eligible for assignment.',
      warning: 'Try manual assignment.',
      ranked,
    }
  }

  const employee = employees.find((item) => item.id === top.employeeId)
  const baseReason = `${employee.name} is suggested because they match ${top.matchedSkills.length}/${(task.requiredSkills || []).length || 0} required skills, are ${employee.available ? 'available' : 'unavailable'}, and have ${top.remainingCapacityHours} hours remaining today.`
  const warning = top.warnings.length ? top.warnings.join(' | ') : null

  const sameScore = ranked.filter((candidate) => candidate.score === top.score)
  const tieNote = sameScore.length > 1 ? ' Multiple employees have the same score; selected by list order.' : ''

  return {
    best: {
      employeeId: top.employeeId,
      score: top.score,
      remainingCapacityHours: top.remainingCapacityHours,
    },
    reason: `${baseReason}${tieNote}`,
    warning,
    ranked,
  }
}
