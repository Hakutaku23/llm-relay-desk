import { createPinia, setActivePinia } from 'pinia'
import { defineComponent } from 'vue'
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useMonitorSocket } from '@/composables/useMonitorSocket'
class FakeSocket {
  onopen: (() => void) | null = null
  onmessage: ((e: { data: string }) => void) | null = null
  onerror: (() => void) | null = null
  onclose: (() => void) | null = null
  closed = false
  close() {
    this.closed = true
    this.onclose?.()
  }
}
describe('monitor socket', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.useFakeTimers()
  })
  afterEach(() => vi.useRealTimers())
  it('connects, reconnects with bounded timers, and cleans up', () => {
    const sockets: FakeSocket[] = []
    const component = defineComponent({
      setup() {
        const value = useMonitorSocket(() => {
          const s = new FakeSocket()
          sockets.push(s)
          return s as unknown as WebSocket
        })
        value.connect()
        return () => null
      },
    })
    const wrapper = mount(component)
    expect(sockets).toHaveLength(1)
    sockets[0]!.onclose?.()
    vi.advanceTimersByTime(700)
    expect(sockets).toHaveLength(2)
    sockets[1]!.onclose?.()
    vi.advanceTimersByTime(1120)
    expect(sockets).toHaveLength(3)
    wrapper.unmount()
    expect(sockets[2]!.closed).toBe(true)
    vi.advanceTimersByTime(5000)
    expect(sockets).toHaveLength(3)
  })
})
