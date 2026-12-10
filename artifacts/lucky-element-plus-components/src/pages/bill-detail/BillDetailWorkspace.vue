<script setup lang="ts">
import { computed, defineAsyncComponent, nextTick, reactive, ref, watch, onMounted, onBeforeUnmount, onActivated, onDeactivated } from 'vue'
import { Bell, ChevronDown, CornerUpRight, Copy, Download, FileOutput, Link, Mail, Plus, PencilLine, MessageSquareText, Sparkles, RotateCcw, Trash2, X } from '@lucide/vue'
import { ElMessage, ElOption, ElTabPane } from 'element-plus'
import { LuckyBadge, LuckyButton, LuckyCapsule, LuckyCheckbox, LuckyDialog, LuckyForm, LuckyFormItem, LuckyInput, LuckyPopover, LuckyRadio, LuckyRadioGroup, LuckySelect, LuckyTabs, LuckyTag, LuckyTooltip } from '../../components'
import BillPartyPreview from './BillPartyPreview.vue'
import BillTextPreview from './BillTextPreview.vue'
import BillContainerPreview from './BillContainerPreview.vue'
import BillCustomerFormPreview, { customerFieldError, type CustomerPreviewField } from './BillCustomerFormPreview.vue'
import BillPreviewRecords from './BillPreviewRecords.vue'
import BillFieldSource from './BillFieldSource.vue'
import BillSourceHelp from './BillSourceHelp.vue'
import PatternRecordEditor from '../../components/PatternRecordEditor.vue'
import PatternMailDialog from '../../components/PatternMailDialog.vue'
import PatternMailHeader from '../../components/PatternMailHeader.vue'
import { createBillPartyExtensionFields, createBillSourceFields } from './bill-field-sources'

