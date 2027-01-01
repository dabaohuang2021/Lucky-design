<script setup lang="ts">
import { FileText, ArrowLeft, ChevronDown, Share2 } from '@lucide/vue'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ElMessage, ElDropdown, ElDropdownItem, ElDropdownMenu } from 'element-plus'
import { LuckyButton, LuckyTag } from './index'
import type { LuckyStatus } from './types'
import LuckyFloatingFrame from './LuckyFloatingFrame.vue'
import { requirementItems, type RequirementId, type RequirementPriority, type ReviewPage, type ReviewTarget } from '../pattern-review/requirements'
import { readReviewStorage, reviewPriorityStorageKey, writeReviewStorage } from '../pattern-review/review-storage'
import RequirementLocationHighlight from '../pattern-review/RequirementLocationHighlight.vue'
import { requirementStatuses, requirementStatusOptions, requirementStatusMeta, setRequirementStatus } from '../pattern-review/requirement-status'

const props = defineProps<{ open: boolean; besideAssistant?: boolean; page: ReviewPage; recordKey?: string; requirement: RequirementId; detailOpen: boolean }>()
const emit = defineEmits<{ 'update:open': [value: boolean]; 'update:requirement': [value: RequirementId]; 'update:detailOpen': [value: boolean]; locate: [target: ReviewTarget] }>()
type Priority = RequirementPriority
const priorityOptions: Priority[] = ['P0', 'P1', 'P2', 'P3']
const activeRequirement = computed(() => requirementItems.find(item => item.id === props.requirement)!)
const priorityStatus: Record<Priority, LuckyStatus> = { P0: 'danger', P1: 'warning', P2: 'progress', P3: 'neutral' }
const priorities = ref(Object.fromEntries(requirementItems.map(item => [item.id, item.priority ?? 'P2'])) as Record<RequirementId, Priority>)
try {
  const saved = JSON.parse(readReviewStorage(reviewPriorityStorageKey) || '{}') as Partial<Record<RequirementId, Priority>>
  for (const item of requirementItems) if (saved[item.id] && priorityOptions.includes(saved[item.id]!)) priorities.value[item.id] = saved[item.id]!
} catch { /* Start with default priorities if session storage is unavailable or invalid. */ }
const sortedRequirements = computed(() => [...requirementItems].sort((a, b) => priorityOptions.indexOf(priorities.value[a.id]) - priorityOptions.indexOf(priorities.value[b.id])))
function setPriority(id: RequirementId, priority: Priority) {
  priorities.value = { ...priorities.value, [id]: priority }
  writeReviewStorage(reviewPriorityStorageKey, JSON.stringify(priorities.value))
}
const closedExpanded = ref(false)
const requirementGroups = computed(() => [
  { closed: false, items: sortedRequirements.value.filter(item => requirementStatuses.value[item.id] === 'in-progress') },
  { closed: true, items: sortedRequirements.value.filter(item => requirementStatuses.value[item.id] !== 'in-progress') },
])
watch(() => requirementGroups.value[1]!.items.length, count => {
  if (!count) closedExpanded.value = false
})
const offset = ref({ x: 0, y: 0 })
watch(() => props.open, open => {
  if (open) {
    offset.value = { x: 0, y: 0 }
    closedExpanded.value = false
  }
})
const panel = ref<InstanceType<typeof LuckyFloatingFrame>>()
const managementHighlight = ref<InstanceType<typeof RequirementLocationHighlight>>()
async function locate(target: ReviewTarget) {
  if (target === 'share') {
    managementHighlight.value?.highlight(toolbar.value?.querySelector<HTMLElement>('.review-share'))
    return
  }
  if (target !== 'management') return emit('locate', target)
  closedExpanded.value = requirementStatuses.value[props.requirement] !== 'in-progress'
  emit('update:detailOpen', false)
  await nextTick()
  const row = panel.value?.$el.querySelector('[data-requirement-id="review-management"]')
  row?.scrollIntoView({ block: 'center', behavior: 'instant' })
  managementHighlight.value?.highlight(row?.querySelector('.review-requirements__priority'), row?.querySelector('.review-requirements__status'))
}
async function avoidTarget(event: Event) {
  const element = (event as CustomEvent<HTMLElement>).detail
  await nextTick()
  const frame = panel.value?.$el as HTMLElement | undefined
  if (!frame || frame.contains(element)) return
  const box = frame.getBoundingClientRect()
  const target = element.getBoundingClientRect()
  if (box.bottom < target.top || box.top > target.bottom || box.left > target.right || box.right < target.left) return
  const gap = 16
  if (target.left >= box.width + 2 * gap) offset.value.x += gap - box.left
  else if (innerWidth - target.right >= box.width + 2 * gap) offset.value.x += innerWidth - gap - box.right
  else if (innerHeight - target.bottom >= box.height + 2 * gap) offset.value.y += target.bottom + gap - box.top
  else if (target.top >= box.height + 2 * gap) offset.value.y += target.top - gap - box.bottom
}
const toolbar = ref<HTMLElement>()
function constrainPanel() {
  const rect = (panel.value?.$el as HTMLElement | undefined)?.getBoundingClientRect()
  if (!rect) return
  const left = Math.max(0, Math.min(rect.left, window.innerWidth - rect.width))
  const top = Math.max(0, Math.min(rect.top, window.innerHeight - rect.height))
  if (left !== rect.left || top !== rect.top) {
    offset.value = { x: offset.value.x + left - rect.left, y: offset.value.y + top - rect.top }
  }
}
const previewHost = ref<HTMLElement>()
const detailHeaderBottom = ref(0)
function updateDetailHeader(header?: HTMLElement | null) {
  detailHeaderBottom.value = header ? Math.ceil(header.getBoundingClientRect().bottom) : 0
}
let panelObserver: ResizeObserver | undefined
watch(panel, element => {
  panelObserver?.disconnect()
  if (element) {
    const header = props.page === 'detail' ? previewHost.value?.querySelector<HTMLElement>('.bill-detail-form__header') : undefined
    updateDetailHeader(header)
    panelObserver = new ResizeObserver(() => {
      updateDetailHeader(header)
      void nextTick(constrainPanel)
    })
    panelObserver.observe(element.$el)
    if (header) panelObserver.observe(header)
  }
})
watch(() => props.besideAssistant, constrainPanel, { flush: 'post' })
onMounted(() => {
  previewHost.value = toolbar.value?.closest<HTMLElement>('.pattern-frame--preview') ?? undefined
  window.addEventListener('resize', constrainPanel)
  window.addEventListener('lucky-review-location', avoidTarget)
})
let drag: { x: number; y: number; left: number; top: number; width: number; height: number; originX: number; originY: number; pointerId: number; header: HTMLElement; moved: boolean } | undefined
let draggedTitle = false
function startDrag(event: PointerEvent) {
  if (event.button !== 0 || (event.target as HTMLElement).closest('.lucky-floating-frame__close')) return
  const header = event.currentTarget as HTMLElement
  const rect = header.parentElement!.getBoundingClientRect()
  draggedTitle = false
  drag = { x: event.clientX, y: event.clientY, left: rect.left, top: rect.top, width: rect.width, height: rect.height, originX: offset.value.x, originY: offset.value.y, pointerId: event.pointerId, header, moved: false }
  window.addEventListener('pointermove', moveDrag)
  window.addEventListener('pointerup', endDrag)
  window.addEventListener('pointercancel', endDrag)
}
function moveDrag(event: PointerEvent) {
  if (!drag || event.pointerId !== drag.pointerId) return
  if (!drag.moved && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 4) return
  if (!drag.moved) {
    drag.moved = true
    drag.header.setPointerCapture(event.pointerId)
  }
  const dx = Math.min(window.innerWidth - drag.width - drag.left, Math.max(-drag.left, event.clientX - drag.x))
  const dy = Math.min(window.innerHeight - drag.height - drag.top, Math.max(-drag.top, event.clientY - drag.y))
  offset.value = { x: drag.originX + dx, y: drag.originY + dy }
}
function endDrag(event?: PointerEvent) {
  if (event && drag && event.pointerId !== drag.pointerId) return
  draggedTitle = !!drag?.moved
  drag = undefined
  window.removeEventListener('pointermove', moveDrag)
  window.removeEventListener('pointerup', endDrag)
  window.removeEventListener('pointercancel', endDrag)
}
function returnToList(event: MouseEvent) {
  if (event.detail > 0 && draggedTitle) return
  emit('update:detailOpen', false)
}
onBeforeUnmount(() => {
  endDrag()
  panelObserver?.disconnect()
  window.removeEventListener('resize', constrainPanel)
  window.removeEventListener('lucky-review-location', avoidTarget)
})
function selectRequirement(value: RequirementId) {
  emit('update:requirement', value)
  emit('update:detailOpen', true)
}
async function shareReview() {
  const link = new URL(location.pathname, location.origin)
  link.hash = props.page === 'detail' ? 'pattern-detail' : 'patterns'
  link.searchParams.set('review', props.detailOpen ? props.requirement : 'list')
  if (props.recordKey) link.searchParams.set('record', props.recordKey)
  const settings = requirementItems.map(({ id }) => [id, priorities.value[id], requirementStatuses.value[id]].join(':'))
  link.searchParams.set('settings', settings.join(','))
  try {
    await navigator.clipboard.writeText(link.href)
    ElMessage({ type: 'success', message: '演示链接已复制', customClass: 'lucky-theme', appendTo: previewHost.value })
  } catch {
    window.prompt('请手动复制演示链接', link.href)
  }
}
function togglePanel() {
  if (!props.open) emit('update:detailOpen', false)
  emit('update:open', !props.open)
}
</script>

