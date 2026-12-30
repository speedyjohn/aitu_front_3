export default function RouteError() {
  return (
    <div className="error" role="alert">
      <span>This page could not be opened.</span>
      <button onClick={() => window.location.reload()}>Reload</button>
    </div>
  )
}
