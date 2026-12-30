import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import ErrorMessage from '../components/ErrorMessage'
import Loading from '../components/Loading'
import { money } from '../format'
import { fetchReports } from '../store/reportsSlice'

function Bars({ title, rows }) {
  const max = Math.max(1, ...rows.map((r) => r.value))
  return (
    <section className="panel">
      <h3>{title}</h3>
      {rows.map((r) => (
        <div className="bar" key={r.label}>
          <span>{r.label}</span>
          <div><i style={{ width: `${(r.value / max) * 100}%` }} /></div>
          <b>{r.value}</b>
        </div>
      ))}
    </section>
  )
}

export default function Reports() {
  const dispatch = useDispatch()
  const { data, status, error } = useSelector((state) => state.reports)

  useEffect(() => {
    const request = dispatch(fetchReports())
    return () => request.abort()
  }, [dispatch])

  if (status === 'failed') return <ErrorMessage error={error} onRetry={() => dispatch(fetchReports())} />
  if (!data) return <Loading />

  return (
    <>
      <h2>Reports</h2>
      <div className="stats">
        <div className="card"><span>Projects</span><b>{data.projects}</b></div>
        <div className="card"><span>Tasks</span><b>{data.tasks}</b></div>
        <div className="card"><span>Total budget</span><b>{money(data.budget)}</b></div>
      </div>
      <div className="columns">
        <Bars title="Projects by status" rows={data.byStatus} />
        <Bars title="Projects by priority" rows={data.byPriority} />
        <Bars title="Tasks by status" rows={data.byTask} />
      </div>
    </>
  )
}