<template>
  <div ref="toolbar" class="review-toolbar">
    <LuckyButton size="small" :type="open ? 'primary' : undefined" :aria-expanded="open" @click="togglePanel"><FileText :size="14" />演示说明</LuckyButton>
    <LuckyButton v-if="open" size="small" class="review-share" @click="shareReview"><Share2 :size="14" />分享演示</LuckyButton>
  </div>
  <Teleport v-if="open && previewHost" to="body">
  <LuckyFloatingFrame ref="panel" class="review-panel" :class="{ 'review-panel--beside-assistant': besideAssistant, 'review-panel--detail': page === 'detail' }" title="需求列表" close-label="关闭需求说明" aria-label="需求说明" :data-review-page="page" :style="{ '--review-detail-header-bottom': detailHeaderBottom + 'px', transform: `translate(${offset.x}px, ${offset.y}px)` }" @header-pointerdown="startDrag" @close="emit('update:open', false)" @keydown.esc.stop.prevent="emit('update:open', false)">
    <template v-if="detailOpen" #title><button type="button" class="review-panel__title-back" aria-label="返回需求列表" @click="returnToList"><ArrowLeft :size="16" />{{ activeRequirement.title }}</button></template>
    <div :key="detailOpen ? requirement : 'list'" class="review-panel__body">
      <nav v-if="!detailOpen" class="review-requirements" aria-label="需求列表">
        <template v-for="group in requirementGroups" :key="String(group.closed)">
          <div v-if="group.items.length" class="review-requirements__group" :class="{ 'review-requirements__group--closed': group.closed }">
            <LuckyButton v-if="group.closed" class="review-requirements__history" text :aria-expanded="closedExpanded" @click="closedExpanded = !closedExpanded">{{ closedExpanded ? '收起' : '查看' }}已完成 / 已关闭需求（{{ group.items.length }}）<ChevronDown :size="14" :class="{ 'is-open': closedExpanded }" /></LuckyButton>
            <div v-if="!group.closed || closedExpanded" class="review-requirements__items" role="group" :aria-label="group.closed ? '已完成 / 已关闭需求' : '当前需求'">
              <div v-for="item in group.items" :key="item.id" class="review-requirements__row" :data-requirement-id="item.id">
                <ElDropdown trigger="click" popper-class="lucky-theme review-priority-menu" :popper-style="{ zIndex: 'var(--lucky-z-review-menu)' }" append-to="body" @command="setPriority(item.id, $event)">
                  <button type="button" class="review-requirements__priority" :aria-label="`设置${item.title}优先级，当前${priorities[item.id]}`"><LuckyTag :status="priorityStatus[priorities[item.id]]">{{ priorities[item.id] }}<ChevronDown :size="14" /></LuckyTag></button>
                  <template #dropdown><ElDropdownMenu><ElDropdownItem v-for="priority in priorityOptions" :key="priority" :command="priority"><LuckyTag :status="priorityStatus[priority]">{{ priority }}</LuckyTag></ElDropdownItem></ElDropdownMenu></template>
                </ElDropdown>
                <button type="button" class="review-requirements__title" @click="selectRequirement(item.id)">{{ item.title }}</button>
                <ElDropdown trigger="click" popper-class="lucky-theme review-status-menu" :popper-style="{ zIndex: 'var(--lucky-z-review-menu)' }" append-to="body" @command="setRequirementStatus(item.id, $event)">
                  <button type="button" class="review-requirements__status" :aria-label="`设置${item.title}状态，当前${requirementStatusMeta[requirementStatuses[item.id]].label}`"><LuckyTag :status="requirementStatusMeta[requirementStatuses[item.id]].tone">{{ requirementStatusMeta[requirementStatuses[item.id]].label }}<ChevronDown :size="14" /></LuckyTag></button>
                  <template #dropdown><ElDropdownMenu><ElDropdownItem v-for="status in requirementStatusOptions" :key="status.value" :command="status.value"><LuckyTag :status="status.tone">{{ status.label }}</LuckyTag></ElDropdownItem></ElDropdownMenu></template>
                </ElDropdown>
              </div>
            </div>
          </div>
        </template>
      </nav>
      <template v-if="detailOpen">
        <section class="review-panel__version">{{ activeRequirement.version ?? (requirement === 'review-management' ? '适用范围 · 全屏演示说明' : '适用范围 · 原始版与演示版') }}</section>
        <section v-for="section in activeRequirement.sections" :key="section.title" :class="{ 'review-panel__boundary': section.boundary }">
          <h3>{{ section.title }}</h3>
          <p v-if="section.text">{{ section.text }}</p>
          <LuckyButton v-if="section.action" type="primary" text @click="locate(section.action.target)">{{ section.action.labels[page] }} →</LuckyButton>
          <ol v-if="section.steps"><li v-for="step in section.steps" :key="step.label"><button type="button" @click="emit('locate', step.target)">{{ step.label }}</button><span>{{ step.text }}</span></li></ol>
        </section>
      </template>
    </div>
    <RequirementLocationHighlight ref="managementHighlight" />
  </LuckyFloatingFrame>
  </Teleport>
