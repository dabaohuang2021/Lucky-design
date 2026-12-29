<script lang="ts">
import { billLongTextError, billPartyTextRules } from './bill-text-edit'

export type CustomerPreviewField = {
  label: string
  group: string
  column?: number
  value: string
  kind: 'text' | 'textarea' | 'select' | 'radio'
  options?: string[]
  maxLines?: number
  maxLength?: number
  maxEntries?: number
}
export function customerFieldError(field: CustomerPreviewField) {
  if (field.group === '相关方' && field.kind === 'textarea') {
    return billLongTextError(field.value, { ...billPartyTextRules, label: field.label, maxLines: field.maxLines, maxLength: field.maxLength })
  }
  if (!field.value.trim()) return `${field.label}不能为空`
  if (field.maxEntries && field.value.split(/\r?\n/).filter(line => line.trim()).length > field.maxEntries) return `最多填写 ${field.maxEntries} 条${field.label}`
  if (field.maxLines && field.value.split('\n').length > field.maxLines) return `详细信息最多${field.maxLines}行`
  if (field.maxLength && [...field.value].length > field.maxLength) return `${field.label}最多${field.maxLength}个字符`
  return ''
}
</script>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { ElOption } from 'element-plus'
import { Info } from '@lucide/vue'
import { LuckyForm, LuckyFormItem, LuckyInput, LuckySelect, LuckyRadioGroup, LuckyRadio } from '../../components'
import BillContainerPreview from './BillContainerPreview.vue'

const props = defineProps<{ fields: CustomerPreviewField[]; expiresAt?: string; containerSnapshot?: string; mskCargo?: { value: string; label: string }[]; readonly?: boolean; submittedAt?: string }>()
// Each preview opens a fresh, isolated copy; typing never writes back to the detail.
const draft = ref(props.fields.map(field => ({ ...field })))
const root = ref<HTMLElement>()
const groups = computed(() => ['提单基础信息', '相关方', '文件信息', '付款信息', '土耳其报关信息', '货物信息']
  .map(name => ({ name, fields: draft.value.filter(field => field.group === name) }))
  .filter(group => group.fields.length))
const linesFor = (field: CustomerPreviewField) => field.value.split('\n')
</script>

<template>
  <div ref="root" class="bill-customer-preview">
    <div v-if="!readonly" class="bill-customer-preview__notice"><Info :size="16" /><span>请核对需要客户补充的资料。<template v-if="expiresAt">请于 {{ expiresAt }} 前填写，逾期链接失效。</template><template v-else>客户填写链接尚未生成，生成后可分享并查看具体失效时间。</template></span></div>
    <LuckyForm label-position="left" label-width="128px" require-asterisk-position="right" class="bill-detail-fields" :class="{ 'is-display-only': readonly }">
      <section v-for="group in groups" :key="group.name" class="bill-customer-preview__group" :data-group="group.name">
        <h3>{{ group.name }}</h3>
        <div class="bill-customer-preview__fields" :style="{ '--customer-rows': Math.max(1, Math.ceil(group.fields.length / 2)) }">
      <LuckyFormItem v-for="field in group.fields" :key="field.label" :label="field.label" :label-position="field.kind === 'textarea' ? 'top' : 'left'" required :error="customerFieldError(field)">
        <div v-if="readonly" class="bill-customer-preview__display-text">{{ field.value || '—' }}</div>
        <LuckySelect value-on-clear="" clearable v-else-if="field.kind === 'select'" v-model="field.value" :append-to="root" :aria-label="field.label" placeholder="请选择" filterable allow-create><ElOption v-for="option in field.options" :key="option" :label="option" :value="option" /></LuckySelect>
        <LuckyRadioGroup v-else-if="field.kind === 'radio'" v-model="field.value" :aria-label="field.label"><LuckyRadio v-for="option in field.options" :key="option" :value="option">{{ option }}</LuckyRadio></LuckyRadioGroup>
        <div v-else-if="group.name === '相关方'" class="bill-customer-preview__party">
          <LuckyInput v-model="field.value" :readonly="readonly" type="textarea" :rows="7" :maxlength="field.maxLength" :aria-label="field.label" placeholder="请输入" resize="none" />
          <div class="bill-customer-preview__gutter" aria-hidden="true"><span v-for="(_, index) in linesFor(field)" :key="index">{{ index + 1 }}</span></div>
          <div class="bill-customer-preview__counts" aria-hidden="true"><span v-for="(line, index) in linesFor(field)" :key="index">{{ [...line].length }}</span></div>
          <span class="bill-customer-preview__total" aria-hidden="true">{{ [...field.value].length }}/300</span>
        </div>
        <LuckyInput v-else v-model="field.value" :type="field.kind === 'textarea' ? 'textarea' : 'text'" :rows="field.label === '合单单号' ? 3 : 7" :aria-label="field.label" placeholder="请输入" />
      </LuckyFormItem>
        </div>
      </section>
    </LuckyForm>
    <BillContainerPreview v-if="containerSnapshot" :initial-snapshot="containerSnapshot" :msk-cargo="mskCargo" customer-preview :readonly="readonly" />
    <p v-if="!draft.length && !containerSnapshot" class="bill-customer-preview__empty">当前没有需要客户补充或修正的信息。</p>
  </div>
