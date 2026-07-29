<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import type { SubtitleConfig } from '@/types/subtitles'
const model = defineModel<SubtitleConfig>({ required: true })
const { t } = useI18n()
</script>
<template>
  <section class="form-section">
    <h2>{{ t('subtitles.position.title') }}</h2>
    <div class="form-grid">
      <label
        >{{ t('subtitles.position.preset')
        }}<select v-model="model.position">
          <option
            v-for="p in [
              'top_left',
              'top_center',
              'top_right',
              'center_left',
              'center',
              'center_right',
              'bottom_left',
              'bottom_center',
              'bottom_right',
              'custom',
            ]"
            :key="p"
            :value="p"
          >
            {{ t(`subtitles.position.${p}`) }}
          </option>
        </select></label
      ><label
        >{{ t('subtitles.position.width')
        }}<input v-model.number="model.width" type="number" min="320" max="2400" /></label
      ><label
        >{{ t('subtitles.position.offsetX')
        }}<input v-model.number="model.offsetX" type="number" min="-10000" max="10000" /></label
      ><label
        >{{ t('subtitles.position.offsetY')
        }}<input v-model.number="model.offsetY" type="number" min="-10000" max="10000" /></label
      ><label
        >{{ t('subtitles.position.customX')
        }}<input v-model.number="model.customX" type="number" min="-10000" max="10000" /></label
      ><label
        >{{ t('subtitles.position.customY')
        }}<input v-model.number="model.customY" type="number" min="-10000" max="10000" /></label
      ><label
        >{{ t('subtitles.position.height')
        }}<input v-model.number="model.height" type="number" min="100" max="900"
      /></label>
    </div>
  </section>
</template>
