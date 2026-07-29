import type { DebugLogStatus, DebugLogSummary } from '@/types/monitor'
const rec = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)
async function req(path: string, init?: RequestInit) {
  const r = await fetch(path, { ...init, headers: { Accept: 'application/json' } })
  const v: unknown = await r.json().catch(() => null)
  if (!r.ok)
    throw new Error(
      rec(v) && typeof v.detail === 'string' ? v.detail : `Request failed with status ${r.status}.`,
    )
  return v
}
function summary(v: unknown): DebugLogSummary {
  if (!rec(v) || typeof v.id !== 'string' || typeof v.size_bytes !== 'number')
    throw new Error('Malformed debug-log response')
  return {
    id: v.id,
    timestamp: typeof v.timestamp === 'string' ? v.timestamp : null,
    requestId: typeof v.request_id === 'string' ? v.request_id : null,
    statusCode: typeof v.status_code === 'number' ? v.status_code : null,
    outcome: typeof v.outcome === 'string' ? v.outcome : null,
    sizeBytes: v.size_bytes,
  }
}
export async function listDebugLogs(): Promise<DebugLogStatus> {
  const v = await req('/admin/debug-logs')
  if (
    !rec(v) ||
    typeof v.enabled !== 'boolean' ||
    typeof v.directory !== 'string' ||
    typeof v.retention_files !== 'number' ||
    typeof v.file_count !== 'number' ||
    !Array.isArray(v.logs)
  )
    throw new Error('Malformed debug-log response')
  return {
    enabled: v.enabled,
    directory: v.directory,
    retentionFiles: v.retention_files,
    fileCount: v.file_count,
    logs: v.logs.map(summary),
  }
}
export async function getDebugLog(id: string) {
  const v = await req(`/admin/debug-logs/${encodeURIComponent(id)}`)
  if (!rec(v)) throw new Error('Malformed debug-log detail')
  return v
}
export async function deleteDebugLog(id: string) {
  await req(`/admin/debug-logs/${encodeURIComponent(id)}`, { method: 'DELETE' })
}
export async function clearDebugLogs() {
  await req('/admin/debug-logs', { method: 'DELETE' })
}
export async function clearMonitorHistory() {
  await req('/admin/monitor/history', { method: 'DELETE' })
}
