import { Download, Play, Settings, Trash2, Sparkles } from 'lucide-react'

interface ToolbarProps {
  language: string
  onLanguageChange: (lang: string) => void
  onRun: () => void
  onClear: () => void
  onDownload: () => void
  onExplain?: () => void
  onImprove?: () => void
  isRunning: boolean
  isAnalyzing?: boolean
}

export function Toolbar({
  language,
  onLanguageChange,
  onRun,
  onClear,
  onDownload,
  onExplain,
  onImprove,
  isRunning,
  isAnalyzing,
}: ToolbarProps) {
  const languages = [
    { value: 'python', label: 'Python' },
    { value: 'cpp', label: 'C++' },
    { value: 'javascript', label: 'JavaScript' },
    { value: 'typescript', label: 'TypeScript' },
    { value: 'java', label: 'Java' },
  ]

  return (
    <div className="card card-strong">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <div className="row">
          <label className="page-kicker" style={{ margin: 0 }}>
            Language
          </label>
          <select
            value={language}
            onChange={(e) => onLanguageChange(e.target.value)}
            className="select"
            style={{ width: 160 }}
          >
            {languages.map((lang) => (
              <option key={lang.value} value={lang.value}>
                {lang.label}
              </option>
            ))}
          </select>
        </div>

        <div className="row">
          <button
            onClick={onRun}
            disabled={isRunning}
            className="btn btn-primary"
            title="Run code (Ctrl + Enter)"
          >
            <Play className="h-4 w-4" />
            <span>Run</span>
          </button>

          {onExplain && (
            <button
              onClick={onExplain}
              disabled={isAnalyzing}
              className="btn"
              title="Explain code with AI"
            >
              <Sparkles className="h-4 w-4" />
              <span>Explain</span>
            </button>
          )}

          {onImprove && (
            <button
              onClick={onImprove}
              disabled={isAnalyzing}
              className="btn"
              title="Improve code with AI"
            >
              <Sparkles className="h-4 w-4" />
              <span>Improve</span>
            </button>
          )}

          <button
            onClick={onClear}
            className="btn"
            title="Clear editor"
          >
            <Trash2 className="h-4 w-4" />
            <span>Clear</span>
          </button>

          <button
            onClick={onDownload}
            className="btn"
            title="Download code"
          >
            <Download className="h-4 w-4" />
            <span>Download</span>
          </button>

          <button
            className="btn"
            title="Settings"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  )
}
