<script setup lang="ts">
import { ref, onBeforeUnmount } from 'vue'
import { Sparkles, X, GripHorizontal } from '@lucide/vue'
import { LuckyButton, LuckyCheckbox, LuckyInput, LuckyPopover } from '../../components'
const props = defineProps<{ text: string; appendTo?: HTMLElement }>()
const emit = defineEmits<{ adopt: [fields: { label: string; value: string }[]] }>()
const open = ref(false)
const rows = ref<{ label: string; value: string; checked: boolean }[]>([])
let drag: { x: number; y: number; left: number; top: number; element: HTMLElement; offsetX: number; offsetY: number; width: number; height: number } | undefined
const offset = { x: 0, y: 0 }
function startDrag(event: PointerEvent) {
  if (event.button !== 0 || (event.target as Element).closest('button')) return
  const element = (event.currentTarget as HTMLElement).closest<HTMLElement>('.el-popper')
  if (!element) return
  event.preventDefault()
  const rect = element.getBoundingClientRect()
  drag = { x: event.clientX, y: event.clientY, left: rect.left, top: rect.top, element, offsetX: offset.x, offsetY: offset.y, width: rect.width, height: rect.height }
  window.addEventListener('pointermove', moveDrag)
  window.addEventListener('pointerup', endDrag)
  window.addEventListener('pointercancel', endDrag)
}
function moveDrag(event: PointerEvent) {
  if (!drag) return
  offset.x = drag.offsetX + Math.max(8 - drag.left, Math.min(innerWidth - drag.width - 8 - drag.left, event.clientX - drag.x))
  offset.y = drag.offsetY + Math.max(8 - drag.top, Math.min(innerHeight - drag.height - 8 - drag.top, event.clientY - drag.y))
  drag.element.style.translate = offset.x + 'px ' + offset.y + 'px'
}
function endDrag() {
  drag = undefined
  window.removeEventListener('pointermove', moveDrag)
  window.removeEventListener('pointerup', endDrag)
  window.removeEventListener('pointercancel', endDrag)
}
onBeforeUnmount(endDrag)
function recognize() {
  if (!rows.value.length) rows.value = props.text.split('\n').flatMap(line => {
    const match = line.match(/^(发货人|收货人|通知方|起运地|装货港|卸货港|目的地|付款方式|出单方式|货描|唛头|回执接收邮箱)[：:]\s*(.+)$/)
    return match ? [{ label: match[1]!, value: match[2]!, checked: true }] : []
  })
  offset.x = 0
  offset.y = 0
  open.value = !open.value
}
</script>
<template>
  <div class="bill-mail-extraction-anchor">
    <LuckyPopover :visible="open" trigger="manual" placement="bottom-end" :width="'min(520px, calc(100vw - 32px))'" :append-to="appendTo" :show-arrow="false" :persistent="false" :popper-options="{ modifiers: [{ name: 'preventOverflow', options: { altAxis: true, padding: 16 } }] }" popper-class="bill-mail-extraction-popper">
      <template #reference><LuckyButton class="bill-mail-extraction-trigger" :aria-expanded="open" aria-label="智能识别" @click="recognize"><Sparkles :size="16" /><span>智能识别</span></LuckyButton></template>
      <section class="bill-mail-extraction" aria-label="邮件智能识别" @keydown.esc.stop.prevent="open = false">
      <header class="bill-mail-extraction__heading" @pointerdown="startDrag"><span class="bill-mail-extraction__drag"><GripHorizontal :size="16" />已识别 {{ rows.length }} 个字段 · 拖动移动</span><LuckyButton text class="lucky-close-action" aria-label="关闭识别结果" @click="open = false"><X :size="16" /></LuckyButton></header>
      <div class="bill-mail-extraction__results">

      <div v-for="row in rows" :key="row.label" class="bill-mail-extraction__row">
        <LuckyCheckbox v-model="row.checked" :aria-label="'采用' + row.label" />
        <label :for="'mail-extraction-' + row.label">{{ row.label }}</label>
        <LuckyInput :id="'mail-extraction-' + row.label" v-model="row.value" type="textarea" :autosize="{ minRows: 1, maxRows: 5 }" :aria-label="'识别值-' + row.label" />
      </div>
      <p v-if="!rows.length">未识别到可回填的字段，请核对邮件内容。</p>
      <div class="bill-mail-extraction__footer"><span>已选 {{ rows.filter(row => row.checked).length }} 项</span><LuckyButton @click="open = false">取消</LuckyButton><LuckyButton type="primary" :disabled="!rows.some(row => row.checked)" @click="emit('adopt', rows.filter(row => row.checked).map(({ label, value }) => ({ label, value })))">确定采用</LuckyButton></div>
    </div>
      </section>
    </LuckyPopover>
  </div>
