<script setup lang="ts">
import { computed, defineAsyncComponent, nextTick, onBeforeUnmount, onMounted, reactive, ref, shallowRef, watch } from 'vue'
import type { Component } from 'vue'
import FoundationGuidelines from './showcase/FoundationGuidelines.vue'
import {
  ElCheckbox,
  ElConfigProvider,
  ElDropdown,
  ElDropdownItem,
  ElDropdownMenu,
  ElMessage,
  ElOption,
  ElTabPane,
} from 'element-plus'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import {
  ArrowRight,
  Braces,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  Copy,
  Ellipsis,
  Eye,
  FilePlus2,
  GripVertical,
  LoaderCircle,
  List,
  LockKeyhole,
  Mail,
  NotebookPen,
  Paperclip,
  Palette,
  PanelTop,
  PanelsTopLeft,
  PencilLine,
  Pin,
  Plus,
  Ruler,
  RotateCcw,
  Search,
  Settings,
  SlidersHorizontal,
  TableProperties,
  Trash2,
  Type,
  Workflow,
  X,
} from '@lucide/vue'
import {
  LuckyBadge,
  LuckyButton,
  LuckyCapsule,
  LuckyCheckbox,
  LuckyDatePicker,
  LuckyDialog,
  LuckyEmpty,
  LuckyFilterGroup,
  LuckyForm,
  LuckyFormItem,
  LuckyInput,
  LuckyPagination,
  LuckyProductNavigation,
  LuckyPopover,
  LuckyRadio,
  LuckyRadioGroup,
  LuckySelect,
  LuckySplitButton,
  LuckyStatusFilter,
  LuckySwitch,
  LuckyTable,
  LuckyTableField,
  LuckyTableColumn,
  LuckyTabs,
  LuckyTag,
  LuckyTooltip,
} from './components'
import type { LuckyStatus } from './components'
import PatternMailDialog from './components/PatternMailDialog.vue'
import PatternKeywordInput from './components/PatternKeywordInput.vue'
import DemoProductNavigationAccount from './components/DemoProductNavigationAccount.vue'
import BillCutoffCountdown from './pages/bill-receipt/BillCutoffCountdown.vue'
import { portReviewAction, portReviewSample, preReviewCommands, selectPreReviewResults, type PreReviewCommand, type PreReviewMock, type PreReviewResult } from './pages/bill-receipt/pre-review-demo'
import type BillDetailPatternComponent from './pages/bill-detail/BillDetailPattern.vue'
import ReceiptActionDialog from './pages/bill-receipt/ReceiptActionDialog.vue'
import { receiptActions, receiptVgmStatus, type ReceiptAction, type ReceiptActionValues, type ReceiptSplitGroup } from './pages/bill-receipt/receipt-actions'
import RequirementLocationHighlight from './pattern-review/RequirementLocationHighlight.vue'
import { isListTarget, isMskReviewTarget, type MskReviewTarget, type ListTarget, type RequirementId, type ReviewTarget } from './pattern-review/requirements'
import { sharedReview, sharedRequirement } from './pattern-review/review-storage'
import PatternRequirementReview from './components/PatternRequirementReview.vue'
import PatternRecordEditor from './components/PatternRecordEditor.vue'
import { validateSplitPlan, type BillFormValues, type BillSupplementPatch, type SplitBillRequest } from './pages/bill-detail/bill-detail-record'
import SelectShowcase from './components/SelectShowcase.vue'
import ShowcaseCode from './components/ShowcaseCode.vue'
import { editableGridExampleCode, feedbackExampleCode, navigationExampleCode, overlayExampleCode } from './showcase/integration-examples'
import FieldSourceExample from './showcase/FieldSourceExample.vue'
import RowOperationExample from './showcase/RowOperationExample.vue'
import {
  colorPalettes,
  elementPlusVersion,
  neutralScale,
  specMonth,
  specVersion,
  specVersionShort,
  tokenSearchEntries,
} from './spec-data'

const PreReviewAssistant = defineAsyncComponent(() => import('./pages/bill-receipt/PreReviewAssistant.vue'))
const productNavigationKey = ref('receive')
const patternProductNavigationKey = ref('receive')
const productNavigationItems = [
  { key: 'assistant', label: '智能助理', emphasized: true, children: [
    { key: 'assistant-tasks', label: '任务助理' },
    { key: 'assistant-mail', label: '邮件助理' },
  ] },
  { key: 'receive', label: '委托接单' },
  { key: 'cabins', label: '舱位管理' },
  { key: 'booking', label: '订舱任务' },
  { key: 'templates', label: '订舱模板管理' },
  { key: 'plans', label: '占舱计划' },
  { key: 'receive-settings', label: '接单配置' },
  { key: 'settings', label: '更多设置', children: [
    { key: 'settings-team', label: '团队设置' },
    { key: 'settings-permissions', label: '权限管理', disabled: true },
  ] },
]
const navPrimaryTab = ref('nav-workbench')
const navSecondaryTab = ref('nav-orders')
const navDocumentTab = ref('document-materials')
const editableDemoRows = reactive([{ name: '', quantity: 1 }])
const patternPrimaryTab = ref('bill-receive')
const navStatusDefault = ref('pending')
const navStatusDefaultChild = ref('')
const navStatusUnread = ref('pending')
const navStatusUnreadChild = ref('')
type PatternFilters = {
  tag: string
  customer: string
  origin: string
  destination: string
  handler: string
  mergeType: string
  exception: string
  updated: string
  search: string
}

type PatternFilterKey = keyof PatternFilters
type PatternFilterSettingKey =
  | PatternFilterKey
  | 'company'
  | 'createdAt'
  | 'hasVgm'
  | 'mailUpdated'
  | 'cutoff5h'
type PatternDemoState = 'normal' | 'loading' | 'empty' | 'error' | 'permission'
const patternFilterKeys: PatternFilterKey[] = [
  'tag',
  'customer',
  'origin',
  'destination',
  'handler',
  'mergeType',
  'exception',
  'updated',
  'search',
]
const patternFilterSettingKeys: PatternFilterSettingKey[] = [
  'tag',
  'customer',
  'company',
  'origin',
  'destination',
  'handler',
  'mergeType',
  'exception',
  'createdAt',
  'updated',
  'search',
  'hasVgm',
  'mailUpdated',
  'cutoff5h',
]
const patternFilterLabels: Record<PatternFilterSettingKey, string> = {
  tag: '标签筛选',
  customer: '委托客户',
  company: '船公司',
  origin: '装货港',
  destination: '卸货港',
  handler: '处理人',
  mergeType: '单据类型',
  exception: '异常原因',
  createdAt: '创建时间',
  updated: '更新时间',
  search: '关键词',
  hasVgm: '有VGM',
  mailUpdated: '邮件有更新',
  cutoff5h: '5H内截单',
}
const createDefaultPatternFilters = (): PatternFilters => ({
  tag: '',
  customer: '',
  origin: '',
  destination: '',
  handler: '',
  mergeType: '',
  exception: '',
  updated: '',
  search: '',
})
const patternFilters = reactive<PatternFilters>(createDefaultPatternFilters())
const patternCompany = ref<string[]>(['MSK', 'COSCO', 'MSC'])
const patternCompanyValue = computed(() => {
  const [first, ...rest] = patternCompany.value
  return first ? `${first}${rest.length ? `+${rest.length}` : ''}` : ''
})
const patternFilterOptionLabels: Record<string, Record<string, string>> = {
  tag: { focus: '需关注', test: '测试标签' },
  customer: { global: '全球捷运', antai: '安泰' },
  origin: { NINGBO: 'NINGBO', SHANGHAI: 'SHANGHAI' },
  destination: { COCHIN: 'COCHIN', HOCHIMINH: 'HO CHI MINH' },
  handler: { wulei: '吴磊', huangjian: '黄健' },
  mergeType: { merge: '合票', single: '单票', split: '拆单' },
  exception: { bill: '提单号异常', duplicate: '提单重复' },
  updated: { today: '今天', '7d': '近 7 天', '30d': '近 30 天' },
}
const getPatternFilterDisplay = (field: keyof typeof patternFilters, label: string) => {
  const value = patternFilters[field]
  if (!value) return label
  return `${label}：${patternFilterOptionLabels[field]?.[value] ?? value}`
}
const patternCreatedAt = ref<[string, string] | null>(['2026-04-01', '2026-04-30'])
const hasPatternCreatedAt = computed(() => (patternCreatedAt.value?.length ?? 0) > 0)
const patternStatus = ref('all')
const patternStatusChild = ref('')
const patternHasVgm = ref(false)
const patternMailUpdated = ref(false)
const patternCutoff5h = ref(false)
const selectedRowId = ref('row-1')
const patternPage = ref(1)
const patternPageSize = ref(20)
const patternSortProp = ref('')
const patternSortOrder = ref<'ascending' | 'descending' | null>(null)
const patternQueryLoading = ref(false)
const patternDemoState = ref<PatternDemoState>('normal')
const patternMailOpen = ref(false)
const patternMailDialog = ref<InstanceType<typeof PatternMailDialog>>()
const reviewMailHighlight = ref<InstanceType<typeof RequirementLocationHighlight>>()
let pendingMailLocation = false
function highlightOpenedMail(content: HTMLElement) {
  if (!pendingMailLocation || !reviewOpen.value) return
  reviewMailHighlight.value?.highlight(content.querySelector<HTMLElement>('.pattern-mail-header'))
  pendingMailLocation = false
}
const patternMailRow = ref<PatternRecord | null>(null)
const patternMailShowAttachments = ref(false)
const patternMailKind = ref<'vc' | undefined>()
const billDetailPatternComponent = shallowRef<Component | null>(null)
let billDetailPatternLoad: Promise<void> | undefined
const ensureBillDetailPattern = () => {
  billDetailPatternLoad ??= import('./pages/bill-detail/BillDetailPattern.vue').then(({ default: component }) => {
    billDetailPatternComponent.value = component
  })
  return billDetailPatternLoad
}
const billDetailPattern = ref<InstanceType<typeof BillDetailPatternComponent> | null>(null)
const detailRecordKey = ref('')
const detailRecord = computed<PatternRecord | undefined>(() => [...patternRecords, ...vgmRecords].find(row => row.key === detailRecordKey.value))
const detailBillNumber = computed(() => detailRecord.value?.bill ?? 'DEMO-MBL-001')
const patternTagsOpen = ref(false)
const patternTagsRow = ref<PatternRecord | null>(null)
const patternTagsDraft = ref<string[]>([])
const patternNoteOpen = ref(false)
const patternNoteRow = ref<PatternRecord | null>(null)
const patternNoteDraft = ref('')
const patternTextField = ref<'note' | 'feedback'>('note')
const patternTextLabel = computed(() => patternTextField.value === 'note' ? '备注' : '反馈')
const patternTextHasValue = (value: string) => Boolean(value.trim() && value !== '—')
const patternOverflowTextKey = ref('')
const checkPatternTextOverflow = (event: Event, key: string) => {
  const trigger = event.currentTarget as HTMLElement
  const element = trigger.querySelector<HTMLElement>('.pattern-supplement-entry__text') ?? trigger
  patternOverflowTextKey.value = element.scrollHeight > element.clientHeight + 1 || element.scrollWidth > element.clientWidth + 1 ? key : ''
}
const patternQuerySettingsOpen = ref(false)
const patternTabConfirmOpen = ref(false)
const pendingPatternTab = ref('')
const patternGroupDialogOpen = ref(false)
const patternGroupName = ref('')
const patternGroupNameError = ref('')
const patternActiveGroupId = ref('')
const patternTableShellRef = ref<HTMLElement | null>(null)
const patternVisibleFilters = reactive<Record<PatternFilterSettingKey, boolean>>(
  Object.fromEntries(patternFilterSettingKeys.map((key) => [key, true])) as Record<PatternFilterSettingKey, boolean>,
)
const patternVisibleFiltersDraft = reactive<Record<PatternFilterSettingKey, boolean>>(
  Object.fromEntries(patternFilterSettingKeys.map((key) => [key, true])) as Record<PatternFilterSettingKey, boolean>,
)
const inputExampleCode = `<script setup lang="ts">
import { reactive } from 'vue'
import { LuckyButton, LuckyInput, LuckyFormItem } from './components'
const fields = reactive({ large: '', standard: '', compact: '', error: '' })
function reset() {
  Object.assign(fields, { large: '', standard: '', compact: '', error: '' })
}
<` + `/script>

<template>
  <!-- 尺寸：默认 32px，大尺寸 40px，紧凑尺寸 28px -->
  <LuckyButton type="primary" size="large">主要操作</LuckyButton>
  <LuckyButton type="primary">主要操作</LuckyButton>
  <LuckyButton type="primary" size="small">紧凑主操作</LuckyButton>
  <LuckyButton>次要操作</LuckyButton>
  <LuckyButton disabled>禁用</LuckyButton>
  <LuckyButton type="primary" loading>加载中</LuckyButton>
  <LuckyButton type="danger">危险操作</LuckyButton>

  <LuckyInput v-model="fields.large" size="large" aria-label="大尺寸输入" />
  <LuckyInput v-model="fields.standard" clearable aria-label="标准输入" />
  <LuckyInput v-model="fields.compact" size="small" aria-label="紧凑输入" />
  <LuckyInput model-value="不可编辑的内容" disabled aria-label="禁用输入" />
  <LuckyInput model-value="可选择复制的内容" readonly aria-label="只读输入" />
  <!-- 固定错误态样板；实际错误文案由调用方校验结果驱动 -->
  <LuckyFormItem error="请输入有效的任务名称">
    <LuckyInput v-model="fields.error" aria-label="错误态输入" aria-invalid="true" />
  </LuckyFormItem>
  <LuckyButton text @click="reset">重置</LuckyButton>
</template>`
const formExampleCode = "<script setup lang=\"ts\">\nimport { computed, reactive, ref, watch } from 'vue'\nimport { ElOption } from 'element-plus'\nimport { LuckyButton, LuckyForm, LuckyFormItem, LuckyInput, LuckySelect, LuckySwitch } from './components'\nconst formDemo = reactive({ name: '', email: '', region: '', enabled: true, topLabel: '' })\nconst formDemoValidated = ref(false)\nconst formDemoNotice = ref('')\nconst formDemoErrors = computed(() => ({\n  name: formDemoValidated.value && !formDemo.name.trim() ? '请输入任务名称' : '',\n  email: formDemoValidated.value && !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(formDemo.email.trim()) ? '请输入有效的邮箱地址' : '',\n}))\nwatch(formDemo, () => { formDemoNotice.value = '' })\nfunction validateFormDemo() {\n  formDemoValidated.value = true\n  formDemoNotice.value = formDemoErrors.value.name || formDemoErrors.value.email ? '' : '本地校验通过，未保存或提交数据'\n}\nfunction resetFormDemo() {\n  Object.assign(formDemo, { name: '', email: '', region: '', enabled: true, topLabel: '' })\n  formDemoValidated.value = false\n  formDemoNotice.value = ''\n}\n<\/script>\n\n<template>\n<LuckyForm :model=\"formDemo\" label-width=\"84px\" @submit.prevent=\"validateFormDemo\">\n              <LuckyFormItem label=\"任务名称\" required :error=\"formDemoErrors.name\"><LuckyInput v-model=\"formDemo.name\" aria-label=\"表单任务名称\" placeholder=\"请输入任务名称\" /></LuckyFormItem>\n              <LuckyFormItem label=\"联系邮箱\" required :error=\"formDemoErrors.email\"><LuckyInput v-model=\"formDemo.email\" aria-label=\"表单联系邮箱\" placeholder=\"name@company.com\" /></LuckyFormItem>\n              <LuckyFormItem label=\"业务区域\">\n                <LuckySelect v-model=\"formDemo.region\" clearable filterable aria-label=\"业务区域\" placeholder=\"请选择业务区域\"><ElOption label=\"华东\" value=\"east\" /><ElOption label=\"华南\" value=\"south\" /></LuckySelect>\n              </LuckyFormItem>\n              <LuckyFormItem label=\"通知\"><LuckySwitch v-model=\"formDemo.enabled\" aria-label=\"通知开关\" active-text=\"开启\" /></LuckyFormItem>\n              <LuckyFormItem><div style=\"display: flex; gap: var(--lucky-space-16)\"><LuckyButton type=\"primary\" native-type=\"submit\">校验表单</LuckyButton><LuckyButton @click=\"resetFormDemo\">重置表单</LuckyButton></div></LuckyFormItem>\n              <p role=\"status\" aria-live=\"polite\">{{ formDemoNotice }}</p>\n            </LuckyForm>\n            <LuckyForm :model=\"formDemo\" label-position=\"top\">\n              <LuckyFormItem label=\"顶部标签 · 长字段说明\">\n                <LuckyInput v-model=\"formDemo.topLabel\" aria-label=\"顶部标签输入示例\" placeholder=\"窄容器或长标签使用顶部布局\" />\n              </LuckyFormItem>\n            </LuckyForm>\n</template>"
const inputExamples = reactive({ standard: '', large: '', compact: '', error: '' })
const formDemo = reactive({ name: '', email: '', region: '', enabled: true, topLabel: '' })
const formDemoValidated = ref(false)
const formDemoNotice = ref('')
const formDemoErrors = computed(() => ({
  name: formDemoValidated.value && !formDemo.name.trim() ? '请输入任务名称' : '',
  email: formDemoValidated.value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formDemo.email.trim()) ? '请输入有效的邮箱地址' : '',
}))
watch(formDemo, () => { formDemoNotice.value = '' })
function validateFormDemo() {
  formDemoValidated.value = true
  formDemoNotice.value = formDemoErrors.value.name || formDemoErrors.value.email ? '' : '本地校验通过，未保存或提交数据'
}
function resetFormDemo() {
  Object.assign(formDemo, { name: '', email: '', region: '', enabled: true, topLabel: '' })
  formDemoValidated.value = false
  formDemoNotice.value = ''
}
const selectionDemo = reactive({ scope: 'mine', enabled: true, mail: true, message: false })
const allNotifications = computed({
  get: () => selectionDemo.mail && selectionDemo.message,
  set: (value: boolean) => { selectionDemo.mail = value; selectionDemo.message = value },
})
const someNotifications = computed(() => selectionDemo.mail !== selectionDemo.message)
function resetSelectionDemo() {
  Object.assign(selectionDemo, { scope: 'mine', enabled: true, mail: true, message: false })
}

const selectionExampleCode = "<script setup lang=\"ts\">\nimport { computed, reactive } from 'vue'\nimport { LuckyCheckbox, LuckyRadio, LuckyRadioGroup, LuckySwitch, LuckyButton } from './components'\nconst selectionDemo = reactive({ scope: 'mine', enabled: true, mail: true, message: false })\nconst allNotifications = computed({\n  get: () => selectionDemo.mail && selectionDemo.message,\n  set: (value: boolean) => { selectionDemo.mail = value; selectionDemo.message = value },\n})\nconst someNotifications = computed(() => selectionDemo.mail !== selectionDemo.message)\nfunction resetSelectionDemo() {\n  Object.assign(selectionDemo, { scope: 'mine', enabled: true, mail: true, message: false })\n}\n<\/script>\n\n<template>\n<div style=\"display: flex; gap: var(--lucky-space-24)\">\n            <div style=\"display: flex; flex-direction: column; gap: var(--lucky-space-8)\">\n              <span class=\"demo-label\">复选框<span class=\"demo-label__meta\">多选与半选</span></span>\n              <LuckyCheckbox v-model=\"allNotifications\" :indeterminate=\"someNotifications\">全选通知方式</LuckyCheckbox>\n              <LuckyCheckbox v-model=\"selectionDemo.mail\">邮件通知</LuckyCheckbox>\n              <LuckyCheckbox v-model=\"selectionDemo.message\">站内消息</LuckyCheckbox>\n              <LuckyCheckbox :model-value=\"false\" disabled>禁用</LuckyCheckbox>\n              <LuckyCheckbox :model-value=\"true\" disabled>选中禁用</LuckyCheckbox>\n            </div>\n            <div style=\"display: flex; flex-direction: column; gap: var(--lucky-space-8)\">\n              <span class=\"demo-label\">单选框<span class=\"demo-label__meta\">互斥选项</span></span>\n              <LuckyRadioGroup v-model=\"selectionDemo.scope\" aria-label=\"任务范围\">\n                <LuckyRadio value=\"mine\">我的任务</LuckyRadio>\n                <LuckyRadio value=\"team\">团队任务</LuckyRadio>\n                <LuckyRadio value=\"all\" disabled>全部任务</LuckyRadio>\n              </LuckyRadioGroup>\n            </div>\n            <div style=\"display: flex; flex-direction: column; gap: var(--lucky-space-8)\">\n              <span class=\"demo-label\">开关<span class=\"demo-label__meta\">即时切换</span></span>\n              <LuckySwitch v-model=\"selectionDemo.enabled\" aria-label=\"启用通知\" active-text=\"启用\" />\n              <LuckySwitch :model-value=\"false\" disabled aria-label=\"停用通知\" />\n            </div>\n          </div>\n  <LuckyButton @click=\"resetSelectionDemo\">重置</LuckyButton>\n</template>"

const dialogOpen = ref(false)
const dirtyDialogOpen = ref(false)
const activeSection = ref('overview')
const copiedToken = ref('')
const copyAnnouncement = ref('')
const searchOpen = ref(false)
const searchQuery = ref('')
const searchActiveIndex = ref(0)
const searchDialogRef = ref<HTMLDialogElement | null>(null)
const searchInputRef = ref<HTMLInputElement | null>(null)
const mobileNavRef = ref<HTMLDetailsElement | null>(null)
const patternFrameRef = ref<HTMLElement | null>(null)
const patternContentRef = ref<HTMLElement | null>(null)
const patternPreviewOpen = ref(false)
const detailPreviewOpen = ref(false)
const demoActive = ref(false)
const reviewOpen = ref(false)
const previewStorageKey = 'lucky-pattern-preview'
const savePreviewState = (page: 'list' | 'detail' | null) => {
  try {
    if (page) sessionStorage.setItem(previewStorageKey, JSON.stringify({ page, recordKey: detailRecordKey.value, demoActive: demoActive.value, reviewOpen: reviewOpen.value }))
    else sessionStorage.removeItem(previewStorageKey)
  } catch { /* Preview remains usable when session storage is unavailable. */ }
}
const handleDetailPreviewChange = (open: boolean, preserveReview = false) => {
  detailPreviewOpen.value = open
  if (!open && !preserveReview) demoActive.value = false
  savePreviewState(open ? 'detail' : null)
}
const reviewVersion = computed(() => demoActive.value ? 'proposal' : 'baseline')
watch(reviewOpen, open => { if (open) demoActive.value = true }, { flush: 'sync' })
watch(reviewOpen, () => {
  if (patternPreviewOpen.value) savePreviewState('list')
  else if (detailPreviewOpen.value) savePreviewState('detail')
})
watch([reviewOpen, patternMailOpen], ([review, mail]) => {
  if (!review || !mail) {
    pendingMailLocation = false
    reviewMailHighlight.value?.clear()
  }
})
const reviewRequirement = ref<RequirementId>('customer')
const reviewDetailOpen = ref(false)
const patternContentWidth = ref(0)
const patternPreviewTableHeight = ref(640)
let patternLayoutFrame = 0
let sectionSyncFrame = 0
let copyTimer: ReturnType<typeof setTimeout> | undefined
let searchHighlightTimer: ReturnType<typeof setTimeout> | undefined
let searchHighlightElement: HTMLElement | null = null
let searchHighlightHadTabIndex = true
let patternResizeObserver: ResizeObserver | undefined
let billDetailLoadObserver: IntersectionObserver | undefined
let patternLoadingTimer: ReturnType<typeof setTimeout> | undefined
let patternQueryGeneration = 0
let previewReturnFocus: HTMLElement | null = null
let previewReturnScroll = { left: 0, top: 0 }
let searchReturnFocus: HTMLElement | null = null
const savedDemoConfiguration = reactive({ scope: 'mine', enabled: true })
const demoConfigurationNotice = ref('')
const formState = reactive({
  name: '',
  email: '',
  region: '',
  enabled: true,
  scope: 'mine',
})


