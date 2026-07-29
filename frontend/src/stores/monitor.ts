import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { MonitorRecord, MonitorStatus } from '@/types/monitor'
const LIMIT = 60
const record = (v: Record<string, unknown>): MonitorRecord => ({
  requestId: String(v.request_id ?? ''),
  api: String(v.api ?? ''),
  route: String(v.route ?? ''),
  model: String(v.model ?? ''),
  source: String(v.source ?? ''),
  userAgent: String(v.user_agent ?? ''),
  stream: Boolean(v.stream),
  startedAt: String(v.started_at ?? ''),
  finishedAt: typeof v.finished_at === 'string' ? v.finished_at : null,
  elapsedMs: typeof v.elapsed_ms === 'number' ? v.elapsed_ms : null,
  statusCode: typeof v.status_code === 'number' ? v.status_code : null,
  status: (['complete', 'error', 'cancelled'].includes(String(v.status))
    ? String(v.status)
    : 'streaming') as MonitorStatus,
  content: String(v.content ?? ''),
  reasoning: String(v.reasoning ?? ''),
  error: String(v.error ?? ''),
})
export const useMonitorStore = defineStore('monitor', () => {
  const records = ref<MonitorRecord[]>([]),
    selectedId = ref<string | null>(null),
    autoSelect = ref(true),
    autoScroll = ref(true)
  const selected = computed(
    () => records.value.find((r) => r.requestId === selectedId.value) ?? null,
  )
  function select(id: string) {
    selectedId.value = id
  }
  function clear() {
    records.value = []
    selectedId.value = null
  }
  function handle(v: unknown) {
    if (typeof v !== 'object' || v === null) return
    const e = v as Record<string, unknown>,
      type = String(e.type ?? '')
    if (type === 'snapshot' && Array.isArray(e.requests)) {
      records.value = e.requests
        .filter((x) => typeof x === 'object' && x !== null && 'request_id' in x)
        .map((x) => record(x as Record<string, unknown>))
        .slice(-LIMIT)
      selectedId.value = records.value[records.value.length - 1]?.requestId ?? null
      return
    }
    if (type === 'monitor_cleared') {
      clear()
      return
    }
    const id = String(e.request_id ?? '')
    if (!id) return
    if (type === 'request_start') {
      records.value = [
        ...records.value.filter((r) => r.requestId !== id),
        record({ ...e, status: 'streaming' }),
      ].slice(-LIMIT)
      if (autoSelect.value || !selectedId.value) selectedId.value = id
      return
    }
    const current = records.value.find((r) => r.requestId === id)
    if (!current) return
    if (type === 'content_delta') current.content += String(e.text ?? '')
    else if (type === 'reasoning_delta') current.reasoning += String(e.text ?? '')
    else if (['request_done', 'request_error', 'request_cancelled'].includes(type)) {
      current.status =
        type === 'request_done' ? 'complete' : type === 'request_error' ? 'error' : 'cancelled'
      current.finishedAt = typeof e.finished_at === 'string' ? e.finished_at : current.finishedAt
      current.elapsedMs = typeof e.elapsed_ms === 'number' ? e.elapsed_ms : current.elapsedMs
      current.statusCode = typeof e.status_code === 'number' ? e.status_code : current.statusCode
      current.error = typeof e.error === 'string' ? e.error : current.error
    }
  }
  return { records, selectedId, selected, autoSelect, autoScroll, select, clear, handle }
})
