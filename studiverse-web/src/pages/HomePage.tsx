import { ArrowRight, Orbit, Sparkles, Wand2 } from 'lucide-react'

type HomePageProps = {
  onSignIn: () => void
}

export function HomePage({ onSignIn }: HomePageProps) {
  return (
    <main className="page hero-page">
      <section className="hero-scene">
        <div className="hero-aura hero-aura-one" />
        <div className="hero-aura hero-aura-two" />
        <div className="hero-ring hero-ring-one" />
        <div className="hero-ring hero-ring-two" />

        <div className="hero-content">
          <p className="page-kicker">Studiverse OS | Motion Edition</p>
          <h2 className="hero-title">
            Build in a
            <span> kinetic workspace </span>
            designed to keep flow alive.
          </h2>
          <p className="page-subtitle">
            A cinematic learning interface where notes, code, and AI intelligence move as one system.
            This hero is intentionally energetic, layered, and immersive.
          </p>

          <div className="row">
            <button type="button" className="btn btn-primary" onClick={onSignIn}>
              Get Started <ArrowRight size={16} />
            </button>
            <button type="button" className="btn" onClick={onSignIn}>
              <Sparkles size={16} /> Start Studying
            </button>
          </div>

          <p className="muted" style={{ margin: 0 }}>
            New here? Click <strong>Get Started</strong> to continue to login and open your workspace.
          </p>

          <div className="hero-marquee">
            <div className="hero-track">
              <span>AI-Native Learning</span>
              <span>Monaco CodeSense</span>
              <span>Realtime Recommendations</span>
              <span>Intelligent Notes</span>
              <span>Flow-Centered UX</span>
              <span>AI-Native Learning</span>
              <span>Monaco CodeSense</span>
              <span>Realtime Recommendations</span>
            </div>
          </div>
        </div>

        <div className="hero-stats">
          <article className="card card-strong">
            <p className="metric-label">Velocity Score</p>
            <p className="metric-value">92</p>
            <p className="muted" style={{ margin: 0 }}>Motion-guided productivity index.</p>
          </article>
          <article className="card">
            <p className="metric-label">AI Co-pilot Cycles</p>
            <p className="metric-value">248</p>
            <p className="muted" style={{ margin: 0 }}>Live assist actions this week.</p>
          </article>
          <article className="card">
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <div className="row">
                <Orbit size={17} />
                <span className="muted">Orbit Mode Active</span>
              </div>
              <span className="chip">Crazy Motion</span>
            </div>
            <p className="muted" style={{ marginTop: 10 }}>
              Interface layers pulse, drift, and breathe to create a premium futuristic landing atmosphere.
            </p>
          </article>
        </div>
      </section>

      <section className="card row" style={{ justifyContent: 'space-between' }}>
        <div className="row">
          <Wand2 size={18} />
          <span className="muted">Design direction: editorial typography + cinematic motion + futuristic depth.</span>
        </div>
        <span className="chip">Hero 3.0</span>
      </section>
    </main>
  )
}
