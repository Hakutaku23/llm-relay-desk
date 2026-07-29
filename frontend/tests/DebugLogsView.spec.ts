import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import DebugLogsView from '@/views/DebugLogsView.vue'
import { createAppI18n } from '@/i18n'
const summary = {
  enabled: true,
  directory: 'C:/logs',
  retention_files: 10,
  file_count: 1,
  logs: [
    {
      id: 'one.json',
      timestamp: '2026-01-01T00:00:00Z',
      request_id: 'req-1',
      status_code: 200,
      outcome: 'completed',
      size_bytes: 50,
    },
  ],
}
const detail = {
  timestamp: '2026-01-01T00:00:00Z',
  request_id: 'req-1',
  client_request: { body: '<script>alert(1)</script>' },
  upstream_request: { body: { model: 'm' } },
  upstream_response: { body: { answer: 'ok' } },
}
async function setup(locale: 'en-US' | 'zh-CN' = 'en-US', empty = false) {
  const fetch = vi.fn(async (url: string, init?: RequestInit) => {
    if (init?.method === 'DELETE')
      return new Response(
        JSON.stringify({ ok: true, status: { ...summary, file_count: 0, logs: [] } }),
      )
    if (url.endsWith('one.json')) return new Response(JSON.stringify(detail))
    return new Response(JSON.stringify(empty ? { ...summary, file_count: 0, logs: [] } : summary))
  })
  vi.stubGlobal('fetch', fetch)
  vi.stubGlobal(
    'confirm',
    vi.fn(() => true),
  )
  vi.stubGlobal('navigator', { clipboard: { writeText: vi.fn() } })
  const wrapper = mount(DebugLogsView, { global: { plugins: [createAppI18n(locale)] } })
  await flushPromises()
  return { wrapper, fetch }
}
afterEach(() => vi.unstubAllGlobals())
describe('debug logs', () => {
  it('loads empty and error states', async () => {
    const { wrapper } = await setup('en-US', true)
    expect(wrapper.text()).toContain('No debug logs')
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
    await wrapper.find('button').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('offline')
  })
  it('renders detail as text and deletes with confirmation', async () => {
    const { wrapper, fetch } = await setup()
    await wrapper.find('.log-list button').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('<script>alert(1)</script>')
    expect(wrapper.find('script').exists()).toBe(false)
    await wrapper.find('.danger-button').trigger('click')
    await flushPromises()
    expect(
      fetch.mock.calls.some(([, i]) => (i as RequestInit | undefined)?.method === 'DELETE'),
    ).toBe(true)
  })
  it('renders Chinese', async () => {
    const { wrapper } = await setup('zh-CN')
    expect(wrapper.text()).toContain('调试日志')
    expect(wrapper.text()).toContain('全部清除')
  })
})