</template>

<style scoped>
.review-toolbar { display: inline-flex; align-items: center; gap: var(--lucky-space-8); }
.lucky-floating-frame.review-panel { position: fixed; z-index: var(--lucky-z-review); --review-panel-top: max(calc(var(--lucky-space-64) + var(--lucky-space-32)), calc(var(--review-detail-header-bottom, 0px) + var(--lucky-space-8))); top: var(--review-panel-top); right: var(--lucky-space-24); box-sizing: border-box; width: 420px; height: 480px; min-width: 320px; min-height: 200px; max-width: calc(100vw - var(--lucky-space-32)); max-height: calc(100vh - var(--review-panel-top) - var(--lucky-space-16)); display: flex; flex-direction: column; overflow: hidden; resize: both; white-space: normal; }
.lucky-floating-frame.review-panel--detail { left: var(--lucky-space-24); right: auto; }
.review-panel__version { color: var(--lucky-color-neutral-secondary); font-size: var(--lucky-font-size-t5); }
@media (width > 720px) {
  .lucky-floating-frame.review-panel--beside-assistant {
    right: calc(var(--pattern-assistant-width) + var(--lucky-space-24));
    max-width: calc(100vw - var(--pattern-assistant-width) - 2 * var(--lucky-space-24));
  }
}
.review-panel :deep(.lucky-floating-frame__header) { cursor: move; touch-action: none; user-select: none; }
.review-panel__title-back { display: inline-flex; align-items: center; gap: var(--lucky-space-8); max-width: 100%; padding: 0; border: 0; background: transparent; color: inherit; font: inherit; text-align: left; cursor: pointer; }
.review-panel__title-back:hover { color: var(--lucky-color-brand-primary); }
.review-panel__body { min-height: 0; overflow: auto; padding: 0; font-size: var(--lucky-font-size-t4); line-height: var(--lucky-line-height-t4); }
.review-requirements { display: grid; gap: var(--lucky-space-4); margin-bottom: var(--lucky-space-24); }
.review-requirements__items { display: grid; gap: var(--lucky-space-4); }
.review-requirements__group--closed { margin-top: var(--lucky-space-8); padding-top: var(--lucky-space-8); border-top: var(--lucky-border-width) solid var(--lucky-border-color-control); }
.review-requirements__history.el-button.is-text { padding: var(--lucky-space-4); color: var(--lucky-color-neutral-regular); font-size: var(--lucky-font-size-t5); line-height: var(--lucky-line-height-t5); }
.review-requirements__history.el-button.is-text:hover { color: var(--lucky-color-neutral-primary); }
.review-requirements__history .is-open { transform: rotate(180deg); }
.review-requirements__row { display: flex; align-items: center; gap: var(--lucky-space-8); border-radius: var(--lucky-radius-small); }
.review-requirements__row:hover { background: var(--lucky-color-neutral-border-extralight); }
.review-requirements__title { display: flex; flex: 1; gap: var(--lucky-space-8); align-items: center; min-width: 0; min-height: var(--lucky-space-32); padding: var(--lucky-space-8) var(--lucky-space-8) var(--lucky-space-8) 0; border: 0; background: transparent; color: var(--lucky-color-neutral-primary); font: inherit; font-weight: var(--lucky-font-weight-body); text-align: left; cursor: pointer; }
.review-requirements__priority, .review-requirements__status { display: inline-flex; flex-shrink: 0; align-items: center; gap: var(--lucky-space-4); padding: var(--lucky-space-4); border: 0; background: transparent; color: var(--lucky-color-neutral-secondary); cursor: pointer; }
.review-requirements__priority :deep(.el-tag__content), .review-requirements__status :deep(.el-tag__content) { display: inline-flex; align-items: center; gap: var(--lucky-space-4); }
.review-panel__body section { margin-bottom: var(--lucky-space-16); }
.review-panel__body h3 { margin: 0 0 var(--lucky-space-8); font-size: var(--lucky-font-size-t4); line-height: var(--lucky-line-height-t4); }
.review-panel__body p { margin: 0; color: var(--lucky-color-neutral-primary); }
.review-panel__body ol { margin: 0; padding-left: var(--lucky-space-20); }
.review-panel__body li { margin-bottom: var(--lucky-space-12); }
.review-panel__body li button { padding: 0; border: 0; background: transparent; color: var(--lucky-color-brand-primary); font: inherit; font-weight: 500; cursor: pointer; }
.review-panel__body li span { display: block; color: var(--lucky-color-neutral-primary); }
.review-panel__boundary { padding: var(--lucky-space-12); background: var(--lucky-color-neutral-border-extralight); border-radius: var(--lucky-radius-small); }
.lucky-floating-frame.review-panel--detail { left: var(--lucky-space-24); right: auto; }
.review-panel__version { line-height: var(--lucky-line-height-t5); white-space: pre-line; }
</style>
