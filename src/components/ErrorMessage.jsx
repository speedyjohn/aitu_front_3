import Forbidden from '../pages/Forbidden'

export default function ErrorMessage({ error, onRetry }) {
  if (error.status === 403) return <Forbidden message={error.message} />
  return (
    <div className="error" role="alert">
      <span>{error.message}{error.status > 0 && ` (${error.status})`}</span>
      {onRetry && <button onClick={onRetry}>Try again</button>}
    </div>
  )
}
