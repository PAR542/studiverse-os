import { createClient } from '@supabase/supabase-js'

type NoteUploadRow = {
  id: string
  session_id: string
  file_name: string
  file_size: number
  file_content: string
  created_at: string
}

type CodeRunRow = {
  id: string
  session_id: string
  language: string
  code: string
  stdin: string
  output: string
  created_at: string
}

type CodeSnippetRow = {
  id: string
  session_id: string
  title: string
  language: string
  code: string
  created_at: string
}

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey)

const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl as string, supabaseAnonKey as string, {
      auth: { persistSession: false },
    })
  : null

function formatSupabaseError(error: { message?: string; code?: string } | null, fallback: string) {
  if (!error) {
    return fallback
  }

  if (error.code === 'PGRST205') {
    return 'Supabase table is missing. Run the SQL in SUPABASE_SETUP.md to create notes_uploads, code_runs, and code_snippets.'
  }

  if (error.code === '42501') {
    return 'Supabase RLS denied this request. Run the RLS policy SQL from SUPABASE_SETUP.md.'
  }

  return error.message || fallback
}

function getVisitorSessionId() {
  const key = 'studiverse_session_id'
  const existing = localStorage.getItem(key)

  if (existing) {
    return existing
  }

  const generated =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `session-${Date.now()}`

  localStorage.setItem(key, generated)
  return generated
}

function ensureSupabase() {
  if (!supabase) {
    throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.')
  }
  return supabase
}

export type SavedNoteUpload = {
  id: string
  name: string
  size: number
  content: string
  createdAt: string
}

export type SavedCodeRun = {
  id: string
  language: string
  code: string
  stdin: string
  output: string
  createdAt: string
}

export type SavedCodeSnippet = {
  id: string
  title: string
  language: string
  code: string
  createdAt: string
}

export async function listSavedNotes() {
  const client = ensureSupabase()
  const sessionId = getVisitorSessionId()

  const { data, error } = await client
    .from('notes_uploads')
    .select('id, session_id, file_name, file_size, file_content, created_at')
    .eq('session_id', sessionId)
    .order('created_at', { ascending: false })

  if (error) {
    throw new Error(formatSupabaseError(error, 'Could not load saved notes.'))
  }

  return (data as NoteUploadRow[]).map((note) => ({
    id: note.id,
    name: note.file_name,
    size: note.file_size,
    content: note.file_content,
    createdAt: note.created_at,
  }))
}

export async function saveNoteUpload(fileName: string, fileSize: number, fileContent: string) {
  const client = ensureSupabase()
  const sessionId = getVisitorSessionId()

  const { data, error } = await client
    .from('notes_uploads')
    .insert({
      session_id: sessionId,
      file_name: fileName,
      file_size: fileSize,
      file_content: fileContent,
    })
    .select('id, session_id, file_name, file_size, file_content, created_at')
    .single()

  if (error || !data) {
    throw new Error(formatSupabaseError(error, 'Failed to save note file.'))
  }

  const saved = data as NoteUploadRow
  return {
    id: saved.id,
    name: saved.file_name,
    size: saved.file_size,
    content: saved.file_content,
    createdAt: saved.created_at,
  } as SavedNoteUpload
}

export async function deleteSavedNote(noteId: string) {
  const client = ensureSupabase()
  const { error } = await client.from('notes_uploads').delete().eq('id', noteId)

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to remove file.'))
  }
}

export async function listSavedCodeRuns() {
  const client = ensureSupabase()
  const sessionId = getVisitorSessionId()

  const { data, error } = await client
    .from('code_runs')
    .select('id, session_id, language, code, stdin, output, created_at')
    .eq('session_id', sessionId)
    .order('created_at', { ascending: false })
    .limit(20)

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to load code runs.'))
  }

  return (data as CodeRunRow[]).map((run) => ({
    id: run.id,
    language: run.language,
    code: run.code,
    stdin: run.stdin,
    output: run.output,
    createdAt: run.created_at,
  }))
}

export async function saveCodeRun(language: string, code: string, stdin: string, output: string) {
  const client = ensureSupabase()
  const sessionId = getVisitorSessionId()

  const { data, error } = await client
    .from('code_runs')
    .insert({
      session_id: sessionId,
      language,
      code,
      stdin,
      output,
    })
    .select('id, session_id, language, code, stdin, output, created_at')
    .single()

  if (error || !data) {
    throw new Error(formatSupabaseError(error, 'Failed to save code run.'))
  }

  const saved = data as CodeRunRow
  return {
    id: saved.id,
    language: saved.language,
    code: saved.code,
    stdin: saved.stdin,
    output: saved.output,
    createdAt: saved.created_at,
  } as SavedCodeRun
}

export async function listSavedCodeSnippets() {
  const client = ensureSupabase()
  const sessionId = getVisitorSessionId()

  const { data, error } = await client
    .from('code_snippets')
    .select('id, session_id, title, language, code, created_at')
    .eq('session_id', sessionId)
    .order('created_at', { ascending: false })
    .limit(30)

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to load code snippets.'))
  }

  return (data as CodeSnippetRow[]).map((snippet) => ({
    id: snippet.id,
    title: snippet.title,
    language: snippet.language,
    code: snippet.code,
    createdAt: snippet.created_at,
  }))
}

export async function saveCodeSnippet(title: string, language: string, code: string) {
  const client = ensureSupabase()
  const sessionId = getVisitorSessionId()

  const { data, error } = await client
    .from('code_snippets')
    .insert({
      session_id: sessionId,
      title,
      language,
      code,
    })
    .select('id, session_id, title, language, code, created_at')
    .single()

  if (error || !data) {
    throw new Error(formatSupabaseError(error, 'Failed to save code snippet.'))
  }

  const saved = data as CodeSnippetRow
  return {
    id: saved.id,
    title: saved.title,
    language: saved.language,
    code: saved.code,
    createdAt: saved.created_at,
  } as SavedCodeSnippet
}

export async function deleteSavedCodeSnippet(snippetId: string) {
  const client = ensureSupabase()
  const { error } = await client.from('code_snippets').delete().eq('id', snippetId)

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to delete code snippet.'))
  }
}
