<script setup lang="ts">
import { computed } from 'vue'
import { UsersRound } from '@lucide/vue'
import { LuckyFormItem, LuckyInput } from '../../components'
import BillFieldSource from './BillFieldSource.vue'
import type { BillFieldSource as SourceRecord } from './bill-field-sources'
import { createBillPartyExtensionFields } from './bill-field-sources'

const props = defineProps<{ label: string; value: string; sources: SourceRecord[]; synced?: boolean }>()
const emit = defineEmits<{ 'update:value': [value: string] }>()
const lines = computed(() => props.value.split('\n'))
const extensions = defineModel<ReturnType<typeof createBillPartyExtensionFields>>('extensions', { default: createBillPartyExtensionFields })
</script>

<template>
  <div class="bill-party-field">
    <header class="bill-party-field__heading"><UsersRound :size="16" /><h4>{{ label }}</h4><slot name="actions" /></header>
    <div class="bill-party-field__label">
      <BillFieldSource :value="value" :label="label" display-label="详细信息" :sources="sources" :reference-disabled="synced" @update:value="emit('update:value', $event)" /><span class="bill-party-field__required">*</span>
      <slot name="sync" />
    </div>
    <LuckyFormItem :label-width="0" :error="lines.length > 5 ? '详细信息最多5行' : ''">
    <div class="bill-party-preview" :class="{ 'is-synced': synced }">
      <LuckyInput :model-value="value" @update:model-value="emit('update:value', $event)" type="textarea" :rows="7" :aria-label="label" resize="none" />
      <div class="bill-party-preview__gutter" aria-hidden="true"><span v-for="(_, index) in lines" :key="index" class="bill-party-preview__line-number">{{ index + 1 }}</span></div>
      <div class="bill-party-preview__counts" aria-hidden="true"><span v-for="(line, index) in lines" :key="index" class="bill-party-preview__line-count">{{ [...line].length }}</span></div>
      <span class="bill-party-preview__total">{{ [...value].length }}/300</span>
    </div>
    </LuckyFormItem>
    <div v-if="label !== '发货人'" class="bill-party-field__extensions">
      <label v-for="(field, name) in extensions" :key="name"><span><BillFieldSource v-model:value="field.value" :label="name" :sources="field.sources" /></span><LuckyInput v-model="field.value" placeholder="请输入" :aria-label="`${label}${name}`" /></label>
    </div>
  </div>
</template>

<style scoped>
.bill-party-field { min-width: 0; }
.bill-party-field__heading { display: flex; align-items: center; gap: var(--lucky-space-8); min-height: var(--lucky-space-32); padding: var(--lucky-space-4) var(--lucky-space-8); margin-bottom: var(--lucky-space-8); background: var(--lucky-color-neutral-border-extralight); border-radius: var(--lucky-radius-small); }
.bill-party-field__heading > svg { flex-shrink: 0; color: var(--lucky-color-brand-primary); }
.bill-party-field__heading h4 { flex: 1; margin: 0; font-size: var(--lucky-font-size-t4); line-height: var(--lucky-line-height-t4); font-weight: 600; color: var(--lucky-color-neutral-primary); }
.bill-party-field__label { display: flex; align-items: center; flex-wrap: wrap; gap: var(--lucky-space-4); min-height: var(--lucky-space-28); color: var(--lucky-color-neutral-regular); }
.bill-party-field__label > svg { color: var(--lucky-color-neutral-placeholder); }
.bill-party-field__required { color: var(--lucky-color-status-danger-text); }
.bill-party-preview { position: relative; width: 100%; min-width: 0; }
.bill-party-preview__gutter, .bill-party-preview__counts { position: absolute; top: var(--lucky-space-4); display: grid; pointer-events: none; color: var(--lucky-color-neutral-placeholder); font-size: var(--lucky-font-size-t5); line-height: var(--lucky-line-height-t4); }
.bill-party-preview__gutter { left: var(--lucky-space-8); }
.bill-party-preview__counts { right: var(--lucky-space-8); text-align: right; }
.bill-party-preview__total { position: absolute; right: var(--lucky-space-8); bottom: var(--lucky-space-4); pointer-events: none; color: var(--lucky-color-neutral-secondary); font-size: var(--lucky-font-size-t5); line-height: var(--lucky-line-height-t5); }
.bill-party-field__extensions { display: grid; gap: var(--lucky-space-8); margin-top: var(--lucky-space-8); }
.bill-party-field__extensions label { display: grid; grid-template-columns: 112px minmax(0, 1fr); gap: var(--lucky-space-8); align-items: center; }
.bill-party-field__extensions label > span { color: var(--lucky-color-neutral-regular); }
</style>
