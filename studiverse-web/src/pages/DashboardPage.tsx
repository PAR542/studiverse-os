import { useEffect, useState } from 'react'
import { ChartColumn, Clock3, RefreshCw, Sparkles, Target } from 'lucide-react'
import { recommendVideosWithOllama } from '../lib/ollama'

export function DashboardPage() {
  const [recommendations, setRecommendations] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const stats = [
    { label: 'Focus Time', value: '12h 24m', icon: Clock3 },
    { label: 'Goal Completion', value: '84%', icon: Target },
    { label: 'Learning Score', value: '9.1', icon: Sparkles },
    { label: 'Sessions', value: '27', icon: ChartColumn },
  ]

  async function getRecommendations() {
    setLoading(true)
    setError('')
    try {
      const data = await recommendVideosWithOllama('Web Development', 'intermediate')
      setRecommendations(`${data.response}\n\nModel used: ${data.model}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch recommendations.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void getRecommendations()
  }, [])

  return (
    <main className="page">
      <section className="page-head">
        <p className="page-kicker">Performance Snapshot</p>
        <h2 className="page-title">Your learning command center.</h2>
        <p className="page-subtitle">Track momentum, discover focused resources, and keep your workflow intentional.</p>
      </section>

      <section className="panel-grid">
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <article key={stat.label} className="card span-3">
              <div className="row muted">
                <Icon size={15} />
                <span>{stat.label}</span>
              </div>
              <p className="metric-value">{stat.value}</p>
            </article>
          )
        })}

        <article className="card card-strong span-8">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <div>
              <h3 style={{ margin: 0 }}>AI Video Recommendations</h3>
              <p className="muted" style={{ margin: '4px 0 0' }}>Tailored learning path for your next sprint.</p>
            </div>
            <button className="btn" type="button" onClick={() => void getRecommendations()} disabled={loading}>
              <RefreshCw size={15} />
              {loading ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>

          <div className="card" style={{ marginTop: 12 }}>
            {error ? (
              <p style={{ margin: 0, color: 'var(--danger)' }}>{error}</p>
            ) : (
              <p className="muted" style={{ margin: 0, whiteSpace: 'pre-wrap', lineHeight: 1.8 }}>
                {loading ? 'Generating recommendations...' : recommendations || 'No recommendations yet.'}
              </p>
            )}
          </div>
        </article>

        <article className="card span-4">
          <h3 style={{ marginTop: 0 }}>Today’s Priorities</h3>
          <ul className="muted" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.85 }}>
            <li>Review notes with AI categorization</li>
            <li>Refactor one CodeSense exercise</li>
            <li>Finish one recommended video</li>
            <li>Publish weekly progress reflection</li>
          </ul>
        </article>
      </section>
    </main>
  )
}