const props = defineProps<{ tagOptions?: string[]; billNumber?: string }>()
const emit = defineEmits<{ 'return-list': []; 'tags-created': [tags: string[]] }>()
const copyBillNumber = async () => {
  try {
    await navigator.clipboard.writeText(props.billNumber ?? 'DEMO-MBL-001')
    ElMessage({ message: '提单号已复制', type: 'success', customClass: 'lucky-theme', appendTo: workspace.value, grouping: true })
  } catch {
    ElMessage({ message: '复制失败，请重试', type: 'error', customClass: 'lucky-theme', appendTo: workspace.value, grouping: true })
  }
}
const submissionChannels = [
  { value: 'classic', label: 'COSCO 经典版', accounts: ['cosco-demo', 'cosco-operations'] },
  { value: 'portal', label: 'COSCO 官网', accounts: ['cosco-web-demo', 'cosco-web-backup'] },
]
const submissionChannel = ref('classic')
const submissionAccount = ref('cosco-demo')
const submissionAccounts = computed(() => submissionChannels.find(item => item.value === submissionChannel.value)?.accounts ?? [])
const changeSubmissionChannel = () => { submissionAccount.value = submissionAccounts.value[0] ?? '' }
const collaboration = reactive({ tags: [] as string[], note: '', feedback: '' })
const editorOpen = ref(false)
const editorMode = ref<'tags' | 'note' | 'feedback'>('tags')
const editorText = ref('')
const editorTags = ref<string[]>([])
const collaborationLabels = { tags: '标签', note: '备注', feedback: '反馈' }
const collaborationValue = (key: 'tags' | 'note' | 'feedback') => key === 'tags' ? collaboration.tags.join('、') : collaboration[key]
const editorTitle = computed(() => `${collaborationValue(editorMode.value) ? '修改' : '添加'}${collaborationLabels[editorMode.value]}`)
function openEditor(key: 'tags' | 'note' | 'feedback') {
  editorMode.value = key
  editorText.value = key === 'tags' ? '' : collaboration[key]
  editorTags.value = [...collaboration.tags]
  editorOpen.value = true
}
function saveEditor() {
  if (editorMode.value === 'tags') {
    collaboration.tags = [...new Set(editorTags.value.map(tag => tag.trim()).filter(Boolean))]
    emit('tags-created', collaboration.tags)
  } else collaboration[editorMode.value] = editorText.value.trim()
  editorOpen.value = false
}
const PatternPdfPreview = defineAsyncComponent(() => import('../../components/PatternPdfPreview.vue'))
const materialPreviewVisible = ref(false)
let materialObserver: IntersectionObserver | undefined
const evidenceTab = ref('materials')
const previewRecordCount = ref(0)
const expandedMail = ref('original')
const showMailHistory = ref(true)
const detailMail = computed(() => ({
  bill: props.billNumber || 'DEMO-MBL-001', content: '提单补料资料，请核对后办理',
  customer: '样例客户', customerEmail: 'customer@lucky.example', carrier: 'COSCO',
  billKind: 'MBL', bookingNo: 'DEMO-BOOKING-001', createdAt: '2026-12-03 15:13:36',
}))
const mailHistory = [
  { id: 'accepted', subject: '【工单受理】提单补料资料', time: '2026-12-03 15:24:47', body: 'Dear Customer，该提单已成功受理，处理人：操作组。' },
  { id: 'received', subject: '【工单已接收】提单补料资料', time: '2026-12-03 15:18:34', body: 'Dear Customer，该提单已成功接收。' },
]
const additionalPartyTypes = ['第二通知人', '进口货代方', '出口货代方'] as const
type AdditionalPartyType = typeof additionalPartyTypes[number]
const additionalParties = ref<{ type: AdditionalPartyType; value: string; extensions: ReturnType<typeof createBillPartyExtensionFields> }[]>([])
const availablePartyTypes = computed(() => additionalPartyTypes.filter(type => !additionalParties.value.some(party => party.type === type)))
function addParty(type: AdditionalPartyType) {
  if (additionalParties.value.some(party => party.type === type)) return
  additionalParties.value.push({ type, value: '', extensions: createBillPartyExtensionFields() })
}
function removeParty(type: AdditionalPartyType) {
  additionalParties.value = additionalParties.value.filter(party => party.type !== type)
}
const fields = reactive(createBillSourceFields())
const partyExtensions = reactive({
  发货人: createBillPartyExtensionFields(),
  收货人: createBillPartyExtensionFields(),
  通知方: createBillPartyExtensionFields(),
})
function exportPorts() {
  const rows = [['字段', '港地'], ...(['起运地', '装货港', '卸货港', '目的地'] as const).map(name => [name, fields[name].value])]
  const csv = rows.map(row => row.map(value => `"${String(value).replaceAll('"', '""')}"`).join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = '港地信息.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
const contractNumber = ref('298561780')
const mergedBillNumbers = ref('')
const mergedBillTouched = ref(false)
const mergedBillError = computed(() => fields.单据类型.value === '合单' && mergedBillTouched.value && !mergedBillNumbers.value.trim() ? '请输入合单单号，一行一个' : '')
const notifySynced = ref(true)
const notifyValue = ref(fields.收货人.value)
const containerPreview = ref<InstanceType<typeof BillContainerPreview>>()
const savedDraft = ref('')
const draftSaved = ref(false)
const snapshot = () => JSON.stringify({
  values: Object.fromEntries(Object.entries(fields).map(([key, field]) => [key, field.value])),
  notifySynced: notifySynced.value, notifyValue: notifyValue.value, collaboration, partyExtensions,
  submissionChannel: submissionChannel.value, submissionAccount: submissionAccount.value,
  mergedBillNumbers: mergedBillNumbers.value, additionalParties: additionalParties.value,
  containers: containerPreview.value?.snapshot(),
})
const dirty = computed(() => !!savedDraft.value && snapshot() !== savedDraft.value)
function saveDraft() { savedDraft.value = snapshot(); draftSaved.value = true }
function discardDraft() {
  const draft = JSON.parse(savedDraft.value)
  for (const [key, field] of Object.entries(fields)) field.value = draft.values[key]
  notifySynced.value = draft.notifySynced
  notifyValue.value = draft.notifyValue
  Object.assign(collaboration, draft.collaboration)
  additionalParties.value = draft.additionalParties ?? []
  Object.assign(partyExtensions, draft.partyExtensions)
  mergedBillNumbers.value = draft.mergedBillNumbers ?? ''
  submissionChannel.value = draft.submissionChannel
  submissionAccount.value = draft.submissionAccount
  if (draft.containers) containerPreview.value?.restore(draft.containers)
}
defineExpose({ dirty, saveDraft, discardDraft })
const notify = computed({
  get: () => notifySynced.value ? fields.收货人.value : notifyValue.value,
  set: (value: string) => { notifySynced.value = false; notifyValue.value = value },
})
watch(notifySynced, () => { notifyValue.value = fields.收货人.value }, { flush: 'sync' })
const displayOptions = computed({
  get: () => fields.提单展示信息.value.split('、').filter(Boolean),
  set: (value: string[]) => { fields.提单展示信息.value = value.join('、') },
})
function toggleDisplayOption(option: string, checked: boolean | string | number) {
  displayOptions.value = checked ? [...displayOptions.value, option] : displayOptions.value.filter(value => value !== option)
}
const activeTool = ref('')
const toolOpen = ref(false)
const previewRecordsRef = ref<InstanceType<typeof BillPreviewRecords>>()
const toolMessage = ref('')
const customerPreviewOpen = ref(false)
const portRulesOpen = ref(false)
const customerPreviewFields = ref<CustomerPreviewField[]>([])
const customerContainerSnapshot = ref<string>()
const customerPreviewKey = ref(0)
const customerSubmission = ref<{ fields: CustomerPreviewField[]; containerSnapshot?: string; time: string }>()
const customerUnread = ref(true)
const selectedCustomerFields = ref<string[]>([])
const referenceTreeOpen = ref(false)
const referenceTreeSelection = ref<string[]>([])
const customerBaseline = ref<Record<string, string>>({})
const customerContainerBaseline = ref<string>()
const customerReferenceError = ref('')
const detailFormBody = ref<HTMLElement>()
const showBackToTop = ref(false)
const portRules = [
  'ENS 舱单表须在各船规定的 ENS CUT OFF 时间前提供，相关单证信息请认真填写。',
  '请完整填写表单内容；件毛体数据最多保留两位小数。目的港代理信息默认展示，表三为目的港截单要求，请按要求提供截单资料。',
  '如有转运等特殊要求，请在提单品名中按船司格式补充；不确定时先向相关单证人员确认。',
  '如有分开截单要求，请在截单前申请，并另行提供分开截单保函。',
  '请提供出运货物的六位或六位以上 HS CODE。如需展示在提单上，请补充在货描内；收货人为 TO ORDER 时，第一通知人不可为银行。',
  '提单类型未勾选时默认出正本。请核对要求后选择；如需电放，需先完成正本流程。',
]
function returnToFormTop() {
  detailFormBody.value?.scrollTo({ top: 0, behavior: 'smooth' })
}
function updateBackToTop() {
  showBackToTop.value = (detailFormBody.value?.scrollTop ?? 0) > 120
}
function copyCustomerInvitation() {
  ElMessage({ message: '客户填写链接尚未生成，暂时无法复制邀请。', type: 'warning', customClass: 'lucky-theme', appendTo: workspace.value, grouping: true })
}

function currentCustomerValue(label: string) {
  if (label === '通知方') return notify.value
  if (label === '合单单号') return mergedBillNumbers.value
  const party = additionalParties.value.find(item => item.type === label)
  return party ? party.value : label in fields ? fields[label as keyof typeof fields].value : ''
}
function setCustomerField(label: string, checked: boolean | string | number) {
  selectedCustomerFields.value = checked ? [...new Set([...selectedCustomerFields.value, label])] : selectedCustomerFields.value.filter(item => item !== label)
}
function referenceCustomerSubmission(overwrite = false) {
  const submission = customerSubmission.value
  if (!submission || !selectedCustomerFields.value.length) return
  const conflicts = selectedCustomerFields.value.filter(label => label === '箱号列表'
    ? containerPreview.value?.snapshot() !== customerContainerBaseline.value && containerPreview.value?.snapshot() !== submission.containerSnapshot
    : currentCustomerValue(label) !== customerBaseline.value[label] && currentCustomerValue(label) !== submission.fields.find(field => field.label === label)?.value)
  if (conflicts.length && !overwrite) { overwriteCustomerOpen.value = true; customerReferenceError.value = `以下内容已在详情中修改，确认采用客户值将覆盖以下已修改内容：${conflicts.join('、')}`; return }
  submission.fields.filter(field => selectedCustomerFields.value.includes(field.label)).forEach(field => {
    if (field.label === '通知方') notify.value = field.value
    else if (field.label === '合单单号') mergedBillNumbers.value = field.value
    else {
      const party = additionalParties.value.find(item => item.type === field.label)
      if (party) party.value = field.value
      else if (field.label in fields) fields[field.label as keyof typeof fields].value = field.value
    }
  })
  if (selectedCustomerFields.value.includes('箱号列表') && submission.containerSnapshot) containerPreview.value?.restore(submission.containerSnapshot)
  customerReferenceError.value = ''
  ElMessage({ message: '已引用选中内容，请核对并保存草稿', type: 'success', customClass: 'lucky-theme', appendTo: workspace.value, grouping: true })
}
function toggleCustomerMail() {
  referenceTreeOpen.value = false
  expandedMail.value = expandedMail.value === 'customer' ? '' : 'customer'
  customerUnread.value = false
}
const customerGroups = computed(() => [...new Set(customerSubmission.value?.fields.map(field => field.group))])
const overwriteCustomerOpen = ref(false)
const customerReferenceKeys = computed(() => [...(customerSubmission.value?.fields.map(field => field.label) ?? []), ...(customerSubmission.value?.containerSnapshot ? ['箱号列表'] : [])])
const referenceTreeGroups = computed(() => customerGroups.value.map(group => ({ group, fields: customerSubmission.value?.fields.filter(field => field.group === group) ?? [] })))
function prepareReferenceTree() {
  referenceTreeSelection.value = [...customerReferenceKeys.value]
  referenceTreeOpen.value = true
}
function closeReferenceTreeOnEscape(event: KeyboardEvent) {
  if (event.key !== 'Escape' || !referenceTreeOpen.value) return
  event.preventDefault()
  event.stopPropagation()
  referenceTreeOpen.value = false
  void nextTick(() => workspace.value?.querySelector<HTMLElement>('.bill-customer-reference-trigger')?.focus({ preventScroll: true }))
}
function closeReferenceTreeOnOutside(event: PointerEvent) {
  if (!referenceTreeOpen.value || !(event.target instanceof Element)) return
  if (event.target.closest('.bill-customer-reference-popper, .bill-customer-reference-trigger')) return
  referenceTreeOpen.value = false
}
watch(referenceTreeOpen, open => {
  if (open) {
    document.addEventListener('keydown', closeReferenceTreeOnEscape, true)
    document.addEventListener('pointerdown', closeReferenceTreeOnOutside, true)
  } else {
    document.removeEventListener('keydown', closeReferenceTreeOnEscape, true)
    document.removeEventListener('pointerdown', closeReferenceTreeOnOutside, true)
  }
}, { flush: 'sync' })
watch([evidenceTab, expandedMail], ([tab, mail]) => { if (tab !== 'mail' || mail !== 'customer') referenceTreeOpen.value = false })
onDeactivated(() => { referenceTreeOpen.value = false })
function setReferenceTreeKeys(keys: string[], checked: boolean | string | number) {
  const next = new Set(referenceTreeSelection.value)
  keys.forEach(key => checked ? next.add(key) : next.delete(key))
  referenceTreeSelection.value = [...next]
}
function setReferenceTreeGroup(group: string, checked: boolean | string | number) {
  const keys = customerSubmission.value?.fields.filter(field => field.group === group).map(field => field.label) ?? []
  setReferenceTreeKeys(keys, checked)
}
function isReferenceTreeGroupChecked(group: string) {
  const keys = customerSubmission.value?.fields.filter(field => field.group === group).map(field => field.label) ?? []
  return keys.length > 0 && keys.every(key => referenceTreeSelection.value.includes(key))
}
function isReferenceTreeGroupIndeterminate(group: string) {
  const keys = customerSubmission.value?.fields.filter(field => field.group === group).map(field => field.label) ?? []
  return keys.some(key => referenceTreeSelection.value.includes(key)) && !isReferenceTreeGroupChecked(group)
}
function confirmReferenceTree() {
  selectedCustomerFields.value = [...referenceTreeSelection.value]
  referenceTreeOpen.value = false
  referenceCustomerSubmission()
}

function openCustomerPreview() {
  const candidates: CustomerPreviewField[] = [
    ...portFields.map(label => ({ label, group: '文件信息', value: fields[label].value, kind: 'select' as const, options: [...new Set(fields[label].sources.map(source => source.cleaned))] })),
    { label: '显示费用', group: '付款信息', column: 2, value: fields.显示费用.value, kind: 'radio', options: ['是', '否'] },
    { label: '货物申报类型', group: '土耳其报关信息', column: 1, value: fields.货物申报类型.value, kind: 'radio', options: ['直单', '货代单'] },
    { label: '税号类型', group: '土耳其报关信息', column: 2, value: fields.税号类型.value, kind: 'select', options: ['VAT', 'EORI'] },
    ...(['发货人', '收货人'] as const).map((label, index) => ({ label, group: '相关方', column: index + 1, value: fields[label].value, kind: 'textarea' as const, maxLines: 5, maxLength: 300 })),
    { label: '通知方', group: '相关方', column: 1, value: notify.value, kind: 'textarea', maxLines: 5, maxLength: 300 },
    ...additionalParties.value.map((party, index) => ({ label: party.type, group: '相关方', column: index % 2 + 1, value: party.value, kind: 'textarea' as const, maxLines: 5, maxLength: 300 })),
    ...(['货描', '唛头'] as const).map((label, index) => ({ label, group: '货物信息', column: index + 1, value: fields[label].value, kind: 'textarea' as const, maxLength: 4000 })),
  ]
  if (fields.单据类型.value === '合单') candidates.push({ label: '合单单号', group: '提单基础信息', column: 2, value: mergedBillNumbers.value, kind: 'textarea', maxLength: 2000 })
  customerPreviewFields.value = candidates.filter(field => customerFieldError(field))
  customerContainerSnapshot.value = containerPreview.value?.hasErrors ? containerPreview.value.snapshot() : undefined
  customerPreviewKey.value += 1
  customerPreviewOpen.value = true
}
const qualityIssues = computed(() => Object.entries(fields).filter(([key, field]) => ['起运地', '装货港', '卸货港', '目的地', '显示费用', '货物申报类型', '税号类型'].includes(key) && !field.value).map(([key]) => `${key}不能为空`))
async function runTool(label: string) {
  if (label === '复制链接') { openCustomerPreview(); return }
  if (label === '发送邮件') { previewRecordsRef.value?.openComposer(); return }
  if (['提交船公司', '提交预览件'].includes(label) && fields.单据类型.value === '合单') {
    mergedBillTouched.value = true
    if (!mergedBillNumbers.value.trim()) return
  }
  activeTool.value = label
  toolMessage.value = ''
  if (label === '提交船公司' || label === '提交预览件') toolMessage.value = '当前为本地交互预览，尚未接入提交服务，不会向船公司发送数据。'
  toolOpen.value = true
}
const workspace = ref<HTMLElement>()
const summary = ref<HTMLElement>()
const compactTools = ref(false)
let summaryObserver: ResizeObserver | undefined
function updateSummaryTools() {
  const root = summary.value
  const items = root?.querySelector<HTMLElement>('.bill-detail-summary__items')
  const tools = root?.querySelector<HTMLElement>('.bill-detail-summary__tools')
  if (!root || !items || !tools) return
  const measure = tools.cloneNode(true) as HTMLElement
  measure.style.cssText = 'position:fixed;visibility:hidden;width:max-content;flex-wrap:nowrap;pointer-events:none'
  measure.querySelectorAll<HTMLElement>('.bill-detail-tool__label').forEach(label => { label.style.display = 'inline' })
  measure.querySelectorAll<HTMLElement>('button').forEach(button => { button.style.width = 'auto' })
  root.appendChild(measure)
  const toolsWidth = measure.getBoundingClientRect().width
  measure.remove()
  const style = getComputedStyle(root)
  const available = root.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
  const itemMeasure = items.cloneNode(true) as HTMLElement
  itemMeasure.style.cssText = 'position:fixed;visibility:hidden;width:max-content;flex:none;flex-wrap:nowrap;pointer-events:none'
  root.appendChild(itemMeasure)
  const itemWidth = itemMeasure.getBoundingClientRect().width
  itemMeasure.remove()
  compactTools.value = itemWidth + toolsWidth + parseFloat(style.columnGap) > available
}
onMounted(() => {
  const submittedFields: CustomerPreviewField[] = [
    { label: '发货人', group: '相关方', kind: 'textarea', value: 'LUCKY LOGISTICS CO., LTD.\n18 DEMO ROAD\nSHENZHEN, CHINA' },
    { label: '收货人', group: '相关方', kind: 'textarea', value: 'SAMPLE TRADING COMPANY\n88 EXAMPLE STREET\nSINGAPORE' },
    { label: '通知方', group: '相关方', kind: 'textarea', value: 'SAMPLE TRADING COMPANY\n88 EXAMPLE STREET\nSINGAPORE' },
    ...(['起运地', '装货港', '卸货港', '目的地'] as const).map(label => ({ label, group: '文件信息', kind: 'text' as const, value: fields[label].sources[0]!.cleaned })),
    { label: '显示费用', group: '付款信息', kind: 'text', value: '是' },
    { label: '货物申报类型', group: '土耳其报关信息', kind: 'text', value: '直单' },
    { label: '税号类型', group: '土耳其报关信息', kind: 'text', value: 'VAT' },
  ]
  const containers = JSON.parse(containerPreview.value!.snapshot())
  for (const box of containers) {
    box.boxType = '40HQ'
    for (const cargo of box.cargo) { cargo.hsCode = '732690'; cargo.wood = '无木质包装' }
  }
  customerSubmission.value = { fields: submittedFields, containerSnapshot: JSON.stringify(containers), time: '2026-12-10 10:30:00' }
  customerBaseline.value = Object.fromEntries(submittedFields.map(field => [field.label, currentCustomerValue(field.label)]))
  customerContainerBaseline.value = containerPreview.value?.snapshot()
  savedDraft.value = snapshot()
  if ('IntersectionObserver' in window && workspace.value) {
    materialObserver = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        materialPreviewVisible.value = true
        materialObserver?.disconnect()
      }
    }, { rootMargin: '200px' })
    materialObserver.observe(workspace.value)
  } else materialPreviewVisible.value = true
  summaryObserver = new ResizeObserver(updateSummaryTools)
  if (summary.value) summaryObserver.observe(summary.value)
  document.fonts.ready.then(updateSummaryTools)
})
onActivated(updateSummaryTools)
onBeforeUnmount(() => { referenceTreeOpen.value = false; summaryObserver?.disconnect(); materialObserver?.disconnect() })
watch(() => props.billNumber, () => updateSummaryTools(), { flush: 'post' })
const mailIssues = computed(() => [
  ...qualityIssues.value,
  ...(['发货人', '收货人'] as const).flatMap(label => {
    const error = customerFieldError({ label, group: '相关方', kind: 'textarea', value: fields[label].value, maxLines: 5, maxLength: 300 })
    return error ? [`${label}：${error}`] : []
  }),
  ...(notify.value.split('\n').length > 5 ? ['通知方：详细信息最多5行'] : []),
  ...(containerPreview.value?.hasErrors ? ['箱号列表：箱货资料存在缺失或错误，请核对箱型、HS CODE及木质包装声明等标红字段'] : []),
])
const issueSource = computed(() => fields.出单方式.sources.find(source => source.cleaned === fields.出单方式.value))
const portFields = ['起运地', '装货港', '卸货港', '目的地'] as const
const tools = [
  { label: 'AI 质检', icon: Sparkles },
  { label: '发送邮件', icon: Mail },
  { label: '复制链接', icon: Link },
]
</script>

