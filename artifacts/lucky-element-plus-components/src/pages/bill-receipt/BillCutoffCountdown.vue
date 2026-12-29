<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ text?: string; within5h?: boolean }>()
const tone = computed(() => props.text === '截单已超时' ? 'overdue' : props.within5h ? 'urgent' : 'remaining')
</script>

<template>
  <small v-if="text" class="pattern-countdown" :class="'pattern-countdown--' + tone">{{ text }}</small>
</template>

<style scoped>
small.pattern-countdown { color: var(--lucky-color-status-danger-text); font-size: var(--lucky-font-size-caption); line-height: var(--lucky-line-height-caption); border-radius: var(--lucky-radius-small); }
small.pattern-countdown--remaining { color: var(--lucky-color-palette-danger-primary); }
small.pattern-countdown--urgent { background: var(--lucky-color-palette-danger-primary); color: var(--lucky-color-neutral-white); padding: 0 var(--lucky-space-4); }
small.pattern-countdown--overdue { background: var(--lucky-color-status-warning-bg); color: var(--lucky-color-status-warning-text); padding: 0 var(--lucky-space-4); }
</style>
