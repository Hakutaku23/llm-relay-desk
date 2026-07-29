<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import type { MonitorRecord } from '@/types/monitor'

defineProps<{ records: MonitorRecord[]; selectedId: string | null }>()
defineEmits<{ select: [id: string] }>()
const { t } = useI18n()
</script>

<template>
  <aside class="monitor-list" :aria-label="t('monitor.requestList')">
    <p v-if="!records.length">{{ t('monitor.empty') }}</p>
    <button
      v-for="record in [...records].reverse()"
      :key="record.requestId"
      type="button"
      :class="{ active: record.requestId === selectedId }"
      @click="$emit('select', record.requestId)"
    >
      <strong>{{ record.model || t('monitor.unknownModel') }}</strong>
      <span>{{ record.api.toUpperCase() }} · {{ record.route }}</span>
      <small>{{ t(`monitor.status.${record.status}`) }}</small>
    </button>
  </aside>
</template>
