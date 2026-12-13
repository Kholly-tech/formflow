import { useEffect, useState } from 'react'
import './App.css'

// type HealthResponse = {
//   status: 'ok' | 'error'
//   database: 'connected' | 'disconnected'
//   version: string
// }

// type HealthState =
//   | { kind: 'loading' }
//   | { kind: 'error'; message: string }
//   | { kind: 'loaded'; data: HealthResponse }

function isHealthResponse(value) {
  if (typeof value !== 'object' || value === null) return false

  const response = value
  return (
    (response.status === 'ok' || response.status === 'error') &&
    (response.database === 'connected' ||
      response.database === 'disconnected') &&
    typeof response.version === 'string'
  )
}

function HealthPage() {
  const [health, setHealth] = useState({ kind: 'loading' })
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    const loadHealth = async () => {
      setHealth({ kind: 'loading' })

      try {
        const response = await fetch('/health/ready', {
          signal: controller.signal,
        })
        const body = await response.json()

        console.log('res: ', response)
        console.log('body: ', body)

        if (!isHealthResponse(body)) {
          throw new Error('The backend returned an invalid health response.')
        }

        setHealth({ kind: 'loaded', data: body })
      } catch (error) {
        if (controller.signal.aborted) return

        setHealth({
          kind: 'error',
          message:
            error instanceof Error
              ? error.message
              : 'Unable to reach the backend health endpoint.',
        })
      }
    }

    void loadHealth()
    return () => controller.abort()
  }, [refreshKey])

  const isHealthy =
    health.kind === 'loaded' &&
    health.data.status === 'ok' &&
    health.data.database === 'connected'

  return (
    <main className="health-page">
      <section className="health-card" aria-labelledby="health-title">
        <p className="eyebrow">FormFlow · System status</p>
        <h1 id="health-title">Service health</h1>
        <p className="intro">
          Current readiness of the FormFlow backend and database.
        </p>

        {health.kind === 'loading' ? (
          <p className="notice" role="status">
            Checking service health…
          </p>
        ) : health.kind === 'error' ? (
          <p className="notice error" role="alert">
            {health.message}
          </p>
        ) : (
          <>
            <p
              className={`overall-status ${isHealthy ? 'healthy' : 'unhealthy'}`}
              role="status"
            >
              {isHealthy ? 'All systems operational' : 'Service needs attention'}
            </p>
            <dl className="health-details">
              <div>
                <dt>Backend</dt>
                <dd>{health.data.status}</dd>
              </div>
              <div>
                <dt>Database</dt>
                <dd>{health.data.database}</dd>
              </div>
              <div>
                <dt>Running version</dt>
                <dd>
                  <code>{health.data.version}</code>
                </dd>
              </div>
            </dl>
          </>
        )}

        <button
          className="refresh-button"
          type="button"
          onClick={() => setRefreshKey((key) => key + 1)}
          disabled={health.kind === 'loading'}
        >
          Check again
        </button>
      </section>
    </main>
  )
}

function App() {
  const path = window.location.pathname.replace(/\/+$/, '') || '/'

  if (path === '/health') return <HealthPage />

  return (
    <main className="home-page">
      <section className="health-card">
        <p className="eyebrow">FormFlow</p>
        <h1>Welcome</h1>
        <p className="intro">Check the current service and database status.</p>
        <a className="health-link" href="/health">
          View service health
        </a>
      </section>
    </main>
  )
}

export default App
