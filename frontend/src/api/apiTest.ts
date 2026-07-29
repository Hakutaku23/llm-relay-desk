import type { ConnectivityResult, TestRequest, TestResult } from '@/types/apiTest'

function errorDetail(value: unknown, fallback: string) {
  if (typeof value === 'object' && value) {
    const v = value as Record<string, unknown>
    if (typeof v.detail === 'string') return v.detail
    if (typeof v.error === 'string') return v.error
    if (
      typeof v.error === 'object' &&
      v.error &&
      typeof (v.error as Record<string, unknown>).message === 'string'
    )
      return (v.error as Record<string, string>).message
  }
  return fallback
}
async function checked(response: Response) {
  if (response.ok) return response
  const raw = await response.text()
  let value: unknown = raw
  try {
    value = JSON.parse(raw)
  } catch {
    value = raw
  }
  throw new Error(`${response.status}: ${errorDetail(value, response.statusText)}`)
}
export async function testConnectivity(signal?: AbortSignal): Promise<ConnectivityResult> {
  const started = performance.now()
  const response = await checked(
    await fetch('/admin/test-upstream', {
      method: 'POST',
      headers: { Accept: 'application/json' },
      signal,
    }),
  )
  const value: unknown = await response.json()
  if (typeof value !== 'object' || !value) throw new Error('Malformed connectivity response.')
  const record = value as Record<string, unknown>,
    body = record.response as Record<string, unknown> | undefined
  const items = Array.isArray(body?.data)
    ? body.data
    : Array.isArray(body?.models)
      ? body.models
      : []
  const models = items
    .map((item) =>
      typeof item === 'object' && item
        ? String(
            (item as Record<string, unknown>).id ??
              (item as Record<string, unknown>).name ??
              (item as Record<string, unknown>).model ??
              '',
          )
        : '',
    )
    .filter(Boolean)
  return {
    ok: record.ok === true,
    elapsedMs:
      typeof record.elapsed_ms === 'number'
        ? record.elapsed_ms
        : Math.round(performance.now() - started),
    protocol: String(record.resolved_protocol ?? ''),
    models,
    raw: value,
  }
}
export function buildRequest(input: TestRequest) {
  const common = {
    model: input.model,
    stream: input.stream,
    temperature: input.temperature,
    relay_task_type: input.taskType,
  }
  if (input.protocol === 'openai')
    return {
      path: '/admin/test-chat',
      body: {
        ...common,
        messages: [{ role: 'user', content: input.message }],
        max_tokens: input.maxTokens,
        ...(input.reasoning
          ? { reasoning_effort: input.reasoningEffort || 'medium' }
          : { reasoning_effort: 'none' }),
      },
    }
  if (input.protocol === 'ollama-chat')
    return {
      path: '/api/chat',
      body: {
        ...common,
        messages: [{ role: 'user', content: input.message }],
        think: input.reasoning,
        options: { temperature: input.temperature, num_predict: input.maxTokens },
      },
    }
  return {
    path: '/api/generate',
    body: {
      ...common,
      prompt: input.message,
      think: input.reasoning,
      options: { temperature: input.temperature, num_predict: input.maxTokens },
    },
  }
}
export async function startTest(
  input: TestRequest,
  signal: AbortSignal,
): Promise<{ response: Response; streamType: 'sse' | 'ndjson' | null; started: number }> {
  const request = buildRequest(input),
    started = performance.now()
  const response = await checked(
    await fetch(request.path, {
      method: 'POST',
      headers: {
        Accept: input.stream
          ? 'text/event-stream, application/x-ndjson, application/json'
          : 'application/json',
        'Content-Type': 'application/json',
        'X-Relay-Admin-Test': '1',
      },
      body: JSON.stringify(request.body),
      signal,
    }),
  )
  const contentType = response.headers.get('content-type') ?? ''
  return {
    response,
    started,
    streamType: contentType.includes('text/event-stream')
      ? 'sse'
      : contentType.includes('ndjson')
        ? 'ndjson'
        : null,
  }
}
export async function parseNonstream(
  response: Response,
  started: number,
  protocol: TestRequest['protocol'],
): Promise<TestResult> {
  let raw: unknown
  try {
    raw = await response.json()
  } catch {
    throw new Error('Malformed JSON response.')
  }
  const record = raw as Record<string, unknown>
  let message: Record<string, unknown> = {}
  if (protocol === 'openai') {
    const choices = Array.isArray(record.choices) ? record.choices : []
    message = ((choices[0] as Record<string, unknown> | undefined)?.message ?? {}) as Record<
      string,
      unknown
    >
  } else message = (record.message ?? record) as Record<string, unknown>
  const reasoningValue = String(
    message.reasoning_content ?? message.reasoning ?? message.thinking ?? record.thinking ?? '',
  )
  const content = String(message.content ?? record.response ?? '')
  return {
    reasoning: reasoningValue,
    content,
    raw,
    usage:
      typeof record.usage === 'object' && record.usage
        ? (record.usage as Record<string, unknown>)
        : null,
    elapsedMs: Math.round(performance.now() - started),
    interrupted: false,
  }
}
