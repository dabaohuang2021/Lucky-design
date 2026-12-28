<script setup lang="ts">
import { nextTick, reactive, ref, watch } from 'vue'
import { ElCheckboxGroup, ElInputNumber } from 'element-plus'
import { LuckyButton, LuckyCheckbox, LuckyPopover } from '../../components'

const props = defineProps<{
  operation?: 'batch' | 'reference'
  anchor?: HTMLElement
  appendTo?: HTMLElement
  unit: string
  maxAmount?: number
  fields: { key: string; label: string }[]
  targetCount: number
  referenceLabel: string
  targetLabel?: string
}>()
const emit = defineEmits<{ close: []; batch: [copy: boolean, count: number]; reference: [overwrite: boolean, fields: string[]] }>()
const amount = reactive({ add: 1, copy: 1 })
const selectedFields = ref<string[]>([])
const content = ref<HTMLElement>()
const popperOptions = { modifiers: [{ name: 'preventOverflow', options: { altAxis: true, padding: 8 } }] }

function focusContent() {
  if (props.operation && !content.value?.contains(document.activeElement)) content.value?.focus({ preventScroll: true })
}
function restoreFocus(anchor: HTMLElement | undefined) {
  if (anchor?.isConnected && !anchor.matches(':disabled') && anchor.getClientRects().length) anchor.focus({ preventScroll: true })
}
function onEscape(event: KeyboardEvent) {
  if (event.key !== 'Escape' || !props.operation || event.defaultPrevented) return
  event.preventDefault()
  event.stopPropagation()
  const anchor = props.anchor
  emit('close')
  void nextTick(() => restoreFocus(anchor))
}
function dismissOutside(event: Event) {
  const path = event.composedPath()
  if ((props.anchor && path.includes(props.anchor)) || (content.value?.parentElement && path.includes(content.value.parentElement))) return
  emit('close')
}
watch([() => props.operation, () => props.anchor] as const, ([operation], [previous], onCleanup) => {
  amount.add = amount.copy = 1
  selectedFields.value = []
  if (!operation) return
  document.addEventListener('keydown', onEscape)
  document.addEventListener('pointerdown', dismissOutside, true)
  document.addEventListener('focusin', dismissOutside)
  onCleanup(() => {
    document.removeEventListener('keydown', onEscape)
    document.removeEventListener('pointerdown', dismissOutside, true)
    document.removeEventListener('focusin', dismissOutside)
  })
  if (previous) void nextTick(focusContent)
}, { flush: 'post' })
function batch(kind: 'add' | 'copy') {
  const count = amount[kind]
  if (Number.isInteger(count) && count >= 1 && (props.maxAmount === undefined || count <= props.maxAmount)) {
    const anchor = props.anchor
    emit('batch', kind === 'copy', count)
    void nextTick(() => restoreFocus(anchor))
  }
}
function reference(overwrite: boolean) {
  const anchor = props.anchor
  emit('reference', overwrite, selectedFields.value)
  void nextTick(() => restoreFocus(anchor))
}
</script>

