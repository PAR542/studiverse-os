import { useState } from 'react'
import { PlayCircle, Search, Sparkles, Youtube } from 'lucide-react'
import { chatWithOllama, recommendVideosWithOllama } from '../lib/ollama'

export function YTRecommendationsPage() {
  const [topic, setTopic] = useState('System design fundamentals')
  const [level, setLevel] = useState('intermediate')
  const [recommendations, setRecommendations] = useState('')
  const [videoUrl, setVideoUrl] = useState('')
  const [summary, setSummary] = useState('')
  const [loading, setLoading] = useState(false)

  async function findVideos() {
    setLoading(true)
    setRecommendations('')
    try {
      const data = await recommendVideosWithOllama(topic, level)
      setRecommendations(`${data.response}\n\nModel used: ${data.model}`)
    } catch (err) {
      setRecommendations(err instanceof Error ? err.message : 'Could not load recommendations.')
    } finally {
      setLoading(false)
    }
  }

  async function summarizeVideo() {
    if (!videoUrl.trim()) return
    setLoading(true)
    setSummary('')
    try {
      const data = await chatWithOllama(
        `Summarize this learning video URL and give me practical study notes. If you cannot inspect the URL directly, clearly say so and suggest what transcript or notes I should provide. URL: ${videoUrl.trim()}`,
      )
      setSummary(`${data.response}\n\nModel used: ${data.model}`)
    } catch (err) {
      setSummary(err instanceof Error ? err.message : 'Could not summarize this video.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="page">
      <section className="page-head">
        <p className="page-kicker">Video Hub</p>
        <h2 className="page-title">Discover and compress knowledge faster.</h2>
        <p className="page-subtitle">Find high-value learning videos and summarize content into actionable insights.</p>
      </section>

      <section className="panel-grid">
        <article className="card span-6 stack">
          <div className="row">
            <Youtube size={18} />
            <h3 style={{ margin: 0 }}>Recommendation Engine</h3>
          </div>

          <input className="field" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Topic" />
          <select className="select" value={level} onChange={(e) => setLevel(e.target.value)}>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>

          <button className="btn btn-primary" type="button" onClick={() => void findVideos()} disabled={loading}>
            <Search size={15} /> {loading ? 'Searching...' : 'Find Recommendations'}
          </button>

          <div className="terminal">{recommendations || 'No recommendations yet.'}</div>
        </article>

        <article className="card span-6 stack">
          <div className="row">
            <PlayCircle size={18} />
            <h3 style={{ margin: 0 }}>Video Summarizer</h3>
          </div>

          <input
            className="field"
            value={videoUrl}
            onChange={(e) => setVideoUrl(e.target.value)}
            placeholder="Paste YouTube URL"
          />

          <button className="btn" type="button" onClick={() => void summarizeVideo()} disabled={loading}>
            <Sparkles size={15} /> {loading ? 'Summarizing...' : 'Summarize Video'}
          </button>

          <div className="terminal">{summary || 'No summary yet.'}</div>
        </article>
      </section>
    </main>
  )
}