</template>

<style scoped>
.bill-customer-preview { display: grid; gap: 0; }
.bill-customer-preview__notice { display: flex; align-items: center; gap: var(--lucky-space-8); margin-bottom: var(--lucky-space-16); padding: var(--lucky-space-12) var(--lucky-space-16); border-radius: var(--lucky-radius-small); background: var(--lucky-color-brand-extralight); color: var(--lucky-color-neutral-primary); font-size: var(--lucky-font-size-t4); line-height: var(--lucky-line-height-t4); }
.bill-customer-preview__notice :deep(svg) { flex: 0 0 auto; color: var(--lucky-color-brand-primary); }
.bill-customer-preview__group { padding: var(--lucky-space-16) 0; border-bottom: var(--lucky-border-width) solid var(--lucky-color-neutral-border-lighter); }
.bill-customer-preview__group h3 { display: flex; align-items: center; min-height: var(--lucky-space-24); margin: 0 0 var(--lucky-space-8); font-size: var(--lucky-font-size-t4); line-height: var(--lucky-line-height-t4); font-weight: var(--lucky-font-weight-h6); }
.bill-customer-preview__empty { color: var(--lucky-color-neutral-regular); }
.bill-customer-preview__display-text, .bill-customer-preview__value { display: block; min-height: var(--lucky-space-28); padding: var(--lucky-space-4) 0; color: var(--lucky-color-neutral-primary); white-space: pre-wrap; overflow-wrap: anywhere; line-height: var(--lucky-line-height-t4); }
.bill-customer-preview__display-text { white-space: pre-line; }
.bill-customer-preview__fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); grid-template-rows: repeat(var(--customer-rows), auto); grid-auto-flow: column; align-items: start; gap: var(--lucky-space-8) var(--lucky-space-24); }
.bill-customer-preview__fields :deep(.el-form-item) { min-width: 0; margin-bottom: 0; }
.bill-customer-preview__fields :deep(.el-form-item--label-top > .el-form-item__content),
.bill-customer-preview__fields :deep(.el-form-item--label-top .el-input),
.bill-customer-preview__fields :deep(.el-form-item--label-top .el-textarea),
.bill-customer-preview__fields :deep(.el-form-item--label-top .el-input__wrapper),
.bill-customer-preview__fields :deep(.el-form-item--label-top .el-textarea__inner) { box-sizing: border-box; width: 100%; }
.bill-customer-preview > .bill-container-preview { padding: var(--lucky-space-16) 0; }
.bill-customer-preview__fields :deep(.el-form-item--label-top > .el-form-item__label) { display: flex; align-items: center; min-height: var(--lucky-space-28); margin-bottom: 0; padding: 0; }
.bill-customer-preview__fields :deep(.el-form-item__error) { padding-top: 0; }
.bill-customer-preview__party { position: relative; flex: 0 0 100%; width: 100%; min-width: 0; }
.bill-customer-preview__gutter, .bill-customer-preview__counts { position: absolute; top: var(--lucky-space-4); display: grid; pointer-events: none; color: var(--lucky-color-neutral-placeholder); font-size: var(--lucky-font-size-t5); line-height: var(--lucky-line-height-t4); }
.bill-customer-preview__gutter { left: var(--lucky-space-8); }
.bill-customer-preview__counts { right: var(--lucky-space-8); text-align: right; }
.bill-customer-preview__total { position: absolute; right: var(--lucky-space-8); bottom: var(--lucky-space-4); pointer-events: none; color: var(--lucky-color-neutral-secondary); font-size: var(--lucky-font-size-t5); line-height: var(--lucky-line-height-t5); }
:deep(.bill-customer-preview__party .el-textarea__inner) { padding: var(--lucky-space-4) var(--lucky-space-32) var(--lucky-space-24) var(--lucky-space-28); font-size: var(--lucky-font-size-t4); line-height: var(--lucky-line-height-t4); white-space: pre; overflow-wrap: normal; overflow-x: auto; }
</style>
