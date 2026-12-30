import { PRIORITIES, STATUSES, TASK_STATUSES } from '../src/constants.js'

function random(seed) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return s / 2147483647
  }
}

const AREAS = ['Billing', 'Mobile', 'Warehouse', 'Analytics', 'Customer', 'Security', 'Payroll', 'Logistics']
const KINDS = ['Portal', 'Migration', 'Dashboard', 'Integration', 'Redesign', 'Audit']
const TASKS = ['Collect requirements', 'Design database schema', 'Build API', 'Create UI layout', 'Write tests', 'Prepare release', 'Review security', 'Update documentation']

// Demo accounts only: passwords are stored in plain text because all data here is fake.
export function createData() {
  const users = [
    { id: 1, name: 'Aigerim Sadykova', login: 'admin', password: 'admin123', role: 'admin' },
    { id: 2, name: 'Daniyar Omarov', login: 'manager', password: 'manager123', role: 'manager' },
    { id: 3, name: 'Timur Akhmetov', login: 'user', password: 'user123', role: 'user' },
    { id: 4, name: 'Madina Kassymova', login: 'madina', password: 'manager123', role: 'manager' },
    { id: 5, name: 'Arman Bekov', login: 'arman', password: 'user123', role: 'user' },
    { id: 6, name: 'Dana Nurlanova', login: 'dana', password: 'user123', role: 'user' },
    { id: 7, name: 'Ruslan Kim', login: 'ruslan', password: 'user123', role: 'user' },
  ]

  const rnd = random(42)
  const pick = (list) => list[Math.floor(rnd() * list.length)]
  const projects = []
  const tasks = []

  for (const area of AREAS) {
    for (const kind of KINDS) {
      const id = projects.length + 1
      const managerId = id % 2 ? 2 : 4
      const team = [3, 5, 6, 7].filter(() => rnd() > 0.5)
      if (!team.length) team.push(3)
      projects.push({
        id,
        name: `${area} ${kind}`,
        description: `${kind} project for the ${area.toLowerCase()} department.`,
        status: pick(STATUSES),
        priority: pick(PRIORITIES),
        budget: 10000 + Math.floor(rnd() * 90) * 1000,
        deadline: `2027-${String(1 + Math.floor(rnd() * 12)).padStart(2, '0')}-${String(1 + Math.floor(rnd() * 28)).padStart(2, '0')}`,
        managerId,
        memberIds: [managerId, ...team],
      })
      for (const title of TASKS.filter(() => rnd() > 0.35)) {
        tasks.push({ id: tasks.length + 1, projectId: id, title, status: pick(TASK_STATUSES), assigneeId: pick(team) })
      }
    }
  }

  return { users, projects, tasks }
}