<template>
  <div ref="workspace" class="bill-detail-workspace">
    <div class="bill-detail-workspace__panes">
      <aside class="bill-detail-evidence" aria-label="原始资料">
        <div class="bill-detail-evidence__tabs">
          <LuckyTabs v-model="evidenceTab" variant="document" stretch>
            <ElTabPane name="materials"><template #label>提单补料<span class="bill-mail-total">1</span></template></ElTabPane>
            <ElTabPane name="mail"><template #label>往来邮件<span class="bill-mail-total">{{ mailHistory.length + 1 + (customerSubmission ? 1 : 0) }}</span><LuckyBadge v-if="customerUnread" dot aria-label="有未读邮件" /></template></ElTabPane>
            <ElTabPane name="preview"><template #label>预览件记录<span class="bill-mail-total">{{ previewRecordCount }}</span></template></ElTabPane>
            <ElTabPane label="VC件" name="vc" disabled />
            <ElTabPane label="客户规则" name="rules" disabled />
          </LuckyTabs>
        </div>
        <div v-show="evidenceTab === 'materials'" class="bill-detail-evidence__body">
        <div class="bill-detail-evidence__file"><span title="脱敏样例_提单补料.pdf">脱敏样例_提单补料.pdf</span></div>
        <PatternPdfPreview v-if="materialPreviewVisible" src="/demo-mail/shipping-instruction.pdf" class="bill-detail-document">
          <template #toolbar-actions="{ resetZoom }"><LuckyButton text aria-label="还原比例" @click="resetZoom"><RotateCcw :size="16" /></LuckyButton><a class="bill-detail-document__download" href="/demo-mail/shipping-instruction.pdf" download="提单补料.pdf" aria-label="下载提单补料"><Download :size="16" /></a></template>
        </PatternPdfPreview>
        </div>
        <div v-show="evidenceTab === 'preview'" class="bill-detail-evidence__body">
          <BillPreviewRecords ref="previewRecordsRef" :append-to="workspace" :issues="mailIssues" :bill="billNumber || 'DEMO-MBL-001'" @count="previewRecordCount = $event" />
        </div>
        <div v-show="evidenceTab === 'mail'" class="bill-detail-mail">
          <div class="bill-detail-mail__history-bar">
          <LuckyButton class="bill-detail-mail__history" text @click="showMailHistory = !showMailHistory">{{ showMailHistory ? '收起系统邮件' : '显示系统邮件' }}<ChevronDown :size="16" :class="{ 'is-open': showMailHistory }" /></LuckyButton>
          </div>
          <section v-if="customerSubmission" class="bill-detail-mail__message bill-customer-submission" :class="{ 'is-expanded': expandedMail === 'customer' }">
            <PatternMailHeader subject="客户已提交补充资料" :time="customerSubmission.time" direction="received" sender="customer@lucky.example" recipient="operations@lucky.example" collapsible :expanded="expandedMail === 'customer'" :unread="customerUnread" excerpt="客户已填写相关方、港口及箱货资料，请核对并引用。" @toggle="toggleCustomerMail">
              <template #actions>
                <LuckyPopover v-model:visible="referenceTreeOpen" trigger="manual" placement="bottom-end" :width="280" :append-to="workspace" popper-class="bill-customer-reference-popper" :show-arrow="false" :popper-options="{ modifiers: [{ name: 'preventOverflow', options: { altAxis: true, padding: 12 } }] }">
                  <template #reference><LuckyButton link class="bill-customer-reference-trigger" aria-label="一键引用" @click.stop="prepareReferenceTree"><CornerUpRight :size="16" />一键引用</LuckyButton></template>
                  <div class="bill-customer-reference-tree" @click.stop>
                    <div class="bill-customer-reference-tree__heading"><strong>选择引用内容</strong><span>{{ referenceTreeSelection.length }} / {{ customerReferenceKeys.length }}</span></div>
                    <div class="bill-customer-reference-tree__list">
                      <section v-for="item in referenceTreeGroups" :key="item.group" class="bill-customer-reference-tree__group">
                        <div class="bill-customer-reference-tree__row"><LuckyCheckbox :model-value="isReferenceTreeGroupChecked(item.group)" :indeterminate="isReferenceTreeGroupIndeterminate(item.group)" @update:model-value="setReferenceTreeGroup(item.group, $event)">{{ item.group }}</LuckyCheckbox></div>
                        <div v-for="field in item.fields" :key="field.label" class="bill-customer-reference-tree__row bill-customer-reference-tree__row--child"><LuckyCheckbox :model-value="referenceTreeSelection.includes(field.label)" @update:model-value="setReferenceTreeKeys([field.label], $event)">{{ field.label }}</LuckyCheckbox></div>
                      </section>
                      <div v-if="customerSubmission.containerSnapshot" class="bill-customer-reference-tree__row"><LuckyCheckbox :model-value="referenceTreeSelection.includes('箱号列表')" @update:model-value="setReferenceTreeKeys(['箱号列表'], $event)">箱号列表 · 整表</LuckyCheckbox></div>
                    </div>
                    <div class="bill-customer-reference-tree__footer"><LuckyButton link @click="setReferenceTreeKeys(customerReferenceKeys, true)">全选</LuckyButton><span /><LuckyButton @click="referenceTreeOpen = false">取消</LuckyButton><LuckyButton type="primary" :disabled="!referenceTreeSelection.length" @click="confirmReferenceTree">确定</LuckyButton></div>
                  </div>
                </LuckyPopover>
              </template>
            </PatternMailHeader>
            <div v-if="expandedMail === 'customer'" class="bill-customer-submission__body">
              <BillCustomerFormPreview :fields="customerSubmission.fields" :container-snapshot="customerSubmission.containerSnapshot" :readonly="true" :submitted-at="customerSubmission.time" />
              <p v-if="customerReferenceError" role="alert">{{ customerReferenceError }}</p>
            </div>
          </section>

          <section v-for="mail in showMailHistory ? mailHistory : []" :key="mail.id" class="bill-detail-mail__message" :class="{ 'is-expanded': expandedMail === mail.id }">
            <PatternMailHeader :subject="mail.subject" :time="mail.time" direction="sent" collapsible :expanded="expandedMail === mail.id" :excerpt="mail.body" sender="operations@lucky.example" :recipient="detailMail.customerEmail" @toggle="expandedMail = expandedMail === mail.id ? '' : mail.id" />
            <div v-if="expandedMail === mail.id" class="bill-detail-mail__reply"><p>{{ mail.body }}</p></div>
          </section>
          <section class="bill-detail-mail__message" :class="{ 'is-expanded': expandedMail === 'original' }">
            <PatternMailHeader v-if="expandedMail !== 'original'" :subject="`${detailMail.content} · ${detailMail.billKind}`" :time="detailMail.createdAt" :excerpt="`${detailMail.bill}，请按附件资料办理提单补料，核对收发货人、箱号、件毛体及船公司信息。`" direction="received" collapsible @toggle="expandedMail = 'original'" />
            <PatternMailDialog v-else :row="detailMail" :append-to="workspace" embedded expanded @toggle="expandedMail = ''" />
          </section>
        </div>
      </aside>
      <div class="bill-detail-form" aria-label="提单信息">
        <header class="bill-detail-form__header">
          <div class="bill-detail-actions">
            <div class="bill-detail-actions__context"><LuckyButton @click="emit('return-list')">返回列表</LuckyButton><LuckyTag status="info" variant="outline">MBL</LuckyTag><LuckyTag status="warning">待生成预览件</LuckyTag></div>
            <div class="bill-detail-actions__buttons"><LuckyButton type="primary" @click="runTool('提交船公司')">提交船公司</LuckyButton><LuckyButton type="primary" @click="runTool('提交预览件')">提交预览件</LuckyButton><LuckyButton :title="draftSaved && !dirty ? '已保存到本次会话，刷新后不保留；未提交服务器' : '仅保存到本次会话，刷新后不保留'" @click="saveDraft">保存草稿</LuckyButton><small v-if="draftSaved && !dirty" class="bill-detail-summary__muted">本次会话已保存</small></div>
          </div>
          <div ref="summary" class="bill-detail-summary" :class="{ 'bill-detail-summary--compact': compactTools }">
            <div class="bill-detail-summary__items"><LuckyTag variant="outline" class="pattern-bill-kind--single">单票</LuckyTag><span>{{ props.billNumber ?? 'DEMO-MBL-001' }}</span><LuckyButton text class="bill-detail-icon-action" aria-label="复制提单号" @click="copyBillNumber"><Copy :size="14" /></LuckyButton><span class="bill-detail-summary__muted">客户：<b>样例客户</b></span><span class="bill-detail-summary__muted">船公司：<LuckySelect v-model="submissionChannel" class="bill-detail-channel-select" aria-label="补料提交渠道" @change="changeSubmissionChannel"><ElOption v-for="channel in submissionChannels" :key="channel.value" :value="channel.value" :label="channel.label" /></LuckySelect></span><span class="bill-detail-summary__muted">账号：<LuckySelect v-model="submissionAccount" class="bill-detail-account-select" aria-label="补料提交账号"><ElOption v-for="account in submissionAccounts" :key="account" :value="account" :label="account" /></LuckySelect></span></div>
            <div class="bill-detail-summary__tools"><LuckyButton v-for="tool in tools" :key="tool.label" type="primary" text :aria-label="tool.label" :title="tool.label" @click="runTool(tool.label)"><component :is="tool.icon" :size="14" /><span class="bill-detail-tool__label">{{ tool.label }}</span></LuckyButton><BillSourceHelp /></div>
          </div>
          <div class="bill-detail-collaboration"><LuckyTag class="bill-detail-handler">处理人：Demo</LuckyTag>
            <template v-for="key in (['tags', 'note', 'feedback'] as const)" :key="key">
              <LuckyTooltip v-if="collaborationValue(key)" :content="collaborationValue(key)" :show-after="300" :append-to="workspace">
                <LuckyButton text class="bill-detail-collaboration__text" :aria-label="`修改${collaborationLabels[key]}：${collaborationValue(key)}`" @click="openEditor(key)"><span>{{ collaborationValue(key) }}</span></LuckyButton>
              </LuckyTooltip>
              <LuckyCapsule v-else appearance="dashed" @click="openEditor(key)"><component :is="key === 'feedback' ? MessageSquareText : PencilLine" :size="16" :stroke-width="1.75" />{{ collaborationLabels[key] }}</LuckyCapsule>
            </template>
          </div>
        </header>
        <div ref="detailFormBody" class="bill-detail-form__body" @scroll.passive="updateBackToTop">
          <LuckyForm require-asterisk-position="right" class="bill-detail-fields" label-position="left" label-width="var(--bill-detail-label-width, 128px)">
          <div class="bill-detail-group bill-detail-basics">
            <h3>提单基础信息</h3>
            <div class="bill-detail-basics-row">
            <div class="bill-detail-basics-left">
            <LuckyFormItem class="bill-detail-contract"><template #label><BillFieldSource v-model:value="contractNumber" label="合约号" :sources="[]" default-kind="system" /></template><span>{{ contractNumber }}</span></LuckyFormItem>
            <LuckyFormItem class="bill-detail-type" required>
              <template #label><BillFieldSource v-model:value="fields.单据类型.value" label="单据类型" :sources="fields.单据类型.sources" /></template>
              <LuckyRadioGroup v-model="fields.单据类型.value" aria-label="单据类型"><LuckyRadio value="单票">单票</LuckyRadio><LuckyRadio value="合单">合单</LuckyRadio><LuckyRadio value="拆单">拆单</LuckyRadio></LuckyRadioGroup>
            </LuckyFormItem>
            </div>
            <LuckyFormItem v-if="fields.单据类型.value === '合单'" label-position="top" required :error="mergedBillError" class="bill-detail-merged-bills">
              <template #label><BillFieldSource v-model:value="mergedBillNumbers" label="合单单号" :sources="[]" default-kind="manual" /></template>
              <LuckyInput v-model="mergedBillNumbers" type="textarea" :rows="3" maxlength="2000" show-word-limit placeholder="请输入合单单号，一行一个" aria-label="合单单号" @blur="mergedBillTouched = true" />
            </LuckyFormItem>
            </div>
          </div>
          <div class="bill-detail-group">
            <h3>相关方</h3>
            <div class="bill-detail-party-grid">
              <BillPartyPreview v-model:value="fields.发货人.value" v-model:extensions="partyExtensions.发货人" label="发货人" :sources="fields.发货人.sources" />
              <BillPartyPreview v-model:value="fields.收货人.value" v-model:extensions="partyExtensions.收货人" label="收货人" :sources="fields.收货人.sources" />
              <BillPartyPreview v-model:value="notify" v-model:extensions="partyExtensions.通知方" label="通知方" :sources="fields.收货人.sources" :synced="notifySynced"><template #sync><LuckyCheckbox v-model="notifySynced">同收货人</LuckyCheckbox></template></BillPartyPreview>
              <div class="bill-detail-long-link"><label><span><BillFieldSource v-model:value="fields.超长链接.value" label="超长链接" :sources="fields.超长链接.sources" /></span><LuckyInput v-model="fields.超长链接.value" type="textarea" :rows="7" placeholder="请输入" aria-label="超长链接" resize="none" /></label><small>{{ [...fields.超长链接.value].length }}/4000</small></div>
              <BillPartyPreview v-for="party in additionalParties" :key="party.type" v-model:value="party.value" v-model:extensions="party.extensions" :label="party.type" :sources="[]">
                <template #actions><LuckyButton text class="bill-detail-party-delete bill-detail-icon-action" :aria-label="`删除${party.type}`" @click="removeParty(party.type)"><Trash2 :size="16" /></LuckyButton></template>
              </BillPartyPreview>
              <div v-if="availablePartyTypes.length" class="bill-detail-add-party"><span>添加更多相关方</span><div class="bill-detail-add-party__buttons"><LuckyButton v-for="type in availablePartyTypes" :key="type" @click="addParty(type)"><Plus :size="16" />添加{{ type }}</LuckyButton></div></div>
            </div>
          </div>
          <div class="bill-detail-group bill-detail-file-info">
            <h3>文件信息<LuckyButton class="bill-detail-text-action" type="primary" text @click="exportPorts"><FileOutput :size="14" /><span>导出港地</span></LuckyButton></h3>
            <div class="bill-detail-file-layout">
              <div class="bill-detail-file-column">
                <LuckyFormItem v-for="field in portFields" :key="field" :label="field" required :error="fields[field].value ? '' : `${field}不能为空`"><template #label><BillFieldSource v-model:value="fields[field].value" :label="field" :sources="fields[field].sources" /></template><LuckySelect :append-to="workspace" v-model="fields[field].value" placeholder="请选择" filterable allow-create :aria-label="field"><ElOption v-for="value in [...new Set([fields[field].value, ...fields[field].sources.map(source => source.cleaned)])].filter(Boolean)" :key="value" :label="value" :value="value" /></LuckySelect></LuckyFormItem>
              </div>
              <div class="bill-detail-file-column">
                <LuckyFormItem label="出单方式" required><template #label><BillFieldSource v-model:value="fields.出单方式.value" label="出单方式" :sources="fields.出单方式.sources" /></template><div class="bill-detail-field-control"><LuckySelect :append-to="workspace" v-model="fields.出单方式.value" aria-label="出单方式"><ElOption v-for="record in fields.出单方式.sources" :key="record.id" :label="record.cleaned" :value="record.cleaned" /></LuckySelect><LuckyTooltip v-if="issueSource?.lowConfidence" placement="top-start" :show-after="200" :append-to="workspace" :content="issueSource.lowConfidenceReason || '识别服务未返回具体原因，请核对原始资料。'"><LuckyButton text class="bill-detail-confidence" aria-label="出单方式识别置信度低"><span /></LuckyButton></LuckyTooltip></div></LuckyFormItem>
                <LuckyFormItem label="提单展示信息"><template #label><BillFieldSource v-model:value="fields.提单展示信息.value" label="提单展示信息" :sources="fields.提单展示信息.sources" /></template><div class="bill-detail-display-options"><LuckyCheckbox v-for="option in ['单箱重量', '目的港代理']" :key="option" :model-value="displayOptions.includes(option)" @update:model-value="(checked: boolean | string | number) => toggleDisplayOption(option, checked)">{{ option }}</LuckyCheckbox></div></LuckyFormItem>
                <LuckyFormItem v-for="field in (['提单备注-BL显示', '提单备注-BL不显示'] as const)" :key="field" :label="field" label-position="top"><template #label><BillFieldSource v-model:value="fields[field].value" :label="field" :sources="fields[field].sources" /></template><LuckyInput v-model="fields[field].value" type="textarea" :rows="3" placeholder="请输入" :aria-label="field" resize="none" /></LuckyFormItem>
              </div>
            </div>
          </div>
          <div class="bill-detail-group">
            <h3>付款信息</h3>
            <div class="bill-detail-payment-grid">
              <LuckyFormItem label="付款方式" required><template #label><BillFieldSource v-model:value="fields.付款方式.value" label="付款方式" :sources="fields.付款方式.sources" /></template><LuckyRadioGroup v-model="fields.付款方式.value" aria-label="付款方式"><LuckyRadio value="预付">预付</LuckyRadio><LuckyRadio value="到付">到付</LuckyRadio></LuckyRadioGroup></LuckyFormItem>
              <LuckyFormItem label="显示费用" required :error="fields.显示费用.value ? '' : '显示费用不能为空'"><template #label><BillFieldSource v-model:value="fields.显示费用.value" label="显示费用" :sources="fields.显示费用.sources" /></template><LuckyRadioGroup v-model="fields.显示费用.value" aria-label="显示费用"><LuckyRadio value="是">是</LuckyRadio><LuckyRadio value="否">否</LuckyRadio></LuckyRadioGroup></LuckyFormItem>
            </div>
          </div>
          <div class="bill-detail-group">
            <h3>土耳其报关信息</h3>
            <div class="bill-detail-turkey-fields">
              <LuckyFormItem label="货物申报类型" required :error="fields.货物申报类型.value ? '' : '货物申报类型不能为空'"><template #label><BillFieldSource v-model:value="fields.货物申报类型.value" label="货物申报类型" :sources="fields.货物申报类型.sources" /></template><LuckyRadioGroup v-model="fields.货物申报类型.value" aria-label="货物申报类型"><LuckyRadio value="直单">直单</LuckyRadio><LuckyRadio value="货代单">货代单</LuckyRadio></LuckyRadioGroup></LuckyFormItem>
              <LuckyFormItem label="税号类型" required :error="fields.税号类型.value ? '' : '税号类型不能为空'"><template #label><BillFieldSource v-model:value="fields.税号类型.value" label="税号类型" :sources="fields.税号类型.sources" /></template><LuckySelect :append-to="workspace" v-model="fields.税号类型.value" placeholder="请选择" filterable allow-create aria-label="税号类型"><ElOption v-for="value in ['VAT', 'EORI']" :key="value" :label="value" :value="value" /></LuckySelect></LuckyFormItem>
            </div>
          </div>
          <div class="bill-detail-group">
            <h3>通知信息</h3>
            <BillTextPreview v-model:value="fields.回执接收邮箱.value" label="回执接收邮箱" :sources="fields.回执接收邮箱.sources" :limit="500" />
          </div>
          <div class="bill-detail-group">
            <h3>货物信息</h3>
            <div class="bill-detail-party-grid">
              <BillTextPreview v-model:value="fields.货描.value" label="货描" :sources="fields.货描.sources" :limit="4000" required />
              <BillTextPreview v-model:value="fields.唛头.value" label="唛头" :sources="fields.唛头.sources" :limit="4000" required />
            </div>
          </div>
          </LuckyForm>
          <BillContainerPreview ref="containerPreview" />
        </div>
          <div class="bill-detail-form__floating-actions">
            <LuckyPopover v-model:visible="portRulesOpen" trigger="click" placement="left-end" :width="520" :append-to="workspace" :show-arrow="false" :popper-options="{ strategy: 'fixed' }">
              <template #reference><LuckyButton class="bill-detail-port-rules" aria-label="港口填写规则" title="港口填写规则"><Bell :size="20" fill="currentColor" /></LuckyButton></template>
              <section class="bill-port-rules" aria-label="提单填写引导" @keydown.esc.stop="portRulesOpen = false">
                <header><h3>提单填写引导</h3><LuckyButton text aria-label="关闭填写引导" @click="portRulesOpen = false"><X :size="16" /></LuckyButton></header>
                <h4>客户备注</h4>
                <ol><li v-for="rule in portRules" :key="rule">{{ rule }}</li></ol>
              </section>
            </LuckyPopover>
            <LuckyButton v-if="showBackToTop" class="bill-detail-back-top" aria-label="回到顶部" title="回到顶部" @click="returnToFormTop"><ChevronDown :size="20" /></LuckyButton>
          </div>
      </div>
    </div>
    <LuckyDialog v-model="overwriteCustomerOpen" title="确认覆盖已修改的内容" width="480px" :append-to="workspace" @keydown.esc.stop="overwriteCustomerOpen = false">
      <p>{{ customerReferenceError }}</p>
      <template #footer><LuckyButton @click="overwriteCustomerOpen = false">取消</LuckyButton><LuckyButton type="primary" @click="referenceCustomerSubmission(true); overwriteCustomerOpen = false">采用客户值</LuckyButton></template>
    </LuckyDialog>
    <PatternRecordEditor v-model="editorOpen" v-model:text="editorText" v-model:tags="editorTags" :mode="editorMode" :title="editorTitle" :reference="props.billNumber ?? 'DEMO-MBL-001'" :options="props.tagOptions" :append-to="workspace" @save="saveEditor" />
    <LuckyDialog v-model="customerPreviewOpen" title="客户填写表单预览" width="min(1000px, calc(100vw - 64px))" top="5vh" class="bill-customer-dialog" :append-to="workspace" @keydown.esc.stop.prevent="customerPreviewOpen = false">
      <BillCustomerFormPreview v-if="customerPreviewOpen" :key="customerPreviewKey" :fields="customerPreviewFields" :container-snapshot="customerContainerSnapshot" />
      <template #footer><LuckyButton @click="customerPreviewOpen = false">关闭预览</LuckyButton><LuckyButton type="primary" @click="copyCustomerInvitation">复制填写邀请</LuckyButton></template>
    </LuckyDialog>

    <LuckyDialog v-model="toolOpen" :title="activeTool" width="520px" :append-to="workspace" @keydown.esc.stop.prevent="toolOpen = false">
      <template v-if="activeTool === 'AI 质检'"><p>本地必填检查（未接入 AI 服务）</p><ul><li v-for="issue in qualityIssues" :key="issue">{{ issue }}</li></ul><p v-if="!qualityIssues.length">已检查的必填字段均已填写。</p></template>
      <p v-else>{{ toolMessage }}</p>
    </LuckyDialog>
  </div>
