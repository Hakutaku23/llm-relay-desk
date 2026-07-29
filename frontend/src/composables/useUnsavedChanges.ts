import { onBeforeUnmount, onMounted, type Ref } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'
export function useUnsavedChanges(dirty: Ref<boolean>, message: () => string) {
  const guard = () => !dirty.value || globalThis.confirm(message())
  const unload = (event: unknown) => {
    if (dirty.value) {
      const value = event as { preventDefault(): void; returnValue: boolean }
      value.preventDefault()
      value.returnValue = false
    }
  }
  onBeforeRouteLeave(guard)
  onMounted(() => globalThis.window.addEventListener('beforeunload', unload))
  onBeforeUnmount(() => globalThis.window.removeEventListener('beforeunload', unload))
  return { guard }
}
