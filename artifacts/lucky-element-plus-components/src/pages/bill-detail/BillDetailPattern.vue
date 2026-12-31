<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Maximize2, X } from '@lucide/vue'
import { LuckyButton, LuckyDialog } from '../../components'
import BillDetailWorkspace from './BillDetailWorkspace.vue'
import { isListTarget, isMskReviewTarget, type MskReviewTarget, type ListTarget, type RequirementId, type ReviewTarget } from '../../pattern-review/requirements'
import PatternRequirementReview from '../../components/PatternRequirementReview.vue'
import type { BillDetailRecord, BillFormValues, BillSupplementPatch, SplitBillRequest } from './bill-detail-record'
import type { ReceiptAction, ReceiptSplitGroup } from '../bill-receipt/receipt-actions'
import type { LuckyStatus } from '../../components/types'
import type { PreReviewCommand } from '../bill-receipt/pre-review-demo'

const props = defineProps<{ rowActions?: ReceiptAction[]; tagOptions?: string[]; billNumber?: string; record?: BillDetailRecord; detailState?: [BillDetailRecord[], ReceiptSplitGroup[]]; statusLabel?: string; statusTone?: LuckyStatus; reviewOpen: boolean; reviewVersion: 'baseline' | 'proposal'; reviewRequirement: RequirementId; reviewDetailOpen: boolean; preReviewCommand?: PreReviewCommand | null }>()
const emit = defineEmits<{ 'return-list': []; 'row-action': [action: ReceiptAction]; 'convert-split-bill': [request: SplitBillRequest]; 'record-saved': [values: BillFormValues]; 'supplement-saved': [patch: BillSupplementPatch]; 'preview-change': [open: boolean, preserveReview?: boolean]; 'update:reviewOpen': [value: boolean]; 'update:reviewRequirement': [value: RequirementId]; 'locate-list': [target: ListTarget]; 'locate-msk': [target: MskReviewTarget]; 'update:reviewDetailOpen': [value: boolean] }>()
const previewOpen = ref(false)
const frame = ref<HTMLElement | null>(null)
const frameWidth = ref(0)
const detailWorkspace = ref<InstanceType<typeof BillDetailWorkspace>>()
watch(() => props.reviewOpen, open => { if (!open) detailWorkspace.value?.clearReviewLocation() })
const leaveOpen = ref(false)
let resolveLeave: ((value: boolean) => void) | undefined
const confirmLeave = () => {
  if (!detailWorkspace.value?.dirty) return Promise.resolve(true)
  if (resolveLeave) return Promise.resolve(false)
  leaveOpen.value = true
  return new Promise<boolean>(resolve => { resolveLeave = resolve })
}
async function finishLeave(action: 'continue' | 'save' | 'discard') {
  if (action === 'save') detailWorkspace.value?.saveDraft()
  if (action === 'discard') detailWorkspace.value?.discardDraft()
  leaveOpen.value = false
  // Let Element Plus release the child focus trap before closing its parent.
  await nextTick()
  resolveLeave?.(action !== 'continue')
  resolveLeave = undefined
}
const beforeUnload = (event: BeforeUnloadEvent) => {
  if (detailWorkspace.value?.dirty) { event.preventDefault(); event.returnValue = '' }
}
let returnFocus: HTMLElement | null = null
let returnScroll = { left: 0, top: 0 }
let observer: ResizeObserver | undefined
const inertElements: HTMLElement[] = []

const releaseBackground = () => {
  for (const element of inertElements) element.removeAttribute('inert')
  inertElements.length = 0
  document.body.classList.remove('pattern-preview-open')
}

const openPreview = async (event?: MouseEvent) => {
  returnFocus = event?.currentTarget instanceof HTMLElement ? event.currentTarget : document.activeElement instanceof HTMLElement ? document.activeElement : null
  returnScroll = { left: window.scrollX, top: window.scrollY }
  previewOpen.value = true
  emit('preview-change', true)
  document.body.classList.add('pattern-preview-open')
  // Disable only siblings of the preview's ancestor branch, leaving its contents usable.
  let branch = frame.value
  while (branch?.parentElement) {
    for (const sibling of branch.parentElement.children) {
      if (sibling instanceof HTMLElement && sibling !== branch && !sibling.inert) {
        sibling.setAttribute('inert', '')
        inertElements.push(sibling)
      }
    }
    if (branch.parentElement === document.body) break
    branch = branch.parentElement
  }
  await nextTick()
  await detailWorkspace.value?.openPreReviewGuideOnEntry()
  frame.value?.querySelector<HTMLElement>('.pattern-preview-close')?.focus({ preventScroll: true })
}
const closePreview = async (preserveReview = false) => {
  if (!await confirmLeave()) return false
  if (!previewOpen.value) return true
  previewOpen.value = false
  if (!preserveReview) emit('update:reviewOpen', false)
  emit('preview-change', false, preserveReview)
  releaseBackground()
  await nextTick()
  window.scrollTo({ ...returnScroll, behavior: 'instant' })
  returnFocus?.focus({ preventScroll: true })
  returnFocus = null
  return true
}

