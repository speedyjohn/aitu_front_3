import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useLocation, useOutletContext, useSearchParams } from 'react-router-dom'
import { canUpdateTask } from '../../auth/permissions'
import ErrorMessage from '../../components/ErrorMessage'
import Status from '../../components/Status'
import { TASK_STATUSES } from '../../constants'
import { updateTask } from '../../store/projectSlice'

function TaskRow({ task, editable }) {
  const dispatch = useDispatch()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  async function change(e) {
    setSaving(true)
    setError(null)
    try {
      await dispatch(updateTask({ id: task.id, status: e.target.value })).unwrap()
    } catch (err) {
      setError(err)
    }
    setSaving(false)
  }

  return (
    <tr>
      <td>{task.title}{error && <ErrorMessage error={error} />}</td>
      <td>{task.assigneeName}</td>
      <td>
        {editable ? (
          <select aria-label={task.title} value={task.status} onChange={change} disabled={saving}>
            {TASK_STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
        ) : (
          <Status value={task.status} />
        )}
      </td>
    </tr>
  )
}

export default function ProjectTasks() {
  const project = useOutletContext()
  const user = useSelector((state) => state.auth.user)
  const { state } = useLocation()
  const [params, setParams] = useSearchParams()
  const status = params.get('status') ?? ''
  const tasks = project.tasks.filter((t) => !status || t.status === status)

  return (
    <>
      <div className="toolbar">
        <select
          aria-label="Task status"
          value={status}
          onChange={(e) => setParams(e.target.value ? { status: e.target.value } : {}, { state })}
        >
          <option value="">All tasks</option>
          {TASK_STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      <div className="panel table">
        <table>
          <thead><tr><th>Task</th><th>Assignee</th><th>Status</th></tr></thead>
          <tbody>
            {tasks.map((t) => <TaskRow key={t.id} task={t} editable={canUpdateTask(user, project, t)} />)}
          </tbody>
        </table>
        {!tasks.length && <p className="center muted">No tasks</p>}
      </div>
    </>
  )
}
