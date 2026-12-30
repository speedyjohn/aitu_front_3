import { useCallback, useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useSearchParams } from 'react-router-dom'
import { can } from '../auth/permissions'
import ErrorMessage from '../components/ErrorMessage'
import Loading from '../components/Loading'
import Status from '../components/Status'
import { PRIORITIES, STATUSES } from '../constants'
import { money } from '../format'
import { fetchProjects } from '../store/projectsSlice'

const DEBOUNCE = 300

// The URL is the only source of filters. The input keeps its own text until the debounce ends.
function SearchInput({ value, onSearch }) {
  const [text, setText] = useState(value)
  const sent = useRef(value)

  useEffect(() => {
    if (value !== sent.current) {
      sent.current = value
      setText(value)
    }
  }, [value])

  useEffect(() => {
    const next = text.trim()
    if (next === value) return
    const timer = setTimeout(() => {
      sent.current = next
      onSearch(next)
    }, DEBOUNCE)
    return () => clearTimeout(timer)
  }, [text, value, onSearch])

  return (
    <input
      type="search"
      aria-label="Search"
      placeholder="Search by project or manager"
      value={text}
      onChange={(e) => setText(e.target.value)}
    />
  )
}

export default function Projects() {
  const dispatch = useDispatch()
  const [params, setParams] = useSearchParams()
  const user = useSelector((state) => state.auth.user)
  const { items, total, page, pages, status, error, query: loadedQuery } = useSelector((state) => state.projects)
  const query = params.toString()
  const search = query && `?${query}`

  useEffect(() => {
    const request = dispatch(fetchProjects(query))
    return () => request.abort()
  }, [dispatch, query])

  const update = useCallback(
    (key, value, options) => {
      const next = new URLSearchParams(params)
      if (value) next.set(key, value)
      else next.delete(key)
      if (key !== 'page') next.delete('page')
      setParams(next, options)
    },
    [params, setParams]
  )

  // Typing replaces the history entry, so Back does not go through every letter.
  const onSearch = useCallback((value) => update('q', value, { replace: true }), [update])
  const select = (key) => ({ value: params.get(key) ?? '', onChange: (e) => update(key, e.target.value) })
  const loading = status === 'loading'

  return (
    <>
      <div className="toolbar">
        <SearchInput value={params.get('q') ?? ''} onSearch={onSearch} />
        <select aria-label="Status" {...select('status')}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select aria-label="Priority" {...select('priority')}>
          <option value="">All priorities</option>
          {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
        </select>
        <select aria-label="Sort" {...select('sort')}>
          <option value="">Sort by name</option>
          <option value="deadline">Sort by deadline</option>
          <option value="budget">Sort by budget</option>
        </select>
        <button onClick={() => setParams({})} disabled={!query}>Reset</button>
        {can(user, 'projects:create') && <Link className="button primary" to="/projects/new">New project</Link>}
      </div>

      {status === 'failed' ? (
        <ErrorMessage error={error} onRetry={() => dispatch(fetchProjects(query))} />
      ) : loadedQuery === null ? (
        <Loading />
      ) : (
        <div className={loading ? 'panel table busy' : 'panel table'} aria-busy={loading}>
          <table>
            <thead>
              <tr><th>Project</th><th>Manager</th><th>Status</th><th>Priority</th><th>Deadline</th><th className="num">Budget</th></tr>
            </thead>
            <tbody>
              {items.map((p) => (
                <tr key={p.id}>
                  <td><Link to={`/projects/${p.id}`} state={{ search }}>{p.name}</Link></td>
                  <td>{p.managerName}</td>
                  <td><Status value={p.status} /></td>
                  <td>{p.priority}</td>
                  <td>{p.deadline}</td>
                  <td className="num">{money(p.budget)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!items.length && <p className="center muted">Nothing found</p>}
          <div className="footer">
            <span role="status">{loading ? 'Loading…' : `Found: ${total}`}</span>
            <button disabled={page <= 1} onClick={() => update('page', String(page - 1))}>Previous</button>
            <span>{page} / {pages}</span>
            <button disabled={page >= pages} onClick={() => update('page', String(page + 1))}>Next</button>
          </div>
        </div>
      )}
    </>
  )
}