const handlePreviewKeydown = (event: KeyboardEvent) => {
  if (!previewOpen.value) return
  if (event.key === 'Escape') {
    if (event.defaultPrevented || (event.target instanceof Element && event.target.closest('.el-dialog, .el-popper'))) return
    if (props.reviewOpen) { event.preventDefault(); emit('update:reviewOpen', false); return }
    event.preventDefault()
    void closePreview()
    return
  }
  if (event.key !== 'Tab' || !frame.value) return
  const focusable = [...frame.value.querySelectorAll<HTMLElement>(
    'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
  )].filter(element => element.getClientRects().length > 0 && !element.closest('[inert]'))
  const first = focusable[0]
  const last = focusable.at(-1)
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last?.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first?.focus()
  }
}

const locateReview = (target: ReviewTarget) => {
  if (target === 'management' || target === 'share') return
  if (isListTarget(target)) { emit('locate-list', target); return }
  if (isMskReviewTarget(target) && (props.record?.carrier !== 'MSK' || (target === 'msk-template-issues' && !props.record.templateIssues?.length))) {
    emit('locate-msk', target)
    return
  }
  return detailWorkspace.value?.locateReview(target)
}
defineExpose({ openPreview, closePreview, locateReview })

onMounted(() => {
  observer = new ResizeObserver(() => { frameWidth.value = frame.value?.clientWidth ?? 0 })
  if (frame.value) observer.observe(frame.value)
  window.addEventListener('keydown', handlePreviewKeydown)
  window.addEventListener('beforeunload', beforeUnload)
})
onBeforeUnmount(() => {
  observer?.disconnect()
  window.removeEventListener('keydown', handlePreviewKeydown)
  window.removeEventListener('beforeunload', beforeUnload)
  if (previewOpen.value) {
    releaseBackground()
    emit('preview-change', false)
  }
})
</script>

<template>
  <div
    ref="frame"
    class="pattern-frame bill-detail-pattern"
    :class="{ 'pattern-frame--preview bill-detail-preview': previewOpen }"
    :role="previewOpen ? 'dialog' : undefined"
    :aria-modal="previewOpen ? 'true' : undefined"
    :aria-labelledby="previewOpen ? 'pattern-detail-preview-title' : undefined"
  >
    <div class="pattern-frame__rail">
      <span id="pattern-detail-preview-title">{{ previewOpen ? '详情页 · 视口预览' : '提单接单详情 · 第一阶段 · 脱敏交互样例' }}</span>
      <div class="pattern-frame__rail-actions">
        <PatternRequirementReview v-if="previewOpen" :open="reviewOpen" :requirement="reviewRequirement" :detail-open="reviewDetailOpen" page="detail" :record-key="record?.key" @update:open="emit('update:reviewOpen', $event)" @update:requirement="emit('update:reviewRequirement', $event)" @update:detail-open="emit('update:reviewDetailOpen', $event)" @locate="locateReview" />
        <span v-if="!previewOpen" class="pattern-frame__width"><span class="type-numeric">{{ frameWidth }}px</span></span>
        <LuckyButton v-show="!previewOpen" size="small" @click="openPreview"><Maximize2 :size="14" />预览详情</LuckyButton>
        <LuckyButton v-show="previewOpen" size="small" class="pattern-preview-close" @click="closePreview()"><X :size="14" :stroke-width="1.75" />关闭预览</LuckyButton>
      </div>
    </div>
    <KeepAlive>
      <BillDetailWorkspace :row-actions="rowActions" @row-action="emit('row-action', $event)" :key="record?.key ?? billNumber ?? 'DEMO-MBL-001'" ref="detailWorkspace" :bill-number="billNumber" :record="record" :detail-state="detailState" :status-label="statusLabel" :status-tone="statusTone" :review-version="reviewVersion" :pre-review-command="preReviewCommand" @return-list="emit('return-list')" @record-saved="emit('record-saved', $event)" @convert-split-bill="emit('convert-split-bill', $event)" :tag-options="tagOptions" @supplement-saved="emit('supplement-saved', $event)" />
    </KeepAlive>
    <LuckyDialog v-model="leaveOpen" title="未保存的本地修改" width="440px" :append-to="frame || undefined" :close-on-click-modal="false" :close-on-press-escape="false" :before-close="() => finishLeave('continue')" @keydown.esc.stop.prevent="finishLeave('continue')">
      <p>本提单有未保存的修改。草稿仅保留在本次会话，刷新后不保留，也不会提交服务器。</p>
      <template #footer><div class="bill-detail-leave-actions"><LuckyButton @click="finishLeave('continue')">继续编辑</LuckyButton><LuckyButton @click="finishLeave('discard')">放弃修改</LuckyButton><LuckyButton type="primary" @click="finishLeave('save')">保存并离开</LuckyButton></div></template>
    </LuckyDialog>
  </div>
</template>

<style>
.bill-detail-preview.pattern-frame--preview { overflow: hidden; }
.bill-detail-preview > .bill-detail-workspace { flex: 1; height: auto; }
.bill-detail-leave-actions { display: flex; justify-content: flex-end; gap: var(--lucky-space-16); }
</style>
