import { useEffect, useState } from 'react'
import Editor from '@monaco-editor/react'
import { BookMarked, Download, Play, Save, Sparkles, Trash2 } from 'lucide-react'
import { explainCodeWithOllama, improveCodeWithOllama } from '../lib/ollama'
import {
  deleteSavedCodeSnippet,
  isSupabaseConfigured,
  listSavedCodeRuns,
  listSavedCodeSnippets,
  saveCodeSnippet,
  saveCodeRun,
  type SavedCodeRun,
  type SavedCodeSnippet,
} from '../lib/supabase'

type CodeRunItem = SavedCodeRun
type CodeSnippetItem = SavedCodeSnippet

let pyodidePromise: Promise<any> | null = null

async function loadPyodideRuntime() {
  if (!pyodidePromise) {
    pyodidePromise = import('https://cdn.jsdelivr.net/pyodide/v0.27.5/full/pyodide.mjs').then(
      async ({ loadPyodide }) => {
        return await loadPyodide({
          indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.27.5/full/',
        })
      },
    )
  }
  return await pyodidePromise
}

async function executeJavaScript(code: string, stdin: string) {
  return await new Promise<string>((resolve, reject) => {
    const iframe = document.createElement('iframe')
    iframe.setAttribute('sandbox', 'allow-scripts')
    iframe.style.display = 'none'
    document.body.appendChild(iframe)

    const timeoutMs = 5000
    const timer = window.setTimeout(() => {
      cleanup()
      reject(new Error(`Execution timed out after ${Math.floor(timeoutMs / 1000)}s.`))
    }, timeoutMs)

    function cleanup() {
      window.clearTimeout(timer)
      window.removeEventListener('message', onMessage)
      iframe.remove()
    }

    function onMessage(event: MessageEvent) {
      if (event.source !== iframe.contentWindow) {
        return
      }

      const data = event.data as { type?: string; payload?: string }
      if (data?.type === 'codesense-output') {
        cleanup()
        resolve(data.payload || '')
      }
    }

    window.addEventListener('message', onMessage)

    const source = `
<!doctype html>
<html>
  <body>
    <script>
      (async function () {
        const logs = [];
        const inputLines = ${JSON.stringify(stdin)}.split(/\\r?\\n/);
        let inputCursor = 0;

        function stringify(value) {
          if (typeof value === 'string') return value;
          try { return JSON.stringify(value); } catch { return String(value); }
        }

        const push = (kind, args) => {
          logs.push('[' + kind + '] ' + Array.from(args).map(stringify).join(' '));
        };

        const consoleProxy = {
          log: (...args) => push('log', args),
          info: (...args) => push('info', args),
          warn: (...args) => push('warn', args),
          error: (...args) => push('error', args),
        };

        globalThis.console = consoleProxy;
        globalThis.prompt = function () {
          if (inputCursor >= inputLines.length) return '';
          return inputLines[inputCursor++];
        };

        try {
          const userCode = ${JSON.stringify(code)};
          const fn = new Function('"use strict"; return (async () => {\\n' + userCode + '\\n})();');
          const result = await fn();
          if (result !== undefined) {
            logs.push('[return] ' + stringify(result));
          }
          parent.postMessage({ type: 'codesense-output', payload: logs.join('\\n') || 'Execution finished with no output.' }, '*');
        } catch (error) {
          const message = error && error.message ? error.message : String(error);
          parent.postMessage({ type: 'codesense-output', payload: '[error] ' + message }, '*');
        }
      })();
    <\/script>
  </body>
</html>`

    iframe.srcdoc = source
  })
}

async function executePython(code: string, stdin: string) {
  const pyodide = await loadPyodideRuntime()
  const logs: string[] = []

  pyodide.setStdout({
    batched: (message: string) => {
      logs.push(`[stdout] ${message}`)
    },
  })

  pyodide.setStderr({
    batched: (message: string) => {
      logs.push(`[stderr] ${message}`)
    },
  })

  pyodide.globals.set('studiverse_stdin_text', stdin)

  await pyodide.runPythonAsync(`
import builtins
_studiverse_input_lines = studiverse_stdin_text.splitlines()

def _studiverse_input(prompt=''):
    if prompt:
        print(prompt, end='')
    if _studiverse_input_lines:
        return _studiverse_input_lines.pop(0)
    return ''

builtins.input = _studiverse_input
`)

  await pyodide.runPythonAsync(code)
  return logs.join('\n') || 'Execution finished with no output.'
}

