<script setup lang="ts">
import { ChevronDown } from '@lucide/vue'

withDefaults(defineProps<{ title: string; expanded?: boolean }>(), { expanded: undefined })
const emit = defineEmits<{ toggle: [] }>()
</script>

<template>
  <header class="bill-section-heading">
    <h4>
      <component :is="expanded === undefined ? 'span' : 'button'" class="bill-section-heading__title" :type="expanded === undefined ? undefined : 'button'" :aria-expanded="expanded" @click="expanded === undefined ? undefined : emit('toggle')">
        <span class="bill-section-heading__icon" aria-hidden="true"><slot name="icon" /></span>
        <slot name="title"><span>{{ title }}</span></slot>
        <ChevronDown v-if="expanded !== undefined" :size="16" class="bill-section-heading__caret" :class="{ 'is-expanded': expanded }" aria-hidden="true" />
      </component>
    </h4>
    <slot />
  </header>
</template>

<style scoped>
.bill-section-heading { display: flex; align-items: center; gap: var(--lucky-space-8); min-height: var(--lucky-space-32); padding: var(--lucky-space-4) var(--lucky-space-8); margin-bottom: var(--lucky-space-8); background: var(--lucky-color-neutral-border-extralight); border-radius: var(--lucky-radius-small); }
.bill-section-heading h4 { flex: 1; min-width: 0; margin: 0; font-size: var(--lucky-font-size-t4); line-height: var(--lucky-line-height-t4); font-weight: 600; color: var(--lucky-color-neutral-primary); }
.bill-section-heading__title { display: flex; align-items: center; gap: var(--lucky-space-8); }
button.bill-section-heading__title { width: 100%; min-height: var(--lucky-space-24); padding: 0; border: 0; background: transparent; font: inherit; color: inherit; text-align: left; cursor: pointer; }
.bill-section-heading__icon { display: flex; flex-shrink: 0; color: var(--lucky-color-brand-primary); }
.bill-section-heading__caret { flex-shrink: 0; color: var(--lucky-color-neutral-secondary); }
.bill-section-heading__caret.is-expanded { transform: rotate(180deg); }
button.bill-section-heading__title:hover .bill-section-heading__caret { color: var(--lucky-color-brand-primary); }
</style>