</template>

<style scoped>
.bill-customer-submission__body { padding: var(--lucky-space-8) var(--lucky-space-16) var(--lucky-space-16); }
.bill-customer-submission__body :deep(.bill-customer-preview__notice) { margin-bottom: var(--lucky-space-8); }
.bill-customer-submission__body :deep(.bill-customer-preview__group:first-of-type) { padding-top: var(--lucky-space-8); }
.bill-customer-reference-trigger { display: inline-flex; align-items: center; gap: var(--lucky-space-8); white-space: nowrap; }
.bill-customer-reference-tree { display: flex; flex-direction: column; max-height: min(620px, 70vh); min-height: 0; }
.bill-customer-reference-tree__heading { display: flex; justify-content: space-between; align-items: center; padding: 0 0 var(--lucky-space-8); border-bottom: var(--lucky-border-width) solid var(--lucky-color-neutral-border-lighter); }
.bill-customer-reference-tree__heading > span { color: var(--lucky-color-neutral-secondary); font-size: var(--lucky-font-size-t5); }
.bill-customer-reference-tree__list { min-height: 0; overflow: auto; padding: var(--lucky-space-4) 0; }
.bill-customer-reference-tree__group { padding: var(--lucky-space-4) 0; }
.bill-customer-reference-tree__row { min-height: var(--lucky-space-32); display: flex; align-items: center; padding: 0 var(--lucky-space-8); border-radius: var(--lucky-radius-small); }
.bill-customer-reference-tree__row:hover { background: var(--lucky-color-neutral-border-extralight); }
.bill-customer-reference-tree__row--child { padding-left: var(--lucky-space-32); }
.bill-customer-reference-tree__row :deep(.el-checkbox) { width: 100%; margin: 0; }
.bill-customer-reference-tree__footer { display: flex; align-items: center; gap: var(--lucky-space-8); padding-top: var(--lucky-space-8); border-top: var(--lucky-border-width) solid var(--lucky-color-neutral-border-lighter); }
.bill-customer-reference-tree__footer > span { flex: 1; }
.bill-customer-submission__body > p { color: var(--lucky-color-neutral-regular); font-size: var(--lucky-font-size-t5); }
.bill-customer-submission__body > p[role="alert"] { color: var(--lucky-color-status-danger-text); }
.bill-customer-submission__body > .el-button { margin-top: var(--lucky-space-8); }
.bill-detail-workspace { display: flex; flex-direction: column; width: 100%; height: 920px; min-width: 0; min-height: 0; background: var(--lucky-color-neutral-white); color: var(--lucky-color-neutral-primary); font-size: var(--lucky-font-size-t4); line-height: var(--lucky-line-height-t4); }
.bill-detail-workspace__panes { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 3fr); flex: 1; min-height: 0; min-width: 0; }
.bill-detail-evidence { display: flex; flex-direction: column; min-width: 0; min-height: 0; border-right: var(--lucky-border-width) solid var(--lucky-border-color-control); }
.bill-detail-evidence__tabs { display: flex; align-items: flex-end; flex: 0 0 49px; height: 49px; box-sizing: border-box; min-width: 0; padding: 0 var(--lucky-space-16); border-bottom: var(--lucky-border-width) solid var(--lucky-color-neutral-border-lighter); }
.bill-detail-evidence__tabs :deep(.lucky-tabs) { width: 100%; min-width: 0; }
.bill-detail-evidence__body { display: flex; flex-direction: column; flex: 1; min-width: 0; min-height: 0; }
.bill-detail-evidence__file { display: flex; padding: var(--lucky-space-4) var(--lucky-space-12); background: var(--lucky-color-neutral-border-extralight); }
.bill-detail-evidence__file > span { overflow: hidden; max-width: 100%; text-overflow: ellipsis; white-space: nowrap; padding: var(--lucky-space-4) var(--lucky-space-12); border-radius: var(--lucky-radius-small); background: var(--lucky-color-brand-primary); color: var(--lucky-color-neutral-white); font-size: var(--lucky-font-size-t5); }
.bill-detail-document { position: relative; }
.bill-detail-document :deep(.pattern-pdf-toolbar) { position: absolute; bottom: var(--lucky-space-24); left: 50%; z-index: 1; transform: translateX(-50%); width: max-content; max-width: calc(100% - var(--lucky-space-16)); flex-wrap: wrap; justify-content: center; gap: var(--lucky-space-4); padding: var(--lucky-space-4) var(--lucky-space-8); border: 0; border-radius: var(--lucky-radius-small); background: var(--lucky-color-neutral-primary); color: var(--lucky-color-neutral-white); }
.bill-detail-document__download { display: inline-grid; place-items: center; width: var(--lucky-space-32); height: var(--lucky-space-32); color: var(--lucky-color-neutral-white); }
.bill-detail-document :deep(.pattern-pdf-viewport) { padding: var(--lucky-space-48) var(--lucky-space-24) 88px; background: var(--lucky-color-neutral-placeholder); }
.bill-detail-document :deep(.pattern-pdf-viewport p) { color: var(--lucky-color-neutral-primary); }
.bill-detail-form { position: relative; display: flex; flex-direction: column; min-width: 0; min-height: 0; container-type: inline-size; }
.bill-detail-form__header { flex: none; }
.bill-detail-form__floating-actions { position: absolute; z-index: 4; right: var(--lucky-space-24); bottom: var(--lucky-space-24); display: flex; flex-direction: column; align-items: flex-end; gap: var(--lucky-space-12); margin: 0; pointer-events: none; }
.bill-detail-form__floating-actions > * { pointer-events: auto; box-shadow: var(--lucky-effect-shadow-overlay); }
.bill-detail-port-rules.el-button, .bill-detail-back-top.el-button { width: 40px; height: 40px; padding: 0; border: var(--lucky-border-width) solid var(--lucky-color-neutral-border-lighter); border-radius: 50%; background: var(--lucky-color-neutral-white); }
.bill-detail-port-rules.el-button { color: var(--lucky-color-palette-warning-primary); }
.bill-detail-form .bill-detail-port-rules.el-button:hover { background: var(--lucky-color-neutral-white); color: var(--lucky-color-palette-warning-primary); }
.bill-detail-back-top { width: 40px; height: 40px; padding: 0; color: var(--lucky-color-neutral-regular); }
.bill-detail-back-top :deep(svg) { transform: rotate(180deg); }
.bill-port-rules header { display: flex; align-items: center; justify-content: space-between; margin-bottom: var(--lucky-space-12); }
.bill-port-rules header h3 { margin: 0; padding: 0; border: 0; font-size: var(--lucky-font-size-t4); }
.bill-port-rules h4 { margin: 0 0 var(--lucky-space-8); }
.bill-port-rules { max-height: min(560px, 70vh); overflow-y: auto; }
.bill-port-rules h3 { margin: 0 0 var(--lucky-space-16); padding-left: var(--lucky-space-12); border-left: 4px solid var(--lucky-color-brand-primary); font-size: var(--lucky-font-size-h5); line-height: var(--lucky-line-height-h5); }
.bill-port-rules ol { margin: 0; padding: var(--lucky-space-16) var(--lucky-space-24) var(--lucky-space-16) var(--lucky-space-40); border: var(--lucky-border-width) solid var(--lucky-color-neutral-border-lighter); border-radius: var(--lucky-radius-small); background: var(--lucky-color-neutral-fill-light); }
.bill-port-rules li { padding-left: var(--lucky-space-8); line-height: 1.6; }
.bill-port-rules li + li { margin-top: var(--lucky-space-16); }
.bill-detail-actions, .bill-detail-summary, .bill-detail-collaboration { display: flex; align-items: center; flex-wrap: wrap; gap: var(--lucky-space-12); padding: var(--lucky-space-8) var(--lucky-space-12); border-bottom: var(--lucky-border-width) solid var(--lucky-color-neutral-border-lighter); }
.bill-detail-actions { justify-content: space-between; }
.bill-detail-actions__context, .bill-detail-actions__buttons { display: flex; flex-wrap: wrap; align-items: center; gap: var(--lucky-space-16); }
.bill-detail-actions__context { gap: var(--lucky-space-12); }
.bill-detail-summary { justify-content: space-between; }
.bill-detail-summary__items, .bill-detail-summary__tools { display: flex; flex-wrap: wrap; align-items: center; gap: var(--lucky-space-12); }
.bill-detail-summary__items > span { display: inline-flex; align-items: center; gap: var(--lucky-space-4); }
.bill-detail-summary__muted { color: var(--lucky-color-neutral-secondary); }
.bill-detail-summary__muted b { color: var(--lucky-color-neutral-primary); font-weight: var(--lucky-font-weight-regular); }
.bill-detail-summary__tools { margin-left: auto; flex-shrink: 0; flex-wrap: nowrap; }
.bill-detail-summary__items { flex: 1; min-width: 0; }
.bill-detail-collaboration { gap: var(--lucky-space-8); }
.bill-detail-collaboration__text.el-button { min-width: 0; max-width: 220px; height: auto; padding: 0; color: var(--lucky-color-neutral-primary); text-align: left; }
.bill-detail-collaboration__text :deep(> span) { min-width: 0; }
.bill-detail-collaboration__text span > span { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; white-space: normal; overflow-wrap: anywhere; }
.bill-detail-channel-select, .bill-detail-account-select { width: auto; }
.bill-detail-summary__items :deep(.el-select__selection) { flex: none; min-width: 0; }
.bill-detail-summary__items :deep(.el-select__selected-item.el-select__placeholder) { position: static; transform: none; }
.bill-detail-summary__items :deep(.el-select__input-wrapper) { position: absolute; width: 0; }
.bill-detail-summary .bill-detail-summary__items :deep(.el-select .el-select__wrapper:not(.is-disabled)),
.bill-detail-summary .bill-detail-summary__items :deep(.el-select .el-select__wrapper:hover),
.bill-detail-summary .bill-detail-summary__items :deep(.el-select .el-select__wrapper.is-focused:not(.is-disabled)) {
  min-height: var(--lucky-space-24);
  gap: var(--lucky-space-8);
  padding: 0;
  background: transparent;
  box-shadow: none;
}
.bill-detail-summary__items :deep(svg) { color: var(--lucky-color-neutral-secondary); }
.bill-detail-icon-action.el-button { width: var(--lucky-space-24); min-width: var(--lucky-space-24); height: var(--lucky-space-24); padding: 0; }
.bill-detail-workspace .bill-detail-icon-action.el-button.is-text:not(.is-disabled):hover { background-color: var(--lucky-color-brand-extralight); }
.bill-detail-icon-action.el-button :deep(svg) { color: var(--lucky-color-neutral-secondary); }
.bill-detail-icon-action.el-button:hover :deep(svg) { color: var(--lucky-color-brand-primary); }
.bill-detail-form__body { padding-bottom: 128px; scroll-padding-bottom: 128px; flex: 1; min-height: 0; overflow-y: auto; container-type: inline-size; }
.bill-detail-group { padding: var(--lucky-space-16) var(--lucky-space-12); border-bottom: var(--lucky-border-width) solid var(--lucky-color-neutral-border-lighter); }
.bill-detail-group > h3 { display: flex; align-items: center; flex-wrap: wrap; gap: var(--lucky-space-8) var(--lucky-space-16); min-height: var(--lucky-space-24); margin: 0 0 var(--lucky-space-8); font-size: var(--lucky-font-size-t4); line-height: var(--lucky-line-height-t4); font-weight: var(--lucky-font-weight-h6); }
.bill-detail-contract, .bill-detail-type, .bill-detail-merged-bills { margin-bottom: 0; }
.bill-detail-contract { margin-bottom: var(--lucky-space-8); }
.bill-detail-basics-row { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--lucky-space-24); align-items: start; }
.bill-detail-basics-row :deep(.el-form-item__label) { align-self: start; }
.bill-detail-basics-row .bill-detail-merged-bills :deep(.el-form-item__label) {
  display: flex;
  align-items: center;
  min-height: var(--lucky-space-28);
  margin-bottom: 0;
  padding: 0;
  line-height: var(--lucky-line-height-t4);
}
.bill-detail-type :deep(.el-radio) { margin-right: var(--lucky-space-16); }