export function CodeSensePage() {
  const [language, setLanguage] = useState('python')
  const [code, setCode] = useState('print("Hello from Studiverse")')
  const [stdin, setStdin] = useState('')
  const [output, setOutput] = useState('')
  const [aiText, setAiText] = useState('')
  const [snippetTitle, setSnippetTitle] = useState('')
  const [running, setRunning] = useState(false)
  const [savingSnippet, setSavingSnippet] = useState(false)
  const [history, setHistory] = useState<CodeRunItem[]>([])
  const [snippets, setSnippets] = useState<CodeSnippetItem[]>([])

  useEffect(() => {
    async function loadRuns() {
      if (!isSupabaseConfigured) {
        return
      }

      try {
        const savedRuns = await listSavedCodeRuns()
        setHistory(savedRuns)

        const savedSnippets = await listSavedCodeSnippets()
        setSnippets(savedSnippets)
      } catch {
        // Keep editor usable even if persisted history fails to load.
      }
    }

    void loadRuns()
  }, [])

  async function runCode() {
    if (!code.trim()) return

    setRunning(true)
    setOutput('Running...')
    setAiText('')

    try {
      const runtime =
        language === 'javascript'
          ? await executeJavaScript(code, stdin)
          : await executePython(code, stdin)
      setOutput(runtime)

      if (isSupabaseConfigured) {
        const saved = await saveCodeRun(language, code, stdin, runtime)
        setHistory((prev) => [saved, ...prev].slice(0, 20))
      }
    } catch (err) {
      setOutput(err instanceof Error ? err.message : 'Execution failed.')
    } finally {
      setRunning(false)
    }
  }

  async function saveSnippet() {
    if (!code.trim()) {
      setOutput('Cannot save an empty snippet.')
      return
    }

    if (!isSupabaseConfigured) {
      setOutput('Supabase is not configured, so snippets cannot be saved.')
      return
    }

    setSavingSnippet(true)
    try {
      const resolvedTitle = snippetTitle.trim() || `Snippet ${new Date().toLocaleString()}`
      const saved = await saveCodeSnippet(resolvedTitle, language, code)
      setSnippets((prev) => [saved, ...prev].slice(0, 30))
      setSnippetTitle('')
      setOutput(`Snippet "${saved.title}" saved.`)
    } catch (error) {
      setOutput(error instanceof Error ? error.message : 'Failed to save snippet.')
    } finally {
      setSavingSnippet(false)
    }
  }

  async function deleteSnippet(snippetId: string) {
    if (!isSupabaseConfigured) {
      return
    }

    try {
      await deleteSavedCodeSnippet(snippetId)
      setSnippets((prev) => prev.filter((item) => item.id !== snippetId))
    } catch (error) {
      setOutput(error instanceof Error ? error.message : 'Failed to delete snippet.')
    }
  }

  function loadSnippet(snippet: CodeSnippetItem) {
    setLanguage(snippet.language)
    setCode(snippet.code)
    setOutput(`Loaded snippet: ${snippet.title}`)
  }

  async function askAi(path: 'explain' | 'improve') {
    if (!code.trim()) return
    setAiText('Thinking...')

    try {
      const result =
        path === 'explain'
          ? await explainCodeWithOllama(code, language)
          : await improveCodeWithOllama(code, language)

      setAiText(`${result.response}\n\nModel used: ${result.model}`)
    } catch (err) {
      setAiText(err instanceof Error ? err.message : 'AI request failed.')
    }
  }

  function clearAll() {
    setCode('')
    setStdin('')
    setOutput('')
    setAiText('')
  }

  function downloadCode() {
    const blob = new Blob([code], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `codesense.${language === 'python' ? 'py' : 'js'}`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <main className="page">
      <section className="page-head">
        <p className="page-kicker">CodeSense</p>
        <h2 className="page-title">Refined coding, clearer thinking.</h2>
        <p className="page-subtitle">Write, run, and improve code in one polished surface.</p>
      </section>

      <section className="card row" style={{ justifyContent: 'space-between' }}>
        <div className="row">
          <label className="page-kicker" style={{ margin: 0 }}>Language</label>
          <select className="select" style={{ width: 160 }} value={language} onChange={(e) => setLanguage(e.target.value)}>
            <option value="python">Python</option>
            <option value="javascript">JavaScript</option>
          </select>
        </div>

        <div className="row">
          <input
            className="field"
            style={{ width: 220 }}
            type="text"
            value={snippetTitle}
            placeholder="Snippet title"
            onChange={(e) => setSnippetTitle(e.target.value)}
          />
          <button className="btn" type="button" onClick={() => void saveSnippet()} disabled={savingSnippet}>
            <Save size={15} /> {savingSnippet ? 'Saving...' : 'Save Snippet'}
          </button>
          <button className="btn btn-primary" type="button" onClick={() => void runCode()} disabled={running}>
            <Play size={15} /> {running ? 'Running...' : 'Run'}
          </button>
          <button className="btn" type="button" onClick={() => void askAi('explain')}>
            <Sparkles size={15} /> Explain
          </button>
          <button className="btn" type="button" onClick={() => void askAi('improve')}>
            <Sparkles size={15} /> Improve
          </button>
          <button className="btn" type="button" onClick={downloadCode}>
            <Download size={15} /> Download
          </button>
          <button className="btn btn-danger" type="button" onClick={clearAll}>
            <Trash2 size={15} /> Clear
          </button>
        </div>
      </section>

      <section className="panel-grid">
        <article className="card span-8 stack">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <label className="page-kicker" style={{ marginBottom: -2 }}>Monaco Source Editor</label>
            <span className="chip">Theme: Night Flux</span>
          </div>

          <div className="monaco-wrap">
            <Editor
              theme="vs-dark"
              language={language === 'python' ? 'python' : 'javascript'}
              value={code}
              onChange={(value) => setCode(value || '')}
              options={{
                minimap: { enabled: false },
                fontSize: 14,
                fontFamily: 'JetBrains Mono, Consolas, monospace',
                smoothScrolling: true,
                cursorBlinking: 'smooth',
                lineHeight: 22,
                padding: { top: 14, bottom: 14 },
              }}
              height="360px"
            />
          </div>

          <label className="page-kicker" style={{ marginBottom: -2 }}>Standard Input</label>
          <textarea className="textarea" value={stdin} onChange={(e) => setStdin(e.target.value)} style={{ minHeight: 100 }} />
        </article>

        <article className="card span-4 stack">
          <h3 style={{ margin: 0 }}>Execution Output</h3>
          <div className="terminal">{output || 'No output yet.'}</div>
          <h3 style={{ margin: 0 }}>AI Insight</h3>
          <div className="terminal">{aiText || 'Ask AI to explain or improve your code.'}</div>
          <h3 style={{ margin: 0 }}>Saved Snippets</h3>
          <div className="terminal" style={{ minHeight: 180 }}>
            {!snippets.length
              ? 'No snippets saved yet.'
              : snippets.slice(0, 6).map((snippet) => (
                  <div key={snippet.id} style={{ marginBottom: 10, borderBottom: '1px solid rgba(255,255,255,0.12)', paddingBottom: 8 }}>
                    <div style={{ fontWeight: 600 }}>{snippet.title}</div>
                    <div style={{ opacity: 0.75, fontSize: 12, marginBottom: 6 }}>{snippet.language}</div>
                    <div className="row" style={{ gap: 8 }}>
                      <button type="button" className="btn" onClick={() => loadSnippet(snippet)}>
                        <BookMarked size={14} /> Load
                      </button>
                      <button type="button" className="btn btn-danger" onClick={() => void deleteSnippet(snippet.id)}>
                        <Trash2 size={14} /> Delete
                      </button>
                    </div>
                  </div>
                ))}
          </div>
          <h3 style={{ margin: 0 }}>Recent Runs</h3>
          <div className="terminal" style={{ minHeight: 150 }}>
            {!history.length
              ? 'No saved runs yet.'
              : history
                  .slice(0, 5)
                  .map(
                    (run) =>
                      `${new Date(run.createdAt).toLocaleString()} | ${run.language}\n${run.output}`,
                  )
                  .join('\n\n')}
          </div>
        </article>
      </section>
    </main>
  )
}
