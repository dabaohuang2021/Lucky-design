<script setup lang="ts">
import { computed, ref } from 'vue'
import { CircleHelp, X } from '@lucide/vue'
import { ElDropdown, ElDropdownItem, ElDropdownMenu, ElMessage } from 'element-plus'
import { LuckyButton, LuckyDialog, LuckyInput, LuckyPopover, LuckyTooltip } from '../../components'
import BillLongTextField from './BillLongTextField.vue'
import { chineseCharacter, displayInstruction, innerBillSpaces, leadingChineseLabel, normalizeBillText, toHalfWidth, wrapPositions, type BillTextEdit } from './bill-text-edit'

const props = defineProps<{ edit: BillTextEdit; appendTo?: HTMLElement }>()
const emit = defineEmits<{ close: []; apply: [value: string] }>()
const open = ref(true)
const draft = ref(normalizeBillText(props.edit.value))
const textField = ref<InstanceType<typeof BillLongTextField>>()
const spaceMenu = ref<InstanceType<typeof ElDropdown>>()
const spaceMenuOpen = ref(false)
const wrapOpen = ref(false)
const repairWarningOpen = ref(false)
const uppercase = ref(false)
const updated = ref<boolean[]>([])
const width = ref('35')
const widthNumber = computed(() => Number(width.value))
const validWidth = computed(() => Number.isInteger(widthNumber.value) && widthNumber.value >= 1 && widthNumber.value <= 4000)

function adjustSpaces(command: 'collapse' | 'remove') {
  transform(innerBillSpaces, () => command === 'collapse' ? ' ' : '')
}

function notify(message: string, type: 'info' | 'warning' = 'info') {
  ElMessage({ message, type, customClass: 'lucky-theme', appendTo: props.appendTo, grouping: true })
}

function dismiss(event: KeyboardEvent) {
  event.stopPropagation()
  if (textField.value?.composing || event.isComposing) return
  event.preventDefault()
  if (spaceMenuOpen.value || (event.target instanceof Element && event.target.closest('.bill-long-text-space-menu'))) spaceMenu.value?.handleClose()
  else if (wrapOpen.value) wrapOpen.value = false
  else if (repairWarningOpen.value) repairWarningOpen.value = false
  else open.value = false
}

function editManually(value: string) {
  draft.value = value
  updated.value = []
}

function transformText(value: string, changed: boolean[], matches: { index: number; source: string; replacement: string }[]) {
  let start = 0
  let result = ''
  const marks: boolean[] = []
  for (const { index, source, replacement } of matches) {
    if (source === replacement) continue
    result += value.slice(start, index) + replacement
    for (let position = start; position < index; position++) marks.push(!!changed[position])
    for (let position = 0; position < replacement.length; position++) marks.push(true)
    start = index + source.length
  }
  result += value.slice(start)
  for (let position = start; position < value.length; position++) marks.push(!!changed[position])
  return { value: result, updated: marks }
}

function commit(result: { value: string; updated: boolean[] }) {
  const removed = [...draft.value].length - [...result.value].length
  if (result.value === draft.value) {
    notify('没有需要处理的内容')
    return
  }
  if (removed > 0) notify(`已减少 ${removed} 个字符`)
  draft.value = result.value
  updated.value = result.updated
}

function replacements(value: string, pattern: RegExp, convert: (value: string) => string) {
  return Array.from(value.matchAll(pattern), match => ({
    index: match.index,
    source: match[0],
    replacement: convert(match[0]),
  }))
}

function transform(pattern: RegExp, convert: (value: string) => string) {
  commit(transformText(draft.value, updated.value, replacements(draft.value, pattern, convert)))
}

function repair() {
  if (displayInstruction.test(draft.value)) {
    repairWarningOpen.value = true
    return
  }
  const label = draft.value.match(leadingChineseLabel)?.[0] ?? ''
  const changes = replacements(draft.value, /[^\x00-\x7f]/gu, character => chineseCharacter.test(character) ? '' : toHalfWidth(character))
    .filter(change => change.index >= label.length)
  if (label) changes.unshift({ index: 0, source: label, replacement: '' })
  const cleaned = transformText(draft.value, updated.value, changes)
  commit(transformText(cleaned.value, cleaned.updated, replacements(cleaned.value, innerBillSpaces, () => ' ')))
}

function toggleCase() {
  uppercase.value = !uppercase.value
  transform(/[a-z]/gi, value => uppercase.value ? value.toUpperCase() : value.toLowerCase())
}

function wrap() {
  if (!validWidth.value) return
  commit(transformText(draft.value, updated.value, wrapPositions(draft.value, widthNumber.value).map(index => ({ index, source: ' ', replacement: '\n' }))))
  wrapOpen.value = false
}

function apply() {
  emit('apply', draft.value)
  open.value = false
}
</script>