const demoConfigurationDirty = computed(() => formState.scope !== savedDemoConfiguration.scope || formState.enabled !== savedDemoConfiguration.enabled)
function openDemoConfiguration() {
  Object.assign(formState, savedDemoConfiguration)
  demoConfigurationNotice.value = ''
  dialogOpen.value = true
}
function requestDemoConfigurationClose() {
  if (demoConfigurationDirty.value) dirtyDialogOpen.value = true
  else dialogOpen.value = false
}
async function discardDemoConfiguration() {
  Object.assign(formState, savedDemoConfiguration)
  dirtyDialogOpen.value = false
  await nextTick()
  dialogOpen.value = false
}
function saveDemoConfiguration() {
  Object.assign(savedDemoConfiguration, { scope: formState.scope, enabled: formState.enabled })
  dialogOpen.value = false
  demoConfigurationNotice.value = '配置已保存在本次演示中，未连接服务，刷新后恢复默认值'
}

const statuses: Array<{ status: LuckyStatus; label: string }> = [
  { status: 'success', label: '已完成' },
  { status: 'warning', label: '待处理' },
  { status: 'danger', label: '异常' },
  { status: 'info', label: '进行中' },
  { status: 'pending', label: '待确认' },
  { status: 'neutral', label: '已关闭' },
  { status: 'progress', label: '处理中' },
]

type PatternRecord = {
  key: string
  bill: string
  bookingNo: string
  billKind: '主单' | '子单' | '单票' | '合票'
  exceptionDetail: string
  cutoff: string
  cutoffSecondary: string
  orderType: string
  tag: string[]
  status: LuckyStatus
  statusKey: string
  statusChildKey: string
  statusLabel: string
  exception: string
  mergeType: string
  mergeNo: string
  content: string
  contentSource?: 'msk-template'
  templateIssues?: import('./pages/bill-detail/bill-detail-record').BillTemplateIssue[]
  preReview?: PreReviewMock
  portConflictResolved?: boolean
  preReviewSubmitted?: boolean
  carrierConfirmed?: boolean
  savedFieldIssues?: readonly string[]
  attachment: string
  principal: string
  customer: string
  customerEmail: string
  carrier: string
  origin: string
  destination: string
  placeOfReceipt: string
  placeOfDelivery: string
  containerSubmitted: string
  containerTotal: string
  createType: string
  workOrder: string
  relatedOrder: string
  relatedVgm: string
  createdAt: string
  handler: string
  updatedAt: string
  updater: string
  closeReason: string
  note: string
  feedback: string
  detailDraft?: string
  hasVgm: boolean
  mailUpdated: boolean
  mailUpdateCount: number
  cutoffWithin5h: boolean
}

const patternRecordDefaults: Omit<PatternRecord, 'key'> = {
  bill: 'COSU69273·10507',
  bookingNo: 'BK-270529220',
  billKind: '单票',
  exceptionDetail: '',
  cutoff: '2026-04-25 13:00',
  cutoffSecondary: '',
  orderType: '邮件',
  tag: [],
  status: 'warning',
  statusKey: 'pending',
  statusChildKey: '',
  statusLabel: '待处理',
  exception: '—',
  mergeType: '—',
  mergeNo: '—',
  content: 'MBL正式提单 · MSK · 270529220',
  attachment: '附件',
  principal: '周敏',
  customer: '全球捷运',
  customerEmail: 'mqmwfoq@189.cn',
  carrier: 'MSK',
  origin: 'NINGBO,\nCHINA',
  destination: 'COCHIN,\nINDIA',
  placeOfReceipt: '',
  placeOfDelivery: '',
  containerSubmitted: '0',
  containerTotal: '3',
  createType: '附件',
  workOrder: '2809',
  relatedOrder: 'WO-270529220',
  relatedVgm: 'COSU6927319270',
  createdAt: '2026-04-25 09:46',
  handler: '吴磊',
  updatedAt: '2026-04-25 06:38',
  updater: '黄健',
  closeReason: '—',
  note: '备注',
  feedback: '反馈',
  hasVgm: true,
  mailUpdated: false,
  mailUpdateCount: 0,
  cutoffWithin5h: false,
}

const patternStatusChildKeysByStatus: Record<string, string[]> = {
  pending: ['pending-review', 'preview-pending', 'carrier-pending'],
  exception: [
    'preview-submit-exception',
    'preview-compare-exception',
    'carrier-submit-exception',
    'draft-exception',
    'copy-exception',
  ],
  system: ['preview-processing', 'carrier-processing'],
}

const patternStatusChildLabels: Record<string, string> = {
  'pending-review': '待处理',
  'preview-pending': '待生成预览件',
  'carrier-pending': '待提交船公司',
  'preview-submit-exception': '预览件提交异常',
  'preview-compare-exception': '预览件对比异常',
  'carrier-submit-exception': '提交船公司异常',
  'draft-exception': '草稿异常',
  'copy-exception': 'COPY件异常',
  'preview-processing': '提交预览件中',
  'carrier-processing': '提交船公司中',
}

const makePatternRecord = (
  key: string,
  overrides: Partial<Omit<PatternRecord, 'key'>> = {},
): PatternRecord => {
  const statusKeyByTone: Record<LuckyStatus, string> = {
    success: 'vc',
    warning: 'pending',
    danger: 'exception',
    info: 'carrier',
    pending: 'draft',
    neutral: 'closed',
    progress: 'system',
  }
  const statusLabelByKey: Record<string, string> = {
    pending: '待处理',
    exception: '异常',
    system: '系统处理中',
    carrier: '已提交船公司',
    draft: '草稿已出',
    vc: 'VC已出',
    closed: '已关闭',
  }
  const merged = { key, ...patternRecordDefaults, ...overrides }
  const statusKey = overrides.statusKey ?? statusKeyByTone[merged.status]
  const childKeys = patternStatusChildKeysByStatus[statusKey] ?? []
  const childSequence = Number(key.match(/\d+/)?.[0] ?? key.length)
  return {
    ...merged,
    statusKey,
    statusChildKey:
      overrides.statusChildKey ?? (childKeys.length ? childKeys[childSequence % childKeys.length] : ''),
    statusLabel: overrides.statusLabel ?? statusLabelByKey[statusKey] ?? '待处理',
  }
}

const patternRecordSeeds: PatternRecord[] = [
  makePatternRecord('row-1', {
    orderType: '邮件',
    tag: ['需关注'],
    exception: '工单异常',
    mergeType: '合单',
    mergeNo: '260416123···',
    content: '提单内容测试提单内容测试提单内容测试提单内容测试内容测试',
    customer: '志邦',
    customerEmail: 'mdyujjrfefkp@sogou.com',
    carrier: 'COSCO',
    workOrder: '2809',
    mailUpdated: true,
    cutoffWithin5h: true,
  }),
  makePatternRecord('row-2', {
    cutoffSecondary: '剩余14天6时43分',
    status: 'pending',
    customer: '速恒',
    workOrder: '2889',
    orderType: '文件',
    createType: '邮件',
    hasVgm: false,
  }),
  makePatternRecord('row-3', {
    status: 'progress',
    customer: '全球捷运',
    customerEmail: 'mqmwfoq@189.cn',
    workOrder: '2846',
    handler: '黄健',
    orderType: '邮件',
    createType: '邮件',
    mailUpdated: true,
    mailUpdateCount: 4,
    cutoffWithin5h: true,
  }),
  makePatternRecord('row-4', {
    billKind: '单票',
    mergeType: '单票',
    cutoff: '2026-04-25 17:00',
    status: 'danger',
    exception: '提单重复',
    customer: '全球捷运',
    workOrder: '2848',
    handler: '黄健',
    tag: ['测试标签'],
    mailUpdated: true,
  }),
  makePatternRecord('row-5', {
    cutoff: '2026-04-25 17:00',
    status: 'danger',
    exception: '提单号异常',
    customer: '全球捷运',
    workOrder: '2848',
    handler: '黄健',
    orderType: '文件',
    createType: '邮件',
    hasVgm: false,
  }),
  makePatternRecord('row-6', {
    cutoff: '2026-04-25 17:00',
    status: 'progress',
    exception: '提单号异常',
    customer: '全球捷运',
    workOrder: '2848',
    handler: '黄健',
    mailUpdated: true,
  }),
  makePatternRecord('row-7', {
    contentSource: 'msk-template',
    cutoff: '2026-04-25 17:00',
    status: 'warning',
    exception: '提单号异常',
    customer: '全球捷运',
    workOrder: '2848',
    handler: '黄健',
    createType: '邮件',
    cutoffWithin5h: true,
  }),
  makePatternRecord('row-8', {
    contentSource: 'msk-template',
    cutoff: '2026-04-25 17:00',
    status: 'info',
    customer: '全球捷运',
    workOrder: '2848',
    handler: '黄健',
    orderType: '文件',
    createType: '邮件',
    hasVgm: false,
  }),
  makePatternRecord('row-9', {
    cutoff: '2026-04-25 17:00',
    status: 'progress',
    customer: '速恒',
    workOrder: '2888',
    handler: '黄健',
    mailUpdated: true,
  }),
  makePatternRecord('row-10', {
    cutoff: '2026-04-25 17:00',
    status: 'success',
    carrierConfirmed: true,
    customer: '全球捷运',
    workOrder: '2848',
    handler: '黄健',
    cutoffWithin5h: true,
  }),
  makePatternRecord('row-11', {
    cutoff: '2026-04-25 17:00',
    status: 'progress',
    customer: '全球捷运',
    workOrder: '2848',
    handler: '黄健',
    orderType: '文件',
    createType: '邮件',
  }),
  makePatternRecord('row-12', {
    cutoff: '2026-04-25 17:00',
    status: 'neutral',
    customer: '全球捷运',
    workOrder: '2848',
    handler: '黄健',
    closeReason: '已关闭',
    hasVgm: false,
  }),
  makePatternRecord('row-13', {
    cutoff: '2026-04-25 17:00',
    status: 'success',
    customer: '全球捷运',
    workOrder: '2848',
    handler: '黄健',
    closeReason: '已关闭',
    orderType: '文件',
    createType: '邮件',
  }),
  makePatternRecord('row-14', {
    bill: 'COSU65073·19270',
    cutoff: '2026-04-25 17:00',
    status: 'neutral',
    customer: '全球捷运',
    workOrder: '2848',
    handler: '黄健',
    closeReason: '已关闭',
    hasVgm: false,
  }),
]

const patternStatusChildSequences: Record<string, number> = {}
// Fixed sample clock keeps dates, countdowns and cutoff filters reproducible.
const patternSampleTime = '2026-04-25 12:00'
// Agent examples belong to individual records, not to the repeating list seeds.
const submitReadyFixture = {
  carrier: 'COSCO', contentSource: undefined, statusChildKey: 'preview-pending', statusLabel: '待生成预览件',
  exception: '—', mergeType: '单票', mergeNo: '—', placeOfReceipt: 'NINGBO, CHINA', placeOfDelivery: 'COCHIN, INDIA',
} satisfies Partial<PatternRecord>
const patternPreReviewFixtures: Partial<Record<string, Partial<PatternRecord>>> = {
  'row-1': { mergeNo: 'COSU69273·10507\nCOSU69274·10508\nCOSU69275·10509', preReview: { request: {
    sentAt: '10:20', material: '装箱清单', response: { channel: '补充邮件', receivedAt: '10:48', text: '已收到，我再找仓库确认。' },
  } } },
  'row-8': {
    status: 'warning', statusKey: 'pending', statusChildKey: 'pending-review', statusLabel: '待处理',
    templateIssues: [
      { type: '表单校验', field: '申报域', description: '申报区域不一致：船司场景 US，表单区域为空' },
      { type: '表单校验', field: '卸货港', description: '字段不匹配当前表单下拉值：YANGON' },
    ],
  },
  'row-15': { destination: portReviewSample.original, placeOfReceipt: 'NINGBO, CHINA', placeOfDelivery: portReviewSample.original, preReview: { portConflict: true } },
  'row-21': { ...submitReadyFixture, preReview: { materialsComplete: true, checkedAt: '11:46' } },
  'row-17': { billKind: '子单', mergeType: '拆单' },
  'row-20': { billKind: '单票', mergeType: '单票' },
  'row-29': { ...submitReadyFixture, preReview: {
    materialsComplete: true, checkedAt: '11:53', request: {
      sentAt: '10:15', material: '货描确认', response: { channel: '补充邮件', receivedAt: '11:42', text: '请按以下货描出单：\n货描：EMBEDDED STAINLESS STEEL PLATE' },
    },
  } },
}
const completePatternSample = (seed: PatternRecord, index: number): PatternRecord => {
  const cutoff = seed.cutoffWithin5h ? '2026-04-25 13:00' : index % 4 === 3 ? '2026-04-24 09:00' : '2026-04-26 17:00'
  const hoursRemaining = (Date.parse(cutoff.replace(' ', 'T')) - Date.parse(patternSampleTime.replace(' ', 'T'))) / 3600000
  const mailUpdateCount = seed.orderType === '邮件' && seed.mailUpdated ? [4, 12, 128][index % 3] : 0
  const defaultBillKind = (['单票', '主单', '子单', '合票'] as const)[index % 4]
  const billKind = seed.mergeType === '合单' ? '合票'
    : seed.mergeType === '单票' ? '单票'
      : seed.mergeType === '拆单' ? seed.billKind === '主单' || seed.billKind === '子单' ? seed.billKind : defaultBillKind === '合票' || defaultBillKind === '单票' ? '主单' : defaultBillKind
        : defaultBillKind
  const mergeType = billKind === '合票' ? '合单' : billKind === '单票' ? '单票' : '拆单'
  return {
    ...seed,
    tag: [...seed.tag],
    cutoff,
    cutoffSecondary: hoursRemaining <= 0 ? '截单已超时' : `剩余${hoursRemaining}小时`,
    billKind,
    mergeType,
    exceptionDetail: seed.statusKey === 'exception'
      ? `提单补料过程中检测到箱号无法完全匹配：数量不匹配，任务 ${seed.containerTotal} 个，SI ${Math.max(0, Number(seed.containerTotal) - 1)} 个。请核对委托正文与附件中的箱号。`
      : seed.exception !== '—' ? `${seed.exception}：请核对提单号、船公司及关联委托信息后重新处理。` : '',
    cutoffWithin5h: hoursRemaining > 0 && hoursRemaining <= 5,
    mailUpdateCount,
    mailUpdated: mailUpdateCount > 0,
    createdAt: `2026-04-24 ${String(8 + index % 10).padStart(2, '0')}:30`,
    updatedAt: `2026-04-25 ${String(9 + index % 3).padStart(2, '0')}:20`,
    content: [
      `MBL 正式提单 · ${seed.carrier} · ${seed.bookingNo}`,
      `提单资料校对 · 收发通信息确认 · ${seed.carrier}`,
      `出口委托 · ${seed.origin.split(',')[0]} → ${seed.destination.split(',')[0]} · 附装箱清单与补料文件`,
    ][index % 3],
    note: index % 5 === 0 ? '客户要求出单前确认收货人信息' : '—',
    feedback: index % 7 === 0 && !seed.preReview?.materialsComplete ? '等待客户确认' : '—',
  }
}
const patternRecords = reactive<PatternRecord[]>(Array.from({ length: 33 }, (_, index) => {
  const seed = patternRecordSeeds[index % patternRecordSeeds.length]
  const sequence = String(index + 1).padStart(2, '0')
  const childKeys = patternStatusChildKeysByStatus[seed.statusKey] ?? []
  const childIndex = patternStatusChildSequences[seed.statusKey] ?? 0
  patternStatusChildSequences[seed.statusKey] = childIndex + 1
  const statusChildKey = childKeys.length ? childKeys[childIndex % childKeys.length] : seed.statusChildKey
  return completePatternSample({
    ...seed,
    key: `row-${index + 1}`,
    bill: index === 13 ? seed.bill : `COSU${69273 + index}·${10507 + index}`,
    bookingNo: `BK-2705292${sequence}`,
    workOrder: String(2900 + index),
    relatedOrder: `WO-2705292${sequence}`,
    statusChildKey,
    statusLabel: patternStatusChildLabels[statusChildKey] ?? seed.statusLabel,
    ...patternPreReviewFixtures[`row-${index + 1}`],
  }, index)
}))

const vgmRecordSeeds: PatternRecord[] = [
  makePatternRecord('vgm-1', {
    workOrder: '3101',
    bill: 'COSU69273·10507',
    bookingNo: 'BK-270529220',
    orderType: '文件',
    status: 'warning',
    statusKey: 'ready',
    statusLabel: '待提交',
    exception: '—',
    principal: '周敏',
    containerSubmitted: '0',
    containerTotal: '3',
    createType: '邮件',
  }),
  makePatternRecord('vgm-2', {
    workOrder: '3102',
    bill: 'MSKU72841·09216',
    bookingNo: 'BK-728419210',
    orderType: '邮件',
    status: 'warning',
    statusKey: 'pending',
    statusLabel: '待处理',
    principal: '李青',
    containerSubmitted: '0',
    containerTotal: '2',
    handler: 'ai-service',
  }),
  makePatternRecord('vgm-3', {
    workOrder: '3103',
    bill: 'COSU61082·77410',
    bookingNo: 'BK-610827741',
    orderType: '文件',
    status: 'info',
    statusKey: 'submitting',
    statusLabel: '提交中',
    principal: '安琪',
    containerSubmitted: '1',
    containerTotal: '4',
    handler: 'ai-service',
  }),
  makePatternRecord('vgm-4', {
    workOrder: '3104',
    bill: 'MSCU48210·18390',
    bookingNo: 'BK-482101839',
    orderType: '邮件',
    status: 'danger',
    statusKey: 'failed',
    statusLabel: '提交失败',
    exception: 'VGM 校验失败',
    principal: '孙越',
    containerSubmitted: '0',
    containerTotal: '1',
  }),
  makePatternRecord('vgm-5', {
    workOrder: '3105',
    bill: 'OOLU88021·44271',
    bookingNo: 'BK-880214427',
    orderType: '文件',
    status: 'danger',
    statusKey: 'partial',
    statusLabel: '部分提交失败',
    principal: '叶晨',
    containerSubmitted: '2',
    containerTotal: '3',
  }),
  makePatternRecord('vgm-6', {
    workOrder: '3106',
    bill: 'COSU92018·77102',
    bookingNo: 'BK-920187710',
    orderType: '邮件',
    status: 'success',
    statusKey: 'submitted',
    statusLabel: '已提交',
    principal: '何露',
    containerSubmitted: '2',
    containerTotal: '2',
  }),
  makePatternRecord('vgm-7', {
    workOrder: '3107',
    bill: 'MSKU31008·20918',
    bookingNo: 'BK-310082091',
    orderType: '文件',
    status: 'neutral',
    statusKey: 'closed',
    statusLabel: '已关闭',
    closeReason: '客户取消',
    principal: '徐可',
    containerSubmitted: '0',
    containerTotal: '2',
  }),
]

const vgmRecords = reactive<PatternRecord[]>(Array.from({ length: 26 }, (_, index) => {
  const seed = vgmRecordSeeds[index % vgmRecordSeeds.length]
  const sequence = String(index + 1).padStart(2, '0')
  return completePatternSample({
    ...seed,
    key: `vgm-row-${index + 1}`,
    bill: index < vgmRecordSeeds.length ? seed.bill : `${seed.bill.split('·')[0]}·${77100 + index}`,
    bookingNo: index < vgmRecordSeeds.length ? seed.bookingNo : `BK-${8802100 + index}`,
    workOrder: String(3101 + index),
    relatedOrder: `WO-${310100 + index}`,
  }, index)
}))

const patternTagOptions = [...new Set([
  ...patternRecords.flatMap((row) => row.tag),
  ...vgmRecords.flatMap((row) => row.tag),
])]

type PatternColumnProfile = 'bill-receive' | 'vgm-submit'
type PatternColumnDefinition = {
  key: string
  prop?: keyof PatternRecord
  label: string
  width: number
  sortable?: boolean
  fixedRight?: boolean
}
type PatternColumnPreference = PatternColumnDefinition & {
  visible: boolean
  fixedLeft: boolean
}

const patternLeftFixedLimit = 5
const patternColumnMinimumWidth = 40
const patternColumnDefinitions: Record<PatternColumnProfile, PatternColumnDefinition[]> = {
  'bill-receive': [
    { key: 'bill', prop: 'bill', label: '提单号', width: 224 },
    { key: 'cutoff', prop: 'cutoff', label: '截单时间', width: 150, sortable: true },
    { key: 'orderType', prop: 'orderType', label: '委托类型', width: 88 },
    { key: 'tag', prop: 'tag', label: '标签', width: 112 },
    { key: 'status', prop: 'statusLabel', label: '委托状态', width: 180 },
    { key: 'exception', prop: 'exception', label: '工单异常', width: 144 },
    { key: 'relatedBill', label: '关联单号', width: 224 },
    { key: 'content', prop: 'content', label: '委托内容', width: 320 },
    { key: 'attachment', prop: 'attachment', label: '附件', width: 96 },
    { key: 'customer', prop: 'customer', label: '委托客户', width: 190 },
    { key: 'carrier', prop: 'carrier', label: '船公司', width: 100 },
    { key: 'origin', prop: 'origin', label: '装货港', width: 200 },
    { key: 'destination', prop: 'destination', label: '卸货港', width: 200 },
    { key: 'createType', prop: 'createType', label: '建单类型', width: 100 },
    { key: 'workOrder', prop: 'workOrder', label: '委托工单', width: 90 },
    { key: 'relatedVgm', prop: 'relatedVgm', label: '关联VGM单据', width: 200 },
    { key: 'createdAt', prop: 'createdAt', label: '创建时间', width: 150, sortable: true },
    { key: 'handler', prop: 'handler', label: '处理人', width: 80 },
    { key: 'updatedAt', prop: 'updatedAt', label: '更新时间', width: 150, sortable: true },
    { key: 'updater', prop: 'updater', label: '更新人', width: 80 },
    { key: 'closeReason', prop: 'closeReason', label: '关闭原因', width: 120 },
    { key: 'note', prop: 'note', label: '备注', width: 200 },
    { key: 'feedback', prop: 'feedback', label: '反馈', width: 200 },
    { key: 'action', label: '操作', width: 80, fixedRight: true },
  ],
  'vgm-submit': [
    { key: 'workOrder', prop: 'workOrder', label: '委托工单', width: 90 },
    { key: 'orderType', prop: 'orderType', label: '委托类型', width: 88 },
    { key: 'status', prop: 'statusLabel', label: '委托状态', width: 180 },
    { key: 'exception', prop: 'exception', label: '工单异常', width: 144 },
    { key: 'bill', prop: 'bill', label: '提单号 · 订舱号', width: 160 },
    { key: 'content', prop: 'content', label: '委托内容', width: 320 },
    { key: 'principal', prop: 'principal', label: '委托人', width: 80 },
    { key: 'carrier', prop: 'carrier', label: '船公司', width: 100 },
    { key: 'containerSubmitted', prop: 'containerSubmitted', label: '提交箱量 / 总箱量', width: 152 },
    { key: 'attachment', prop: 'attachment', label: '附件', width: 96 },
    { key: 'relatedOrder', prop: 'relatedOrder', label: '关联提单工作单', width: 140 },
    { key: 'customer', prop: 'customer', label: '委托客户', width: 190 },
    { key: 'closeReason', prop: 'closeReason', label: '关闭原因', width: 120 },
    { key: 'createdAt', prop: 'createdAt', label: '创建时间', width: 150, sortable: true },
    { key: 'updatedAt', prop: 'updatedAt', label: '更新时间 · 更新人', width: 230, sortable: true },
    { key: 'handler', prop: 'handler', label: '处理人', width: 80 },
    { key: 'action', label: '操作', width: 80, fixedRight: true },
  ],
}

const createPatternColumnPreferences = (profile: PatternColumnProfile) =>
  patternColumnDefinitions[profile].map((column, index) => ({
    ...column,
    visible: true,
    fixedLeft: !column.fixedRight && index < patternLeftFixedLimit,
  }))

const clonePatternColumnPreferences = (columns: PatternColumnPreference[]) =>
  columns.map((column) => ({ ...column }))

const patternColumnPreferences = reactive<Record<PatternColumnProfile, PatternColumnPreference[]>>({
  'bill-receive': createPatternColumnPreferences('bill-receive'),
  'vgm-submit': createPatternColumnPreferences('vgm-submit'),
})
const patternColumnSettingsOpen = ref(false)
const patternColumnSettingsProfile = ref<PatternColumnProfile>('bill-receive')
const patternColumnDraft = ref<PatternColumnPreference[]>([])
const draggingPatternColumnKey = ref('')
const patternFixedColumnQueue = ref<string[]>([])

const activePatternColumnProfile = computed<PatternColumnProfile>(() =>
  patternPrimaryTab.value === 'vgm-submit' ? 'vgm-submit' : 'bill-receive',
)

