import { onBeforeUnmount, ref } from 'vue'
import { useMonitorStore } from '@/stores/monitor'
export function useMonitorSocket(
  factory: (url: string) => WebSocket = (url) => new WebSocket(url),
) {
  const store = useMonitorStore(),
    state = ref<'connecting' | 'connected' | 'disconnected'>('disconnected')
  let socket: WebSocket | null = null,
    timer: ReturnType<typeof setTimeout> | null = null,
    delay = 700,
    stopped = false
  const url = () =>
    `${location.protocol === 'https:' ? 'wss:' : 'ws:'}//${location.host}/ws/monitor`
  function connect() {
    if (timer) clearTimeout(timer)
    timer = null
    socket?.close()
    state.value = 'connecting'
    const current = factory(url())
    socket = current
    current.onopen = () => {
      if (socket !== current) return
      delay = 700
      state.value = 'connected'
    }
    current.onmessage = (e) => {
      if (socket !== current) return
      try {
        store.handle(JSON.parse(String(e.data)))
      } catch {
        return
      }
    }
    current.onerror = () => {
      if (socket === current) state.value = 'disconnected'
    }
    current.onclose = () => {
      if (socket !== current || stopped) return
      state.value = 'disconnected'
      timer = setTimeout(connect, delay)
      delay = Math.min(5000, Math.round(delay * 1.6))
    }
  }
  function stop() {
    stopped = true
    if (timer) clearTimeout(timer)
    timer = null
    if (socket) {
      socket.onclose = null
      socket.close()
      socket = null
    }
  }
  function reconnect() {
    stopped = false
    connect()
  }
  onBeforeUnmount(stop)
  return { state, connect, reconnect, stop }
}
