const OLLAMA_BASE_URL = '/ollama'
const MODEL_PRIORITY = ['phi3:latest', 'mistral:latest', 'llama3.2:1b']
const REQUEST_TIMEOUT_MS = 45000

function normalizeModelName(model: string) {
  return model.includes(':') ? model : `${model}:latest`
}

function extractModelName(model: { name?: string; model?: string }) {
  return normalizeModelName(model.name || model.model || '')
}

async function getInstalledModels() {
  try {
    const response = await fetch(`${OLLAMA_BASE_URL}/api/tags`)
    if (!response.ok) {
      return []
    }

    const data = (await response.json()) as { models?: Array<{ name?: string; model?: string }> }
    return (data.models || []).map(extractModelName).filter(Boolean)
  } catch {
    return []
  }
}

export type OllamaOptions = {
  prompt: string
  systemPrompt?: string
  models?: string[]
}

async function generateOnce(model: string, prompt: string, systemPrompt?: string) {
  const resolvedModel = normalizeModelName(model)
  const controller = new AbortController()
  const timeout = globalThis.setTimeout(() => controller.abort('timeout'), REQUEST_TIMEOUT_MS)

  try {
    const response = await fetch(`${OLLAMA_BASE_URL}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: resolvedModel,
        prompt,
        system: systemPrompt,
        stream: false,
        keep_alive: '10m',
        options: {
          temperature: 0.25,
          top_p: 0.9,
          num_predict: 48,
          num_ctx: 768,
        },
      }),
      signal: controller.signal,
    })

    const rawBody = await response.text()
    let data: { response?: string; error?: string } = {}

    if (rawBody) {
      try {
        data = JSON.parse(rawBody) as { response?: string; error?: string }
      } catch {
        data = { error: rawBody }
      }
    }

    if (!response.ok) {
      throw new Error(data.error || `Ollama request failed for model ${resolvedModel}.`)
    }

    return data.response?.trim() || ''
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error(`Request timed out after ${Math.floor(REQUEST_TIMEOUT_MS / 1000)}s.`)
    }
    throw error
  } finally {
    globalThis.clearTimeout(timeout)
  }
}

export async function generateWithFallback({ prompt, systemPrompt, models }: OllamaOptions) {
  const requestedModels = models?.length ? models.map(normalizeModelName) : MODEL_PRIORITY
  const installedModels = await getInstalledModels()
  const candidates = installedModels.length
    ? requestedModels.filter((model) => installedModels.includes(model))
    : requestedModels
  const modelsToTry = candidates.length ? candidates : requestedModels
  const errors: string[] = []

  for (const model of modelsToTry) {
    try {
      const result = await generateOnce(model, prompt, systemPrompt)
      if (result) {
        return { model, response: result }
      }
      errors.push(`${model}: empty response`)
    } catch (error) {
      errors.push(`${model}: ${error instanceof Error ? error.message : 'unknown error'}`)
    }
  }

  throw new Error(`Ollama unavailable. Tried ${modelsToTry.join(', ')}. ${errors.join(' | ')}`)
}

export async function chatWithOllama(message: string) {
  return generateWithFallback({
    prompt: message,
    systemPrompt:
      'You are Studiverse Assistant, a warm and practical chatbot. Keep replies natural, conversational, and helpful. Use short paragraphs or bullets only when they improve clarity. Do not invent refusals for ordinary words, questions, or code terms. If the user asks something ambiguous, ask one clarifying question.',
  })
}

export async function explainCodeWithOllama(code: string, language: string) {
  return generateWithFallback({
    prompt: `Explain this ${language} code clearly and practically:\n\n${code}`,
    systemPrompt:
      'You are a senior software engineer. Keep the explanation under 8 lines and focus on essentials only.',
  })
}

export async function improveCodeWithOllama(code: string, language: string) {
  return generateWithFallback({
    prompt: `Review and improve this ${language} code:\n\n${code}`,
    systemPrompt:
      'You are a senior reviewer. Return only the top 5 improvements with short rationale.',
  })
}

export async function recognizeCodeWithOllama(code: string, language: string) {
  return generateWithFallback({
    prompt: `Analyze this ${language} code and identify its pattern, likely complexity, and issues:\n\n${code}`,
    systemPrompt:
      'You are an expert code analyst. Return pattern, complexity, and up to 4 issues only.',
  })
}

export async function analyzeNotesWithOllama(notes: string) {
  return generateWithFallback({
    prompt: `Analyze and organize these notes into clear study sections:\n\n${notes}`,
    systemPrompt:
      'You are an expert study organizer. Return concise sections with key points and a short study plan.',
  })
}

export async function recommendVideosWithOllama(topic: string, level: string) {
  return generateWithFallback({
    prompt: `Recommend 3 educational videos for ${topic} at ${level} level. Include title and one-line value each.`,
    systemPrompt:
      'You are an educational curator. Keep output compact and practical.',
  })
}
