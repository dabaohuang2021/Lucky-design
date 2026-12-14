<script setup lang="ts">
import { X } from '@lucide/vue'
import LuckyButton from './LuckyButton.vue'

defineProps<{ title: string; closeLabel: string }>()
defineEmits<{ close: []; 'header-pointerdown': [event: PointerEvent] }>()
</script>

<template>
  <section class="lucky-theme lucky-floating-frame" role="dialog">
    <header class="lucky-floating-frame__header" @pointerdown="$emit('header-pointerdown', $event)">
      <h2><slot name="title">{{ title }}</slot></h2>
      <LuckyButton text class="lucky-floating-frame__close" :aria-label="closeLabel" @click="$emit('close')"><X :size="16" /></LuckyButton>
    </header>
    <slot />
  </section>
</template>

<style scoped>
.lucky-floating-frame { position: relative; box-sizing: border-box; padding: var(--lucky-space-16) var(--lucky-space-24); background: var(--lucky-color-neutral-white); border: var(--lucky-border-width) solid var(--lucky-border-color-control); border-radius: var(--lucky-radius-medium); box-shadow: var(--lucky-effect-shadow-overlay); color: var(--lucky-color-neutral-primary); font-size: var(--lucky-font-size-t4); line-height: var(--lucky-line-height-t4); white-space: normal; }
.lucky-floating-frame__header { display: flex; align-items: flex-start; flex: none; box-sizing: border-box; height: calc(var(--lucky-space-24) + var(--lucky-space-16) * 2); margin: calc(-1 * var(--lucky-space-16)) calc(-1 * var(--lucky-space-24)) 0; padding: var(--lucky-space-16) calc(var(--lucky-space-24) * 2) var(--lucky-space-16) var(--lucky-space-24); }
.lucky-floating-frame__header h2 { min-width: 0; margin: 0; font-size: var(--lucky-font-size-title); line-height: var(--lucky-line-height-title); font-weight: var(--lucky-font-weight-semibold); }
.lucky-floating-frame__close.el-button { position: absolute; top: 0; right: 0; width: 48px; height: 48px; padding: 0; margin: 0; color: var(--lucky-color-neutral-secondary); }
.lucky-floating-frame__close.el-button:hover { color: var(--lucky-color-brand-primary); }
</style>