.bill-detail-required { color: var(--lucky-color-status-danger-text); }
.bill-detail-party-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--lucky-space-8) var(--lucky-space-24); }
.bill-detail-long-link { position: relative; align-self: start; }
.bill-detail-long-link label { display: grid; }
.bill-detail-long-link label > span { display: flex; align-items: center; gap: var(--lucky-space-8); min-height: var(--lucky-space-28); color: var(--lucky-color-neutral-regular); }
.bill-detail-long-link small { position: absolute; right: var(--lucky-space-8); bottom: var(--lucky-space-4); color: var(--lucky-color-neutral-secondary); font-size: var(--lucky-font-size-t5); }
.bill-detail-add-party { display: grid; align-content: center; justify-items: center; min-height: calc(var(--lucky-space-64) * 3); gap: var(--lucky-space-16); padding: var(--lucky-space-24) 0; color: var(--lucky-color-neutral-secondary); }
.bill-detail-add-party__buttons { display: flex; flex-wrap: wrap; justify-content: center; gap: var(--lucky-space-16); }
.bill-detail-add-party__buttons :deep(svg) { color: var(--lucky-color-neutral-secondary); }
.bill-detail-add-party__buttons :deep(.el-button:is(:hover, :focus-visible) svg) { color: var(--el-color-primary); }
.bill-detail-handler { border-radius: var(--lucky-radius-pill); }
.bill-detail-party-delete { margin-left: auto; }
.bill-detail-file-layout, .bill-detail-payment-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--lucky-space-16) var(--lucky-space-24); }
.bill-detail-file-column { display: grid; align-content: start; gap: var(--lucky-space-8); min-width: 0; }
.bill-detail-display-options { display: flex; flex-wrap: wrap; gap: var(--lucky-space-16); }
.bill-detail-payment-grid { align-items: start; }
.bill-detail-turkey-fields { display: grid; align-items: start; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--lucky-space-8) var(--lucky-space-24); }
@container (max-width: 640px) {
  .bill-detail-party-grid, .bill-detail-file-layout, .bill-detail-payment-grid { grid-template-columns: minmax(0, 1fr); }
}
@container (max-width: 520px) {
  .bill-detail-fields { --bill-detail-label-width: auto; }
}

.bill-detail-field-control { display: flex; position: relative; width: 100%; min-width: 0; }
.bill-detail-confidence.el-button { position: absolute; top: 0; left: 0; width: var(--lucky-space-16); height: var(--lucky-space-16); margin: 0; padding: 0; border: 0; background: transparent; justify-content: flex-start; align-items: flex-start; border-radius: var(--lucky-radius-none); }
.bill-detail-confidence :deep(> span) { align-self: flex-start; }
.bill-detail-confidence span > span { display: block; border-top: var(--lucky-space-8) solid var(--lucky-color-palette-warning-primary); border-right: var(--lucky-space-8) solid transparent; }
</style>