const patternVisibleColumns = computed(() => {
  let fixedRank = 0
  return patternColumnPreferences[activePatternColumnProfile.value]
    .filter((column) => column.visible || column.fixedRight)
    .map((column) => {
      if (column.fixedRight) return { ...column, fixed: 'right' as const }
      if (column.fixedLeft && fixedRank < patternLeftFixedLimit) {
        fixedRank += 1
        return { ...column, fixed: 'left' as const }
      }
      return { ...column, fixed: undefined }
    })
})

const patternColumnSettingsVisible = computed(() =>
  patternColumnDraft.value.filter((column) => !column.fixedRight && column.visible),
)
const patternColumnSettingsHidden = computed(() =>
  patternColumnDraft.value.filter((column) => !column.fixedRight && !column.visible),
)

const formatPatternCellValue = (value: unknown) => value == null || value === '' || value === '—' ? '-' : value
const getPatternColumnValue = (row: PatternRecord, prop?: keyof PatternRecord) =>
  formatPatternCellValue(prop ? row[prop] : undefined)

type PatternQuerySnapshot = {
  filters: PatternFilters
  company: string[]
  createdAt: [string, string] | null
  hasVgm: boolean
  mailUpdated: boolean
  cutoff5h: boolean
}

type PatternQueryGroup = {
  id: string
  name: string
  tab: string
  snapshot: PatternQuerySnapshot
}

type PatternStatusDefinition = {
  value: string
  label: string
  children?: readonly PatternStatusChildDefinition[]
}

type PatternStatusChildDefinition = {
  value: string
  label: string
  matches: (row: PatternRecord) => boolean
}

const patternPendingStatusChildren: readonly PatternStatusChildDefinition[] = [
  {
    value: 'pending-review',
    label: '待处理',
    matches: (row) => row.statusKey === 'pending' && row.statusChildKey === 'pending-review',
  },
  {
    value: 'preview-pending',
    label: '待生成预览件',
    matches: (row) => row.statusKey === 'pending' && row.statusChildKey === 'preview-pending',
  },
  {
    value: 'carrier-pending',
    label: '待提交船司',
    matches: (row) => row.statusKey === 'pending' && row.statusChildKey === 'carrier-pending',
  },
]

const patternExceptionStatusChildren: readonly PatternStatusChildDefinition[] = [
  {
    value: 'preview-submit-exception',
    label: '预览件提交异常',
    matches: (row) =>
      row.statusKey === 'exception' && row.statusChildKey === 'preview-submit-exception',
  },
  {
    value: 'preview-compare-exception',
    label: '预览件对比异常',
    matches: (row) =>
      row.statusKey === 'exception' && row.statusChildKey === 'preview-compare-exception',
  },
  {
    value: 'carrier-submit-exception',
    label: '提交船公司异常',
    matches: (row) =>
      row.statusKey === 'exception' && row.statusChildKey === 'carrier-submit-exception',
  },
  {
    value: 'draft-exception',
    label: '草稿异常',
    matches: (row) => row.statusKey === 'exception' && row.statusChildKey === 'draft-exception',
  },
  {
    value: 'copy-exception',
    label: 'COPY件异常',
    matches: (row) => row.statusKey === 'exception' && row.statusChildKey === 'copy-exception',
  },
]

const patternSystemStatusChildren: readonly PatternStatusChildDefinition[] = [
  {
    value: 'preview-processing',
    label: '生成预览件中',
    matches: (row) => row.statusKey === 'system' && row.statusChildKey === 'preview-processing',
  },
  {
    value: 'carrier-processing',
    label: '提交船公司中',
    matches: (row) => row.statusKey === 'system' && row.statusChildKey === 'carrier-processing',
  },
]

const patternStatusDefinitions: Record<string, PatternStatusDefinition[]> = {
  'bill-receive': [
    {
      value: 'pending',
      label: '待处理',
      children: [
        ...patternPendingStatusChildren.map((child) =>
          child.value === 'carrier-pending' ? { ...child, label: '待提交船公司' } : child,
        ),
        ...patternExceptionStatusChildren.slice(0, 3),
      ],
    },
    {
      value: 'system',
      label: '系统处理中',
      children: patternSystemStatusChildren.map((child) =>
        child.value === 'preview-processing' ? { ...child, label: '提交预览件中' } : child,
      ),
    },
    { value: 'exception', label: '出单异常', children: patternExceptionStatusChildren.slice(3) },
    { value: 'carrier', label: '已提交船公司' },
    { value: 'draft', label: '草稿已出' },
    { value: 'vc', label: 'VC已出' },
    { value: 'closed', label: '已关闭' },
  ],
  'all-mail': [
    { value: 'pending', label: '待处理', children: patternPendingStatusChildren },
    { value: 'exception', label: '异常', children: patternExceptionStatusChildren },
    { value: 'system', label: '系统处理中', children: patternSystemStatusChildren },
    { value: 'carrier', label: '已提交船公司' },
    { value: 'draft', label: '草稿已出' },
    { value: 'vc', label: 'VC已出' },
    { value: 'closed', label: '已关闭' },
  ],
  'file-order': [
    { value: 'pending', label: '待处理', children: patternPendingStatusChildren },
    { value: 'exception', label: '异常', children: patternExceptionStatusChildren },
    { value: 'system', label: '系统处理中', children: patternSystemStatusChildren },
    { value: 'carrier', label: '已提交船公司' },
    { value: 'draft', label: '草稿已出' },
    { value: 'vc', label: 'VC已出' },
    { value: 'closed', label: '已关闭' },
  ],
  'vgm-submit': [
    { value: 'pending', label: '待处理' },
    { value: 'ready', label: '待提交' },
    { value: 'submitting', label: '提交中' },
    { value: 'failed', label: '提交失败' },
    { value: 'partial', label: '部分提交失败' },
    { value: 'submitted', label: '已提交' },
    { value: 'closed', label: '已关闭' },
  ],
}

const clonePatternFilters = (source: PatternFilters): PatternFilters => ({ ...source })
const createPatternQuerySnapshot = (): PatternQuerySnapshot => ({
  filters: clonePatternFilters(patternFilters),
  company: [...patternCompany.value],
  createdAt: patternCreatedAt.value ? [...patternCreatedAt.value] as [string, string] : null,
  hasVgm: patternHasVgm.value,
  mailUpdated: patternMailUpdated.value,
  cutoff5h: patternCutoff5h.value,
})
const patternApplied = ref<PatternQuerySnapshot>(createPatternQuerySnapshot())
const patternSavedGroups = ref<PatternQueryGroup[]>([
  'Mary昨天待处理的提单...',
  '我今天要关注的截单',
  '本周已完成提单',
  '重点客户重点跟进提单',
].map((name, index) => ({
  id: `pattern-group-${index + 1}`,
  name,
  tab: 'bill-receive',
  snapshot: createPatternQuerySnapshot(),
})))
patternActiveGroupId.value = patternSavedGroups.value[0]?.id ?? ''
const patternVisibleGroups = computed(() =>
  patternSavedGroups.value.filter((group) => group.tab === patternPrimaryTab.value),
)
const patternKeywordDrafting = ref(false)
const patternKeywordInput = ref<InstanceType<typeof PatternKeywordInput> | null>(null)
const patternDirty = computed(
  () => patternKeywordDrafting.value || JSON.stringify(createPatternQuerySnapshot()) !== JSON.stringify(patternApplied.value),
)
const patternTabRows = computed(() => {
  if (patternPrimaryTab.value === 'vgm-submit') return vgmRecords
  if (patternPrimaryTab.value === 'all-mail') return patternRecords.filter((row) => row.orderType === '邮件')
  if (patternPrimaryTab.value === 'file-order') return patternRecords.filter((row) => row.orderType === '文件')
  return patternRecords
})
const patternLatestUpdatedAt = computed(() =>
  patternTabRows.value.reduce((latest, row) => (row.updatedAt > latest ? row.updatedAt : latest), ''),
)
const dayDifference = (later: string, earlier: string) => {
  const laterDate = new Date(`${later.slice(0, 10)}T00:00:00`)
  const earlierDate = new Date(`${earlier.slice(0, 10)}T00:00:00`)
  return Math.round((laterDate.getTime() - earlierDate.getTime()) / 86_400_000)
}
const patternFilterValueMatches = (row: PatternRecord, key: PatternFilterKey, value: string) => {
  const optionValueMap: Record<string, string> = {
    focus: '需关注',
    test: '测试标签',
    global: '全球捷运',
    antai: '安泰',
    merge: '合票',
    single: '单票',
    bill: '提单号异常',
    duplicate: '提单重复',
    HOCHIMINH: 'HO CHI MINH',
    wulei: '吴磊',
    huangjian: '黄健',
  }
  const normalizedValue = optionValueMap[value] ?? value
  if (key === 'tag') return row.tag.includes(normalizedValue)
  if (key === 'customer') return row.customer === normalizedValue
  if (key === 'origin') return row.origin.split(',')[0] === value
  if (key === 'destination') return row.destination.split(',')[0] === normalizedValue
  if (key === 'handler') return row.handler === normalizedValue
  if (key === 'mergeType') return value === 'split' ? row.billKind === '主单' || row.billKind === '子单' : row.billKind === normalizedValue
  if (key === 'exception') return row.exception === normalizedValue
  if (key === 'updated') {
    const days = dayDifference(patternLatestUpdatedAt.value, row.updatedAt)
    if (value === 'today') return days === 0
    if (value === '7d') return days >= 0 && days <= 7
    if (value === '30d') return days >= 0 && days <= 30
  }
  if (key === 'search') {
    const tokens = value
      .toLowerCase()
      .split(/[\s,，;；]+/)
      .filter(Boolean)
    const haystack = [
      row.bill,
      row.bookingNo,
      row.workOrder,
      row.mergeNo,
      row.relatedOrder,
      row.content,
      row.customer,
    ].join(' ').toLowerCase()
    return tokens.length === 0 || tokens.some((token) => haystack.includes(token))
  }
  return true
}
const patternRowsMatchingDraftSnapshot = computed(() => {
  const snapshot = patternApplied.value
  return patternTabRows.value.filter((row) => {
    for (const key of patternFilterKeys) {
      if (!patternVisibleFilters[key]) continue
      const value = snapshot.filters[key]
      if (value && !patternFilterValueMatches(row, key, value)) return false
    }
    if (patternVisibleFilters.company && snapshot.company.length && !snapshot.company.includes(row.carrier)) {
      return false
    }
    if (patternVisibleFilters.createdAt && snapshot.createdAt) {
      const createdDate = row.createdAt.slice(0, 10)
      if (createdDate < snapshot.createdAt[0] || createdDate > snapshot.createdAt[1]) return false
    }
    if (patternVisibleFilters.hasVgm && snapshot.hasVgm && !row.hasVgm) return false
    if (patternVisibleFilters.mailUpdated && snapshot.mailUpdated && !row.mailUpdated) return false
    if (patternVisibleFilters.cutoff5h && snapshot.cutoff5h && !row.cutoffWithin5h) return false
    return true
  })
})
const currentPatternStatusDefinitions = computed(
  () => patternStatusDefinitions[patternPrimaryTab.value] ?? patternStatusDefinitions['bill-receive'],
)
const matchesPatternStatus = (row: PatternRecord, definition: PatternStatusDefinition, tab: string) => {
  if (tab === 'bill-receive' && definition.children) {
    return definition.children.some((child) => child.matches(row))
  }
  return row.statusKey === definition.value
}
const currentPatternStatusChildren = computed(
  () => currentPatternStatusDefinitions.value.find((definition) => definition.value === patternStatus.value)?.children ?? [],
)
const patternStatusChildOptions = computed(() =>
  currentPatternStatusChildren.value
    .map((definition) => ({
      value: definition.value,
      label: definition.label,
      count: patternRowsMatchingDraftSnapshot.value.filter(definition.matches).length,
    }))
    .filter((option) => option.count > 0),
)
const buildPatternStatusOptions = (rows: PatternRecord[], tab: string) => [
  { value: 'all', label: '全部', count: rows.length },
  ...(patternStatusDefinitions[tab] ?? patternStatusDefinitions['bill-receive']).map((definition) => {
    const groupRows = rows.filter((row) => matchesPatternStatus(row, definition, tab))
    return {
      value: definition.value,
      label: definition.label,
      count: groupRows.length,
      unreadCount: groupRows.filter((row) => row.mailUpdated).length,
      children: definition.children
        ?.map((child) => {
          const childRows = groupRows.filter(child.matches)
          return {
            value: child.value,
            label: child.label,
            count: childRows.length,
            unreadCount: childRows.filter((row) => row.mailUpdated).length,
          }
        })
        .filter((child) => child.count > 0),
    }
  }),
]
const navStatusDemoOptions = buildPatternStatusOptions(patternRecords, 'bill-receive')
const navExampleCode = navigationExampleCode(navStatusDemoOptions)
const patternStatusOptions = computed(() =>
  buildPatternStatusOptions(patternRowsMatchingDraftSnapshot.value, patternPrimaryTab.value),
)
const patternNonStatusRows = computed(() => patternRowsMatchingDraftSnapshot.value)
const patternStatusFilteredRows = computed(() => {
  if (patternStatus.value === 'all') return patternNonStatusRows.value
  const definition = currentPatternStatusDefinitions.value.find((item) => item.value === patternStatus.value)
  const statusRows = definition ? patternNonStatusRows.value.filter((row) => matchesPatternStatus(row, definition, patternPrimaryTab.value)) : []
  const selectedChild = currentPatternStatusChildren.value.find(
    (definition) => definition.value === patternStatusChild.value,
  )
  return selectedChild ? statusRows.filter(selectedChild.matches) : statusRows
})
const preReviewEnabled = computed(() => patternPreviewOpen.value && reviewVersion.value === 'proposal' && patternPrimaryTab.value === 'bill-receive')
const preReviewOpen = ref(false)
const preReviewDock = ref<HTMLElement | null>(null)
const preReviewCommand = ref<PreReviewCommand | null>(null)
const preReviewApplied = ref<{ label: string; command: PreReviewCommand; keys: Set<string>; previousPage: number; previousScroll?: { left: number; top: number } }>()
const preReviewRows = computed(() => patternDemoState.value === 'normal' ? patternStatusFilteredRows.value : [])
const preReviewCutoffResults = computed(() => selectPreReviewResults(preReviewRows.value, 'cutoff'))
const preReviewResults = computed(() => preReviewCommand.value === 'cutoff' ? preReviewCutoffResults.value
  : preReviewCommand.value ? selectPreReviewResults(preReviewRows.value, preReviewCommand.value) : [])
const preReviewRisk = computed(() => preReviewCutoffResults.value.some(row => row.sample?.state === 'judgment'))
const preReviewTask = ref<{ rowKey: string; command: PreReviewCommand }>()
const preReviewSession = reactive({ opened: [] as string[], saved: [] as string[], reclassified: [] as string[] })
const preReviewSessionMetrics = computed(() => ({
  opened: preReviewSession.opened.length,
  saved: preReviewSession.saved.length,
  reclassified: preReviewSession.reclassified.length,
}))
let preReviewReturn: { command: PreReviewCommand | null; panelTop: number; tableScroll?: { left: number; top: number } } | undefined

function recordPreReviewSession(kind: 'opened' | 'saved' | 'reclassified', key: string) {
  if (!preReviewSession[kind].includes(key)) preReviewSession[kind].push(key)
}

function clearPreReviewResults(restorePage = true) {
  const applied = preReviewApplied.value
  if (!applied) return
  preReviewApplied.value = undefined
  if (restorePage) {
    patternPage.value = applied.previousPage
    const position = applied.previousScroll
    if (position) void nextTick(() => patternTableShellRef.value?.querySelector<HTMLElement>('.el-scrollbar__wrap')?.scrollTo(position))
  }
}
function applyPreReviewResults() {
  const command = preReviewCommands.find(item => item.key === preReviewCommand.value)
  if (!command || !preReviewResults.value.length) return
  const scroller = patternTableShellRef.value?.querySelector<HTMLElement>('.el-scrollbar__wrap')
  preReviewApplied.value = {
    label: command.label, command: command.key, keys: new Set(preReviewResults.value.map(row => row.key)),
    previousPage: preReviewApplied.value?.previousPage ?? patternPage.value,
    previousScroll: preReviewApplied.value?.previousScroll ?? (scroller ? { left: scroller.scrollLeft, top: scroller.scrollTop } : undefined),
  }
  patternPage.value = 1
  preReviewOpen.value = false
  void nextTick(() => patternFrameRef.value?.querySelector<HTMLElement>('.pattern-pre-review-clear')?.focus({ preventScroll: true }))
}
function closePreReview() {
  preReviewOpen.value = false
  void nextTick(() => patternFrameRef.value?.querySelector<HTMLElement>('.pre-review-trigger button')?.focus({ preventScroll: true }))
}
watch(preReviewEnabled, enabled => { if (!enabled) preReviewOpen.value = false })
watch(demoActive, active => { if (!active) { preReviewTask.value = undefined; preReviewOpen.value = false } })
watch(preReviewOpen, open => { if (open) preReviewCommand.value = null }, { flush: 'sync' })
watch([demoActive, patternPrimaryTab], ([, tab], [, previousTab]) => {
  clearPreReviewResults(tab === previousTab)
  preReviewCommand.value = null
  preReviewReturn = undefined
})
watch([patternApplied, patternStatus, patternStatusChild, patternDemoState], () => clearPreReviewResults(false))

const patternSortedRows = computed(() => {
  const applied = preReviewApplied.value
  let rows = patternStatusFilteredRows.value
  if (applied) {
    const matched = new Set(selectPreReviewResults(rows.filter(row => applied.keys.has(row.key)), applied.command).map(row => row.key))
    rows = rows.filter(row => matched.has(row.key))
  }
  if (!patternSortProp.value || !patternSortOrder.value) return rows
  const direction = patternSortOrder.value === 'ascending' ? 1 : -1
  const field = patternSortProp.value as keyof PatternRecord
  return [...rows].sort((left, right) => {
    const leftValue = String(left[field] ?? '')
    const rightValue = String(right[field] ?? '')
    return leftValue.localeCompare(rightValue, 'zh-CN') * direction
  })
})
const patternTableTotal = computed(() => {
  if (patternDemoState.value === 'empty' || patternDemoState.value === 'permission') return 0
  return patternSortedRows.value.length
})
const patternVisibleRows = computed(() => {
  if (patternDemoState.value === 'empty' || patternDemoState.value === 'permission') return []
  const start = (patternPage.value - 1) * patternPageSize.value
  return patternSortedRows.value.slice(start, start + patternPageSize.value)
})
const patternDemoStateOptions = [
  { value: 'normal', label: '正常结果' },
  { value: 'loading', label: '查询加载' },
  { value: 'empty', label: '空结果' },
  { value: 'error', label: '请求错误' },
  { value: 'permission', label: '无权限' },
] as const

const iconDefaults = {
  size: 16,
  strokeWidth: 1.75,
}

const navigationGroups = [
  {
    label: '开始',
    items: [{ id: 'overview', index: '01', label: '概览', icon: PanelTop }],
  },
  {
    label: '基础',
    items: [{ id: 'foundation', index: '02', label: '基础规范', icon: TableProperties }],
  },
  {
    label: '组件',
    items: [
      { id: 'basic-controls', index: '03', label: '按钮与输入', icon: PencilLine },
      { id: 'component-select', index: '04', label: '选择器', icon: ChevronDown },
      { id: 'selection', index: '05', label: '选择与切换', icon: CheckSquare },
      { id: 'forms', index: '06', label: '表单', icon: List },
      { id: 'feedback', index: '07', label: '状态与反馈', icon: CircleCheck },
      { id: 'navigation', index: '08', label: '导航', icon: ChevronRight },
      { id: 'overlays', index: '09', label: '浮层', icon: PanelsTopLeft },
    ],
  },
  {
    label: '模式',
    items: [
      { id: 'patterns', index: '10', label: '列表范式', icon: Workflow },
      { id: 'pattern-detail', index: '11', label: '详情范式', icon: NotebookPen },
    ],
  },
]

type SearchEntry = {
  title: string
  meta: string
  target: string
  keywords: string
  group: '组件' | 'Token' | '页面范式'
}

const componentSearchEntries: SearchEntry[] = [
  { title: 'LuckyButton', meta: '组件 · 按钮', target: 'component-button', keywords: 'button 按钮 操作', group: '组件' },
  { title: 'LuckySplitButton', meta: '组件 · 分裂按钮', target: 'component-button', keywords: 'split button 查询 分裂', group: '组件' },
  { title: 'LuckyInput', meta: '组件 · 输入框', target: 'component-input', keywords: 'input 输入框 搜索', group: '组件' },
  { title: 'LuckyProductNavigation', meta: '组件 · 产品导航菜单', target: 'component-product-navigation', keywords: '导航菜单 产品导航 menu', group: '组件' },
  { title: 'LuckySelect', meta: '组件 · 选择器', target: 'component-select', keywords: 'select 选择器 下拉', group: '组件' },
  { title: 'LuckyDatePicker', meta: '组件 · 日期选择', target: 'component-select', keywords: 'date picker 日期 范围', group: '组件' },
  { title: 'LuckyFilterGroup', meta: '组件 · 筛选组', target: 'component-select', keywords: 'filter group 筛选 过滤', group: '组件' },
  { title: 'LuckyStatusFilter', meta: '组件 · 状态过滤', target: 'component-status-filter', keywords: 'status filter 状态 过滤', group: '组件' },
  { title: 'LuckyForm', meta: '组件 · 表单', target: 'component-form', keywords: 'form 表单 布局', group: '组件' },
  { title: 'LuckyFormItem', meta: '组件 · 表单项', target: 'component-form', keywords: 'form item 表单 校验 错误', group: '组件' },
  { title: '分组标题与行操作浮层', meta: '组件 · 浮层', target: 'component-row-operations', keywords: '批量 新增 复制 向下引用 焦点', group: '组件' },
  { title: '字段来源与修改状态', meta: '组件 · 表单', target: 'component-field-source', keywords: '来源 引用 手动修改 草稿 高亮', group: '组件' },
  { title: 'LuckyCheckbox', meta: '组件 · 复选框', target: 'selection', keywords: 'checkbox 复选 多选', group: '组件' },
  { title: 'LuckyRadio', meta: '组件 · 单选框', target: 'selection', keywords: 'radio 单选', group: '组件' },
  { title: 'LuckyRadioGroup', meta: '组件 · 单选组', target: 'selection', keywords: 'radio group 单选组', group: '组件' },
  { title: 'LuckySwitch', meta: '组件 · 开关', target: 'selection', keywords: 'switch 开关', group: '组件' },
  { title: 'LuckyTabs', meta: '组件 · 页签', target: 'navigation', keywords: 'tabs tab 一级 二级 资料页头 document 导航', group: '组件' },
  { title: 'LuckyTag', meta: '组件 · 状态标签', target: 'feedback', keywords: 'tag 标签 状态 实心 空心', group: '组件' },
  { title: 'LuckyBadge', meta: '组件 · 徽标', target: 'feedback', keywords: 'badge 徽标 数量', group: '组件' },
  { title: 'LuckyCapsule', meta: '组件 · 胶囊标签', target: 'component-table', keywords: 'capsule 胶囊 流程 标签', group: '组件' },
  { title: 'LuckyEmpty', meta: '组件 · 空状态', target: 'feedback', keywords: 'empty 空状态 暂无', group: '组件' },
  { title: 'LuckyTable', meta: '组件 · 表格', target: 'component-table', keywords: 'table 表格 固定列 横向滚动', group: '组件' },
  { title: 'LuckyTableColumn', meta: '组件 · 表格列', target: 'component-table', keywords: 'table column 表格 列 固定', group: '组件' },
  { title: 'LuckyTableField', meta: '组件 · 编辑网格字段', target: 'component-editable-table', keywords: 'table editable 编辑 表格 字段 错误 红框', group: '组件' },
  { title: 'LuckyPagination', meta: '组件 · 分页', target: 'component-pagination', keywords: 'pagination 分页 页码', group: '组件' },
  { title: 'LuckyFloatingFrame', meta: '组件 · 非模态浮窗框架', target: 'overlays', keywords: 'floating frame 浮窗 需求浮窗 填写引导 可拖动 缩放 非模态', group: '组件' },
  { title: 'LuckyDialog', meta: '组件 · 弹窗', target: 'component-dialog', keywords: 'dialog modal 弹窗 脏状态', group: '组件' },
  { title: 'LuckyTooltip', meta: '组件 · 提示', target: 'component-dialog', keywords: 'tooltip 提示 悬停', group: '组件' },
  { title: 'LuckyPopover', meta: '组件 · 浮层卡片', target: 'component-dialog', keywords: 'popover 浮层 补充说明', group: '组件' },
]

