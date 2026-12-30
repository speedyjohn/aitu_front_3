import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { PRIORITIES, STATUSES } from '../constants'
import { saveProject } from '../store/projectSlice'
import ErrorMessage from './ErrorMessage'

const EMPTY = { name: '', description: '', status: 'Planned', priority: 'Medium', budget: 10000, deadline: '' }

export default function ProjectForm({ project = EMPTY, onSaved, onCancel }) {
  const dispatch = useDispatch()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  async function submit(e) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      const values = Object.fromEntries(new FormData(e.target))
      onSaved(await dispatch(saveProject({ id: project.id, ...values })).unwrap())
    } catch (err) {
      setError(err)
      setSaving(false)
    }
  }

  return (
    <form className="panel form" onSubmit={submit}>
      <label>Name<input name="name" defaultValue={project.name} required minLength={3} /></label>
      <label>Description<textarea name="description" defaultValue={project.description} rows={3} /></label>
      <label>
        Status
        <select name="status" defaultValue={project.status}>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </label>
      <label>
        Priority
        <select name="priority" defaultValue={project.priority}>
          {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
        </select>
      </label>
      <label>Budget, $<input name="budget" type="number" min={0} defaultValue={project.budget} required /></label>
      <label>Deadline<input name="deadline" type="date" defaultValue={project.deadline} required /></label>
      {error && <ErrorMessage error={error} />}
      <div className="actions">
        <button className="primary" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
        <button type="button" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}