<template>
  <LuckyPopover :visible="!!operation" :virtual-ref="anchor" virtual-triggering trigger="manual" placement="bottom-end" :width="operation === 'batch' ? 280 : 320" :append-to="appendTo" popper-class="bill-container-operation" :popper-options="popperOptions" @after-enter="focusContent">
    <section ref="content" class="bill-row-operation-content" tabindex="-1" role="dialog" :aria-label="operation === 'batch' ? '批量新增或复制' : '向下引用'">
      <template v-if="operation === 'batch'">
        <div v-for="kind in (['add', 'copy'] as const)" :key="kind" class="bill-batch-row" @click="batch(kind)">
          <LuckyButton text @click.stop="batch(kind)">{{ kind === 'add' ? '新增' : '复制' }}</LuckyButton>
          <ElInputNumber size="small" v-model="amount[kind]" :min="1" :max="maxAmount" :step="1" :precision="0" :aria-label="kind === 'add' ? '新增数量' : '复制数量'" @click.stop @keydown.enter.stop.prevent="batch(kind)" />
          <span class="bill-batch-unit">{{ unit }}</span>
        </div>
      </template>
      <template v-else-if="operation === 'reference'">
        <p class="bill-reference-description">选择要引用的{{ referenceLabel }}字段</p>
        <ElCheckboxGroup v-model="selectedFields" class="bill-reference-fields"><LuckyCheckbox v-for="field in fields" :key="field.key" :value="field.key">{{ field.label }}</LuckyCheckbox></ElCheckboxGroup>
        <slot name="scope"><p class="bill-reference-description">{{ targetLabel }}</p></slot>
        <div class="bill-reference-actions"><LuckyButton :disabled="!selectedFields.length || !targetCount" @click="reference(true)">覆盖已有值</LuckyButton><LuckyButton type="primary" :disabled="!selectedFields.length || !targetCount" @click="reference(false)">仅填充空值</LuckyButton></div>
      </template>
    </section>
  </LuckyPopover>
</template>

<style scoped>
/* Menu density is local; border, radius and shadow still inherit Lucky. */
:global(.bill-container-operation.el-popover) { padding: var(--lucky-space-8) !important; max-width: calc(100vw - 16px); }
.bill-row-operation-content { max-height: calc(100dvh - 32px); overflow: auto; }
.bill-batch-row { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: var(--lucky-space-8); padding: var(--lucky-space-4) var(--lucky-space-8); cursor: pointer; border-radius: var(--lucky-radius-small); }
.bill-batch-row + .bill-batch-row { margin-top: 0; }
.bill-batch-row:hover { background: var(--lucky-color-neutral-border-extralight); }
.bill-batch-row > .el-button { margin: 0; padding: 0; justify-content: flex-start; color: var(--lucky-color-neutral-primary); }
.bill-batch-row :deep(.el-input-number) { width: 100%; min-width: 0; height: var(--lucky-control-height-compact); line-height: var(--lucky-control-height-compact); }
.bill-batch-row :deep(.el-input-number .el-input), .bill-batch-row :deep(.el-input-number .el-input__wrapper) { height: var(--lucky-control-height-compact); min-height: var(--lucky-control-height-compact); }
.bill-batch-row :deep(.el-input-number__decrease), .bill-batch-row :deep(.el-input-number__increase) { height: calc(var(--lucky-control-height-compact) - 2px); line-height: calc(var(--lucky-control-height-compact) - 2px); }
.bill-batch-row :deep(.el-input-number__decrease), .bill-batch-row :deep(.el-input-number__increase) { color: var(--lucky-color-neutral-regular); background: var(--lucky-color-neutral-border-extralight); }
.bill-batch-unit { color: var(--lucky-color-neutral-regular); white-space: nowrap; }
.bill-reference-description { margin: 0 0 var(--lucky-space-4); color: var(--lucky-color-neutral-regular); font-size: var(--lucky-font-size-t5); line-height: var(--lucky-line-height-t5); }
.bill-reference-actions { display: flex; justify-content: flex-end; gap: var(--lucky-space-16); margin-top: var(--lucky-space-8); padding-top: var(--lucky-space-8); border-top: 1px solid var(--lucky-color-neutral-border-lighter); }
.bill-reference-actions :deep(.el-button + .el-button) { margin-left: 0; }
.bill-reference-fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 var(--lucky-space-8); }
.bill-reference-fields :deep(.el-checkbox) { margin: 0; min-width: 0; height: var(--lucky-space-32); padding: 0 var(--lucky-space-8); line-height: var(--lucky-line-height-t4); border-radius: var(--lucky-radius-small); }
.bill-reference-fields :deep(.el-checkbox:hover) { background: var(--lucky-color-neutral-border-extralight); }
</style>
