<script setup lang="ts">
import { computed } from 'vue'
import { LuckyInput } from '../../components'
import BillFieldSource from './BillFieldSource.vue'
import type { BillFieldSource as SourceRecord } from './bill-field-sources'

const props = defineProps<{ label: string; value: string; sources: SourceRecord[]; limit: number; rows?: number; required?: boolean }>()
const emit = defineEmits<{ 'update:value': [value: string] }>()
const lines = computed(() => props.value.split('\n'))
const length = computed(() => [...props.value].length)
</script>

<template>
  <div class="bill-text-preview">
    <div class="bill-text-preview__label"><BillFieldSource :value="value" :label="label" :sources="sources" @update:value="emit('update:value', $event)" /><span v-if="required" class="bill-text-preview__required">*</span></div>
    <div class="bill-text-preview__input">
      <LuckyInput :model-value="value" @update:model-value="emit('update:value', $event)" type="textarea" :rows="rows ?? 7" resize="none" :aria-label="label" />
      <div class="bill-text-preview__numbers" aria-hidden="true"><span v-for="(_, index) in lines" :key="index">{{ index + 1 }}</span></div>
      <div class="bill-text-preview__line-counts" aria-hidden="true"><span v-for="(line, index) in lines" :key="index">{{ [...line].length }}</span></div>
      <span class="bill-text-preview__total">{{ length }}/{{ limit }}</span>
    </div>
  </div>
</template>

<style scoped>
.bill-text-preview { min-width: 0; }
.bill-text-preview__label { display: flex; align-items: center; gap: var(--lucky-space-4); min-height: var(--lucky-space-28); color: var(--lucky-color-neutral-regular); }
.bill-text-preview__label > svg { color: var(--lucky-color-neutral-placeholder); }
.bill-text-preview__required { color: var(--lucky-color-status-danger-text); }
.bill-text-preview__input { position: relative; }
.bill-text-preview__numbers, .bill-text-preview__line-counts { position: absolute; top: var(--lucky-space-4); display: grid; pointer-events: none; color: var(--lucky-color-neutral-placeholder); font-size: var(--lucky-font-size-t5); line-height: var(--lucky-line-height-t4); }
.bill-text-preview__numbers { left: var(--lucky-space-8); }
.bill-text-preview__line-counts { right: var(--lucky-space-8); text-align: right; }
.bill-text-preview__total { position: absolute; right: var(--lucky-space-8); bottom: var(--lucky-space-4); pointer-events: none; color: var(--lucky-color-neutral-secondary); font-size: var(--lucky-font-size-t5); line-height: var(--lucky-line-height-t5); }
</style>
