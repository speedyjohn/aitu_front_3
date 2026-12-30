import { useOutletContext } from 'react-router-dom'
import { money } from '../../format'

export default function ProjectOverview() {
  const project = useOutletContext()
  const done = project.tasks.filter((t) => t.status === 'Done').length
  return (
    <>
      <div className="stats">
        <div className="card"><span>Manager</span><b>{project.managerName}</b></div>
        <div className="card"><span>Priority</span><b>{project.priority}</b></div>
        <div className="card"><span>Deadline</span><b>{project.deadline}</b></div>
        <div className="card"><span>Budget</span><b>{money(project.budget)}</b></div>
        <div className="card"><span>Tasks done</span><b>{done} / {project.tasks.length}</b></div>
      </div>
      <div className="panel">{project.description || 'No description'}</div>
    </>
  )
}
