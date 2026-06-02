export const seedData = {
  employees: [
    {
      name: 'Ali Khan',
      email: 'ali@example.com',
      skills: ['React', 'Node.js', 'Firebase'],
      dailyCapacityHours: 8,
      available: true,
    },
    {
      name: 'Sara Ahmed',
      email: 'sara@example.com',
      skills: ['React', 'UI/UX', 'Testing'],
      dailyCapacityHours: 6,
      available: true,
    },
    {
      name: 'Umar Farooq',
      email: 'umar@example.com',
      skills: ['Node.js', 'PostgreSQL', 'APIs'],
      dailyCapacityHours: 7,
      available: false,
    },
  ],
  tasks: [
    {
      title: 'Employee dashboard UI',
      description: 'Build employee dashboard cards and status dropdown.',
      requiredSkills: ['React'],
      estimatedHours: 3,
      priority: 'Medium',
      dueDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
      status: 'Pending',
    },
  ],
}
