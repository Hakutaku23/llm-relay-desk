<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
const props = defineProps<{ title: string; text: string; empty: string; autoScroll: boolean }>()
defineEmits<{ copy: [text: string] }>()
const { t } = useI18n(),
  output = ref<{ scrollTop: number; scrollHeight: number } | null>(null)
watch(
  () => props.text,
  async () => {
    if (!props.autoScroll) return
    await nextTick()
    if (output.value) output.value.scrollTop = output.value.scrollHeight
  },
)
</script>
<template>
  <section class="monitor-output">
    <header class="section-heading">
      <h2>{{ title }}</h2>
      <button type="button" :disabled="!text" @click="$emit('copy', text)">
        {{ t('monitor.copy') }}
      </button>
    </header>
    <pre ref="output" tabindex="0">{{ text || empty }}</pre>
  </section>
</template>
