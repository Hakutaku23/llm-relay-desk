<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { useI18n } from 'vue-i18n'
import { clearMonitorHistory } from '@/api/diagnostics'
import MonitorMetadata from '@/components/MonitorMetadata.vue'
import MonitorOutput from '@/components/MonitorOutput.vue'
import MonitorRequestList from '@/components/MonitorRequestList.vue'
import { useMonitorSocket } from '@/composables/useMonitorSocket'
import { useMonitorStore } from '@/stores/monitor'

const { t } = useI18n()
const store = useMonitorStore()
const socket = useMonitorSocket()
const { records, selectedId, selected, autoSelect, autoScroll } = storeToRefs(store)
const clearing = ref(false)
const error = ref('')

async function clear() {
  if (clearing.value || !globalThis.confirm(t('monitor.clearConfirm'))) return
  clearing.value = true
  error.value = ''
  try {
    await clearMonitorHistory()
    store.clear()
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : t('common.requestError')
  } finally {
    clearing.value = false
  }
}

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text)
  } catch {
    error.value = t('common.copyError')
  }
}

onMounted(socket.connect)
</script>

<template>
  <section class="page monitor-page">
    <header class="page-heading">
      <div>
        <p class="eyebrow">{{ t('monitor.eyebrow') }}</p>
        <h1>{{ t('monitor.title') }}</h1>
      </div>
      <div class="button-row">
        <span :class="`connection ${socket.state.value}`" role="status">
          {{ t(`monitor.connection.${socket.state.value}`) }}
        </span>
        <button type="button" @click="socket.reconnect">{{ t('monitor.reconnect') }}</button>
        <button type="button" :disabled="clearing" @click="clear">{{ t('monitor.clear') }}</button>
      </div>
    </header>
    <div class="monitor-preferences">
      <label class="check"
        ><input v-model="autoSelect" type="checkbox" />{{ t('monitor.autoSelect') }}</label
      >
      <label class="check"
        ><input v-model="autoScroll" type="checkbox" />{{ t('monitor.autoScroll') }}</label
      >
    </div>
    <p v-if="error" class="error-text" role="alert">{{ error }}</p>
    <div class="monitor-layout">
      <MonitorRequestList :records="records" :selected-id="selectedId" @select="store.select" />
      <main v-if="selected">
        <MonitorMetadata :record="selected" />
        <p v-if="selected.error" class="error-text">{{ selected.error }}</p>
        <MonitorOutput
          :title="t('monitor.reasoning')"
          :text="selected.reasoning"
          :empty="t('monitor.noReasoning')"
          :auto-scroll="autoScroll"
          @copy="copy"
        />
        <MonitorOutput
          :title="t('monitor.content')"
          :text="selected.content"
          :empty="t('monitor.noContent')"
          :auto-scroll="autoScroll"
          @copy="copy"
        />
      </main>
      <main v-else>
        <p>{{ t('monitor.emptyDetail') }}</p>
      </main>
    </div>
  </section>
</template>
