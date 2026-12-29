<script setup lang="ts">
import BillSectionHeading from './BillSectionHeading.vue'
import { computed } from 'vue'
import { UsersRound } from '@lucide/vue'
import { LuckyInput } from '../../components'
import BillFieldSource from './BillFieldSource.vue'
import BillLongTextField from './BillLongTextField.vue'
import type { BillFieldSource as SourceRecord } from './bill-field-sources'
import { createBillPartyExtensionFields } from './bill-field-sources'
import { billPartyTextRows, billPartyTextRules, splitBillPartyText, type BillTextEdit } from './bill-text-edit'

const props = withDefaults(defineProps<{ label: string; value: string; sources: SourceRecord[]; synced?: boolean; splitOverflow?: boolean; maxLines?: number; lockSyncedDetails?: boolean; hideExtensions?: boolean; savedValue?: string; savedSynced?: boolean; savedExtensions?: ReturnType<typeof createBillPartyExtensionFields> }>(), { savedSynced: undefined })
const emit = defineEmits<{ 'update:value': [value: string]; 'edit-text': [edit: BillTextEdit] }>()
const text = computed(() => props.splitOverflow ? splitBillPartyText(props.value) : { visible: props.value, excess: '' })
const rules = computed(() => ({ ...billPartyTextRules, maxLines: props.splitOverflow ? props.maxLines : billPartyTextRules.maxLines, label: `${props.label}详细信息` }))
const inlineRules = computed(() => ({ ...rules.value, required: !text.value.excess || !props.value.trim() }))
const extensions = defineModel<ReturnType<typeof createBillPartyExtensionFields>>('extensions', { default: createBillPartyExtensionFields })
const detailsLocked = computed(() => props.lockSyncedDetails && props.synced)
function editDetails() {
  if (detailsLocked.value) return
  emit('edit-text', {
    ...rules.value, value: props.value, rows: billPartyTextRows,
    apply: value => emit('update:value', value),
  })
}
</script>

<template>
  <div class="bill-party-field">
    <BillSectionHeading class="bill-party-field__heading" :title="label"><template #icon><UsersRound :size="16" /></template><template v-if="$slots.title" #title><slot name="title" /></template><slot name="actions" /></BillSectionHeading>
    <slot name="company" />
    <div class="bill-party-field__label">
      <BillFieldSource :value="value" :label="label" display-label="详细信息" :sources="sources" :reference-disabled="synced" :sync-label="detailsLocked ? '同步自收货人详细信息' : undefined" @update:value="emit('update:value', $event)" /><span class="bill-party-field__required">*</span>
    </div>
    <BillLongTextField class="bill-party-details" :class="{ 'is-synced': detailsLocked, 'is-modified': (savedValue !== undefined && value !== savedValue) || (savedSynced !== undefined && synced !== savedSynced) }" :model-value="text.visible" :readonly="detailsLocked || !!text.excess" :rules="inlineRules" :rows="billPartyTextRows" :label="label"
      :title="detailsLocked ? '取消同收货人详情后可编辑' : '双击打开文本编辑器'" @update:model-value="emit('update:value', $event)" @expand="editDetails" />
    <p v-if="text.excess" class="bill-party-field__overflow">超出部分已汇入超长链接{{ detailsLocked ? '。' : '，双击编辑完整内容。' }}</p>
    <div v-if="!hideExtensions && label !== '发货人'" class="bill-party-field__extensions">
      <label v-for="(field, name) in extensions" :key="name"><span><BillFieldSource v-model:value="field.value" :label="name" :sources="field.sources" /></span><LuckyInput v-model="field.value" :class="{ 'is-synced': detailsLocked, 'is-modified': savedValue !== undefined && field.value !== (savedExtensions?.[name]?.value ?? '') }" placeholder="请输入" :aria-label="`${label}${name}`" /></label>
    </div>
  </div>
</template>

<style scoped>
.bill-party-field { min-width: 0; }
.bill-party-field__overflow { margin: var(--lucky-space-4) 0 0; color: var(--lucky-color-neutral-secondary); font-size: var(--lucky-font-size-t5); }
.bill-party-field__label { display: flex; align-items: center; flex-wrap: wrap; gap: var(--lucky-space-4); min-height: var(--lucky-space-28); color: var(--lucky-color-neutral-regular); }
.bill-party-field__label > svg { color: var(--lucky-color-neutral-placeholder); }
.bill-party-field__required { color: var(--lucky-color-status-danger-text); }
.bill-party-details.is-synced:not(.is-modified) :deep(.bill-long-text-editor) { background: var(--lucky-color-neutral-border-extralight); }
.bill-party-details.is-synced :deep(.bill-long-text-line-text) { color: var(--lucky-color-neutral-regular); }
.bill-party-details { margin-bottom: var(--lucky-space-8); }
.bill-party-field__extensions { display: grid; gap: var(--lucky-space-8); margin-top: var(--lucky-space-8); }
.bill-party-field__extensions label { display: grid; grid-template-columns: 112px minmax(0, 1fr); gap: var(--lucky-space-8); align-items: center; }
.bill-party-field__extensions label > span { color: var(--lucky-color-neutral-regular); }
</style>
