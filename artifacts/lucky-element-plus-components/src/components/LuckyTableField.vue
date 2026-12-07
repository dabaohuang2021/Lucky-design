<script setup lang="ts">
import LuckyTooltip from './LuckyTooltip.vue'
defineProps<{ error?: string; appendTo?: HTMLElement }>()
</script>

<template>
  <LuckyTooltip :content="error" :disabled="!error" :append-to="appendTo" :show-after="200" placement="top">
    <div class="lucky-table-field" :class="{ 'is-error': error }" :aria-invalid="!!error" :aria-label="error || undefined"><slot /></div>
  </LuckyTooltip>
</template>
