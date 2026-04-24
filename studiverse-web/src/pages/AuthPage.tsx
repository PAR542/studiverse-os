import { LockKeyhole, Mail, ShieldCheck } from 'lucide-react'

type AuthPageProps = {
  onAuthSuccess: () => void
}

export default function AuthPage({ onAuthSuccess }: AuthPageProps) {
  return (
    <main className="page">
      <section className="page-head">
        <p className="page-kicker">Secure Access</p>
        <h2 className="page-title">Welcome back to Studiverse.</h2>
        <p className="page-subtitle">Sign in to sync your notes, code sessions, and AI conversations.</p>
      </section>

      <section className="panel-grid">
        <article className="card span-7">
          <div className="stack">
            <label className="page-kicker" style={{ marginBottom: -2 }}>Email</label>
            <div style={{ position: 'relative' }}>
              <Mail size={16} style={{ position: 'absolute', left: 12, top: 13, color: 'var(--muted)' }} />
              <input className="field" style={{ paddingLeft: 36 }} placeholder="you@studiverse.ai" />
            </div>

            <label className="page-kicker" style={{ marginBottom: -2, marginTop: 8 }}>Password</label>
            <div style={{ position: 'relative' }}>
              <LockKeyhole size={16} style={{ position: 'absolute', left: 12, top: 13, color: 'var(--muted)' }} />
              <input className="field" style={{ paddingLeft: 36 }} type="password" placeholder="••••••••" />
            </div>

            <div className="row" style={{ marginTop: 8 }}>
              <button className="btn btn-primary" type="button" onClick={onAuthSuccess}>Sign In</button>
              <button className="btn" type="button" onClick={onAuthSuccess}>Create Account</button>
            </div>
          </div>
        </article>

        <article className="card span-5">
          <h3 style={{ marginTop: 0 }}>Why this login flow feels better</h3>
          <ul className="muted" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.85 }}>
            <li>Cleaner hierarchy and higher contrast fields</li>
            <li>Compact form with stronger visual focus</li>
            <li>Consistent button language with entire app</li>
            <li>Responsive on both mobile and desktop</li>
          </ul>
          <div className="row" style={{ marginTop: 16 }}>
            <ShieldCheck size={17} />
            <span className="muted">Secure auth and local-first AI integrations</span>
          </div>
        </article>
      </section>
    </main>
  )
}
