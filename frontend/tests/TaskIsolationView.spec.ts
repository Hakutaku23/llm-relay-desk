import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import TaskIsolationView from '@/views/TaskIsolationView.vue'
import { createAppI18n } from '@/i18n'
const config = {
  prompt_enabled: true,
  prompt_injection_mode: 'bannerlord',
  player_friendly_injection_enabled: true,
  enable_player_initiated_dialogue: true,
  enable_action_dialogue: false,
  enable_npc_initiated_dialogue: true,
}
const json = (value: unknown, status = 200) =>
  new Response(JSON.stringify(value), { status, headers: { 'Content-Type': 'application/json' } })
async function render(locale: 'en-US' | 'zh-CN' = 'en-US') {
  const wrapper = mount(TaskIsolationView, { global: { plugins: [createAppI18n(locale)] } })
  await flushPromises()
  return wrapper
}
describe('task isolation', () => {
  it('loads NPC and system-event rules', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json(config)))
    const wrapper = await render()
    expect(wrapper.text()).toContain('Player initiated NPC dialogue')
    expect(wrapper.text()).toContain('system events')
    expect(
      (wrapper.findAll('input[type=checkbox]')[2]!.element as unknown as { checked: boolean })
        .checked,
    ).toBe(true)
    expect(
      (wrapper.findAll('input[type=checkbox]')[3]!.element as unknown as { checked: boolean })
        .checked,
    ).toBe(false)
  })
  it('saves task switches and injection mode without duplicate submissions', async () => {
    let resolve!: (value: Response) => void
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(json(config))
      .mockImplementationOnce(() => new Promise<Response>((done) => (resolve = done)))
    vi.stubGlobal('fetch', fetch)
    const wrapper = await render()
    await wrapper.findAll('input[type=checkbox]')[3]!.setValue(true)
    await wrapper.get('select').setValue('normal')
    const button = wrapper.findAll('button').find((item) => item.text() === 'Save settings')!
    await button.trigger('click')
    await button.trigger('click')
    expect(fetch.mock.calls.filter((call) => call[1]?.method === 'PUT')).toHaveLength(1)
    resolve(
      json({
        ok: true,
        config: { ...config, prompt_injection_mode: 'normal', enable_action_dialogue: true },
      }),
    )
    await flushPromises()
    expect(wrapper.text()).toContain('settings saved')
  })
  it('shows validation errors and Chinese text', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(json(config))
        .mockResolvedValueOnce(json({ detail: 'Validation failed' }, 400)),
    )
    const wrapper = await render('zh-CN')
    await wrapper.findAll('input[type=checkbox]')[0]!.setValue(false)
    await wrapper
      .findAll('button')
      .find((item) => item.text() === '保存设置')!
      .trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Validation failed')
    expect(wrapper.text()).toContain('霸主任务隔离')
  })
})
