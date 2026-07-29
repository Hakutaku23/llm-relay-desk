<script setup lang="ts">
import { useI18n } from 'vue-i18n'
defineProps<{ url: string; loading: boolean; error: string }>()
defineEmits<{ generate: [] }>()
const { t } = useI18n()
</script>
<template>
  <section class="form-section subtitle-preview">
    <header class="section-heading">
      <h2>{{ t('subtitles.preview.title') }}</h2>
      <button class="refresh-button" :disabled="loading" @click="$emit('generate')">
        {{ t('subtitles.preview.generate') }}
      </button>
    </header>
    <p v-if="loading">{{ t('subtitles.preview.loading') }}</p>
    <p v-if="error" class="error-text">{{ error }}</p>
    <img v-if="url" :src="url" :alt="t('subtitles.preview.alt')" />
  </section>
</template>
