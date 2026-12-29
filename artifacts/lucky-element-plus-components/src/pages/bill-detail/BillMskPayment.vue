<script setup lang="ts">
import { computed, ref } from 'vue'
import { Wallet } from '@lucide/vue'
import { ElOption } from 'element-plus'
import { LuckyCheckbox, LuckySelect } from '../../components'
import type { MskFee, MskFeeGroup } from './msk-payment'

const props = defineProps<{ groups: MskFeeGroup[]; savedGroups?: MskFeeGroup[]; payers: { name: string; code: string }[]; appendTo?: HTMLElement }>()
const columns = [{ key: 'payment', label: '付费条款', placeholder: '方式' }, { key: 'payer', label: '付款方', placeholder: '付款方' }] as const
type Column = typeof columns[number]['key']
const selected = ref(new Set<string>())
const allSelected = computed(() => props.groups.length > 0 && props.groups.every(group => selected.value.has(group.name)))
function setSelected(groups: MskFeeGroup[], checked: boolean | string | number) {
  for (const group of groups) {
    if (checked === true) selected.value.add(group.name)
    else selected.value.delete(group.name)
  }
}
function batchColumn(key: Column, value: string) {
  for (const group of props.groups) {
    if (selected.value.has(group.name)) setColumn(group, key, value)
  }
}
const options = computed(() => ({
  payment: ['预付', '到付'].map(value => ({ label: value, value })),
  payer: [{ label: 'Assign payer', value: '' }, ...props.payers.map(payer => ({ label: payer.name, value: payer.code }))],
}))
function setColumn(group: MskFeeGroup, key: Column, value: string) {
  for (const fee of group.items) fee[key] = value
}
function groupValue(group: MskFeeGroup, key: Column) {
  const value = group.items[0]?.[key]
  return group.items.every(item => item[key] === value) ? value : undefined
}
function changed(group: MskFeeGroup, item: MskFee, key: Column) {
  const saved = props.savedGroups?.find(entry => entry.name === group.name)?.items?.find(entry => entry.name === item.name)
  return !!saved && item[key] !== saved[key]
}
</script>

<template>
  <div class="bill-msk-payment" aria-label="费用明细">
    <div class="bill-msk-payment__toolbar">
      <LuckyCheckbox :model-value="allSelected" :indeterminate="!allSelected && !!selected.size" @update:model-value="setSelected(groups, $event)">全选</LuckyCheckbox>
      <template v-if="selected.size"><LuckySelect v-for="column in columns" :key="column.key" :append-to="appendTo" :model-value="null" :empty-values="[null, undefined]"
        :placeholder="'批量设置' + column.label" :aria-label="'批量设置' + column.label" filterable
        @change="batchColumn(column.key, $event)">
        <ElOption v-for="option in options[column.key]" :key="option.value" v-bind="option" />
      </LuckySelect>
      </template>
    </div>
    <section v-for="group in groups" :key="group.name" :aria-label="group.name">
      <div class="bill-msk-payment__row bill-msk-payment__group">
        <LuckyCheckbox :model-value="selected.has(group.name)"
          @update:model-value="setSelected([group], $event)"><Wallet :size="16" />{{ group.name }}</LuckyCheckbox>
        <LuckySelect clearable v-for="column in columns" :key="column.key" :model-value="groupValue(group, column.key)"
          :append-to="appendTo" :aria-label="group.name + column.label" :placeholder="column.key === 'payer' && groupValue(group, column.key) === '' ? 'Assign payer' : column.placeholder" filterable value-on-clear=""
          @change="setColumn(group, column.key, $event)">
          <ElOption v-for="option in options[column.key]" :key="option.value" v-bind="option" />
        </LuckySelect>
      </div>
      <div v-for="fee in group.items" :key="fee.name" class="bill-msk-payment__row">
        <span class="bill-msk-payment__fee">{{ fee.name }}</span>
        <LuckySelect clearable v-for="column in columns" :key="column.key" v-model="fee[column.key]" :append-to="appendTo"
          :class="{ 'is-modified': changed(group, fee, column.key) }" :aria-label="fee.name + ' ' + column.label"
          :placeholder="column.key === 'payer' ? 'Assign payer' : column.placeholder" filterable value-on-clear="">
          <ElOption v-for="option in options[column.key]" :key="option.value" v-bind="option" />
        </LuckySelect>
      </div>
    </section>
  </div>
</template>

<style scoped>
.bill-msk-payment { display: grid; gap: var(--lucky-space-8); }
.bill-msk-payment__toolbar { display: grid; grid-template-columns: minmax(72px, 11%) repeat(2, minmax(0, 220px)); gap: var(--lucky-space-16); align-items: center; }
.bill-msk-payment__row { display: grid; grid-template-columns: minmax(0, 4fr) minmax(0, 1.6fr) minmax(0, 4.4fr); gap: var(--lucky-space-12); align-items: center; min-height: var(--lucky-control-height-standard); padding-inline: var(--lucky-space-8); }
.bill-msk-payment__group { background: var(--lucky-color-neutral-border-extralight); border-radius: var(--lucky-radius-small); }
.bill-msk-payment__group :deep(.el-checkbox__label) { display: inline-flex; align-items: center; gap: var(--lucky-space-8); color: var(--lucky-color-neutral-primary); font-weight: 600; }
.bill-msk-payment__group svg { color: var(--lucky-color-brand-primary); }
.bill-msk-payment__fee { min-width: 0; padding-inline-start: var(--lucky-space-24); overflow-wrap: anywhere; color: var(--lucky-color-neutral-primary); }
.bill-msk-payment__row :deep(.el-select .el-select__wrapper:not(.is-focused)) { box-shadow: none; background: transparent; }
.bill-msk-payment__row :deep(.el-select.is-modified .el-select__wrapper) { background: var(--lucky-color-status-success-bg); }
</style>