const patternSearchEntries: SearchEntry[] = [
  { title: '页面范式', meta: '模式 · 高频后台页面组合', target: 'patterns', keywords: 'pattern 页面 范式 列表 后台', group: '页面范式' },
  { title: '列表范式 · 提单接单', meta: '页面范式 · 筛选 / 表格 / 分页', target: 'patterns', keywords: '提单接单 接单 列表 筛选 表格 分页 vgm', group: '页面范式' },
  { title: '详情范式 · 提单校对', meta: '页面范式 · 第一阶段 / 只读资料与相关方', target: 'pattern-detail', keywords: 'detail 详情 提单 校对 来源 PDF 相关方', group: '页面范式' },
]

const quickSearchEntries = [
  ...componentSearchEntries.filter((entry) =>
    ['LuckyButton', 'LuckyInput', 'LuckySelect', 'LuckyFormItem', 'LuckyTable', 'LuckyDialog'].includes(entry.title),
  ),
  patternSearchEntries[0],
]

const allSearchEntries: SearchEntry[] = [
  ...componentSearchEntries,
  ...tokenSearchEntries.map((entry) => ({ ...entry, group: 'Token' as const })),
  ...patternSearchEntries,
]

const normalizedSearchQuery = computed(() => searchQuery.value.trim().toLowerCase())
const searchResults = computed(() => {
  const query = normalizedSearchQuery.value
  if (!query) return quickSearchEntries
  const score = (entry: SearchEntry) => {
    const title = entry.title.toLowerCase()
    const meta = entry.meta.toLowerCase()
    const haystack = `${title} ${meta} ${entry.keywords.toLowerCase()}`
    if (!haystack.includes(query)) return Number.POSITIVE_INFINITY
    if (title.startsWith(query)) return 0
    if (meta.startsWith(query)) return 1
    if (title.includes(query)) return 2
    if (meta.includes(query)) return 3
    return 4
  }
  return allSearchEntries
    .map((entry) => ({ entry, score: score(entry) }))
    .filter(({ score: entryScore }) => Number.isFinite(entryScore))
    .sort((left, right) => left.score - right.score || left.entry.title.localeCompare(right.entry.title, 'zh-CN'))
    .slice(0, 12)
    .map(({ entry }) => entry)
})
const activeSearchOptionId = computed(() =>
  searchResults.value.length ? `site-search-option-${searchActiveIndex.value}` : undefined,
)

// Header nav covers coarser groups than the sidebar; keep every section mapped
// so the top bar never loses its current-location indicator.
const headerNavOf: Record<string, string> = {
  overview: 'overview',
  foundation: 'foundation',
  'basic-controls': 'components',
  'component-select': 'components',
  selection: 'components',
  forms: 'components',
  feedback: 'components',
  navigation: 'components',
  overlays: 'components',
  patterns: 'patterns',
  'pattern-detail': 'patterns',
}
const activeHeaderNav = computed(() => headerNavOf[activeSection.value] ?? 'overview')

const aiPrompt = `你是 Lucky design 的前端交付工程师。请基于 Lucky design 规范与 Vue 3 + Element Plus ${elementPlusVersion} 技术栈，生成可运行的页面或组件代码。

必须遵守：
1. 数值只引用 tokens.json / tokens.css 中已登记的 Token；禁止裸色值、裸字号、裸圆角、裸阴影和页面私有变量。
2. UI、标题与正文使用产品字体栈 --lucky-font-family-sans；默认正文为 T4 14/22/400。
3. 重要统计数字使用 Barlow Medium 500 与 tabular-nums；Barlow 不得用于普通 UI 文案。
4. 图标只使用 Lucide，线宽 1.75，尺寸 14/16/20；禁止用字符符号代替图标，图标颜色继承文字色。
5. 未显式声明尺寸时，控件使用标准 32px 高 + T4 14/22；大 40px（T3 16/24）与紧凑 28px（T5 12/20）仅在明确场景声明。Select 展开或聚焦时使用悬停边框色，不使用品牌色边框。
6. 一级 Tab 标题到选中描边 12px；二级 Tab 与一级状态单选过滤项统一为 32px / T4 14/22、标题到选中描边 10px；状态项由文字 + 数量徽标组成，选中下划线覆盖整项，不是 Select；待处理、系统处理中、出单异常等含下级状态的分组，在选中后以 12px 间距展开 28px / T5 12/20 紧凑单选行，项间距 16px、内边距 4/8、r4；页面范式中筛选区与二级 Tab 之间不画上分割线，一级状态行底部使用与一级 Tab 相同的 1px 分割线，下级项在固定分割线下方展开。
7. 通过 Lucky* 封装组件消费 Element Plus；不在页面级深层覆盖 .el-*，不使用 !important。
8. 列表页用 Element Plus Table 实现固定列与横向滚动；左侧固定业务列、中间滚动、右侧固定操作列，选中行使用品牌浅底。
9. 覆盖 default / hover / focus / active / disabled / selected / loading / empty / error / dirty 状态；不适用项写明原因。
10. 输出可直接运行的代码，并列出使用的 Token 与例外；规范缺失时标记 pending，不自行发明样式。`

const headingTypeScale = [
  { name: 'H1', size: '48', lineHeight: '56', weight: '500' },
  { name: 'H2', size: '40', lineHeight: '48', weight: '500' },
  { name: 'H3', size: '32', lineHeight: '40', weight: '500' },
  { name: 'H4', size: '24', lineHeight: '32', weight: '500' },
  { name: 'H5', size: '20', lineHeight: '28', weight: '500' },
  { name: 'H6', size: '16', lineHeight: '24', weight: '500' },
  { name: 'H7', size: '14', lineHeight: '22', weight: '500' },
  { name: 'H8', size: '12', lineHeight: '20', weight: '500' },
]
const foundationTypeUsage: Record<string, string> = {
  H1: '品牌展示 / 专题大标题，不用于业务表单',
  H2: '展示页主标题，不用于常规后台内容',
  H3: '专题页标题，避免与业务页标题混用',
  H4: '独立页面主标题，保持页面内唯一主层级',
  H5: '页面分区标题 / 重要统计数字',
  H6: '卡片、弹窗与业务分组标题',
  H7: '表格表头 / 紧凑分组标题',
  H8: '辅助分组标题，不替代正文',
  T1: '低密度展示文案，保留 48px 行高',
  T2: '页面引导 / 低密度说明文案',
  T3: '大控件文字 / 突出说明',
  T4: '默认正文、表单、标准控件与表格内容',
  T5: '辅助说明、时间、邮件摘要与紧凑控件',
}

const bodyTypeScale = [
  { name: 'T1', size: '24', lineHeight: '48', weight: '400' },
  { name: 'T2', size: '20', lineHeight: '28', weight: '400' },
  { name: 'T3', size: '16', lineHeight: '24', weight: '400' },
  { name: 'T4', size: '14', lineHeight: '22', weight: '400' },
  { name: 'T5', size: '12', lineHeight: '20', weight: '400' },
]

const preparePatternColumnSettings = () => {
  patternColumnSettingsProfile.value = activePatternColumnProfile.value
  patternColumnDraft.value = clonePatternColumnPreferences(
    patternColumnPreferences[patternColumnSettingsProfile.value],
  )
  patternFixedColumnQueue.value = patternColumnDraft.value.filter((column) => column.visible && column.fixedLeft).map((column) => column.key)
  void nextTick(() => {
    requestAnimationFrame(() => {
      const panel = document.querySelector<HTMLElement>('.pattern-column-settings-popper')
      if (!panel) return
      const bottomOverflow = panel.getBoundingClientRect().bottom - window.innerHeight + 16
      if (bottomOverflow > 0) window.scrollBy({ top: bottomOverflow })
    })
  })
}

const cancelPatternColumnSettings = () => {
  patternColumnSettingsOpen.value = false
  draggingPatternColumnKey.value = ''
}

const resetPatternColumnDraft = () => {
  patternColumnDraft.value = createPatternColumnPreferences(patternColumnSettingsProfile.value)
  patternFixedColumnQueue.value = patternColumnDraft.value.filter((column) => column.fixedLeft).map((column) => column.key)
}

const orderPatternFixedColumns = () => {
  const columns = patternColumnDraft.value
  patternColumnDraft.value = [
    ...columns.filter((column) => column.visible && column.fixedLeft && !column.fixedRight),
    ...columns.filter((column) => !column.fixedRight && !(column.visible && column.fixedLeft)),
    ...columns.filter((column) => column.fixedRight),
  ]
}

const togglePatternColumnFixed = (key: string) => {
  const column = patternColumnDraft.value.find((item) => item.key === key)
  if (!column || !column.visible || column.fixedRight) return
  if (column.fixedLeft) {
    column.fixedLeft = false
    patternFixedColumnQueue.value = patternFixedColumnQueue.value.filter((item) => item !== key)
  } else {
    if (patternFixedColumnQueue.value.length >= patternLeftFixedLimit) {
      const oldest = patternFixedColumnQueue.value.shift()
      const replaced = patternColumnDraft.value.find((item) => item.key === oldest)
      if (replaced) replaced.fixedLeft = false
    }
    column.fixedLeft = true
    patternFixedColumnQueue.value.push(key)
  }
  orderPatternFixedColumns()
}

const togglePatternColumnVisibility = (key: string) => {
  const column = patternColumnDraft.value.find((item) => item.key === key)
  if (!column) return
  column.visible = !column.visible
  if (!column.visible) {
    column.fixedLeft = false
    patternFixedColumnQueue.value = patternFixedColumnQueue.value.filter((item) => item !== key)
  }
  orderPatternFixedColumns()
}

const getPatternColumnFixedRank = (key: string) => {
  const index = patternColumnSettingsVisible.value.filter((column) => column.fixedLeft).findIndex((column) => column.key === key)
  return index >= 0 ? index + 1 : 0
}

const handlePatternColumnDragStart = (event: DragEvent, key: string) => {
  draggingPatternColumnKey.value = key
  if (!event.dataTransfer) return
  event.dataTransfer.effectAllowed = 'move'
  event.dataTransfer.setData('text/plain', key)
}

const handlePatternColumnDragOver = (event: DragEvent, targetKey: string) => {
  event.preventDefault()
  const sourceKey = draggingPatternColumnKey.value
  if (!sourceKey || sourceKey === targetKey || !event.dataTransfer) return
  event.dataTransfer.dropEffect = 'move'
  const target = event.currentTarget as HTMLElement | null
  if (!target) return
  const insertAfter = event.clientY > target.getBoundingClientRect().top + target.offsetHeight / 2
  const next = [...patternColumnDraft.value]
  const sourceIndex = next.findIndex((column) => column.key === sourceKey)
  if (sourceIndex < 0) return
  const [moved] = next.splice(sourceIndex, 1)
  const targetIndex = next.findIndex((column) => column.key === targetKey)
  if (targetIndex < 0) return
  next.splice(targetIndex + (insertAfter ? 1 : 0), 0, moved)
  patternColumnDraft.value = next
}

const handlePatternColumnDragEnd = () => {
  draggingPatternColumnKey.value = ''
  orderPatternFixedColumns()
}

const applyPatternColumnSettings = () => {
  orderPatternFixedColumns()
  patternColumnPreferences[patternColumnSettingsProfile.value] = patternColumnDraft.value.map((column) => ({
    ...column,
    fixedLeft: !column.fixedRight && column.visible && column.fixedLeft,
  }))
  cancelPatternColumnSettings()
}

const handlePatternHeaderDragEnd = (
  newWidth: number,
  _oldWidth: number,
  column: { property?: string },
) => {
  const preference = patternColumnPreferences[activePatternColumnProfile.value]
    .find((item) => item.prop === column.property)
  if (!preference) return
  preference.width = Math.max(patternColumnMinimumWidth, Math.round(newWidth))
}

const resetPatternTableScroll = async () => {
  await nextTick()
  const scroller = patternTableShellRef.value?.querySelector<HTMLElement>('.el-scrollbar__wrap')
  scroller?.scrollTo({ left: 0 })
}

const applyPatternTab = async (tab: string) => {
  patternPrimaryTab.value = tab
  patternStatus.value = 'all'
  patternStatusChild.value = ''
  patternPage.value = 1
  patternSortProp.value = ''
  patternSortOrder.value = null
  patternDemoState.value = 'normal'
  selectedRowId.value = ''
  patternTabConfirmOpen.value = false
  pendingPatternTab.value = ''
  if (patternColumnSettingsOpen.value) cancelPatternColumnSettings()
  await resetPatternTableScroll()
}

const requestPatternTabChange = (tab: string) => {
  if (tab === patternPrimaryTab.value) return
  if (patternDirty.value) {
    pendingPatternTab.value = tab
    patternTabConfirmOpen.value = true
    return
  }
  void applyPatternTab(tab)
}

const discardDraftAndSwitchPatternTab = () => {
  Object.assign(patternFilters, patternApplied.value.filters)
  patternCompany.value = [...patternApplied.value.company]
  patternCreatedAt.value = patternApplied.value.createdAt
    ? [...patternApplied.value.createdAt] as [string, string]
    : null
  patternHasVgm.value = patternApplied.value.hasVgm
  patternMailUpdated.value = patternApplied.value.mailUpdated
  patternCutoff5h.value = patternApplied.value.cutoff5h
  const nextTab = pendingPatternTab.value
  if (nextTab) void applyPatternTab(nextTab)
}

const runPatternQuery = async () => {
  if (patternQueryLoading.value) return
  patternKeywordInput.value?.addDraft()
  patternActiveGroupId.value = ''
  const generation = ++patternQueryGeneration
  const snapshot = createPatternQuerySnapshot()
  patternQueryLoading.value = true
  patternDemoState.value = 'normal'
  patternPage.value = 1
  await resetPatternTableScroll()
  if (patternLoadingTimer) clearTimeout(patternLoadingTimer)
  await new Promise<void>((resolve) => {
    patternLoadingTimer = setTimeout(resolve, 700)
  })
  if (generation !== patternQueryGeneration) return
  patternApplied.value = snapshot
  patternQueryLoading.value = false
}

const resetPatternFilters = () => {
  patternKeywordInput.value?.clearAll()
  Object.assign(patternFilters, createDefaultPatternFilters())
  patternCompany.value = ['MSK', 'COSCO', 'MSC']
  patternCreatedAt.value = ['2026-04-01', '2026-04-30']
  patternHasVgm.value = false
  patternMailUpdated.value = false
  patternCutoff5h.value = false
}

const resetAndQueryPatternFilters = () => {
  resetPatternFilters()
  void runPatternQuery()
}

const openPatternQuerySettings = () => {
  for (const key of patternFilterSettingKeys) {
    patternVisibleFiltersDraft[key] = patternVisibleFilters[key]
  }
  patternQuerySettingsOpen.value = true
}

const savePatternQuerySettings = () => {
  for (const key of patternFilterSettingKeys) {
    patternVisibleFilters[key] = patternVisibleFiltersDraft[key]
  }
  patternQuerySettingsOpen.value = false
}

const openPatternGroupDialog = () => {
  patternGroupName.value = ''
  patternGroupNameError.value = ''
  patternGroupDialogOpen.value = true
}

const savePatternGroup = () => {
  const name = patternGroupName.value.trim()
  if (!name) {
    patternGroupNameError.value = '请输入条件组名称'
    return
  }
  if (patternVisibleGroups.value.some((group) => group.name === name)) {
    patternGroupNameError.value = '当前页面已存在同名条件组'
    return
  }
  const group = {
    id: crypto.randomUUID?.() ?? String(Date.now()),
    name,
    tab: patternPrimaryTab.value,
    snapshot: createPatternQuerySnapshot(),
  }
  patternSavedGroups.value.push(group)
  patternActiveGroupId.value = group.id
  patternGroupDialogOpen.value = false
}

const loadPatternGroup = (group: PatternQueryGroup) => {
  Object.assign(patternFilters, group.snapshot.filters)
  patternCompany.value = [...group.snapshot.company]
  patternCreatedAt.value = group.snapshot.createdAt
    ? [...group.snapshot.createdAt] as [string, string]
    : null
  patternHasVgm.value = group.snapshot.hasVgm
  patternMailUpdated.value = group.snapshot.mailUpdated
  patternCutoff5h.value = group.snapshot.cutoff5h
  void runPatternQuery()
  patternActiveGroupId.value = group.id
}

const removePatternGroup = (groupId: string) => {
  patternSavedGroups.value = patternSavedGroups.value.filter((group) => group.id !== groupId)
  if (patternActiveGroupId.value === groupId) patternActiveGroupId.value = ''
}

const handlePatternQueryCommand = (command: string) => {
  if (command === 'save') {
    openPatternGroupDialog()
    return
  }
  if (command.startsWith('load:')) {
    const group = patternVisibleGroups.value.find((item) => item.id === command.slice(5))
    if (group) loadPatternGroup(group)
    return
  }
}

const handlePatternDemoState = () => {
  patternQueryGeneration += 1
  if (patternLoadingTimer) clearTimeout(patternLoadingTimer)
  patternQueryLoading.value = false
  if (patternDemoState.value === 'loading') {
    patternQueryLoading.value = true
    patternLoadingTimer = setTimeout(() => {
      patternQueryLoading.value = false
      patternDemoState.value = 'normal'
    }, 900)
    return
  }
  patternPage.value = 1
}

const handlePatternSortChange = async (sort: {
  prop: string | null
  order: 'ascending' | 'descending' | null
}) => {
  patternSortProp.value = sort.order ? sort.prop ?? '' : ''
  patternSortOrder.value = sort.order
  patternPage.value = 1
  await resetPatternTableScroll()
}

const handlePatternPageSizeChange = async () => {
  patternPage.value = 1
  await resetPatternTableScroll()
}

const navigateToBillDetail = async (row: PatternRecord, agentCommand?: PreReviewCommand) => {
  preReviewReturn = undefined
  preReviewTask.value = agentCommand ? { rowKey: row.key, command: agentCommand } : undefined
  if (preReviewOpen.value) {
    const scroller = patternTableShellRef.value?.querySelector<HTMLElement>('.el-scrollbar__wrap')
    preReviewReturn = {
      command: preReviewCommand.value,
      panelTop: preReviewDock.value?.querySelector('.pre-review-assistant__body')?.scrollTop ?? 0,
      tableScroll: scroller ? { left: scroller.scrollLeft, top: scroller.scrollTop } : undefined,
    }
  }
  await closePatternPreview(true)
  selectedRowId.value = row.key
  detailRecordKey.value = row.key
  const detailUrl = new URL(location.href)
  detailUrl.searchParams.set('record', row.key)
  detailUrl.hash = 'pattern-detail'
  history.pushState(null, '', detailUrl)
  await ensureBillDetailPattern()
  await nextTick()
  restoreHashSection()
  await billDetailPattern.value?.openPreview()
}

const inspectPreReviewResult = async (result: PreReviewResult) => {
  const row = preReviewRows.value.find(item => item.key === result.key)
  if (!row) return
  const command = preReviewCommand.value ?? undefined
  const sampleTarget = result.sample?.target
  const target = preReviewCommand.value !== 'cutoff' || portReviewAction(sampleTarget) ? sampleTarget : undefined
  await navigateToBillDetail(row, command)
  if (command) recordPreReviewSession('opened', row.key)
  if (target) await billDetailPattern.value?.locateReview(target)
}

const syncDetailToList = (values: BillFormValues) => {
  if (!detailRecord.value) return
  if (preReviewTask.value?.rowKey === detailRecord.value.key) recordPreReviewSession('saved', detailRecord.value.key)
  Object.assign(detailRecord.value, values, {
    billKind: values.mergeType === '合单' ? '合票' : values.mergeType === '拆单'
      ? (detailRecord.value.billKind === '主单' || detailRecord.value.billKind === '子单' ? detailRecord.value.billKind : '单票')
      : '单票',
  })
}
const syncDetailSupplement = (patch: BillSupplementPatch) => {
  if (detailRecord.value) Object.assign(detailRecord.value, patch)
}

const locateMskReview = async (target: MskReviewTarget) => {
  const row = patternRecords.find(item => item.key === (target === 'msk-template-issues' ? 'row-8' : 'row-7'))
  if (!row) return
  if (detailPreviewOpen.value && !await billDetailPattern.value?.closePreview(true)) return
  await navigateToBillDetail(row)
  await billDetailPattern.value?.locateReview(target)
}

const locateReviewFromList = async (target: ReviewTarget) => {
  if (target === 'pre-review-assistant') {
    if (!preReviewEnabled.value) {
      if (patternDirty.value) return receiptNotify('info', '请先应用查询条件或重置，再打开提单接单的 Agent 助手')
      if (patternPrimaryTab.value !== 'bill-receive') await applyPatternTab('bill-receive')
    }
    preReviewOpen.value = preReviewEnabled.value
    return
  }
  if (isMskReviewTarget(target)) return locateMskReview(target)
  if (patternMailOpen.value && target !== 'mail-preview') {
    patternMailOpen.value = false
    await nextTick()
  }
  if (target === 'tabs' && patternPrimaryTab.value !== 'bill-receive') {
    if (patternDirty.value) return receiptNotify('info', '请先应用查询条件或重置，再定位提单接单状态')
    await applyPatternTab('bill-receive')
  }
  if (target === 'keywords' || target === 'tabs') {
    const selector = target === 'keywords' ? '.pattern-keyword-input' : '.demo-status-filter'
    const element = patternFrameRef.value?.querySelector<HTMLElement>(selector)
    if (!element) return receiptNotify('info', '请在设置查询条件中启用关键词搜索')
    element.scrollIntoView({ block: 'nearest', behavior: 'instant' })
    reviewMailHighlight.value?.highlight(element)
    return
  }
  const first = patternVisibleRows.value[0]
  if (!first) return receiptNotify('info', '当前列表没有记录，请调整查询条件后再定位')
  if (target === 'mail-preview') { openPatternMail(first, false, true); return }
  const selected = patternVisibleRows.value.find(item => item.key === selectedRowId.value) ?? first
  if (!isListTarget(target)) {
    reviewMailHighlight.value?.clear()
    await navigateToBillDetail(target === 'detail-ports' ? selected : first)
    await billDetailPattern.value?.locateReview(target)
    return
  }
  selectedRowId.value = selected.key
  await nextTick()
  const row = patternTableShellRef.value?.querySelector<HTMLElement>('tr.current-row')
  if (!row) return receiptNotify('info', '请先选择一条提单记录')
  const targets = target === 'ports' ? [...row.querySelectorAll<HTMLElement>('.pattern-location-value')]
    : target === 'row-actions' ? [row.querySelector<HTMLElement>('.pattern-operation-more')] : [row]
  if (!targets[0]) return receiptNotify('info', '请在表头设置中显示对应列后再定位')
  targets[0].scrollIntoView({ block: 'center', inline: target === 'ports' ? 'center' : 'nearest', behavior: 'instant' })
  reviewMailHighlight.value?.highlight(...targets)
}

const returnToPatternList = async () => {
  if (await billDetailPattern.value?.closePreview(true) === false) return
  const task = preReviewTask.value
  if (task && !selectPreReviewResults(preReviewRows.value, task.command).some(row => row.key === task.rowKey)) {
    recordPreReviewSession('reclassified', task.rowKey)
  }
  preReviewTask.value = undefined
  const listUrl = new URL(location.href)
  listUrl.searchParams.delete('record')
  listUrl.hash = 'patterns'
  history.pushState(null, '', listUrl)
  await nextTick()
  restoreHashSection()
  await openPatternPreview()
  const assistant = preReviewReturn
  preReviewReturn = undefined
  if (assistant && preReviewEnabled.value) {
    preReviewOpen.value = true
    preReviewCommand.value = assistant.command
    await nextTick()
    preReviewDock.value?.querySelector('.pre-review-assistant__body')?.scrollTo({ top: assistant.panelTop })
    if (assistant.tableScroll) patternTableShellRef.value?.querySelector<HTMLElement>('.el-scrollbar__wrap')?.scrollTo(assistant.tableScroll)
  }
}

