import { useEffect, useMemo, useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react'
import { Bot, Code2, FileText, MessagesSquare, Paperclip, Send, User, Wand2, X } from 'lucide-react'
import {
  analyzeNotesWithOllama,
  chatWithOllama,
  improveCodeWithOllama,
  recognizeCodeWithOllama,
} from '../lib/ollama'

type AgentId = 'general' | 'notes' | 'debug' | 'refactor'

type AgentConfig = {
  title: string
  subtitle: string
  placeholder: string
}

const AGENTS: Record<AgentId, AgentConfig> = {
  general: {
    title: 'General Chat',
    subtitle: 'Ask anything and get phi3-powered guidance',
    placeholder: 'Ask anything about studying, coding, or planning...',
  },
  notes: {
    title: 'Notes Analyst',
    subtitle: 'Summarize and structure study material',
    placeholder: 'Paste class notes or add a file to summarize...',
  },
  debug: {
    title: 'Bug Hunter',
    subtitle: 'Recognize issues in your code',
    placeholder: 'Share an error or paste code that fails...',
  },
  refactor: {
    title: 'Refactor Mentor',
    subtitle: 'Improve readability and performance',
    placeholder: 'Paste code and ask for cleaner architecture...',
  },
}

type ChatRole = 'user' | 'assistant' | 'system'

type ChatMessage = {
  id: string
  role: ChatRole
  text: string
  model?: string
}

type AttachedFile = {
  id: string
  name: string
  size: number
  content: string
}

const MAX_ATTACHMENTS = 4
const MAX_ATTACHMENT_CHARS = 12000

const GREETINGS: Record<AgentId, string> = {
  general:
    'Hey, I am your Studiverse assistant. Tell me what you are working on and I will help right away.',
  notes: 'Notes Analyst ready. Drop your notes or attach a file and I will structure them for you.',
  debug: 'Bug Hunter online. Share your error, stack trace, or code and I will diagnose it.',
  refactor: 'Refactor Mentor here. Paste code and I will suggest cleaner, faster structure.',
}

function makeId() {
  return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`
}

export function AILabPage() {
  const [agent, setAgent] = useState<AgentId>('general')
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: makeId(),
      role: 'assistant',
      text: GREETINGS.general,
    },
  ])
  const [attachments, setAttachments] = useState<AttachedFile[]>([])
  const [loading, setLoading] = useState(false)

  const active = useMemo(() => AGENTS[agent], [agent])
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const threadEndRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  function appendSystemMessage(text: string) {
    setMessages((prev) => [...prev, { id: makeId(), role: 'system', text }])
  }

  function switchAgent(next: AgentId) {
    setAgent(next)
    const nextAgent = AGENTS[next]
    appendSystemMessage(`Switched to ${nextAgent.title}. ${nextAgent.subtitle}`)
    setMessages((prev) => [...prev, { id: makeId(), role: 'assistant', text: GREETINGS[next] }])
  }

  async function handleAttach(event: ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(event.target.files || [])
    if (!picked.length) {
      return
    }

    const remainingSlots = Math.max(0, MAX_ATTACHMENTS - attachments.length)
    const selected = picked.slice(0, remainingSlots)

    if (!remainingSlots) {
      appendSystemMessage(`You can attach up to ${MAX_ATTACHMENTS} files per message.`)
      event.target.value = ''
      return
    }

    const parsed = await Promise.all(
      selected.map(async (file) => {
        const raw = await file.text()
        const trimmed = raw.length > MAX_ATTACHMENT_CHARS ? `${raw.slice(0, MAX_ATTACHMENT_CHARS)}\n\n[truncated]` : raw
        return {
          id: makeId(),
          name: file.name,
          size: file.size,
          content: trimmed,
        } as AttachedFile
      }),
    )

    setAttachments((prev) => [...prev, ...parsed])
    appendSystemMessage(`Attached ${parsed.length} file${parsed.length > 1 ? 's' : ''} for context.`)
    event.target.value = ''
  }

  function removeAttachment(id: string) {
    setAttachments((prev) => prev.filter((file) => file.id !== id))
  }

  function composePrompt(userText: string) {
    const recentContext = messages
      .filter((message) => message.role === 'user' || message.role === 'assistant')
      .slice(-6)
      .map((message) => `${message.role.toUpperCase()}: ${message.text}`)
      .join('\n\n')

    const fileContext = attachments.length
      ? attachments
          .map(
            (file, index) =>
              `File ${index + 1}: ${file.name} (${Math.max(1, Math.round(file.size / 1024))} KB)\n${file.content}`,
          )
          .join('\n\n')
      : ''

    return [
      `Agent: ${active.title}`,
      recentContext ? `Conversation context:\n${recentContext}` : '',
      fileContext ? `Attached file context:\n${fileContext}` : '',
      `User request:\n${userText}`,
    ]
      .filter(Boolean)
      .join('\n\n')
  }

  async function sendMessage() {
    const trimmedInput = input.trim()
    if (!trimmedInput && !attachments.length) {
      return
    }

    const userMessage = trimmedInput || 'Analyze the attached file(s).'

    setMessages((prev) => [
      ...prev,
      {
        id: makeId(),
        role: 'user',
        text: attachments.length ? `${userMessage}\n\n[Attached ${attachments.length} file(s)]` : userMessage,
      },
    ])
    setInput('')

    setLoading(true)

    try {
      const prompt = composePrompt(userMessage)
      const result =
        agent === 'general'
          ? await chatWithOllama(prompt)
          : agent === 'notes'
            ? await analyzeNotesWithOllama(prompt)
            : agent === 'debug'
              ? await recognizeCodeWithOllama(prompt, 'unknown')
              : await improveCodeWithOllama(prompt, 'unknown')

        setMessages((prev) => [
          ...prev,
          {
            id: makeId(),
            role: 'assistant',
            text: result.response,
            model: result.model,
          },
        ])
        setAttachments([])
    } catch (err) {
        setMessages((prev) => [
          ...prev,
          {
            id: makeId(),
            role: 'assistant',
            text: err instanceof Error ? err.message : 'Could not reach AI endpoint.',
          },
        ])
    } finally {
      setLoading(false)
    }
  }

    function handleInputKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault()
        void sendMessage()
      }
    }

  return (
    <main className="page">
      <section className="page-head">
        <p className="page-kicker">AI Lab</p>
        <h2 className="page-title">Specialized agents, one elegant console.</h2>
        <p className="page-subtitle">Switch between purpose-built assistants for notes, debugging, and refactoring.</p>
      </section>

      <section className="panel-grid ailab-layout">
        <aside className="card span-4 stack">
          <h3 style={{ margin: 0 }}>Agents</h3>

          <button type="button" className={`btn ${agent === 'general' ? 'btn-primary' : ''}`} onClick={() => switchAgent('general')}>
            <MessagesSquare size={15} /> General Chat
          </button>

          <button type="button" className={`btn ${agent === 'notes' ? 'btn-primary' : ''}`} onClick={() => switchAgent('notes')}>
            <FileText size={15} /> Notes Analyst
          </button>
          <button type="button" className={`btn ${agent === 'debug' ? 'btn-primary' : ''}`} onClick={() => switchAgent('debug')}>
            <Code2 size={15} /> Bug Hunter
          </button>
          <button type="button" className={`btn ${agent === 'refactor' ? 'btn-primary' : ''}`} onClick={() => switchAgent('refactor')}>
            <Wand2 size={15} /> Refactor Mentor
          </button>

          <p className="muted" style={{ margin: '8px 0 0' }}>{active.subtitle}</p>
          <p className="muted" style={{ margin: '4px 0 0', fontSize: 12 }}>
            Press Enter to send. Shift+Enter adds a new line.
          </p>
        </aside>

        <section className="card span-8 stack chat-shell">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <h3 style={{ margin: 0 }}>{active.title} Chat</h3>
            <span className="chip">phi3 local model</span>
          </div>

          <div className="chat-thread">
            {messages.map((message) => (
              <article key={message.id} className={`chat-bubble ${message.role}`}>
                <header className="chat-bubble-head">
                  {message.role === 'assistant' ? <Bot size={14} /> : message.role === 'user' ? <User size={14} /> : <FileText size={14} />}
                  <span>
                    {message.role === 'assistant' ? 'AI' : message.role === 'user' ? 'You' : 'System'}
                  </span>
                  {message.model ? <span className="chip">{message.model}</span> : null}
                </header>
                <p>{message.text}</p>
              </article>
            ))}

            {loading ? (
              <article className="chat-bubble assistant">
                <header className="chat-bubble-head">
                  <Bot size={14} />
                  <span>AI</span>
                </header>
                <p>Thinking...</p>
              </article>
            ) : null}

            <div ref={threadEndRef} />
          </div>

          <div className="chat-composer">
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <button className="btn" type="button" onClick={() => fileInputRef.current?.click()}>
                <Paperclip size={15} /> Add File
              </button>
              <span className="muted" style={{ fontSize: 12 }}>
                {attachments.length}/{MAX_ATTACHMENTS} attached
              </span>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              multiple
              style={{ display: 'none' }}
              onChange={(event) => {
                void handleAttach(event)
              }}
            />

            {attachments.length ? (
              <div className="chat-files-row">
                {attachments.map((file) => (
                  <div key={file.id} className="chat-file-chip">
                    <span>{file.name}</span>
                    <button type="button" onClick={() => removeAttachment(file.id)}>
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            ) : null}

            <textarea
              className="textarea"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleInputKeyDown}
              placeholder={active.placeholder}
              style={{ minHeight: 120 }}
            />

            <div className="row" style={{ justifyContent: 'space-between' }}>
              <button className="btn" type="button" onClick={() => { setInput(''); setAttachments([]) }}>
                Clear Draft
              </button>
              <button className="btn btn-primary" type="button" onClick={() => void sendMessage()} disabled={loading}>
                <Send size={15} /> {loading ? 'Sending...' : 'Send'}
              </button>
            </div>
          </div>
        </section>
      </section>
    </main>
  )
}
