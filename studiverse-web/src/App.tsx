import { useEffect, useMemo, useState } from 'react'
import {
  Bot,
  ChartColumn,
  FileText,
  FlaskConical,
  Home,
  LogIn,
  PlayCircle,
  TerminalSquare,
} from 'lucide-react'
import { HomePage } from './pages/HomePage'
import { DashboardPage } from './pages/DashboardPage'
import { NotesPage } from './pages/NotesPage'
import { CodeSensePage } from './pages/CodeSensePage'
import { AILabPage } from './pages/AILabPage'
import { YTRecommendationsPage } from './pages/YTRecommendationsPage'
import AuthPage from './pages/AuthPage'

type ViewId =
  | 'landing'
  | 'home'
  | 'dashboard'
  | 'notes'
  | 'code'
  | 'ailab'
  | 'videos'
  | 'auth'

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => {
    return localStorage.getItem('studiverse_logged_in') === '1'
  })
  const [view, setView] = useState<ViewId>(() => {
    return localStorage.getItem('studiverse_logged_in') === '1' ? 'dashboard' : 'landing'
  })
  const isPublicView = view === 'landing' || view === 'auth'

  useEffect(() => {
    localStorage.setItem('studiverse_logged_in', isLoggedIn ? '1' : '0')
  }, [isLoggedIn])

  useEffect(() => {
    if (isLoggedIn && view === 'landing') {
      setView('dashboard')
    }
  }, [isLoggedIn, view])

  const nav = useMemo(
    () => [
      { id: 'home' as const, label: 'Overview', icon: Home },
      { id: 'dashboard' as const, label: 'Dashboard', icon: ChartColumn },
      { id: 'notes' as const, label: 'Notes', icon: FileText },
      { id: 'code' as const, label: 'CodeSense', icon: TerminalSquare },
      { id: 'ailab' as const, label: 'AI Lab', icon: FlaskConical },
      { id: 'videos' as const, label: 'Video Hub', icon: PlayCircle },
    ],
    [],
  )

  function handleAuthSuccess() {
    setIsLoggedIn(true)
    setView('dashboard')
  }

  function handleSignOut() {
    setIsLoggedIn(false)
    setView('landing')
  }

  return (
    <div className="app-shell">
      <div className="app-glow app-glow-left" />
      <div className="app-glow app-glow-right" />

      <header className="topbar">
        <div className="brand-wrap">
          <div className="brand-dot" />
          <div>
            <p className="brand-kicker">Studiverse</p>
            <h1 className="brand-title">Elegance Workspace</h1>
          </div>
        </div>

        {isPublicView ? (
          <button type="button" className="btn btn-primary" onClick={() => setView('auth')}>
            <LogIn size={16} />
            <span>Start Studying</span>
          </button>
        ) : (
          <>
            <nav className="nav-row">
              {nav.map((item) => {
                const Icon = item.icon
                const active = view === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`nav-pill ${active ? 'active' : ''}`}
                    onClick={() => setView(item.id)}
                  >
                    <Icon size={15} />
                    <span>{item.label}</span>
                  </button>
                )
              })}
            </nav>

            <button type="button" className="btn btn-ghost" onClick={handleSignOut}>
              <Bot size={16} />
              <span>Sign Out</span>
            </button>
          </>
        )}
      </header>

      <section className="main-stage">
        {(view === 'landing' || view === 'home') && (
          <HomePage onSignIn={() => setView('auth')} />
        )}
        {view === 'dashboard' && <DashboardPage />}
        {view === 'notes' && <NotesPage />}
        {view === 'code' && <CodeSensePage />}
        {view === 'ailab' && <AILabPage />}
        {view === 'videos' && <YTRecommendationsPage />}
        {view === 'auth' && <AuthPage onAuthSuccess={handleAuthSuccess} />}
      </section>
    </div>
  )
}