const isSplitBillLocked = (record: PatternRecord) => !!record.preReviewSubmitted || record.statusLabel === '已提交船公司'
const convertSplitBill = ({ assignments, apply, reject }: SplitBillRequest) => {
  const current = detailRecord.value
  const group = current && receiptGroup(current.key)
  if (!current || !group || isSplitBillLocked(current)) return reject('当前委托不可转换。')
  const keys = [group.mainKey, ...group.childKeys]
  const members = keys.flatMap(key => {
    const record = patternRecords.find(item => item.key === key)
    const assignment = record && assignments.find(item => item.key === key)
    return record && assignment ? [{ record, role: assignment.role }] : []
  })
  if (members.length !== keys.length || assignments.length !== keys.length) return reject('拆单关系已变化，请重新打开弹窗。')
  const error = validateSplitPlan(members.map(({ record }) => ({
    key: record.key, relation: record.key === group.mainKey ? '主单' : '子单', locked: isSplitBillLocked(record),
  })), assignments)
  if (error) return reject(error)
  const mains = members.filter(item => item.role === '主单')
  const children = members.filter(item => item.role === '子单')
  const main = mains[0]?.record

  const groupIndex = receiptSplitGroups.indexOf(group)
  if (main) receiptSplitGroups.splice(groupIndex, 1, { mainKey: main.key, childKeys: children.map(item => item.record.key) })
  else receiptSplitGroups.splice(groupIndex, 1)
  for (const { record, role } of members) {
    if (isSplitBillLocked(record)) continue
    record.billKind = role
    record.mergeType = role === '单票' ? '单票' : '拆单'
    record.mergeNo = role === '主单' ? children.map(child => child.record.bill).join('\n') : role === '子单' ? main!.bill : '—'
  }
  apply(current)
  receiptNotify('success', main ? '已更新拆单关系' : '已转为单票')
}

const locateListTarget = async (target: ListTarget) => {
  await returnToPatternList()
  if (patternPreviewOpen.value) await locateReviewFromList(target)
}

const openPatternMail = (row: PatternRecord, showAttachments = false, locate = false) => {
  patternMailKind.value = undefined
  const alreadyOpen = patternMailOpen.value
  pendingMailLocation = locate
  reviewMailHighlight.value?.clear()
  selectedRowId.value = row.key
  patternMailRow.value = row
  patternMailShowAttachments.value = showAttachments
  patternMailOpen.value = true
  if (alreadyOpen && locate) void nextTick(() => {
    if (patternMailDialog.value?.mailScroll) highlightOpenedMail(patternMailDialog.value.mailScroll)
  })
}
const openPatternVcMail = (row: PatternRecord) => {
  openPatternMail(row)
  patternMailKind.value = 'vc'
}

const patternBillKindStatus = (kind: PatternRecord['billKind']): LuckyStatus =>
  kind === '主单' || kind === '子单' ? 'warning' : kind === '合票' ? 'success' : 'progress'

const handlePatternRowClick = (row: PatternRecord) => {
  selectedRowId.value = row.key
}

const copyPatternValue = async (value: string) => {
  try {
    await navigator.clipboard.writeText(value)
  } catch {
    // Clipboard access can be denied; keep the table free of inline notices.
  }
}

const openPatternTags = (row: PatternRecord) => {
  patternTagsRow.value = row
  patternTagsDraft.value = [...row.tag]
  patternTagsOpen.value = true
}

const savePatternTags = () => {
  if (!patternTagsRow.value) return
  Object.assign(patternTagsRow.value, { tag: [...patternTagsDraft.value] })
  ElMessage({ message: '标签已保存', type: 'success', customClass: 'lucky-theme' })
  patternTagsOpen.value = false
}

const openPatternNote = (row: PatternRecord, field: 'note' | 'feedback' = 'note') => {
  patternTextField.value = field
  patternNoteRow.value = row
  patternNoteDraft.value = row[field] === '—' ? '' : row[field]
  patternNoteOpen.value = true
}

const savePatternNote = () => {
  if (!patternNoteRow.value) return
  patternNoteRow.value[patternTextField.value] = patternNoteDraft.value
  ElMessage({ message: `${patternTextLabel.value}已保存`, type: 'success', customClass: 'lucky-theme' })
  patternNoteOpen.value = false
}

const handlePatternRowCommand = (command: string, row: PatternRecord) => {
  if (command === 'detail') void navigateToBillDetail(row)
  else if (command === 'copy') void copyPatternValue(row.bill)
  else if (command === 'note') openPatternNote(row)
}

const receiptActionOpen = ref(false)
const receiptActionAppendTo = ref<HTMLElement>()
const receiptAction = ref<ReceiptAction>('标记已提交')
const receiptActionRow = ref<PatternRecord | null>(null)
const receiptActionError = ref('')
const receiptSplitGroups = reactive<ReceiptSplitGroup[]>([])
for (let index = 0; index < patternRecords.length - 1; index++) {
  const main = patternRecords[index]
  const child = patternRecords[index + 1]
  if (main.billKind === '主单' && child.billKind === '子单') receiptSplitGroups.push({ mainKey: main.key, childKeys: [child.key] })
}
receiptSplitGroups.find(group => group.mainKey === 'row-6')?.childKeys.push('row-17')
const receiptDesignatedBills = reactive<Record<string, string>>({})
const receiptCurrentAccount = '迅德国际货代'
const receiptNotify = (type: 'success' | 'info', message: string) => ElMessage({ type, message, customClass: 'lucky-theme' })
const receiptActionTime = () => new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Shanghai' })
const receiptGroup = (key: string) => receiptSplitGroups.find(group => group.mainKey === key || group.childKeys.includes(key))
const receiptRelatedBill = (row: PatternRecord) => {
  const group = receiptGroup(row.key)
  if (!group) return receiptDesignatedBills[row.key] || '—'
  const keys = group.mainKey === row.key ? group.childKeys : [group.mainKey]
  return keys.map(key => patternRecords.find(item => item.key === key)?.bill).filter(Boolean).join('；')
}
const receiptRelatedBillLabel = (row: PatternRecord) => {
  const group = receiptGroup(row.key)
  return group?.mainKey === row.key && group.childKeys.length > 1 ? `${group.childKeys.length}个` : receiptRelatedBill(row)
}
const receiptRelation = computed(() => {
  const row = receiptActionRow.value
  return row && receiptGroup(row.key) ? `${row.billKind}：${row.bill}；${row.billKind === '主单' ? '子单' : '主单'}：${receiptRelatedBill(row)}` : ''
})
const receiptCandidates = computed(() => patternRecords
  .filter(row => row.key !== receiptActionRow.value?.key && row.bill !== receiptActionRow.value?.bill)
  .filter(row => receiptAction.value !== '转为拆单' || !receiptGroup(row.key) || receiptGroup(row.key)?.mainKey === row.key)
  .map(row => ({ key: row.key, bill: row.bill, main: receiptGroup(row.key)?.mainKey === row.key })))
const openReceiptAction = (action: ReceiptAction, row: PatternRecord) => {
  if (!receiptActions(row).includes(action)) return
  if (action === '处理') {
    row.handler = receiptCurrentAccount
    row.updater = receiptCurrentAccount
    row.updatedAt = receiptActionTime()
    receiptNotify('success', `已由${receiptCurrentAccount}接单处理`)
    return
  }
  if (['提交 VGM', '提交舱单', '处理异常'].includes(action)) {
    receiptNotify('info', `${action}：执行规则待确认`)
    return
  }
  receiptActionAppendTo.value = detailPreviewOpen.value ? document.querySelector<HTMLElement>('.bill-detail-preview') ?? undefined : undefined
  receiptActionRow.value = row
  receiptAction.value = action
  receiptActionError.value = ''
  receiptActionOpen.value = true
}
const confirmReceiptAction = (values: ReceiptActionValues) => {
  const row = receiptActionRow.value
  if (!row || !receiptActions(row).includes(receiptAction.value)) return
  receiptActionError.value = ''
  if (receiptAction.value === '标记已提交') {
    if (values.scope === 'container-vgm') {
      if (row.hasVgm) {
        receiptNotify('info', '已关联 VGM 委托单，不重复创建')
      } else {
        const workOrder = String(Math.max(...vgmRecords.map(item => Number(item.workOrder) || 0)) + 1)
        const statusLabel = receiptVgmStatus(row)
        const states: Record<string, { key: string; tone: LuckyStatus }> = { '待提交': { key: 'ready', tone: 'warning' }, '提交中': { key: 'submitting', tone: 'info' }, '已提交': { key: 'submitted', tone: 'success' }, '提交失败': { key: 'failed', tone: 'danger' } }
        const state = states[statusLabel]
        vgmRecords.push({ ...row, key: `vgm-created-${workOrder}`, workOrder, relatedOrder: row.workOrder, relatedVgm: '—', statusKey: state.key, statusChildKey: '', statusLabel, status: state.tone })
        row.hasVgm = true
        row.relatedVgm = `${workOrder}（${statusLabel}）`
        receiptNotify('success', '已标记集装箱 & VGM 提交，并创建 VGM 委托单')
      }
    } else receiptNotify('success', '已标记集装箱提交')
  } else if (receiptAction.value === '指定提单号') {
    const bill = values.bill.trim()
    if (!bill || bill === row.bill) {
      receiptActionError.value = bill ? '指定提单号不能与当前提单号相同' : '请输入或选择提单号'
      return
    }
    receiptDesignatedBills[row.key] = bill
    receiptNotify('success', '已指定提单号')
  } else if (receiptAction.value === '转为拆单') {
    if (receiptGroup(row.key)) { receiptActionOpen.value = false; return }
    const related = patternRecords.find(item => item.key === values.relatedKey && item.key !== row.key)
    if (!related || related.bill === row.bill) { receiptActionError.value = '请选择不同的关联提单号'; return }
    const group = receiptGroup(related.key)
    if (group && (group.mainKey !== related.key || values.role !== '子单')) {
      receiptActionError.value = '关联提单已存在拆单关系，当前提单只能作为新子单加入已有主单'
      return
    }
    if (group) group.childKeys.push(row.key)
    else receiptSplitGroups.push({ mainKey: values.role === '主单' ? row.key : related.key, childKeys: [values.role === '主单' ? related.key : row.key] })
    row.billKind = values.role
    related.billKind = values.role === '主单' ? '子单' : '主单'
    row.mergeType = related.mergeType = '拆单'
    receiptNotify('success', '已建立拆单关系')
  } else if (receiptAction.value === '关闭') {
    Object.assign(row, { statusKey: 'closed', statusChildKey: '', statusLabel: '已关闭', status: 'neutral', closeReason: '终止跟进', updater: receiptCurrentAccount, updatedAt: receiptActionTime() })
    receiptNotify('success', '已终止跟进该提单号')
  }
  receiptActionOpen.value = false
}

watch(patternDemoState, handlePatternDemoState)
watch(patternStatus, async () => {
  patternStatusChild.value = ''
  patternPage.value = 1
  await resetPatternTableScroll()
})
watch(patternStatusChild, async () => {
  patternPage.value = 1
  await resetPatternTableScroll()
})
watch(patternStatusChildOptions, (options) => {
  if (!options.length) {
    patternStatusChild.value = ''
    return
  }
  if (!options.some((option) => option.value === patternStatusChild.value)) {
    patternStatusChild.value = ''
  }
})

const closeDirtyDialog = () => {
  dirtyDialogOpen.value = false
}

const announceCopy = async (message: string) => {
  copyAnnouncement.value = ''
  await nextTick()
  copyAnnouncement.value = message
}

const getCopyLabel = (token: string) => {
  if (token === specVersion) return '版本号'
  if (token === aiPrompt) return 'AI 指令'
  return '内容'
}

const clearSearchHighlight = () => {
  if (searchHighlightTimer) {
    clearTimeout(searchHighlightTimer)
    searchHighlightTimer = undefined
  }
  if (searchHighlightElement) {
    searchHighlightElement.classList.remove('search-target-highlight')
    if (!searchHighlightHadTabIndex) searchHighlightElement.removeAttribute('tabindex')
  }
  searchHighlightElement = null
  searchHighlightHadTabIndex = true
}

const openSearch = async () => {
  if (searchOpen.value || patternPreviewOpen.value || detailPreviewOpen.value) return
  searchReturnFocus =
    document.activeElement instanceof HTMLElement ? document.activeElement : null
  searchQuery.value = ''
  searchActiveIndex.value = 0
  searchOpen.value = true
  await nextTick()
  const dialog = searchDialogRef.value
  if (dialog && !dialog.open) dialog.showModal()
  await nextTick()
  searchInputRef.value?.focus()
}

const closeSearch = async (restoreFocus = true) => {
  if (!searchOpen.value) return
  const dialog = searchDialogRef.value
  if (dialog?.open) dialog.close()
  searchOpen.value = false
  await nextTick()
  if (restoreFocus) {
    searchReturnFocus?.focus()
    searchReturnFocus = null
  }
}

const moveSearchSelection = async (delta: number) => {
  if (!searchResults.value.length) return
  const nextIndex =
    (searchActiveIndex.value + delta + searchResults.value.length) % searchResults.value.length
  searchActiveIndex.value = nextIndex
  await nextTick()
  document.getElementById(`site-search-option-${nextIndex}`)?.scrollIntoView({ block: 'nearest' })
}

const navigateToSearchTarget = async (entry: SearchEntry) => {
  clearSearchHighlight()
  await closeSearch(false)
  await nextTick()
  const target = document.getElementById(entry.target)
  if (!target) return

  searchHighlightHadTabIndex = target.hasAttribute('tabindex')
  if (!searchHighlightHadTabIndex) target.setAttribute('tabindex', '-1')
  target.classList.add('search-target-highlight')
  searchHighlightElement = target
  window.history.replaceState(null, '', `#${entry.target}`)
  target.focus({ preventScroll: true })
  target.scrollIntoView({ block: 'start', behavior: 'auto' })
  searchHighlightTimer = setTimeout(() => {
    clearSearchHighlight()
  }, 1600)
}

const handleGlobalKeydown = (event: KeyboardEvent) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    if (searchOpen.value) {
      searchInputRef.value?.focus()
    } else {
      void openSearch()
    }
    return
  }
  if (!searchOpen.value) return
  if (event.key === 'ArrowDown') {
    event.preventDefault()
    void moveSearchSelection(1)
  } else if (event.key === 'ArrowUp') {
    event.preventDefault()
    void moveSearchSelection(-1)
  } else if (event.key === 'Enter') {
    const entry = searchResults.value[searchActiveIndex.value]
    if (entry) {
      event.preventDefault()
      void navigateToSearchTarget(entry)
    }
  } else if (event.key === 'Escape') {
    event.preventDefault()
    void closeSearch()
  }
}

watch(searchQuery, () => {
  searchActiveIndex.value = 0
})

const closeMobileNav = () => {
  if (mobileNavRef.value) mobileNavRef.value.open = false
}

const setPreviewBackgroundInert = (inert: boolean) => {
  document
    .querySelectorAll<HTMLElement>(
      '.skip-link, .site-header, .site-sidebar, .site-main > :not(#patterns), #patterns > :not(.pattern-frame)',
    )
    .forEach((element) => {
      if (inert) element.setAttribute('inert', '')
      else element.removeAttribute('inert')
    })
}

const focusPreview = async () => {
  await nextTick()
  updatePatternPreviewLayout()
  patternFrameRef.value?.querySelector<HTMLElement>('.pattern-preview-close')?.focus({ preventScroll: true })
}

const updatePatternPreviewLayout = () => {
  if (!patternPreviewOpen.value || !patternFrameRef.value || !patternContentRef.value) return
  const frame = patternFrameRef.value
  const table = frame.querySelector<HTMLElement>('.pattern-table-shell')
  if (!table) return
  const pagination = frame.querySelector<HTMLElement>('.pattern-pagination-bar')
  const footerHeight = pagination
    ? pagination.getBoundingClientRect().height + parseFloat(getComputedStyle(pagination).marginTop)
    : 0
  const available = frame.clientHeight - (table.getBoundingClientRect().top - frame.getBoundingClientRect().top + frame.scrollTop)
    - footerHeight - parseFloat(getComputedStyle(patternContentRef.value).paddingBottom)
    - parseFloat(getComputedStyle(table).borderBottomWidth)
  patternPreviewTableHeight.value = Math.max(160, Math.floor(available))
}

const schedulePatternPreviewLayout = () => {
  cancelAnimationFrame(patternLayoutFrame)
  patternLayoutFrame = requestAnimationFrame(updatePatternPreviewLayout)
}

const openPatternPreview = async (event?: MouseEvent) => {
  previewReturnScroll = { left: window.scrollX, top: window.scrollY }
  previewReturnFocus =
    event?.currentTarget instanceof HTMLElement
      ? event.currentTarget
      : document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null
  patternPreviewOpen.value = true
  savePreviewState('list')
  document.body.classList.add('pattern-preview-open')
  setPreviewBackgroundInert(true)
  await focusPreview()
}

const closePatternPreview = async (preserveReview = false) => {
  if (!patternPreviewOpen.value) return
  patternPreviewOpen.value = false
  savePreviewState(null)
  if (!preserveReview) {
    reviewOpen.value = false
    demoActive.value = false
  }
  document.body.classList.remove('pattern-preview-open')
  setPreviewBackgroundInert(false)
  await nextTick()
  window.scrollTo({ ...previewReturnScroll, behavior: 'instant' })
  previewReturnFocus?.focus({ preventScroll: true })
  previewReturnFocus = null
}

const handlePreviewKeydown = (event: KeyboardEvent) => {
  if (!patternPreviewOpen.value) return
  if (event.key === 'Escape') {
    if (event.defaultPrevented || (event.target instanceof Element && event.target.closest('.el-dialog, .el-popper'))) return
    if (preReviewOpen.value) { event.preventDefault(); closePreReview(); return }
    if (reviewOpen.value) { event.preventDefault(); reviewOpen.value = false; return }
    event.preventDefault()
    void closePatternPreview()
    return
  }
  if (event.key !== 'Tab' || !patternFrameRef.value) return
  const focusable = [
    ...patternFrameRef.value.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  ].filter((element) => element.getClientRects().length > 0)
  if (!focusable.length) return
  const first = focusable[0]
  const last = focusable.at(-1)
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last?.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first.focus()
  }
}

const copyToken = async (token: string) => {
  try {
    await navigator.clipboard.writeText(token)
    copiedToken.value = token
    const copyLabel = token === specVersion ? `版本号 ${token}` : getCopyLabel(token)
    void announceCopy(`已复制${copyLabel}`)
    if (copyTimer) clearTimeout(copyTimer)
    copyTimer = setTimeout(() => {
      copiedToken.value = ''
    }, 1600)
  } catch {
    copiedToken.value = ''
    void announceCopy('复制失败，请手动选择内容')
  }
}

const syncActiveSection = () => {
  sectionSyncFrame = 0
  const sections = [...document.querySelectorAll<HTMLElement>('main section[id]')]
  if (!sections.length) return
  const navHeight = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--lucky-layout-nav-height')) || 0
  // Keep the reading line just below the sticky header. A lower line makes
  // short sections hand off to the next section as soon as an anchor is clicked.
  const readingOffset = Number.parseFloat(
    getComputedStyle(document.documentElement).getPropertyValue('--lucky-space-64'),
  ) || 64
  const readingLine = navHeight + readingOffset
  let current = sections[0].id
  for (const section of sections) {
    if (section.getBoundingClientRect().top <= readingLine) current = section.id
  }
  // The last section may be shorter than the viewport and never reach the
  // reading line; at the document end it is unambiguously current.
  if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 8) {
    current = sections[sections.length - 1].id
  }
  activeSection.value = current === 'ai-prompt' ? 'overview' : current
}

const queueActiveSectionSync = () => {
  if (sectionSyncFrame) return
  sectionSyncFrame = window.requestAnimationFrame(syncActiveSection)
}

const restoreHashSection = () => {
  const id = decodeURIComponent(window.location.hash.slice(1))
  const section = id ? document.getElementById(id) : null
  if (!id || !section || section.tagName !== 'SECTION') return false

  const rootStyle = getComputedStyle(document.documentElement)
  const navHeight = Number.parseFloat(rootStyle.getPropertyValue('--lucky-layout-nav-height')) || 0
  const anchorOffset = Number.parseFloat(rootStyle.getPropertyValue('--lucky-space-16')) || 0
  const top = section.getBoundingClientRect().top + window.scrollY - navHeight - anchorOffset
  window.scrollTo({ top, behavior: 'instant' })
  activeSection.value = id === 'ai-prompt' ? 'overview' : id
  return true
}

const handleHistoryRestore = () => {
  window.requestAnimationFrame(() => {
    if (!restoreHashSection()) syncActiveSection()
  })
}

