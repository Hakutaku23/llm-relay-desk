import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { useMonitorStore } from '@/stores/monitor'
describe('monitor store', () => {
  beforeEach(() => setActivePinia(createPinia()))
  it('separates streams, completes selection, and tolerates unknown fields', () => {
    const s = useMonitorStore()
    expect(s.autoScroll).toBe(true)
    s.handle({
      type: 'snapshot',
      requests: [{ request_id: 'a', model: 'm', status: 'streaming', unknown: true }],
    })
    s.handle({ type: 'reasoning_delta', request_id: 'a', text: 'R' })
    s.handle({ type: 'content_delta', request_id: 'a', text: 'A' })
    s.handle({
      type: 'request_done',
      request_id: 'a',
      elapsed_ms: 12,
      status_code: 200,
      extra: true,
    })
    s.handle({ type: 'future', request_id: 'a' })
    expect(s.selected?.reasoning).toBe('R')
    expect(s.selected?.content).toBe('A')
    expect(s.selected?.status).toBe('complete')
    expect(s.selected?.elapsedMs).toBe(12)
  })
  it('caps history and clears it', () => {
    const s = useMonitorStore()
    for (let i = 0; i < 70; i++) s.handle({ type: 'request_start', request_id: String(i) })
    expect(s.records).toHaveLength(60)
    s.handle({ type: 'monitor_cleared' })
    expect(s.records).toHaveLength(0)
  })
})
