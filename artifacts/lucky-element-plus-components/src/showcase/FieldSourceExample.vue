<script setup lang="ts">
import { computed, ref } from 'vue'
import { LuckyButton, LuckyCheckbox } from '../components'
import BillFieldSource from '../pages/bill-detail/BillFieldSource.vue'
import BillLongTextField from '../pages/bill-detail/BillLongTextField.vue'
import type { BillFieldSource as SourceRecord } from '../pages/bill-detail/bill-field-sources'
import { billPartyTextRules } from '../pages/bill-detail/bill-text-edit'

const initial = 'LUCKY LOGISTICS CO., LTD.'
const sources: SourceRecord[] = [
  { id: 'file', kind: 'file', cleaned: initial, original: initial, processedAt: '2026-12-03 09:30:00' },
  { id: 'mail', kind: 'mail', cleaned: 'LUCKY LOGISTICS CO., LTD.\nEXPORT DEPARTMENT', original: 'Lucky Logistics Co., Ltd.\nExport Department', processedAt: '2026-12-03 09:35:00' },
]
const value = ref(initial)
const saved = ref(initial)
const sync = ref(false)
const savedSync = ref(false)
const shownValue = computed({ get: () => sync.value ? sources[1]!.cleaned : value.value, set: (text: string) => { if (!sync.value) value.value = text } })
const changed = computed(() => sync.value !== savedSync.value || shownValue.value !== saved.value)
function save() { saved.value = shownValue.value; savedSync.value = sync.value }
const rules = { ...billPartyTextRules, label: '示例发货人' }
</script>

<template>
  <div class="demo-card lucky-modified-fields">
    <span class="demo-label">字段来源与修改状态</span>
    <p class="demo-label__meta">点击字段名称引用来源。在输入框手动编辑可查看来源切换，清空内容可查看错误与修改底色同时出现。勾选同步后，来源变为同步，文本框只读，但仍可显示未保存高亮。</p>
    <div class="field-source-example__label">
      <BillFieldSource v-model:value="shownValue" :reference-disabled="sync" :sync-label="sync ? '同步自示例联系人' : undefined" :reference-hint="'已同步，取消勾选后可引用。'" label="示例发货人" display-label="发货人详细信息" :sources="sources" />
      <span aria-hidden="true">*</span>
      <LuckyCheckbox v-model="sync">同步自示例联系人</LuckyCheckbox>
    </div>
    <BillLongTextField v-model="shownValue" :readonly="sync" :class="{ 'is-modified': changed }" :rules="rules" :rows="3" label="示例发货人" />
    <div class="field-source-example__actions">
      <LuckyButton @click="save">保存示例草稿</LuckyButton>
      <span role="status">{{ changed ? '有未保存修改' : '无未保存修改' }}</span>
    </div>
  </div>
</template>

<style scoped>
.field-source-example__label,
.field-source-example__actions { display: flex; align-items: center; gap: var(--lucky-space-8); }
.field-source-example__label { min-height: var(--lucky-space-28); }
.field-source-example__label > span[aria-hidden] { color: var(--lucky-color-palette-danger-primary); }
.field-source-example__actions { margin-top: var(--lucky-space-12); }
.field-source-example__actions > span { color: var(--lucky-color-neutral-secondary); font-size: var(--lucky-font-size-t5); }
</style>