const clearKeyboardFocus = () => { delete document.documentElement.dataset.keyboardFocus }
const trackKeyboardFocus = (event: KeyboardEvent) => {
  if (['Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
    document.documentElement.dataset.keyboardFocus = 'true'
  }
}

onMounted(async () => {
  document.addEventListener('pointerdown', clearKeyboardFocus, true)
  document.addEventListener('keydown', trackKeyboardFocus, true)
  syncActiveSection()
  if (patternContentRef.value) {
    patternResizeObserver = new ResizeObserver(([entry]) => {
      const width = entry.borderBoxSize?.[0]?.inlineSize ?? entry.target.clientWidth
      patternContentWidth.value = Math.round(width)
      schedulePatternPreviewLayout()
    })
    patternResizeObserver.observe(patternContentRef.value)
  }
  billDetailLoadObserver = new IntersectionObserver((entries) => {
    if (entries.some(entry => entry.isIntersecting)) void ensureBillDetailPattern()
  }, { rootMargin: '900px 0px' })
  for (const id of ['patterns', 'pattern-detail']) {
    const section = document.getElementById(id)
    if (section) billDetailLoadObserver.observe(section)
  }
  await nextTick()
  try {
    const recordKey = new URLSearchParams(location.search).get('record')
    const saved = sharedReview
      ? { page: location.hash === '#pattern-detail' ? 'detail' : 'list', recordKey: recordKey ?? (sharedRequirement === 'pre-review-agent' ? 'row-15' : null) }
      : JSON.parse(sessionStorage.getItem(previewStorageKey) ?? 'null')
    if (sharedReview) {
      reviewRequirement.value = sharedRequirement ?? 'customer'
      reviewDetailOpen.value = !!sharedRequirement
      reviewOpen.value = true
    } else if ((saved?.page === 'list' && location.hash === '#patterns') || (saved?.page === 'detail' && location.hash === '#pattern-detail')) {
      demoActive.value = saved.demoActive === true
      reviewOpen.value = demoActive.value && saved.reviewOpen === true
    }
    if (saved?.page === 'list' && window.location.hash === '#patterns') await openPatternPreview()
    if (saved?.page === 'detail' && window.location.hash === '#pattern-detail') {
      detailRecordKey.value = recordKey ?? (typeof saved.recordKey === 'string' ? saved.recordKey : '')
      await ensureBillDetailPattern()
      await nextTick()
      await billDetailPattern.value?.openPreview()
    }
  } catch { /* Ignore unavailable or invalid saved preview state. */ }
  window.requestAnimationFrame(restoreHashSection)
  window.addEventListener('scroll', queueActiveSectionSync, { passive: true })
  window.addEventListener('resize', queueActiveSectionSync)
  window.addEventListener('resize', schedulePatternPreviewLayout)
  window.addEventListener('popstate', handleHistoryRestore)
  window.addEventListener('hashchange', handleHistoryRestore)
  window.addEventListener('keydown', handlePreviewKeydown)
  window.addEventListener('keydown', handleGlobalKeydown)
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', clearKeyboardFocus, true)
  document.removeEventListener('keydown', trackKeyboardFocus, true)
  clearKeyboardFocus()
  window.removeEventListener('scroll', queueActiveSectionSync)
  window.removeEventListener('resize', queueActiveSectionSync)
  window.removeEventListener('resize', schedulePatternPreviewLayout)
  cancelAnimationFrame(patternLayoutFrame)
  window.removeEventListener('popstate', handleHistoryRestore)
  window.removeEventListener('hashchange', handleHistoryRestore)
  window.removeEventListener('keydown', handlePreviewKeydown)
  window.removeEventListener('keydown', handleGlobalKeydown)
  patternResizeObserver?.disconnect()
  billDetailLoadObserver?.disconnect()
  setPreviewBackgroundInert(false)
  document.body.classList.remove('pattern-preview-open')
  if (sectionSyncFrame) window.cancelAnimationFrame(sectionSyncFrame)
  if (copyTimer) clearTimeout(copyTimer)
  if (patternLoadingTimer) clearTimeout(patternLoadingTimer)
  clearSearchHighlight()
})
</script>

<template>
  <ElConfigProvider :locale="zhCn">
    <div class="lucky-theme demo-page layout-v2">
    <a class="skip-link" href="#main">跳到主要内容</a>
    <p class="visually-hidden" role="status" aria-live="polite" aria-atomic="true">{{ copyAnnouncement }}</p>
    <header class="site-header">
      <div class="site-header__inner">
        <a class="site-brand" href="#overview" aria-label="Lucky design 首页">
          <span class="site-brand__mark" aria-hidden="true">L</span>
          <span class="site-brand__name">Lucky design</span>
          <span class="site-brand__divider" aria-hidden="true"></span>
          <span class="site-brand__product">Design System</span>
        </a>
        <nav class="site-header__nav" aria-label="主导航">
          <a :class="{ active: activeHeaderNav === 'overview' }" :aria-current="activeHeaderNav === 'overview' ? 'true' : undefined" href="#overview">概览</a>
          <a :class="{ active: activeHeaderNav === 'foundation' }" :aria-current="activeHeaderNav === 'foundation' ? 'true' : undefined" href="#foundation">基础</a>
          <a :class="{ active: activeHeaderNav === 'components' }" :aria-current="activeHeaderNav === 'components' ? 'true' : undefined" href="#basic-controls">组件</a>
          <a :class="{ active: activeHeaderNav === 'patterns' }" :aria-current="activeHeaderNav === 'patterns' ? 'true' : undefined" href="#patterns">页面范式</a>
        </nav>
        <button
          class="site-search-trigger site-search-trigger--mobile"
          type="button"
          aria-label="搜索组件、Token 或页面范式"
          aria-keyshortcuts="Meta+K Control+K"
          @click="openSearch"
        >
          <Search v-bind="iconDefaults" aria-hidden="true" />
        </button>
        <details ref="mobileNavRef" class="mobile-nav">
          <summary><List :size="14" :stroke-width="1.75" aria-hidden="true" />目录</summary>
          <nav aria-label="移动端组件目录">
            <div v-for="group in navigationGroups" :key="group.label" class="mobile-nav__group">
              <p>{{ group.label }}</p>
              <a
                v-for="item in group.items"
                :key="item.id"
                :class="{ active: activeSection === item.id }"
                :aria-current="activeSection === item.id ? 'location' : undefined"
                :href="`#${item.id}`"
                @click="closeMobileNav"
              >
                <span aria-hidden="true">{{ item.index }}</span>{{ item.label }}
              </a>
            </div>
          </nav>
        </details>
        <div class="site-header__meta">
          <button
            class="site-search-trigger"
            type="button"
            aria-label="搜索组件、Token 或页面范式"
            aria-keyshortcuts="Meta+K Control+K"
            @click="openSearch"
          >
            <Search v-bind="iconDefaults" aria-hidden="true" />
            <span>搜索</span>
            <kbd>⌘K</kbd>
          </button>
          <LuckyPopover trigger="click" placement="bottom-end" :width="240">
            <template #reference>
              <LuckyButton size="small" aria-label="查看版本详情">
                <span class="type-numeric">v{{ specVersionShort }}</span>
                <ChevronDown v-bind="iconDefaults" />
              </LuckyButton>
            </template>
            <div class="site-version-details">
              <strong>Lucky design</strong>
              <span>内部基线 · {{ specVersion }}</span>
              <span>Element Plus {{ elementPlusVersion }}</span>
              <LuckyButton size="small" class="site-version-copy" @click="copyToken(specVersion)">
                {{ copiedToken === specVersion ? '已复制' : '复制版本' }}
              </LuckyButton>
            </div>
          </LuckyPopover>
        </div>
      </div>
    </header>

    <div class="site-layout">
      <aside class="site-sidebar">
        <nav class="site-nav" aria-label="组件目录">
          <div v-for="group in navigationGroups" :key="group.label" class="site-nav__group">
            <p class="site-nav__label">{{ group.label }}</p>
            <a
              v-for="item in group.items"
              :key="item.id"
              :class="{ active: activeSection === item.id }"
              :aria-current="activeSection === item.id ? 'location' : undefined"
              :href="`#${item.id}`"
            >
              <span aria-hidden="true">{{ item.index }}</span>{{ item.label }}
              <i aria-hidden="true"><component :is="item.icon" v-bind="iconDefaults" /></i>
            </a>
          </div>
        </nav>

      </aside>

      <main id="main" class="site-main">
        <section id="overview" class="site-section hero-section">
          <div class="hero-copy">
            <p class="section-kicker">设计系统 · {{ specVersionShort }}</p>
            <h1>Lucky design</h1>
            <p class="hero-copy__lead">面向产品、设计与研发的规范、组件与业务页面范式。</p>
          </div>
          <nav class="overview-links" aria-label="从这里开始">
            <a href="#foundation"><span>01</span><strong>基础规范</strong><small>字体、色彩、尺寸与 Token</small><ArrowRight v-bind="iconDefaults" /></a>
            <a href="#basic-controls"><span>02</span><strong>组件与变体</strong><small>可操作示例与适用场景</small><ArrowRight v-bind="iconDefaults" /></a>
            <a href="#patterns"><span>03</span><strong>页面范式</strong><small>完整业务流程与视口预览</small><ArrowRight v-bind="iconDefaults" /></a>
            <a href="#ai-prompt"><span>04</span><strong>AI Coding 提示词</strong><small>复制生成约束</small><ArrowRight v-bind="iconDefaults" /></a>
            <a class="overview-demo-link" href="/integration-demo.html">接入演示<ArrowRight :size="14" /></a>
          </nav>
        </section>

        <div class="baseline-duo">
          <section class="site-section contract-section" aria-label="交付基线">
          <div class="contract-intro">
            <div>
              <p class="section-kicker">协作约定</p>
              <h2>设计与交付基线</h2>
            </div>
            <p>设计、研发与 AI 共用同一执行基线；偏离须登记为例外。</p>
          </div>
          <dl class="contract-table">
            <div class="contract-row">
              <dt><Type v-bind="iconDefaults" /><b>字体使用范围</b></dt>
              <dd>UI 与正文使用产品字体栈；正文 T4 <strong>14 / 22 / 400</strong>，辅助 T5 <strong>12 / 20</strong>；重要统计使用 Barlow Medium。</dd>
            </div>
            <div class="contract-row">
              <dt><Braces v-bind="iconDefaults" /><b>图标使用</b></dt>
              <dd>唯一图标库为 Lucide；线宽 <strong>1.75</strong>，尺寸取 <strong>14 / 16 / 20</strong>，颜色继承文字色。</dd>
            </div>
            <div class="contract-row">
              <dt><Ruler v-bind="iconDefaults" /><b>组件默认尺寸</b></dt>
              <dd>默认 <strong>32px + T4</strong>；大控件 40px、紧凑控件 28px 仅用于明确场景。</dd>
            </div>
            <div class="contract-row">
              <dt><Palette v-bind="iconDefaults" /><b>Token 与状态</b></dt>
              <dd>只引用 Semantic / Component Token；禁止裸值、第二套主题与页面级组件覆写。</dd>
            </div>
          </dl>
          </section>

        <section id="ai-prompt" class="site-section prompt-section" aria-label="AI Coding 提示词">
          <div class="contract-intro">
            <div>
              <p class="section-kicker">生成约束</p>
              <h2>AI Coding 提示词</h2>
            </div>
            <div class="prompt-actions">
              <p>复制提示词，与 <code>tokens.json</code>、<code>tokens.css</code> 一起使用。</p>
              <LuckyButton @click="copyToken(aiPrompt)">{{ copiedToken === aiPrompt ? '已复制' : '复制提示词' }}</LuckyButton>
            </div>
          </div>
          <details class="prompt-board" open>
            <summary class="prompt-board__rail"><span>查看完整提示词</span><ChevronDown :size="16" :stroke-width="1.75" /></summary>
            <pre class="prompt-board__body" tabindex="0" aria-label="Lucky design AI Coding 完整提示词">{{ aiPrompt }}</pre>
          </details>
          </section>
        </div>

        <section id="foundation" class="site-section standards-section">
          <div class="section-heading">
            <div><p class="section-kicker">02 / Foundations</p><h2>基础规范</h2></div>
            <p>从字号、尺寸到空间与层级，按使用场景选用已有 Token，不在业务页面临时造值。</p>
          </div>

          <div class="foundation-grid">
            <article id="foundation-type" class="foundation-card foundation-card--type">
              <div class="type-card-head"><p class="card-overline">字号层级</p><span>13 级</span></div>
              <p class="foundation-type-intro">默认正文 T4 · 14/22 · 400；标题使用 H 系列 500。以下数值依次为字号 / 行高 / 字重，单位 px。</p>
              <div class="type-scale-groups">
                <div class="type-scale-group">
                  <span class="type-scale-group__label">标题 / H</span>
                  <div v-for="item in headingTypeScale" :key="item.name" class="type-scale-row" :class="`type-scale-row--${item.name.toLowerCase()}`">
                    <b>{{ item.name }}</b><div><span>{{ item.size }} / {{ item.lineHeight }} / {{ item.weight }}</span><small>{{ foundationTypeUsage[item.name] }}</small></div>
                  </div>
                </div>
                <div class="type-scale-group">
                  <span class="type-scale-group__label">内容 / T</span>
                  <div v-for="item in bodyTypeScale" :key="item.name" class="type-scale-row" :class="`type-scale-row--${item.name.toLowerCase()}`">
                    <b>{{ item.name }}</b><div><span>{{ item.size }} / {{ item.lineHeight }} / {{ item.weight }}</span><small>{{ foundationTypeUsage[item.name] }}</small></div>
                  </div>
                </div>
              </div>
              <p class="foundation-rule-copy">正文沿用 Helvetica Neue / 中文回退字体栈；重要统计数字使用 Barlow Medium 500，普通编号与字段值不全部替换。字号不代表 HTML 标题层级；不要跳级强调或把常规表格缩到 12px。</p>
            </article>
            <article id="foundation-control" class="foundation-card">
              <p class="card-overline">控件尺寸</p>
              <div class="control-samples" aria-label="控件尺寸">
                <div class="control-samples__row"><LuckyButton size="large">大控件 40px</LuckyButton><span>T3 · 16 / 24</span></div>
                <div class="control-samples__row"><LuckyButton>标准控件 32px</LuckyButton><span>T4 · 14 / 22</span></div>
                <div class="control-samples__row"><LuckyButton size="small">紧凑控件 28px</LuckyButton><span>T5 · 12 / 20</span></div>
              </div>
              <p>业务页面默认标准 32px / T4；大控件用于低密度主操作，28px / T5 仅用于深层紧凑场景，不整页缩小。尺寸使用组件 size 属性，不能只改高度。</p>
            </article>
          </div>
          <FoundationGuidelines />

          <div id="foundation-palette" class="palette-section">
            <div class="palette-section__head">
              <div><h3>品牌与状态色板</h3></div>
              <p>{{ colorPalettes.length }} 组 × 6 档，主色固定在第 3 档；状态语义引用同组色阶，不重复造色。</p>
            </div>
            <article class="neutral-scale" tabindex="0" aria-label="文字与中性色，可横向滚动">
              <div class="neutral-scale__intro">
                <div><h4>文字与中性色</h4></div>
                <p>文字层级从主文字到占位符；边框与浅底承担结构与分区。</p>
              </div>
              <div class="neutral-ramp" role="list">
                <div
                  v-for="color in neutralScale"
                  :key="color.name"
                  class="neutral-step"
                  :class="`neutral-step--${color.tone}`"
                  :style="{ '--neutral-color': color.value }"
                  role="listitem"
                >
                  <div class="neutral-step__swatch"><span>{{ color.role }}</span></div>
                  <div class="neutral-step__meta">
                    <b>{{ color.name }}</b>
                    <code>{{ color.value }}</code>
                  </div>
                </div>
              </div>
            </article>
            <div class="palette-grid">
              <article
                v-for="palette in colorPalettes"
                :key="palette.id"
                class="palette-card"
                :class="`palette-card--${palette.id}`"
                tabindex="0"
                :aria-label="`${palette.name}六档色板，可横向滚动`"
              >
                <div class="palette-card__intro">
                  <div>
                    <p class="card-overline">{{ palette.role }}</p>
                    <h4>{{ palette.name }}</h4>
                  </div>
                  <span>{{ palette.colors.length }} 档</span>
                </div>
                <p class="palette-card__description">{{ palette.description }}</p>
                <div class="palette-ramp" role="list" :aria-label="`${palette.name} 六档色板`">
                  <div
                    v-for="color in palette.colors"
                    :key="color.name"
                    class="palette-step"
                    :class="[`palette-step--${color.tone}`, { 'palette-step--primary': color.primary }]"
                    :style="{ '--palette-color': color.value }"
                    role="listitem"
                  >
                    <div class="palette-step__swatch">
                      <span v-if="color.primary" class="palette-step__badge">主色</span>
                    </div>
                    <div class="palette-step__meta">
                      <b>{{ color.name }}</b>
                      <code>{{ color.value }}</code>
                    </div>
                  </div>
                </div>
                <details class="palette-card__token">
                  <summary>Token 路径</summary>
                  <code>color.palette.{{ palette.id }}.{{ palette.colors[2].name.toLowerCase() }}</code>
                </details>
              </article>
            </div>
          </div>

        </section>

          <section id="basic-controls" class="site-section demo-section">
            <div class="section-heading">
              <div><p class="section-kicker">03 / COMPONENTS</p><h2>按钮与输入</h2></div>
              <p>默认使用 32px。主操作突出当前任务，次要操作提供退路，危险操作仅用于破坏性行为。</p>
            </div>
            <div class="control-showcase">
              <article id="component-button" class="control-showcase__panel">
                <header class="control-showcase__header"><h3>按钮</h3><span>LuckyButton</span></header>
                <section class="control-showcase__group control-showcase__sizes" aria-label="按钮尺寸">
                  <h4>尺寸</h4>
                  <div class="control-showcase__row"><span class="control-showcase__label">大 · 40px</span><div class="demo-button-row"><LuckyButton type="primary" size="large">主要操作</LuckyButton><LuckyButton size="large">次要操作</LuckyButton></div></div>
                  <div class="control-showcase__row"><span class="control-showcase__label">标准 · 32px</span><div class="demo-button-row"><LuckyButton type="primary">主要操作</LuckyButton><LuckyButton>次要操作</LuckyButton></div></div>
                  <div class="control-showcase__row"><span class="control-showcase__label">紧凑 · 28px</span><div class="demo-button-row"><LuckyButton type="primary" size="small">紧凑主操作</LuckyButton><LuckyButton size="small">紧凑次操作</LuckyButton></div></div>
                </section>
                <section class="control-showcase__group" aria-label="按钮状态">
                  <h4>状态与用途</h4>
                  <div class="control-showcase__row"><span class="control-showcase__label">不可用</span><div class="demo-button-row"><LuckyButton disabled>禁用</LuckyButton><LuckyButton type="primary" loading>加载中</LuckyButton></div></div>
                  <div class="control-showcase__row"><span class="control-showcase__label">危险操作</span><LuckyButton type="danger">危险操作</LuckyButton></div>
                  <div class="control-showcase__row"><span class="control-showcase__label">键盘焦点</span><LuckyButton>键盘 Tab 聚焦查看</LuckyButton></div>
                </section>
                <p class="control-showcase__note">外观与焦点状态样板，不执行保存、删除等业务动作。</p>
              </article>
              <article id="component-input" class="control-showcase__panel">
                <header class="control-showcase__header"><h3>输入框</h3><span>LuckyInput</span><LuckyButton text aria-label="重置输入示例" @click="Object.assign(inputExamples, { standard: '', large: '', compact: '', error: '' })"><RotateCcw :size="16" />重置</LuckyButton></header>
                <section class="control-showcase__group control-showcase__sizes" aria-label="输入框尺寸">
                  <h4>尺寸</h4>
                  <div class="control-showcase__row"><span class="control-showcase__label">大 · 40px</span><LuckyInput v-model="inputExamples.large" size="large" aria-label="大尺寸输入示例" placeholder="大输入框" /></div>
                  <div class="control-showcase__row"><span class="control-showcase__label">标准 · 32px</span><LuckyInput v-model="inputExamples.standard" aria-label="标准输入示例" placeholder="标准输入框" clearable /></div>
                  <div class="control-showcase__row"><span class="control-showcase__label">紧凑 · 28px</span><LuckyInput v-model="inputExamples.compact" size="small" aria-label="紧凑输入示例" placeholder="紧凑输入框" /></div>
                </section>
                <section class="control-showcase__group" aria-label="输入框状态">
                  <h4>状态与校验</h4>
                  <div class="control-showcase__row"><span class="control-showcase__label">禁用</span><LuckyInput model-value="不可编辑的内容" aria-label="禁用输入示例" disabled /></div>
                  <div class="control-showcase__row"><span class="control-showcase__label">只读</span><LuckyInput model-value="只读态" aria-label="只读输入示例" placeholder="只读态" readonly /></div>
                  <div class="control-showcase__row control-showcase__row--error"><span class="control-showcase__label">错误</span><LuckyFormItem class="demo-inline-error" error="请输入有效的任务名称"><LuckyInput v-model="inputExamples.error" aria-label="固定错误态输入示例" placeholder="错误态" aria-invalid="true" /></LuckyFormItem></div>
                </section>
                <p class="control-showcase__note">固定错误态样板；可恢复校验见下方表单。</p>
              </article>
            </div>
            <ShowcaseCode title="按钮与输入接入代码" description="已加载 Lucky 主题与 Token 后使用；按钮动作由调用方绑定。" :code="inputExampleCode" code-label="按钮与输入代码" />
          </section>
          <SelectShowcase class="site-section demo-section" />

        <section id="selection" class="site-section demo-section">
          <div class="section-heading">
            <div class="selection-showcase__heading"><div><p class="section-kicker">05 / COMPONENTS</p><h2>选择与切换</h2></div><LuckyButton text aria-label="重置选择与切换示例" @click="resetSelectionDemo"><RotateCcw :size="16" />重置</LuckyButton></div>
            <p>多选用复选框，互斥选项用单选框，即时启停用开关。示例仅修改本地状态。</p>
          </div>
          <div class="demo-grid">
            <div class="demo-card demo-field">
              <span class="demo-label">复选框<span class="demo-label__meta">多选与半选</span></span>
              <LuckyCheckbox v-model="allNotifications" :indeterminate="someNotifications">全选通知方式</LuckyCheckbox>
              <LuckyCheckbox v-model="selectionDemo.mail">邮件通知</LuckyCheckbox>
              <LuckyCheckbox v-model="selectionDemo.message">站内消息</LuckyCheckbox>
              <LuckyCheckbox :model-value="false" disabled>禁用</LuckyCheckbox>
              <LuckyCheckbox :model-value="true" disabled>选中禁用</LuckyCheckbox>
            </div>
            <div class="demo-card demo-field">
              <span class="demo-label">单选框<span class="demo-label__meta">互斥选项</span></span>
              <LuckyRadioGroup v-model="selectionDemo.scope" aria-label="任务范围">
                <LuckyRadio value="mine">我的任务</LuckyRadio>
                <LuckyRadio value="team">团队任务</LuckyRadio>
                <LuckyRadio value="all" disabled>全部任务</LuckyRadio>
              </LuckyRadioGroup>
            </div>
            <div class="demo-card demo-field">
              <span class="demo-label">开关<span class="demo-label__meta">即时切换</span></span>
              <LuckySwitch v-model="selectionDemo.enabled" aria-label="启用通知" active-text="启用" />
              <LuckySwitch :model-value="false" disabled aria-label="停用通知" />
            </div>
          </div>
          <ShowcaseCode title="选择与切换接入代码" description="需先加载 Lucky 主题与 Token；包含全选、半选、互斥选择、开关与重置，不连接通知服务。" :code="selectionExampleCode" code-label="选择与切换 Vue 示例代码" />
        </section>

        <section id="forms" class="site-section demo-section">
          <div class="section-heading">
            <div><p class="section-kicker">06 / COMPONENTS</p><h2>表单</h2></div>
            <p>标签与正文统一 T4 14/22。表单错误提示使用 T5 12/20 和危险主色 #FF5733。是否阻断操作由业务校验决定。</p>
          </div>
          <p>长表单的错误汇总默认定位到相关模块；有重复分组时定位到具体分组。目标折叠时先展开，再滚动并短暂高亮；具体错误仍显示在对应控件旁。已有字段直达入口继续保留，只有区域内仍难找到的高频错误才补充字段级定位。</p>
          <div id="component-form" class="demo-card demo-form-card">
            <LuckyForm :model="formDemo" label-width="84px" @submit.prevent="validateFormDemo">
              <span class="demo-label">左侧标签<span class="demo-label__meta">常规表单</span></span>
              <LuckyFormItem label="任务名称" required :error="formDemoErrors.name"><LuckyInput v-model="formDemo.name" aria-label="表单任务名称" placeholder="请输入任务名称" /></LuckyFormItem>
              <LuckyFormItem label="联系邮箱" required :error="formDemoErrors.email"><LuckyInput v-model="formDemo.email" aria-label="表单联系邮箱" placeholder="name@company.com" /></LuckyFormItem>
              <LuckyFormItem label="业务区域">
                <LuckySelect v-model="formDemo.region" clearable filterable aria-label="业务区域" placeholder="请选择业务区域"><ElOption label="华东" value="east" /><ElOption label="华南" value="south" /></LuckySelect>
              </LuckyFormItem>
              <LuckyFormItem label="通知"><LuckySwitch v-model="formDemo.enabled" aria-label="通知开关" active-text="开启" /></LuckyFormItem>
              <LuckyFormItem><div class="demo-button-row"><LuckyButton type="primary" native-type="submit">校验表单</LuckyButton><LuckyButton @click="resetFormDemo">重置表单</LuckyButton></div></LuckyFormItem>
              <p role="status" aria-live="polite">{{ formDemoNotice }}</p>
            </LuckyForm>
            <LuckyForm :model="formDemo" label-position="top" class="demo-form-top">
              <span class="demo-label">顶部标签<span class="demo-label__meta">长字段说明</span></span>
              <LuckyFormItem label="顶部标签 · 长字段说明">
                <LuckyInput v-model="formDemo.topLabel" aria-label="顶部标签输入示例" placeholder="窄容器或长标签使用顶部布局" />
              </LuckyFormItem>
            </LuckyForm>
          </div>
          <ShowcaseCode title="表单接入代码" description="需先加载 Lucky 主题与 Token；包含必填与邮箱校验、错误恢复和重置，仅做本地演示，不连接保存接口。" :code="formExampleCode" code-label="表单 Vue 示例代码" />
          <FieldSourceExample id="component-field-source" />
          <div id="component-editable-table" class="demo-card">
            <span class="demo-label">编辑网格<span class="demo-label__meta">默认边框 · 聚焦品牌色 · 错误危险色优先</span></span>
            <LuckyTable :data="editableDemoRows" variant="editable">
              <LuckyTableColumn label="名称" min-width="200"><template #default="{ row }"><LuckyTableField :error="row.name?.trim() ? '' : '名称不能为空'"><LuckyInput v-model="row.name" aria-label="编辑网格名称" /></LuckyTableField></template></LuckyTableColumn>
              <LuckyTableColumn label="数量" min-width="120"><template #default="{ row }"><LuckyTableField :error="String(row.quantity).trim() !== '' && Number.isInteger(Number(row.quantity)) && Number(row.quantity) >= 0 ? '' : '数量须为非负整数'"><LuckyInput v-model.number="row.quantity" type="number" :min="0" aria-label="编辑网格数量" /></LuckyTableField></template></LuckyTableColumn>
            </LuckyTable>
            <p class="demo-label__meta">填写后移除错误边框，但保留单元格边界；错误解除后不可留下缺失的外框。错误仅提示还是阻断操作，由业务规则决定。</p>
          </div>
          <ShowcaseCode title="编辑网格接入代码" description="需先加载 Lucky 主题与 Token；行数据和校验由调用方维护，错误使用单元格红框与悬停说明，不在行内挤入文案。" :code="editableGridExampleCode" code-label="编辑网格 Vue 示例代码" />
        </section>

        <section id="feedback" class="site-section demo-section">
          <div class="section-heading">
            <div><p class="section-kicker">07 / COMPONENTS</p><h2>状态与反馈</h2></div>
            <p>状态标签实心更醒目，空心保留描边；数字角标、文字角标与 8px 未读点分别表达计数、标签和未读状态。</p>
          </div>
          <div class="status-showcase">
            <article class="status-showcase__group">
              <div class="status-showcase__head"><span>实心</span><small>主状态 · 更强视觉权重</small></div>
              <div class="demo-tag-row"><LuckyTag v-for="item in statuses" :key="item.status" :status="item.status">{{ item.label }}</LuckyTag></div>
            </article>
            <article class="status-showcase__group">
              <div class="status-showcase__head"><span>空心</span><small>辅助状态 · 保留描边语义</small></div>
              <div class="demo-tag-row"><LuckyTag v-for="item in statuses" :key="item.status" :status="item.status" variant="outline">{{ item.label }}</LuckyTag></div>
            </article>
          </div>
          <div class="demo-two-col">
            <div class="demo-card demo-field">
              <span class="demo-label">数量徽标<span class="demo-label__meta">未读与计数</span></span>
              <div class="demo-badge-row">
                <LuckyBadge :value="12" shape="large"><span class="demo-badge-target">任务</span></LuckyBadge>
                <LuckyBadge value="新" shape="small"><span class="demo-badge-target">消息</span></LuckyBadge>
                <LuckyBadge dot aria-label="有未读消息"><span class="demo-badge-target">未读邮件</span></LuckyBadge>
                <span class="pattern-mail-count">
                  <LuckyBadge :value="128" :max="99" badge-class="pattern-mail-count__value">
                    <LuckyTag variant="outline" status="success">邮件</LuckyTag>
                  </LuckyBadge>
                </span>
              </div>
            </div>
            <div class="demo-card demo-field"><span class="demo-label">空状态<span class="demo-label__meta">无数据时的引导</span></span><LuckyEmpty description="暂无待处理任务" /></div>
          </div>
          <ShowcaseCode title="状态与反馈接入代码" description="需先加载 Lucky 主题与 Token；status 控制语义，variant 控制实心或空心，dot 表示 8px 未读点。计数由调用方提供，max 控制展示上限。" :code="feedbackExampleCode" code-label="状态与反馈 Vue 示例代码" />
        </section>

        <section id="navigation" class="site-section demo-section">
          <div class="section-heading">
            <div><p class="section-kicker">08 / COMPONENTS</p><h2>导航</h2></div>
            <p>一级 Tab 使用 H5 20/28/500；二级 Tab 使用 32px / T4 14/22，常规态 400、选中态 500。</p>
          </div>
          <div id="component-product-navigation" class="demo-card">
            <span class="demo-label">产品导航菜单<span class="demo-label__meta">56px · T4 · 下拉选项为演示数据</span></span>
            <LuckyProductNavigation v-model="productNavigationKey" :items="productNavigationItems">
              <template #account="{ compact }">
                <DemoProductNavigationAccount :compact="compact" />
              </template>
            </LuckyProductNavigation>
          </div>
          <div class="component-heading">
            <div><span class="component-index type-numeric">8.1</span><h3>页签与状态导航</h3></div>
            <p>一级页面导航 · 二级内容切换</p>
          </div>
          <div class="navigation-tab-examples">
          <div class="demo-card">
            <span class="demo-label">一级 Tab<span class="demo-label__meta">业务页面切换</span></span>
            <LuckyTabs v-model="navPrimaryTab" variant="primary">
              <ElTabPane label="工作台" name="nav-workbench">一级 Tabs 内容</ElTabPane>
              <ElTabPane label="任务中心" name="nav-tasks">任务中心内容</ElTabPane>
            </LuckyTabs>
          </div>
          <div class="demo-card">
            <span class="demo-label">二级 Tab<span class="demo-label__meta">页面内容切换</span></span>
            <LuckyTabs v-model="navSecondaryTab" variant="secondary">
              <ElTabPane label="全部任务" name="nav-all">全部任务</ElTabPane>
              <ElTabPane label="待接单" name="nav-orders">待接单</ElTabPane>
              <ElTabPane label="执行中" name="nav-running">执行中</ElTabPane>
            </LuckyTabs>
          </div>
          </div>
          <div id="component-status-filter" class="demo-card demo-card--spaced">
            <span class="demo-label">状态导航 · 默认组合<span class="demo-label__meta">一级状态分组 + 二级状态筛选</span></span>
            <LuckyStatusFilter v-model="navStatusDefault" v-model:sub-model-value="navStatusDefaultChild" :options="navStatusDemoOptions" divided aria-label="默认状态导航" />
          </div>
          <div class="demo-card demo-card--spaced">
            <span class="demo-label">状态导航 · 未读增强<span class="demo-label__meta">总数与未读提醒独立展示</span></span>
            <LuckyStatusFilter v-model="navStatusUnread" v-model:sub-model-value="navStatusUnreadChild" :options="navStatusDemoOptions" variant="unread" divided aria-label="未读状态导航" />
          </div>
          <div class="demo-card demo-card--spaced">
            <span class="demo-label">资料页头 Tab<span class="demo-label__meta">详情资料切换</span></span>
            <LuckyTabs v-model="navDocumentTab" variant="document">
              <ElTabPane label="提单补料" name="document-materials" />
              <ElTabPane label="往来邮件" name="document-mail" />
              <ElTabPane label="客户规则" name="document-rules" />
            </LuckyTabs>
          </div>
          <ShowcaseCode title="导航接入代码" description="需先加载 Lucky 主题与 Token；示例为本地切换。总数与未读数独立，账户插槽和真实页面跳转由业务项目提供。" :code="navExampleCode" code-label="导航 Vue 示例代码" />
        </section>

        <section id="overlays" class="site-section demo-section">
          <div class="section-heading">
            <div><p class="section-kicker">09 / COMPONENTS</p><h2>浮层</h2></div>
            <p>Popover 锚定触发器、无蒙层且不阻断页面；Dialog 有蒙层并管理焦点。需求浮窗等可拖动业务面板使用 LuckyFloatingFrame，沿用 r8、标题、关闭按钮和 16/24 padding，不提供蒙层。</p>
          </div>
          <div class="demo-grid">
            <div class="demo-card demo-field">
              <span class="demo-label">文字提示<span class="demo-label__meta">补充说明</span></span>
              <LuckyTooltip content="任务将在创建后 5 分钟内同步" placement="top"><LuckyButton>悬停查看说明</LuckyButton></LuckyTooltip>
            </div>
            <div class="demo-card demo-field">
              <span class="demo-label">浮层卡片<span class="demo-label__meta">上下文信息</span></span>
              <LuckyPopover title="同步规则" content="数据将在每 5 分钟同步一次；失败任务会自动重试。" placement="top" trigger="click">
                <template #reference><LuckyButton>查看规则</LuckyButton></template>
              </LuckyPopover>
              <p class="demo-label__meta">Popover 为非模态浮层，点击外部收起；含交互内容时由调用方处理 Esc 关闭，长内容限制在视口内滚动，不锁定底层操作。</p>
            </div>
            <div id="component-dialog" class="demo-card demo-field">
              <span class="demo-label">配置弹窗<span class="demo-label__meta">阻断操作与脏状态</span></span>
              <div class="demo-button-row"><LuckyButton type="primary" @click="openDemoConfiguration">打开配置弹窗</LuckyButton></div>
              <p class="demo-label__meta">修改配置后关闭，可体验未保存确认。</p>
              <p role="status" aria-live="polite" class="demo-label__meta">{{ demoConfigurationNotice }}</p>
            </div>
          </div>
          <RowOperationExample id="component-row-operations" />
          <ShowcaseCode title="浮层接入代码" description="需先加载 Lucky 主题与 Token；包含提示、浮层、配置草稿和放弃确认。保存仅在本次演示生效，不连接服务。" :code="overlayExampleCode" code-label="浮层 Vue 示例代码" />
        </section>

        <section id="patterns" class="site-section demo-section pattern-section">
          <div class="section-heading">
            <div><p class="section-kicker">10 / LIST PATTERN</p><h2>列表范式</h2></div>
            <p>提单接单与 VGM 提交共用列表结构，支持状态单选过滤、查询、排序和分页。</p>
          </div>
          <div
            id="pattern-list"
            ref="patternFrameRef"
            class="pattern-frame"
            :class="{ 'pattern-frame--preview': patternPreviewOpen }"
            :role="patternPreviewOpen ? 'dialog' : undefined"
            :aria-modal="patternPreviewOpen ? 'true' : undefined"
            :aria-labelledby="patternPreviewOpen ? 'pattern-preview-title' : undefined"
          >
            <div class="pattern-frame__rail">
              <span id="pattern-preview-title" :title="`固定演示时间：${patternSampleTime}，倒计时与截单筛选以此为准`">{{ patternPreviewOpen ? '列表页 · 视口预览' : '提单接单 / VGM 提交' }} · 样例时间 04-25 12:00</span>
              <div class="pattern-frame__rail-actions">
                <PatternRequirementReview v-if="patternPreviewOpen" :beside-assistant="preReviewOpen" v-model:open="reviewOpen" v-model:requirement="reviewRequirement" v-model:detail-open="reviewDetailOpen" page="list" @locate="locateReviewFromList" />
                <LuckySelect
                  v-if="!patternPreviewOpen"
                  v-model="patternDemoState"
                  size="small"
                  aria-label="原型状态演示"
                  class="pattern-demo-state-select"
                >
                  <ElOption
                    v-for="stateOption in patternDemoStateOptions"
                    :key="stateOption.value"
                    :label="stateOption.label"
                    :value="stateOption.value"
                  />
                </LuckySelect>
                <span v-if="!patternPreviewOpen" class="pattern-frame__width"><span class="type-numeric">{{ patternContentWidth }}px</span><span v-if="patternContentWidth < 1200" class="pattern-frame__width-note"> · 固定列保留，中间区域可横向滚动</span></span>
                <LuckyButton v-show="!patternPreviewOpen" size="small" @click="openPatternPreview($event)">视口预览</LuckyButton>
                <LuckyButton v-show="patternPreviewOpen" size="small" class="pattern-preview-close" @click="closePatternPreview()">
                  <X :size="14" :stroke-width="1.75" />关闭预览
                </LuckyButton>
              </div>
            </div>
            <div class="pattern-list-workspace" :class="{ 'has-pre-review-dock': preReviewEnabled && preReviewOpen }">
            <LuckyProductNavigation v-model="patternProductNavigationKey" :items="productNavigationItems" aria-label="页面范式产品导航">
              <template #account="{ compact }">
                <div v-if="preReviewEnabled" class="pattern-account-controls">
                  <PreReviewAssistant v-model:open="preReviewOpen" v-model:command="preReviewCommand"
                    :dock="preReviewDock" :results="preReviewResults" :scope-count="preReviewRows.length" :cutoff-count="preReviewCutoffResults.length" :risk="preReviewRisk" :session-metrics="preReviewSessionMetrics" @inspect="inspectPreReviewResult" @apply="applyPreReviewResults" />
                  <DemoProductNavigationAccount :compact="compact" />
                </div>
                <DemoProductNavigationAccount v-else :compact="compact" />
              </template>
            </LuckyProductNavigation>
            <div ref="patternContentRef" class="pattern-frame__content">
              <LuckyTabs
                :model-value="patternPrimaryTab"
                variant="primary"
                @update:model-value="requestPatternTabChange"
              >
                <ElTabPane label="提单接单" name="bill-receive" />
                <ElTabPane label="VGM提交" name="vgm-submit" />
                <ElTabPane label="全部邮件" name="all-mail" />
                <ElTabPane label="文件建单" name="file-order" />
              </LuckyTabs>
              <div v-if="preReviewApplied" class="pattern-pre-review-filter">
                <span>Agent 结果：{{ preReviewApplied.label }}</span>
                <LuckyButton text type="primary" class="pattern-pre-review-clear" @click="clearPreReviewResults()">恢复原列表</LuckyButton>
              </div>
              <div class="demo-toolbar demo-toolbar--filters">
                <LuckySelect v-if="patternVisibleFilters.tag" v-model="patternFilters.tag" clearable :data-display="getPatternFilterDisplay('tag', '标签筛选')" aria-label="标签筛选" placeholder="标签筛选" class="pattern-filter-select" :class="{ 'pattern-filter--active': patternFilters.tag }">
                  <template #label="{ label: optionLabel }">标签筛选：{{ optionLabel }}</template>
                  <ElOption v-for="tag in patternTagOptions" :key="tag" :label="tag" :value="tag === '需关注' ? 'focus' : tag === '测试标签' ? 'test' : tag" />
                </LuckySelect>
                <LuckySelect v-if="patternVisibleFilters.customer" v-model="patternFilters.customer" clearable :data-display="getPatternFilterDisplay('customer', '委托客户')" aria-label="委托客户" placeholder="委托客户" class="pattern-filter-select" :class="{ 'pattern-filter--active': patternFilters.customer }">
                  <template #label="{ label: optionLabel }">委托客户：{{ optionLabel }}</template>
                  <ElOption label="全球捷运" value="global" /><ElOption label="安泰" value="antai" />
                </LuckySelect>
                <LuckySelect v-if="patternVisibleFilters.company" v-model="patternCompany" multiple clearable :data-display="patternCompany.length ? `船公司：${patternCompanyValue}` : '船公司'" aria-label="船公司" placeholder="船公司" class="pattern-filter-select pattern-filter-company" :class="{ 'pattern-filter--active': patternCompany.length > 0 }">
                  <template #tag>
                    <span v-if="patternCompany.length" class="pattern-filter-value">船公司：{{ patternCompanyValue }}</span>
                  </template>
                  <ElOption label="MSK" value="MSK" /><ElOption label="COSCO" value="COSCO" /><ElOption label="MSC" value="MSC" />
                </LuckySelect>
                <LuckySelect v-if="patternVisibleFilters.origin" v-model="patternFilters.origin" clearable :data-display="getPatternFilterDisplay('origin', '装货港')" aria-label="装货港" placeholder="装货港" class="pattern-filter-select" :class="{ 'pattern-filter--active': patternFilters.origin }">
                  <template #label="{ label: optionLabel }">装货港：{{ optionLabel }}</template>
                  <ElOption label="NINGBO" value="NINGBO" /><ElOption label="SHANGHAI" value="SHANGHAI" />
                </LuckySelect>
                <LuckySelect v-if="patternVisibleFilters.destination" v-model="patternFilters.destination" clearable :data-display="getPatternFilterDisplay('destination', '卸货港')" aria-label="卸货港" placeholder="卸货港" class="pattern-filter-select" :class="{ 'pattern-filter--active': patternFilters.destination }">
                  <template #label="{ label: optionLabel }">卸货港：{{ optionLabel }}</template>
                  <ElOption label="COCHIN" value="COCHIN" /><ElOption label="HO CHI MINH" value="HOCHIMINH" />
                </LuckySelect>
                <LuckySelect v-if="patternVisibleFilters.handler" v-model="patternFilters.handler" clearable :data-display="getPatternFilterDisplay('handler', '处理人')" aria-label="处理人" placeholder="处理人" class="pattern-filter-select" :class="{ 'pattern-filter--active': patternFilters.handler }">
                  <template #label="{ label: optionLabel }">处理人：{{ optionLabel }}</template>
                  <ElOption label="吴磊" value="wulei" /><ElOption label="黄健" value="huangjian" />
                </LuckySelect>
                <LuckySelect v-if="patternVisibleFilters.mergeType" v-model="patternFilters.mergeType" clearable :data-display="getPatternFilterDisplay('mergeType', '单据类型')" aria-label="单据类型" placeholder="单据类型" class="pattern-filter-select" :class="{ 'pattern-filter--active': patternFilters.mergeType }">
                  <template #label="{ label: optionLabel }">单据类型：{{ optionLabel }}</template>
                  <ElOption label="单票" value="single" /><ElOption label="合票" value="merge" /><ElOption label="拆单" value="split" />
                </LuckySelect>
                <LuckySelect v-if="patternVisibleFilters.exception" v-model="patternFilters.exception" clearable :data-display="getPatternFilterDisplay('exception', '异常原因')" aria-label="异常原因" placeholder="异常原因" class="pattern-filter-select" :class="{ 'pattern-filter--active': patternFilters.exception }">
                  <template #label="{ label: optionLabel }">异常原因：{{ optionLabel }}</template>
                  <ElOption label="提单号异常" value="bill" /><ElOption label="提单重复" value="duplicate" />
                </LuckySelect>
                <div v-if="patternVisibleFilters.createdAt" class="pattern-filter-date-field" :class="{ 'pattern-filter-date-field--active': hasPatternCreatedAt }">
                  <span v-if="hasPatternCreatedAt" class="pattern-filter-date-prefix">创建时间：</span>
                  <LuckyDatePicker
                    v-model="patternCreatedAt"
                    clearable
                    type="daterange"
                    :range-separator="hasPatternCreatedAt ? '至' : ''"
                    :start-placeholder="hasPatternCreatedAt ? '开始日期' : '创建时间'"
                    :end-placeholder="hasPatternCreatedAt ? '结束日期' : ''"
                    value-format="YYYY-MM-DD"
                    aria-label="创建时间"
                    class="pattern-filter-date"
                  />
                  <ChevronDown class="pattern-filter-date-caret" :size="14" :stroke-width="1.75" aria-hidden="true" />
                </div>
                <LuckySelect v-if="patternVisibleFilters.updated" v-model="patternFilters.updated" clearable :data-display="getPatternFilterDisplay('updated', '更新时间')" aria-label="更新时间" placeholder="更新时间" class="pattern-filter-select" :class="{ 'pattern-filter--active': patternFilters.updated }">
                  <template #label="{ label: optionLabel }">更新时间：{{ optionLabel }}</template>
                  <ElOption label="今天" value="today" /><ElOption label="近 7 天" value="7d" /><ElOption label="近 30 天" value="30d" />
                </LuckySelect>
                <PatternKeywordInput
                  v-if="patternVisibleFilters.search"
                  ref="patternKeywordInput"
                  v-model="patternFilters.search"
                  placeholder="搜索委托/提单号/工单，多个使用逗号/空格/分号分隔"
                  class="pattern-filter-search"
                  aria-label="搜索委托、提单号或工单，支持多个关键词"
                  @draft-change="patternKeywordDrafting = $event"
                />
                <div class="pattern-check-group">
                  <LuckyCheckbox v-if="patternVisibleFilters.hasVgm" v-model="patternHasVgm">有VGM</LuckyCheckbox>
                  <LuckyCheckbox v-if="patternVisibleFilters.mailUpdated" v-model="patternMailUpdated">邮件有更新</LuckyCheckbox>
                  <LuckyCheckbox v-if="patternVisibleFilters.cutoff5h" v-model="patternCutoff5h">5H内截单</LuckyCheckbox>
                </div>
                <div class="demo-filter-actions pattern-filter-actions">
                  <LuckySplitButton
                    :class="{ 'pattern-query-button--attention': patternDirty }"
                    popper-class="pattern-query-groups"
                    @click="runPatternQuery"
                    @command="handlePatternQueryCommand"
                  >
                    {{ patternDirty ? '点击查询' : '查询' }}
                    <template #dropdown>
                      <ElDropdownItem command="save" class="pattern-query-save-item">
                        <span class="pattern-query-menu-item">
                          <FilePlus2 :size="16" :stroke-width="1.75" />
                          <span class="pattern-query-save-label">保存为新条件组</span>
                        </span>
                      </ElDropdownItem>
                      <ElDropdownItem
                        v-for="group in patternVisibleGroups"
                        :key="group.id"
                        :command="`load:${group.id}`"
                        :class="[
                          'pattern-query-group-item',
                          { 'is-active': patternActiveGroupId === group.id },
                        ]"
                      >
                        <span class="pattern-query-group-item__label">
                          <Check
                            v-if="patternActiveGroupId === group.id"
                            :size="16"
                            :stroke-width="1.75"
                          />
                          <span v-else class="pattern-query-group-item__icon-spacer" />
                          <span>{{ group.name }}</span>
                        </span>
                        <LuckyTooltip content="删除条件组" placement="top" :show-after="0">
                          <button
                            type="button"
                            class="pattern-query-group-item__delete"
                            aria-label="删除条件组"
                            @click.stop="removePatternGroup(group.id)"
                          >
                            <Trash2 :size="16" :stroke-width="1.75" />
                          </button>
                        </LuckyTooltip>
                      </ElDropdownItem>
                    </template>
                  </LuckySplitButton>
                  <LuckyButton data-workbench-anchor="list.actions.reset" @click="resetAndQueryPatternFilters">重置</LuckyButton>
                  <LuckyButton link class="pattern-query-settings" @click="openPatternQuerySettings">
                    <SlidersHorizontal :size="16" :stroke-width="1.75" />设置查询条件
                  </LuckyButton>
                </div>
              </div>
              <div class="demo-status-filter">
                <LuckyStatusFilter
                  v-model="patternStatus"
                  v-model:sub-model-value="patternStatusChild"
                  :options="patternStatusOptions"
                  variant="unread"
                  divided
                  aria-label="状态过滤"
                  sub-aria-label="状态下级筛选"
                />
              </div>
              <div v-if="patternDemoState === 'error'" class="pattern-result-state pattern-result-state--error" role="alert">
                <CircleAlert :size="20" :stroke-width="1.75" />
                <div>
                  <b>结果加载失败</b>
                  <span>已保留当前查询快照与表头结构，可重新请求数据。</span>
                </div>
                <LuckyButton @click="runPatternQuery"><RotateCcw :size="14" :stroke-width="1.75" />重试</LuckyButton>
              </div>
              <div
                id="component-table"
                ref="patternTableShellRef"
                class="demo-list pattern-table-shell"
                :aria-busy="patternQueryLoading || patternDemoState === 'loading'"
              >
                <LuckyTable
                  :data="patternVisibleRows"
                  :height="patternPreviewOpen ? patternPreviewTableHeight : 640"
                  scrollbar-always-on
                  border
                  allow-drag-last-column
                  row-key="key"
                  :current-row-key="selectedRowId"
                  highlight-current-row
                  aria-label="业务列表"
                  @row-click="handlePatternRowClick"
                  @sort-change="handlePatternSortChange"
                  @header-dragend="handlePatternHeaderDragEnd"
                >
                  <template #empty>
                    <div class="pattern-empty-state">
                      <template v-if="patternDemoState === 'permission'">
                        <LockKeyhole :size="28" :stroke-width="1.75" />
                        <b>暂无查看权限</b>
                        <span>当前账号缺少该列表的数据查看权限，请联系业务管理员开通。</span>
                        <LuckyButton @click="patternDemoState = 'normal'">退出状态演示</LuckyButton>
                      </template>
                      <template v-else>
                        <LuckyEmpty description="当前条件下暂无结果">
                          <LuckyButton @click="resetAndQueryPatternFilters">恢复默认条件并查询</LuckyButton>
                        </LuckyEmpty>
                      </template>
                    </div>
                  </template>
                  <LuckyTableColumn
                    v-for="column in patternVisibleColumns"
                    :key="`${activePatternColumnProfile}-${column.key}`"
                    :prop="column.prop"
                    :label="column.label"
                    :width="column.width"
                    :fixed="column.fixed"
                    :sortable="column.sortable ? 'custom' : undefined"
                    :resizable="column.key !== 'action'"
                  >
                    <template v-if="column.key === 'action'" #header>
                      <span class="pattern-column-header">
                        <span>操作</span>
                        <LuckyPopover
                          v-model:visible="patternColumnSettingsOpen"
                          trigger="click"
                          placement="bottom-end"
                          popper-class="pattern-column-settings-popper"
                          :popper-options="{ modifiers: [{ name: 'preventOverflow', options: { padding: 8 } }] }"
                          :show-arrow="false"
                          :width="'calc(var(--lucky-space-64) * 4 + var(--lucky-space-20))'"
                          @before-enter="preparePatternColumnSettings"
                        >
                          <template #reference>
                            <button
                              type="button"
                              class="pattern-column-settings-trigger"
                              aria-label="表头设置"
                              title="表头设置"
                              @click.stop
                            >
                              <Settings :size="16" :stroke-width="1.75" />
                            </button>
                          </template>
                          <div class="pattern-column-settings" @click.stop>
                            <header class="pattern-column-settings__header">
                              <b>表头设置</b>
                              <LuckyButton text class="lucky-close-action pattern-column-settings__close" aria-label="关闭表头设置" @click="cancelPatternColumnSettings">
                                <X :size="16" :stroke-width="1.75" />
                              </LuckyButton>
                            </header>
                            <div class="pattern-column-settings__body">
                              <section class="pattern-column-settings__section">
                                <h4>显示字段</h4>
                                <div role="list">
                                  <div
                                    v-for="column in patternColumnSettingsVisible"
                                    :key="column.key"
                                    class="pattern-column-settings__row"
                                    :class="{ 'is-dragging': draggingPatternColumnKey === column.key }"
                                    role="listitem"
                                    draggable="true"
                                    @dragstart="handlePatternColumnDragStart($event, column.key)"
                                    @dragover="handlePatternColumnDragOver($event, column.key)"
                                    @dragend="handlePatternColumnDragEnd"
                                  >
                                    <GripVertical
                                      class="pattern-column-settings__drag"
                                      :size="16"
                                      :stroke-width="1.75"
                                      aria-hidden="true"
                                    />
                                    <span class="pattern-column-settings__label">{{ column.label }}</span>
                                    <button
                                      type="button"
                                      class="pattern-column-settings__fixed"
                                      :class="{ 'is-fixed': getPatternColumnFixedRank(column.key) }"
                                      :aria-pressed="Boolean(getPatternColumnFixedRank(column.key))"
                                      @mousedown.stop
                                      @click.stop="togglePatternColumnFixed(column.key)"
                                      :aria-label="
                                        getPatternColumnFixedRank(column.key)
                                          ? `取消固定${column.label}`
                                          : `固定${column.label}`
                                      "
                                    >
                                      <Pin
                                        :size="16"
                                        :stroke-width="1.75"
                                        :fill="getPatternColumnFixedRank(column.key) ? 'currentColor' : 'none'"
                                      />
                                    </button>
                                    <LuckySwitch
                                      :model-value="column.visible"
                                      :aria-label="`显示${column.label}`"
                                      @update:model-value="togglePatternColumnVisibility(column.key)"
                                    />
                                  </div>
                                </div>
                              </section>
                              <section
                                v-if="patternColumnSettingsHidden.length"
                                class="pattern-column-settings__section"
                              >
                                <h4>未显示字段</h4>
                                <div role="list">
                                  <div
                                    v-for="column in patternColumnSettingsHidden"
                                    :key="column.key"
                                    class="pattern-column-settings__row pattern-column-settings__row--hidden"
                                    role="listitem"
                                  >
                                    <span class="pattern-column-settings__drag-spacer" />
                                    <span class="pattern-column-settings__label">{{ column.label }}</span>
                                    <LuckySwitch
                                      :model-value="column.visible"
                                      :aria-label="`显示${column.label}`"
                                      @update:model-value="togglePatternColumnVisibility(column.key)"
                                    />
                                  </div>
                                </div>
                              </section>
                            </div>
                            <footer class="pattern-column-settings__footer">
                              <LuckyButton class="pattern-column-settings__button" @click="cancelPatternColumnSettings">取消</LuckyButton>
                              <LuckyButton class="pattern-column-settings__button" @click="resetPatternColumnDraft">重置默认</LuckyButton>
                              <LuckyButton class="pattern-column-settings__button" type="primary" @click="applyPatternColumnSettings">确定</LuckyButton>
                            </footer>
                          </div>
                        </LuckyPopover>
                      </span>
                    </template>
                    <template #default="{ row }">
                      <template v-if="column.key === 'action'">
                        <ElDropdown
                          v-if="activePatternColumnProfile !== 'bill-receive' || receiptActions(row).length"
                          trigger="click"
                          placement="bottom-end"
                          :popper-class="['lucky-theme', { 'receipt-actions-menu': activePatternColumnProfile === 'bill-receive' }]"
                          @click.stop
                          @command="activePatternColumnProfile === 'bill-receive' ? openReceiptAction($event, row) : handlePatternRowCommand($event, row)"
                        >
                          <LuckyButton link class="pattern-operation-more" aria-label="更多操作" @click.stop>
                            <Ellipsis :size="16" :stroke-width="1.75" />
                          </LuckyButton>
                          <template #dropdown>
                            <ElDropdownMenu>
                              <template v-if="activePatternColumnProfile === 'bill-receive'">
                                <ElDropdownItem v-for="(action, index) in receiptActions(row)" :key="action" :command="action" :divided="index > 0 && ['转为拆单', '关闭'].includes(action) && !['转为拆单', '关闭'].includes(receiptActions(row)[index - 1])">{{ action }}</ElDropdownItem>
                              </template>
                              <template v-else>
                              <ElDropdownItem command="detail"><Eye :size="14" :stroke-width="1.75" />查看详情</ElDropdownItem>
                              <ElDropdownItem command="copy"><Copy :size="14" :stroke-width="1.75" />复制提单号</ElDropdownItem>
                              <ElDropdownItem command="note"><NotebookPen :size="14" :stroke-width="1.75" />添加备注</ElDropdownItem>
                              </template>
                            </ElDropdownMenu>
                          </template>
                        </ElDropdown>
                        <LuckyButton v-else link class="pattern-operation-more" aria-label="更多操作" @click.stop><Ellipsis :size="16" :stroke-width="1.75" /></LuckyButton>
                      </template>
                      <template v-else-if="column.key === 'bill'">
                        <span class="pattern-bill-cell">
                        <LuckyTag v-if="activePatternColumnProfile === 'bill-receive'" variant="outline" :class="{ 'pattern-bill-kind--single': row.billKind === '单票' }" :status="patternBillKindStatus(row.billKind)">{{ row.billKind }}</LuckyTag>
                        <LuckyButton link class="pattern-cell-action" @click.stop="navigateToBillDetail(row)">
                          <span v-if="activePatternColumnProfile === 'vgm-submit'" class="pattern-cell-stack">
                            {{ row.bill }}<small>{{ row.bookingNo }}</small>
                          </span>
                          <span v-else>{{ row.bill }}</span>
                        </LuckyButton>
                        </span>
                      </template>
                      <template v-else-if="column.key === 'cutoff'">
                        <span class="pattern-cell-stack">
                          {{ row.cutoff }}
                          <BillCutoffCountdown :text="row.cutoffSecondary" :within5h="row.cutoffWithin5h" />
                        </span>
                      </template>
                      <template v-else-if="column.key === 'orderType'">
                        <span class="pattern-mail-count">
                          <LuckyBadge
                            :value="row.mailUpdateCount"
                            :max="99"
                            :hidden="row.mailUpdateCount === 0"
                            badge-class="pattern-mail-count__value"
                          >
                            <LuckyTag variant="outline" :status="row.orderType === '邮件' ? 'success' : 'pending'">{{ row.orderType }}</LuckyTag>
                            <template #content="{ value }">
                              <span role="status" :aria-label="`邮件有 ${row.mailUpdateCount} 条更新`">{{ value }}</span>
                            </template>
                          </LuckyBadge>
                        </span>
                      </template>
                      <template v-else-if="column.key === 'tag'">
                        <LuckyTooltip v-if="row.tag.length" :content="row.tag.join('、')" :disabled="patternOverflowTextKey !== `${row.key}-tag`" placement="top" :show-after="200">
                          <LuckyCapsule class="pattern-supplement-entry" :aria-label="`修改标签：${row.tag.join('、')}`" @mouseenter="checkPatternTextOverflow($event, `${row.key}-tag`)" @focus="checkPatternTextOverflow($event, `${row.key}-tag`)" @click.stop="openPatternTags(row)"><span class="pattern-supplement-entry__text">{{ row.tag.join('；') }}</span></LuckyCapsule>
                        </LuckyTooltip>
                        <LuckyCapsule v-else class="pattern-supplement-empty" appearance="dashed" @click.stop="openPatternTags(row)">
                          <Plus :size="16" :stroke-width="1.75" />标签
                        </LuckyCapsule>
                      </template>
                      <template v-else-if="column.key === 'status'">
                        <span v-if="row.preReviewSubmitted" class="pattern-status-cell"><LuckyTag status="success">已模拟提交</LuckyTag></span>
                        <span v-else class="pattern-status-cell">
                          <LuckyTooltip v-if="row.statusKey === 'exception'" :content="row.exceptionDetail" placement="top" :show-after="200">
                            <LuckyTag :status="row.status" tabindex="0">{{ row.statusLabel }}</LuckyTag>
                          </LuckyTooltip>
                          <LuckyTag v-else :status="row.status">{{ row.statusLabel }}</LuckyTag>
                          <LuckyTooltip v-if="row.statusLabel === 'VC已出'" content="收到邮件回执" placement="top" :show-after="0">
                            <span
                              class="pattern-status-marker pattern-status-marker--receipt"
                              role="img"
                              tabindex="0"
                              aria-label="收到邮件回执"
                              @click.stop="openPatternVcMail(row)"
                              @keydown.enter.stop.prevent="openPatternVcMail(row)"
                            >
                              <Mail :size="16" :stroke-width="1.75" aria-hidden="true" />
                            </span>
                          </LuckyTooltip>
                          <LuckyTooltip
                            v-else-if="['待处理', '待生成预览件', '待提交船公司'].includes(row.statusLabel)"
                            content="开始处理"
                            placement="top"
                            :show-after="0"
                          >
                            <span
                              class="pattern-status-marker pattern-status-marker--processing"
                              role="img"
                              tabindex="0"
                              aria-label="开始处理"
                              @click.stop
                            >
                              <NotebookPen :size="16" :stroke-width="1.75" aria-hidden="true" />
                            </span>
                          </LuckyTooltip>
                          <LuckyTooltip v-else-if="row.statusLabel === '已提交船公司'" content="官网已有提交记录" placement="top" :show-after="0">
                            <span
                              class="pattern-status-marker pattern-status-marker--submitted"
                              role="img"
                              tabindex="0"
                              aria-label="官网已有提交记录"
                              @click.stop
                            >
                              <CircleAlert :size="16" :stroke-width="1.75" aria-hidden="true" />
                            </span>
                          </LuckyTooltip>
                        </span>
                      </template>
                      <template v-else-if="column.key === 'exception'">
                        <LuckyTooltip v-if="row.exception !== '—'" :content="row.exceptionDetail" placement="top" :show-after="200">
                          <LuckyTag status="danger" tabindex="0">{{ row.exception }}</LuckyTag>
                        </LuckyTooltip>
                        <span v-else>-</span>
                      </template>
                      <template v-else-if="column.key === 'attachment'">
                        <LuckyButton link @click.stop="openPatternMail(row, true)">
                          <Paperclip :size="14" :stroke-width="1.75" />{{ row.attachment }}
                        </LuckyButton>
                      </template>
                      <template v-else-if="column.key === 'containerSubmitted'">
                        <span class="type-numeric">{{ row.containerSubmitted }} / {{ row.containerTotal }}</span>
                      </template>
                      <template v-else-if="column.key === 'createdAt' || column.key === 'updatedAt'">
                        <span class="pattern-time-cell">
                          <span class="pattern-cell-stack pattern-time-value">
                            <span>{{ (column.key === 'createdAt' ? row.createdAt : row.updatedAt).slice(0, 10) }}</span>
                            <small>{{ (column.key === 'createdAt' ? row.createdAt : row.updatedAt).slice(11, 16) }}</small>
                          </span>
                          <span v-if="column.key === 'updatedAt' && activePatternColumnProfile === 'vgm-submit'">{{ row.updater }}</span>
                        </span>
                      </template>
                      <template v-else-if="column.key === 'handler'">
                        <span class="pattern-ai-handler">
                          <Workflow v-if="row.handler === 'ai-service'" :size="14" :stroke-width="1.75" />{{ row.handler }}
                        </span>
                      </template>
                      <template v-else-if="column.key === 'customer'">
                        <span class="pattern-cell-stack">
                          {{ row.customer }}<small>{{ row.customerEmail }}</small>
                        </span>
                      </template>
                      <template v-else-if="column.key === 'relatedBill'">
                        <LuckyTooltip v-if="receiptGroup(row.key)" :content="receiptRelatedBill(row)" :disabled="receiptRelatedBillLabel(row) === receiptRelatedBill(row)" placement="top" :show-after="200">
                          <span class="pattern-related-bill">
                            <LuckyTag size="small">{{ row.billKind === '主单' ? '子单' : '主单' }}</LuckyTag>
                            <span>{{ receiptRelatedBillLabel(row) }}</span>
                          </span>
                        </LuckyTooltip>
                        <template v-else>{{ formatPatternCellValue(receiptRelatedBill(row)) }}</template>
                      </template>
                      <template v-else-if="column.key === 'relatedVgm'">{{ formatPatternCellValue(row.hasVgm ? row.relatedVgm : undefined) }}</template>
                      <template v-else-if="column.key === 'content'">
                        <button type="button" class="pattern-content-text" @click.stop="openPatternMail(row)">{{ row.content }}</button>
                        <template v-if="row.contentSource === 'msk-template'">
                          <LuckyTag v-if="row.templateIssues?.length" size="small" status="danger" class="pattern-content-source"><CircleAlert :size="12" aria-hidden="true" />模板导入异常</LuckyTag>
                          <LuckyTag v-else size="small" status="neutral" class="pattern-content-source">标准模板导入</LuckyTag>
                        </template>
                      </template>
                      <template v-else-if="column.key === 'origin'">
                        <span class="pattern-cell-stack pattern-location-value"><span :title="row.origin.replace(/\s+/g, ' ')">{{ row.origin.replace(/\s+/g, ' ') }}</span><small :title="row.placeOfReceipt">{{ row.placeOfReceipt || '-' }}</small></span>
                      </template>
                      <template v-else-if="column.key === 'destination'">
                        <span class="pattern-cell-stack pattern-location-value"><span :title="row.destination.replace(/\s+/g, ' ')">{{ row.destination.replace(/\s+/g, ' ') }}</span><small :title="row.placeOfDelivery">{{ row.placeOfDelivery || '-' }}</small></span>
                      </template>
                      <template v-else-if="column.key === 'note' || column.key === 'feedback'">
                        <LuckyTooltip
                          v-if="patternTextHasValue(row[column.key])"
                          :content="row[column.key]"
                          :disabled="patternOverflowTextKey !== `${row.key}-${column.key}`"
                          placement="top"
                          :show-after="200"
                        >
                          <LuckyCapsule
                            class="pattern-supplement-entry"
                            :aria-label="`修改${column.key === 'note' ? '备注' : '反馈'}：${row[column.key]}`"
                            @mouseenter="checkPatternTextOverflow($event, `${row.key}-${column.key}`)"
                            @focus="checkPatternTextOverflow($event, `${row.key}-${column.key}`)"
                            @click.stop="openPatternNote(row, column.key)"
                          ><span class="pattern-supplement-entry__text">{{ row[column.key] }}</span></LuckyCapsule>
                        </LuckyTooltip>
                        <LuckyCapsule v-else class="pattern-supplement-empty" appearance="dashed" @click.stop="openPatternNote(row, column.key)">
                          <Plus :size="16" :stroke-width="1.75" />{{ column.key === 'note' ? '备注' : '反馈' }}
                        </LuckyCapsule>
                      </template>
                      <span v-else>{{ getPatternColumnValue(row, column.prop) }}</span>
                    </template>
                  </LuckyTableColumn>
                </LuckyTable>
                <div v-if="patternQueryLoading || patternDemoState === 'loading'" class="pattern-table-loading" role="status" aria-live="polite">
                  <LoaderCircle :size="20" :stroke-width="1.75" />
                  <span>正在更新列表结果…</span>
                </div>
              </div>
              <div v-if="patternDemoState !== 'permission'" id="component-pagination" class="demo-pagination-bar pattern-pagination-bar">
                <div class="demo-pagination-controls">
                  <LuckyPagination
                    v-model:current-page="patternPage"
                    v-model:page-size="patternPageSize"
                    :total="patternTableTotal"
                    :page-sizes="[20, 50, 100]"
                    layout="total, sizes, prev, pager, next"
                    @size-change="handlePatternPageSizeChange"
                  />
                </div>
              </div>
            </div>
              <div ref="preReviewDock" v-show="preReviewEnabled && preReviewOpen" class="pattern-pre-review-dock" />
            </div>
          </div>
        </section>

        <section id="pattern-detail" class="site-section demo-section pattern-section">
          <div class="section-heading">
            <div><p class="section-kicker">11 / DETAIL PATTERN</p><h2>详情范式</h2></div>
            <p>资料与表单对照，支持查看字段来源并引用清洗值。保存与提交按阶段接入。</p>
          </div>
          <component v-if="billDetailPatternComponent" :is="billDetailPatternComponent" :row-actions="detailRecord ? receiptActions(detailRecord) : []" @row-action="detailRecord && openReceiptAction($event, detailRecord)" ref="billDetailPattern" v-model:review-open="reviewOpen" :review-version="reviewVersion" v-model:review-requirement="reviewRequirement" v-model:review-detail-open="reviewDetailOpen" :bill-number="detailBillNumber" :record="detailRecord" :detail-state="[patternRecords, receiptSplitGroups]" :status-label="detailRecord?.statusLabel" :status-tone="detailRecord?.status" :pre-review-command="reviewVersion === 'proposal' ? preReviewTask?.command : null" @return-list="returnToPatternList" @record-saved="syncDetailToList" @convert-split-bill="convertSplitBill" :tag-options="patternTagOptions" @supplement-saved="syncDetailSupplement" @preview-change="handleDetailPreviewChange" @locate-list="locateListTarget" @locate-msk="locateMskReview" />
        </section>

        <footer class="site-footer">
          <div><span class="site-footer__mark">L</span><p><b>Lucky design</b></p></div>
          <div class="site-footer__meta"><span>Version <b class="type-numeric">{{ specVersion }}</b></span><span>Element Plus {{ elementPlusVersion }}</span><span>更新于 {{ specMonth }}</span></div>
        </footer>
      </main>
    </div>

    <dialog
      v-if="searchOpen"
      ref="searchDialogRef"
      class="site-search-dialog"
      aria-labelledby="site-search-title"
      @cancel.prevent="closeSearch()"
      @click.self="closeSearch()"
    >
      <div class="site-search__head">
        <div class="site-search__field">
          <Search v-bind="iconDefaults" aria-hidden="true" />
          <label id="site-search-title" class="visually-hidden" for="site-search-input">全局搜索</label>
          <input
            id="site-search-input"
            ref="searchInputRef"
            v-model="searchQuery"
            type="search"
            role="combobox"
            aria-autocomplete="list"
            aria-controls="site-search-results"
            aria-haspopup="listbox"
            aria-expanded="true"
            :aria-activedescendant="activeSearchOptionId"
            aria-label="搜索组件、Token 或页面范式"
            autocomplete="off"
            placeholder="搜索组件、Token 或页面范式"
          />
          <button class="site-search__close lucky-close-action" type="button" aria-label="关闭搜索" @click="closeSearch()">
            <X v-bind="iconDefaults" aria-hidden="true" />
          </button>
        </div>
        <p class="site-search__summary" aria-live="polite">
          {{ normalizedSearchQuery ? `${searchResults.length} 个匹配结果` : '常用组件与页面范式' }}
        </p>
      </div>

      <div id="site-search-results" class="site-search__results" role="listbox" aria-label="搜索结果">
        <button
          v-for="(result, index) in searchResults"
          :id="`site-search-option-${index}`"
          :key="`${result.group}-${result.title}-${result.target}`"
          type="button"
          role="option"
          :aria-selected="searchActiveIndex === index"
          :class="{ 'is-active': searchActiveIndex === index }"
          class="site-search__result"
          @click="navigateToSearchTarget(result)"
          @mousemove="searchActiveIndex = index"
        >
          <span class="site-search__result-copy">
            <b>{{ result.title }}</b>
            <small>{{ result.meta }}</small>
          </span>
          <span class="site-search__result-group">{{ result.group }}</span>
        </button>
        <div v-if="!searchResults.length" class="site-search__empty">
          <p>没有找到匹配项</p>
          <span>尝试输入组件名、Token ID（如 color.brand.primary）或“列表页”。</span>
        </div>
      </div>

      <div class="site-search__footer" aria-hidden="true">
        <span><kbd>↑</kbd><kbd>↓</kbd> 选择</span>
        <span><kbd>Enter</kbd> 跳转</span>
        <span><kbd>Esc</kbd> 关闭</span>
      </div>
    </dialog>

    <LuckyDialog v-model="dialogOpen" title="同步配置" width="520px" :before-close="requestDemoConfigurationClose">
      <p class="demo-dialog-copy">仅在本次演示中保存同步频率和通知方式，不调用服务。</p>
      <LuckyForm label-position="top">
        <LuckyFormItem label="同步频率">
          <LuckyRadioGroup v-model="formState.scope">
            <LuckyRadio value="mine">每 5 分钟</LuckyRadio>
            <LuckyRadio value="team">每小时</LuckyRadio>
          </LuckyRadioGroup>
        </LuckyFormItem>
        <LuckyFormItem label="失败通知">
          <LuckySwitch v-model="formState.enabled" aria-label="失败通知开关" />
        </LuckyFormItem>
      </LuckyForm>
      <template #footer>
        <LuckyButton @click="requestDemoConfigurationClose">取消</LuckyButton>
        <LuckyButton type="primary" @click="saveDemoConfiguration">保存配置</LuckyButton>
      </template>
    </LuckyDialog>

    <LuckyDialog v-model="dirtyDialogOpen" title="放弃未保存的修改？" width="440px">
      <p class="demo-dialog-copy">当前配置尚未保存，关闭后本次修改将丢失。</p>
      <template #footer>
        <LuckyButton @click="closeDirtyDialog">继续编辑</LuckyButton>
        <LuckyButton type="danger" @click="discardDemoConfiguration">放弃修改</LuckyButton>
      </template>
    </LuckyDialog>

    <LuckyDialog
      v-model="patternGroupDialogOpen"
      title="命名条件组"
      class="lucky-dialog--inline-form"
      @closed="patternGroupNameError = ''"
    >
      <div class="pattern-group-name-row">
        <label class="pattern-group-name-label" for="pattern-group-name">
          <span aria-hidden="true">*</span>
          条件组名称
        </label>
        <LuckyInput
          id="pattern-group-name"
          v-model="patternGroupName"
          maxlength="20"
          autofocus
          aria-label="条件组名称"
          :aria-invalid="Boolean(patternGroupNameError)"
          placeholder="请输入"
          class="pattern-group-name-input"
          :class="{ 'is-invalid': patternGroupNameError }"
          @input="patternGroupNameError = ''"
          @keyup.enter="savePatternGroup"
        >
          <template #suffix>
            <span class="pattern-group-name-count">{{ patternGroupName.length }}/20</span>
          </template>
        </LuckyInput>
      </div>
      <template #footer>
        <LuckyButton @click="patternGroupDialogOpen = false">取消</LuckyButton>
        <LuckyButton type="primary" @click="savePatternGroup">确定</LuckyButton>
      </template>
    </LuckyDialog>

    <LuckyDialog v-model="patternTabConfirmOpen" title="切换视图并放弃未应用条件？" width="440px">
      <p class="demo-dialog-copy">筛选区存在尚未查询的修改。继续将载入上一个已应用查询快照。</p>
      <template #footer>
        <LuckyButton @click="patternTabConfirmOpen = false">继续编辑</LuckyButton>
        <LuckyButton type="primary" @click="discardDraftAndSwitchPatternTab">切换视图</LuckyButton>
      </template>
    </LuckyDialog>

    <LuckyDialog
      v-model="patternQuerySettingsOpen"
      class="pattern-query-settings-dialog"
      title="设置查询条件"
      width="520px"
    >
      <div class="pattern-settings-grid">
        <LuckyCheckbox
          v-for="key in patternFilterSettingKeys"
          :key="key"
          v-model="patternVisibleFiltersDraft[key]"
        >
          {{ patternFilterLabels[key] }}
        </LuckyCheckbox>
      </div>
      <template #footer>
        <LuckyButton @click="patternQuerySettingsOpen = false">取消</LuckyButton>
        <LuckyButton type="primary" @click="savePatternQuerySettings">确定</LuckyButton>
      </template>
    </LuckyDialog>

    <RequirementLocationHighlight ref="reviewMailHighlight" />
    <PatternMailDialog ref="patternMailDialog" @opened="highlightOpenedMail" v-model="patternMailOpen" :row="patternMailRow" :kind="patternMailKind" :show-attachments="patternMailShowAttachments" match-expanded-style />

    <PatternRecordEditor v-model="patternTagsOpen" v-model:tags="patternTagsDraft" mode="tags" :title="patternTagsRow?.tag.length ? '修改标签' : '添加标签'" :reference="patternTagsRow?.bill" :options="patternTagOptions" @save="savePatternTags" />
    <PatternRecordEditor v-model="patternNoteOpen" v-model:text="patternNoteDraft" :mode="patternTextField" :title="`${patternNoteRow && patternTextHasValue(patternNoteRow[patternTextField]) ? '修改' : '添加'}${patternTextLabel}`" :reference="patternNoteRow?.bill" @save="savePatternNote" />
    <ReceiptActionDialog :key="receiptActionAppendTo ? 'detail' : 'list'" :append-to="receiptActionAppendTo" v-model="receiptActionOpen" :action="receiptAction" :bill="receiptActionRow?.bill ?? ''" :candidates="receiptCandidates" :relation="receiptAction === '转为拆单' ? receiptRelation : ''" :error="receiptActionError" @confirm="confirmReceiptAction" />
    </div>
  </ElConfigProvider>
</template>