</template>
<style scoped>
.bill-mail-extraction-anchor { position: absolute; top: var(--lucky-space-8); right: var(--lucky-space-16); z-index: 1; }
.bill-mail-extraction-trigger.el-button { position: relative; color: var(--lucky-color-brand-primary); border-color: color-mix(in srgb, var(--lucky-color-brand-primary) 24%, transparent); background: linear-gradient(110deg, var(--lucky-color-brand-extralight), var(--lucky-color-neutral-white)); border: 0; box-shadow: none; }
.bill-mail-extraction-trigger :deep(> span) { display: inline-flex; align-items: center; gap: var(--lucky-space-8); }
.bill-mail-extraction-trigger::before { content: ""; position: absolute; left: -6px; top: 50%; width: 12px; height: 12px; background: var(--lucky-color-brand-extralight); transform: translateY(-50%) rotate(45deg); }
.bill-mail-extraction-trigger :deep(svg) { position: relative; color: var(--lucky-color-brand-primary); }
.bill-mail-extraction-trigger:hover { background: var(--lucky-color-brand-extralight); }
.bill-mail-extraction__heading, .bill-mail-extraction__heading strong, .bill-mail-extraction__footer { display: flex; align-items: center; gap: var(--lucky-space-8); }
.bill-mail-extraction__heading { justify-content: space-between; padding: var(--lucky-space-8) var(--lucky-space-12); cursor: grab; touch-action: none; user-select: none; border-bottom: var(--lucky-border-width) solid var(--lucky-color-neutral-border-light); }
.bill-mail-extraction__drag { display: flex; align-items: center; gap: var(--lucky-space-8); color: var(--lucky-color-neutral-secondary); font-size: var(--lucky-font-size-t5); }
.bill-mail-extraction__heading:active { cursor: grabbing; }
.bill-mail-extraction__heading strong { font-size: var(--lucky-font-size-body); color: var(--lucky-color-neutral-primary); }
.bill-mail-extraction__heading strong svg { color: var(--lucky-color-brand-primary); }
.bill-mail-extraction__results { position: relative; padding: var(--lucky-space-16); max-height: min(560px, 65vh); overflow: auto; }
.bill-mail-extraction__summary { padding: var(--lucky-space-8) var(--lucky-space-12); margin-bottom: var(--lucky-space-12); border-radius: var(--lucky-radius-small); color: var(--lucky-color-brand-primary); background: var(--lucky-color-brand-extralight); animation: extraction-reveal .4s ease-out; }
.bill-mail-extraction__row { display: grid; grid-template-columns: 16px 84px minmax(0, 1fr); gap: var(--lucky-space-8); align-items: start; margin-top: var(--lucky-space-8); }
.bill-mail-extraction__row > label:not(.el-checkbox) { padding-top: 5px; }
.bill-mail-extraction__row :deep(.el-checkbox) { margin-right: 0; width: 16px; }
.bill-mail-extraction__footer { justify-content: flex-end; margin-top: var(--lucky-space-16); }
.bill-mail-extraction__footer > span { margin-right: auto; color: var(--lucky-color-neutral-secondary); }
.bill-mail-extraction__footer :deep(.el-button + .el-button) { margin-left: 0; }
@keyframes extraction-reveal { from { opacity: .3; transform: translateY(-4px); } to { opacity: 1; transform: translateY(0); } }
@media (prefers-reduced-motion: reduce) { .bill-mail-extraction__summary { animation: none; } }
</style>
<style>
.bill-mail-extraction-popper.el-popover { padding: 0; overflow: hidden; }
</style>
