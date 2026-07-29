<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { clearDebugLogs, deleteDebugLog, getDebugLog, listDebugLogs } from '@/api/diagnostics'
import DebugLogDetail from '@/components/DebugLogDetail.vue'
import type { DebugLogStatus } from '@/types/monitor'

const { t } = useI18n()
const status = ref<DebugLogStatus | null>(null)
const detail = ref<Record<string, unknown> | null>(null)
const selected = ref('')
const loading = ref(false)
const detailLoading = ref(false)
const error = ref('')
const busy = ref(false)

async function load() {
  loading.value = true
  error.value = ''
  try {
    status.value = await listDebugLogs()
  } catch (cause) {
    status.value = null
    error.value = cause instanceof Error ? cause.message : t('common.requestError')
  } finally {
    loading.value = false
  }
}

async function open(id: string) {
  selected.value = id
  detail.value = null
  detailLoading.value = true
  error.value = ''
  try {
    detail.value = await getDebugLog(id)
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : t('common.requestError')
  } finally {
    detailLoading.value = false
  }
}

async function remove() {
  if (!selected.value || busy.value || !globalThis.confirm(t('debugLogs.deleteConfirm'))) return
  busy.value = true
  error.value = ''
  try {
    await deleteDebugLog(selected.value)
    selected.value = ''
    detail.value = null
    await load()
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : t('common.requestError')
  } finally {
    busy.value = false
  }
}

async function clear() {
  if (busy.value || !globalThis.confirm(t('debugLogs.clearConfirm'))) return
  busy.value = true
  error.value = ''
  try {
    await clearDebugLogs()
    selected.value = ''
    detail.value = null
    await load()
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : t('common.requestError')
  } finally {
    busy.value = false
  }
}

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text)
  } catch {
    error.value = t('common.copyError')
  }
}

onMounted(load)
</script>

<template>
  <section class="page diagnostics-page">
    <header class="page-heading">
      <div>
        <p class="eyebrow">{{ t('debugLogs.eyebrow') }}</p>
        <h1>{{ t('debugLogs.title') }}</h1>
      </div>
      <div class="button-row">
        <button type="button" :disabled="loading" @click="load">
          {{ t('debugLogs.refresh') }}
        </button>
        <button type="button" :disabled="busy || !status?.logs.length" @click="clear">
          {{ t('debugLogs.clear') }}
        </button>
      </div>
    </header>
    <p v-if="loading" role="status">{{ t('debugLogs.loading') }}</p>
    <p v-if="error" class="error-text" role="alert">{{ error }}</p>
    <p v-if="status && !status.logs.length">{{ t('debugLogs.empty') }}</p>
    <div v-if="status?.logs.length" class="diagnostics-layout">
      <aside class="log-list" :aria-label="t('debugLogs.list')">
        <button
          v-for="log in status.logs"
          :key="log.id"
          type="button"
          :class="{ active: selected === log.id }"
          @click="open(log.id)"
        >
          <strong>{{ log.requestId || log.id }}</strong>
          <span>{{ log.timestamp }}</span>
          <small>HTTP {{ log.statusCode ?? '—' }} · {{ log.sizeBytes }} B</small>
        </button>
      </aside>
      <main>
        <button v-if="detail" class="danger-button" type="button" :disabled="busy" @click="remove">
          {{ t('debugLogs.delete') }}
        </button>
        <p v-if="detailLoading" role="status">{{ t('debugLogs.detailLoading') }}</p>
        <DebugLogDetail v-else-if="detail" :detail="detail" @copy="copy" />
        <p v-else>{{ t('debugLogs.select') }}</p>
      </main>
    </div>
  </section>
</template>