<template>
  <LuckyDialog
    v-model="open" :title="`编辑${edit.label}`" :append-to="appendTo"
    width="min(680px, calc(100vw - 32px))" class="bill-long-text-dialog" align-center draggable :show-close="false"
    modal-class="bill-long-text-overlay" :close-on-click-modal="false" :close-on-press-escape="false"
    @closed="emit('close')" @keydown.esc="dismiss"
  >
    <template #header="{ close, titleId, titleClass }">
      <h2 :id="titleId" :class="titleClass">编辑{{ edit.label }}</h2>
      <button type="button" class="el-dialog__headerbtn" aria-label="关闭文本编辑器" @mousedown.stop @click="close">
        <span class="el-icon el-dialog__close"><X :size="16" :stroke-width="1.75" /></span>
      </button>
    </template>
    <div class="bill-long-text-tools">
      <LuckyPopover v-model:visible="repairWarningOpen" trigger="manual" placement="bottom-start" :teleported="false" :persistent="false" :show-arrow="false" width="max-content" popper-class="bill-long-text-wrap-popper bill-long-text-repair-warning">
        <template #reference>
          <LuckyButton size="default" @click="repair">一键修复<LuckyTooltip placement="top" popper-class="bill-long-text-help" :append-to="appendTo">
            <template #content>
              <div>删除汉字，并将连续的半角、全角空格合并为一个半角空格。</div>
              <div>检测到“显示／不显示”时暂停修复，请先人工确认。</div>
              <div>首行以中文标签开头时，同时删除标签后紧邻的分隔符。</div>
            </template>
            <span class="bill-long-text-help-icon" aria-hidden="true"><CircleHelp :size="14" :stroke-width="1.75" /></span>
          </LuckyTooltip></LuckyButton>
        </template>
        <div>检测到“显示”或“不显示”，请先手动处理后再修复。</div>
      </LuckyPopover>
      <LuckyButton size="default" @click="toggleCase">{{ uppercase ? '全部小写' : '全部大写' }}</LuckyButton>
      <ElDropdown ref="spaceMenu" trigger="click" placement="bottom-start" :teleported="false" popper-class="lucky-theme bill-long-text-space-menu" @command="adjustSpaces" @visible-change="spaceMenuOpen = $event">
        <LuckyButton size="default" :aria-expanded="spaceMenuOpen">处理连续空格<LuckyTooltip placement="top" popper-class="bill-long-text-help" :append-to="appendTo" :disabled="spaceMenuOpen">
          <template #content>仅处理同一行两段内容之间连续的两个及以上半角或全角空格，可保留一个半角空格或全部删除。行首、行尾和空白行保持原样。</template>
          <span class="bill-long-text-help-icon" aria-hidden="true"><CircleHelp :size="14" :stroke-width="1.75" /></span>
        </LuckyTooltip></LuckyButton>
        <template #dropdown>
          <ElDropdownMenu>
            <ElDropdownItem command="collapse">保留一个空格</ElDropdownItem>
            <ElDropdownItem command="remove">删除连续空格</ElDropdownItem>
          </ElDropdownMenu>
        </template>
      </ElDropdown>
      <LuckyPopover v-model:visible="wrapOpen" trigger="click" placement="bottom-start" :teleported="false" :persistent="false" :show-arrow="false" width="max-content" popper-class="bill-long-text-wrap-popper">
        <template #reference><LuckyButton size="default" :aria-expanded="wrapOpen">自动换行</LuckyButton></template>
        <div class="bill-long-text-wrap">
          <label>每行最多 <LuckyInput v-model="width" size="default" inputmode="numeric" aria-label="每行最多字符数" @keydown.enter.prevent="wrap" /> 字符</label>
          <LuckyButton size="default" type="primary" :disabled="!validWidth" @click="wrap">确定换行</LuckyButton>
        </div>
      </LuckyPopover>
    </div>
    <BillLongTextField ref="textField" :model-value="draft" :rules="edit" :rows="edit.rows" label="编辑内容" :updated="updated" @update:model-value="editManually" />
    <template #footer>
      <LuckyButton @click="open = false">取消</LuckyButton>
      <LuckyButton type="primary" @click="apply">确定采用</LuckyButton>
    </template>
  </LuckyDialog>
</template>

<style scoped>
:global(.lucky-theme.el-overlay.bill-long-text-overlay) { background-color: transparent; }
:global(.bill-long-text-dialog.el-dialog) { display: flex; flex-direction: column; max-height: 88vh; }
:global(.bill-long-text-dialog .el-dialog__body) { min-height: 0; overflow: auto; }
:global(.lucky-theme.bill-long-text-dialog .el-dialog__footer) { flex-shrink: 0; padding-top: var(--lucky-space-16); }
:global(.lucky-theme.bill-long-text-dialog.is-draggable .el-dialog__header) {
  display: flex;
  align-items: flex-start;
  flex: none;
  box-sizing: border-box;
  height: var(--lucky-space-56);
  margin: calc(-1 * var(--lucky-space-16)) calc(-1 * var(--lucky-space-24)) 0;
  padding: var(--lucky-space-16) var(--lucky-space-48) var(--lucky-space-16) var(--lucky-space-24);
  cursor: move;
  user-select: none;
}
:global(.bill-long-text-dialog .el-dialog__title) { min-width: 0; margin: 0; }
.bill-long-text-tools, .bill-long-text-wrap, .bill-long-text-wrap label { display: flex; flex-wrap: wrap; align-items: center; gap: var(--lucky-space-8); }
.bill-long-text-tools { column-gap: var(--lucky-space-16); margin-bottom: var(--lucky-space-8); }
.bill-long-text-tools :deep(.el-button) { margin: 0; }
.bill-long-text-tools :deep(.el-button > span) { gap: var(--lucky-space-4); }
.bill-long-text-help-icon { display: inline-flex; color: var(--lucky-color-neutral-secondary); }
:global(.bill-long-text-help) { max-width: min(360px, calc(100vw - 32px)); }
.bill-long-text-wrap :deep(.el-input) { width: 56px; }
</style>
