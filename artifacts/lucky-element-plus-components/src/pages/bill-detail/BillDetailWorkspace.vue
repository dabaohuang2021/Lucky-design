<script setup lang="ts">
import BillSectionHeading from './BillSectionHeading.vue'
import BillRowOperationPopover from './BillRowOperationPopover.vue'
import { computed, defineAsyncComponent, nextTick, reactive, ref, watch, onMounted, onBeforeUnmount, onActivated, onDeactivated } from 'vue'
import { Bell, Box, Check, CircleAlert, CirclePlus, ListPlus, ChevronDown, CornerUpRight, Copy, Download, FileOutput, Link, Mail, Plus, Sparkles, Search, RotateCcw, Trash2 } from '@lucide/vue'
import { ElCheckboxGroup, ElDropdown, ElDropdownItem, ElDropdownMenu, ElMessage, ElOption, ElTabPane } from 'element-plus'
import { LuckyBadge, LuckyButton, LuckyCapsule, LuckyCheckbox, LuckyDialog, LuckyForm, LuckyFormItem, LuckyInput, LuckyPopover, LuckyRadio, LuckyRadioGroup, LuckySelect, LuckyTabs, LuckyTag, LuckyTooltip, LuckyTable, LuckyTableColumn } from '../../components'
import BillMskCompanyLookup from './BillMskCompanyLookup.vue'
import BillMskPayment from './BillMskPayment.vue'
import { billCarrierForm } from './bill-carrier-form'
import { useMskForm, type MskCompanyDraft } from './use-msk-form'
import { createMskFees, restoreMskFees } from './msk-payment'
import BillPartyPreview from './BillPartyPreview.vue'
import BillTextPreview from './BillTextPreview.vue'
import BillTextEditor from './BillTextEditor.vue'
import { billTextFieldError, splitBillPartyText, type BillTextEdit } from './bill-text-edit'
import BillContainerPreview from './BillContainerPreview.vue'
import BillCustomerFormPreview, { customerFieldError, type CustomerPreviewField } from './BillCustomerFormPreview.vue'
import BillPreviewRecords from './BillPreviewRecords.vue'
import BillFieldSource from './BillFieldSource.vue'
import BillSourceHelp from './BillSourceHelp.vue'
import PatternRecordEditor from '../../components/PatternRecordEditor.vue'
import BillMailExtraction from './BillMailExtraction.vue'
import { applyMergedBillToSplit } from './merge-to-split'
import PatternMailDialog from '../../components/PatternMailDialog.vue'
import PatternMailHeader from '../../components/PatternMailHeader.vue'
import LuckyFloatingFrame from '../../components/LuckyFloatingFrame.vue'
import RequirementLocationHighlight from '../../pattern-review/RequirementLocationHighlight.vue'
import { isMskReviewTarget, type DetailTarget } from '../../pattern-review/requirements'
import { createBillPartyExtensionFields, createBillSourceFields, type BillFieldSource as SourceRecord } from './bill-field-sources'
import { validateSplitPlan, type BillDetailRecord, type BillFormValues, type BillSupplementPatch, type MergedBillEntry, type SplitBillEntry, type SplitBillRole, type SplitBillRequest } from './bill-detail-record'
import { receiptDetailButtonMatrix, type ReceiptAction, type ReceiptSplitGroup } from '../bill-receipt/receipt-actions'
import { portReviewSample, preReviewCommands, supplementedCargoDescription, type PreReviewCommand } from '../bill-receipt/pre-review-demo'
import BillCutoffCountdown from '../bill-receipt/BillCutoffCountdown.vue'
import PreReviewBriefing from '../bill-receipt/PreReviewBriefing.vue'
import { buildPreReviewBriefing, type PreReviewBriefingIssue, type PreReviewBriefingItem } from '../bill-receipt/pre-review-briefing'
import type { LuckyStatus } from '../../components/types'

type BillMailPreviewRecord = Pick<BillDetailRecord, 'bill' | 'content' | 'customer' | 'customerEmail' | 'carrier' | 'billKind' | 'bookingNo' | 'createdAt'>
type ReviewIssue = PreReviewBriefingIssue & { label: string; target: 'field' | 'template' | 'mail' }

const props = defineProps<{ rowActions?: ReceiptAction[]; tagOptions?: string[]; billNumber?: string; record?: BillDetailRecord; detailState?: [BillDetailRecord[], ReceiptSplitGroup[]]; statusLabel?: string; statusTone?: LuckyStatus; reviewVersion?: 'baseline' | 'proposal'; preReviewCommand?: PreReviewCommand | null }>()
const emit = defineEmits<{ 'return-list': []; 'row-action': [action: ReceiptAction]; 'convert-split-bill': [request: SplitBillRequest]; 'record-saved': [values: BillFormValues]; 'supplement-saved': [patch: BillSupplementPatch] }>()
const actionDropdown = ref<InstanceType<typeof ElDropdown>>()
const submittedReadOnly = computed(() => !!props.record?.preReviewSubmitted)
const detailButtons = computed(() => submittedReadOnly.value ? [] : receiptDetailButtonMatrix[props.record?.statusLabel ?? props.statusLabel ?? '待生成预览件'] ?? [])
const copyBillNumber = async () => {
  try {
    await navigator.clipboard.writeText(props.billNumber ?? 'DEMO-MBL-001')
    ElMessage({ message: '提单号已复制', type: 'success', customClass: 'lucky-theme', appendTo: workspace.value, grouping: true })
  } catch {
    ElMessage({ message: '复制失败，请重试', type: 'error', customClass: 'lucky-theme', appendTo: workspace.value, grouping: true })
  }
}
const carrierName = computed(() => props.record?.carrier ?? 'COSCO')
const selectedForm = billCarrierForm(carrierName.value)
const form = selectedForm ?? billCarrierForm('COSCO')!
const startCompanyCreate = ref(false)
const companyDraft = ref<MskCompanyDraft>()
let companyTrigger: HTMLElement | undefined
function openCompanyLookup(role: typeof mskRoles[number], create: boolean, event: MouseEvent) {
  startCompanyCreate.value = create
  companyTrigger = event.currentTarget as HTMLElement
  try {
    const stored = sessionStorage.getItem(companyDraftKey(role))
    companyDraft.value = stored ? JSON.parse(stored) : undefined
  } catch { companyDraft.value = undefined }
  lookupRole.value = role
}
function companyDraftKey(role: string) {
  return `lucky-msk-company-draft:${JSON.stringify([props.record?.key, props.billNumber, props.record?.customer, role])}`
}
function persistCompanyDraft(draft?: MskCompanyDraft) {
  if (!lookupRole.value) return
  companyDraft.value = draft
  const key = companyDraftKey(lookupRole.value)
  try {
    if (draft) sessionStorage.setItem(key, JSON.stringify(draft))
    else sessionStorage.removeItem(key)
  } catch { /* Session storage can be unavailable. */ }
}
function closeCompanyLookup() {
  lookupRole.value = undefined
  void nextTick(() => companyTrigger?.focus({ preventScroll: true }))
}
function applyCompany(code: string, copyDetails: boolean) {
  const role = lookupRole.value
  const company = mskCompanies.find(item => item.code === code)
  if (copyDetails && role && company) {
    const value = [company.name, company.address].filter(Boolean).join('\n')
    if (role === '通知方') notify.value = value
    else fields[role].value = value
  }
  adoptCompany(code)
  closeCompanyLookup()
}
function saveAndApplyCompany(draft: MskCompanyDraft) {
  const role = lookupRole.value
  const error = createCompany(draft)
  if (!error && role) {
    try { sessionStorage.removeItem(companyDraftKey(role)) } catch { /* Session storage can be unavailable. */ }
    closeCompanyLookup()
  }
  return error
}
const isMsk = carrierName.value.trim().toUpperCase() === 'MSK'
const { msk, mskRoles, mskCompanies, lookupRole, favoriteCompanies, toggleCompanyFavorite, adoptCompany, createCompany, mskEoriError, mskNotifyCode } =
  useMskForm(props.record?.customer ?? '', isMsk)
function updateToOrder(enabled: boolean) {
  if (enabled) {
    notifySynced.value = false
    msk.notifyCodeSynced = false
  }
  msk.toOrder = enabled
}
const entryLines = (value: string) => value.split(/\r?\n/).filter(line => line.trim()).length
const submissionChannels = computed(() => {
  const account = carrierName.value.toLowerCase()
  return [
    { value: 'classic', label: `${carrierName.value} 经典版`, accounts: [`${account}-demo`, `${account}-operations`] },
    { value: 'portal', label: `${carrierName.value} 官网`, accounts: [`${account}-web-demo`, `${account}-web-backup`] },
  ]
})
const submissionChannel = ref('classic')
const submissionAccount = ref(submissionChannels.value[0]!.accounts[0]!)
const submissionAccounts = computed(() => submissionChannels.value.find(item => item.value === submissionChannel.value)?.accounts ?? [])
const changeSubmissionChannel = () => { submissionAccount.value = submissionAccounts.value[0] ?? '' }
watch(carrierName, changeSubmissionChannel)
const collaboration = reactive({ tags: [...(props.record?.tag ?? [])], note: props.record?.note === '—' ? '' : props.record?.note ?? '', feedback: props.record?.feedback === '—' ? '' : props.record?.feedback ?? '' })
const editorOpen = ref(false)
const editorMode = ref<'tags' | 'note' | 'feedback'>('tags')
const editorText = ref('')
const editorTags = ref<string[]>([])
const collaborationLabels = { tags: '标签', note: '备注', feedback: '反馈' }
const collaborationValue = (key: 'tags' | 'note' | 'feedback') => key === 'tags' ? collaboration.tags.join('；') : collaboration[key]
const editorTitle = computed(() => `${collaborationValue(editorMode.value) ? '修改' : '添加'}${collaborationLabels[editorMode.value]}`)
function openEditor(key: 'tags' | 'note' | 'feedback') {
  if (submittedReadOnly.value) return
  editorMode.value = key
  editorText.value = key === 'tags' ? '' : collaboration[key]
  editorTags.value = [...collaboration.tags]
  editorOpen.value = true
}
function saveEditor() {
  if (editorMode.value === 'tags') {
    collaboration.tags = [...editorTags.value]
    emit('supplement-saved', { tag: [...collaboration.tags] })
  } else {
    const key = editorMode.value
    collaboration[key] = editorText.value
    emit('supplement-saved', { [key]: editorText.value } as BillSupplementPatch)
  }
  ElMessage({ message: `${collaborationLabels[editorMode.value]}已保存`, type: 'success', customClass: 'lucky-theme', appendTo: workspace.value })
  editorOpen.value = false
}
const PatternPdfPreview = defineAsyncComponent(() => import('../../components/PatternPdfPreview.vue'))
const materialPreviewVisible = ref(false)
let materialObserver: IntersectionObserver | undefined
const evidenceTab = ref('materials')
const previewRecordCount = ref(0)
const expandedMail = ref('original')
const showMailHistory = ref(true)
const completePreReviewSample = props.record?.preReview?.materialsComplete === true
const supplementRequest = props.record?.preReview?.request
const customerReply = supplementRequest?.response
const autoFilledCargoDescription = supplementedCargoDescription(supplementRequest)
const preReviewMailKey = () => customerReply && supplementRequest?.material === '货描确认' ? 'pre-review-reply' : 'pre-review-request'
const showPreReviewMail = computed(() => props.reviewVersion === 'proposal' && !!supplementRequest)
const detailMail = computed(() => ({
  bill: props.billNumber || 'DEMO-MBL-001', content: props.record?.content ?? '提单补料资料，请核对后办理',
  customer: props.record?.customer ?? '样例客户', customerEmail: props.record?.customerEmail ?? 'customer@lucky.example', carrier: carrierName.value,
  billKind: 'MBL', bookingNo: props.record?.bookingNo ?? 'DEMO-BOOKING-001', createdAt: props.record?.createdAt ?? '2026-12-03 15:13:36',
}))
// Local mail sample; extraction reads the same text displayed in the message.
const extractionText = completePreReviewSample
  ? ['装货港：NINGBO, CHINA', '卸货港：COCHIN, INDIA', '付款方式：预付', ...(!customerReply ? ['货描：EMBEDDED STEEL PLATE'] : [])].join('\n')
  : '收货人：SAMPLE TRADING COMPANY, SINGAPORE\n装货港：NINGBO, CHINA\n卸货港：CHENNAI, INDIA\n付款方式：到付\n货描：EMBEDDED STEEL PLATE'
const pendingMailFields = ref<{ label: string; value: string }[]>([])
const mailOverwriteOpen = ref(false)
function referenceBlocked(labels: string[]) {
  const message = form.file.issueModeReadonly && labels.includes('出单方式') ? '出单方式由标准模板提供，当前为只读'
    : form.party.lockSyncedDetails && notifySynced.value && labels.includes('通知方') ? '请先取消「同收货人详情」，再引用通知方详情' : ''
  if (!message) return false
  ElMessage({ message, type: 'warning', customClass: 'lucky-theme', appendTo: workspace.value })
  return true
}
function adoptMailFields(values: { label: string; value: string }[], confirmed = false) {
  if (referenceBlocked(values.map(item => item.label))) { mailOverwriteOpen.value = false; return }
  if (!confirmed && values.some(item => currentCustomerValue(item.label) && currentCustomerValue(item.label) !== item.value)) {
    pendingMailFields.value = values.map(item => ({ ...item }))
    mailOverwriteOpen.value = true
    return
  }
  for (const item of values) {
    adoptFieldSource(item.label, item.value, 'mail')
  }
  mailOverwriteOpen.value = false
  ElMessage({ message: '已采用选中字段，请核对并保存草稿', type: 'success', customClass: 'lucky-theme', appendTo: workspace.value })
}
const mailHistory = [
  { id: 'accepted', subject: '【工单受理】提单补料资料', time: '2026-12-03 15:24:47', body: 'Dear Customer，该提单已成功受理，处理人：操作组。' },
  { id: 'received', subject: '【工单已接收】提单补料资料', time: '2026-12-03 15:18:34', body: 'Dear Customer，该提单已成功接收。' },
]
const additionalPartyTypes = ['第二通知人', '进口货代方', '出口货代方'] as const
type AdditionalPartyType = typeof additionalPartyTypes[number]
const additionalParties = ref<{ type: AdditionalPartyType; value: string; extensions: ReturnType<typeof createBillPartyExtensionFields> }[]>([])
type MskPartyRole = typeof mskRoles[number]
const sharedPartyOwners = ref<Partial<Record<AdditionalPartyType, MskPartyRole>>>({})
const availablePartyTypes = computed(() => additionalPartyTypes.filter(type => !sharedPartyOwners.value[type] && !additionalParties.value.some(party => party.type === type)))
const sharedPartyTypes = (role: MskPartyRole) => additionalPartyTypes.filter(type => sharedPartyOwners.value[type] === role)
function toggleSharedParty(role: MskPartyRole, type: AdditionalPartyType) {
  if (sharedPartyOwners.value[type] === role) delete sharedPartyOwners.value[type]
  else if (availablePartyTypes.value.includes(type)) sharedPartyOwners.value[type] = role
}
function addParty(type: AdditionalPartyType) {
  if (!availablePartyTypes.value.includes(type)) return
  additionalParties.value.push({ type, value: '', extensions: createBillPartyExtensionFields() })
}
function removeParty(type: AdditionalPartyType) {
  additionalParties.value = additionalParties.value.filter(party => party.type !== type)
}
const fields = reactive(createBillSourceFields(true))
const adoptedSources = reactive<Record<string, SourceRecord>>({})
const portReview = computed(() => props.reviewVersion === 'proposal' && props.record?.preReview?.portConflict === true)
const portSources: SourceRecord[] = [
  { id: 'initial-port', kind: 'file', label: '原始附件', original: portReviewSample.original, cleaned: portReviewSample.original, processedAt: '2026-04-25 09:30' },
  { id: 'updated-port', kind: 'mail', label: '客户补充邮件', original: portReviewSample.proposed, cleaned: portReviewSample.proposed, processedAt: '2026-04-25 11:42' },
]
const portComparison = computed(() => adoptedSources.卸货港 ? [adoptedSources.卸货港, ...portSources] : portSources)
const portConflictResolved = computed(() => !!adoptedSources.卸货港?.label && adoptedSources.卸货港.cleaned === fields.卸货港.value)
const portReferenceChanged = computed(() => portReview.value && portConflictResolved.value)
const portConflictError = computed(() => portReview.value && !portConflictResolved.value ? portReviewSample.conflictPrompt : '')
const adoptedNewPort = computed(() => portReferenceChanged.value && fields.卸货港.value === portReviewSample.proposed)
const portDeliveryError = computed(() => adoptedNewPort.value && fields.目的地.value.trim().toUpperCase() === portReviewSample.original ? portReviewSample.deliveryIssue : '')
const portRemarkError = computed(() => adoptedNewPort.value && fields['提单备注-BL显示'].value.toUpperCase().includes(portReviewSample.original) ? portReviewSample.remarkIssue : '')
function adoptPort(source: SourceRecord) {
  applyAdoptedSource('卸货港', { ...source, id: 'adopted-' + source.kind })
  fields.卸货港.value = source.cleaned
}
function applyAdoptedSource(label: string, source?: SourceRecord) {
  if (label in fields) {
    const field = fields[label as keyof typeof fields]
    const originalSources = field.sources.filter(record => !record.id.startsWith('adopted-'))
    field.sources = source ? [source, ...originalSources] : originalSources
  }
  if (source) adoptedSources[label] = source
  else delete adoptedSources[label]
}
function adoptFieldSource(label: string, value: string, kind: 'mail' | 'customer' | 'file', processedAt = '') {
  if (!(label in fields) && label !== '通知方') return
  applyAdoptedSource(label, { id: 'adopted-' + kind, kind, original: value, cleaned: value, processedAt })
  if (label === '通知方') notify.value = value
  else fields[label as keyof typeof fields].value = value
}
const notifySources = computed(() => {
  if (notifySynced.value) return fields.收货人.sources
  const source = adoptedSources.通知方
  const fallback = isMsk ? [] : fields.收货人.sources
  return source ? [source, ...fallback] : fallback
})
function companySources(code: string, role: typeof mskRoles[number]): SourceRecord[] {
  const company = mskCompanies.find(entry => entry.code === code)
  if (!company) return []
  return [{
    id: code, kind: company.code.startsWith('LOCAL-MSK-') ? 'manual' : company.code === initialMskCompanyCodes[role] ? 'template' : 'carrier',
    cleaned: code, original: company.name, processedAt: '',
  }]
}
const initialMskCompanyCodes = { ...msk.companies }

function syncPortsFromList(record: BillDetailRecord) {
  for (const [label, raw] of [['起运地', record.placeOfReceipt], ['装货港', record.origin], ['卸货港', record.destination], ['目的地', record.placeOfDelivery]] as const) {
    if (raw === undefined) continue
    const value = raw.trim() === '—' ? '' : raw.replace(/\s+/g, ' ').trim()
    fields[label].value = value
    const source = fields[label].sources[0]
    if (source && value && source.kind !== 'template') Object.assign(source, { cleaned: value, original: raw })
  }
  if (portReview.value && !record.detailDraft) fields.卸货港.value = ''
}
if (props.record) syncPortsFromList(props.record)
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
if (isMsk) {
  const imported = {
    发货人: 'PACIFIC DEMO LOGISTICS\nEXPORT DEPARTMENT\nBUILDING 4\nDEMO ROAD\nQINGDAO\nSHANDONG\nCHINA',
    收货人: 'HARBOR DEMO TRADING\nIMPORT DEPARTMENT\nDEMO STREET\nYANGON\nMYANMAR',
    货描: 'INDUSTRIAL MACHINE PARTS',
    唛头: 'DEMO CONSIGNMENT',
    显示费用: '否', 货物申报类型: '货代单', 出单方式: 'Sea Waybill',
    回执接收邮箱: 'operations@example.com\nshipping@example.com',
    装货港: fields.装货港.value, 卸货港: fields.卸货港.value,
    起运地: fields.起运地.value, 目的地: fields.目的地.value,
  }
  for (const [name, value] of Object.entries(imported)) {
    const field = fields[name as keyof typeof imported]
    field.value = value
    field.sources = [{ id: 'msk-template', kind: 'template', cleaned: value, original: value, processedAt: props.record!.createdAt }]
  }
}
const contractNumber = ref(isMsk ? '-' : '298561780')
const mergedBillNumbers = ref(props.record?.mergeNo === '—' ? '' : props.record?.mergeNo ?? '')
function syncMergeFromList(record: BillDetailRecord) {
  fields.单据类型.value = ['单票', '合单', '拆单'].includes(record.mergeType) ? record.mergeType : '单票'
  const source = fields.单据类型.sources[0]
  if (source) Object.assign(source, { cleaned: fields.单据类型.value, original: record.mergeType })
  mergedBillNumbers.value = record.mergeNo === '—' ? '' : record.mergeNo
}
if (props.record) syncMergeFromList(props.record)
const mergedBillTouched = ref(false)
const mergedBillError = computed(() => form.mergedBill.maxEntries && entryLines(mergedBillNumbers.value) > form.mergedBill.maxEntries ? `最多填写 ${form.mergedBill.maxEntries} 条合单单号` : fields.单据类型.value === '合单' && mergedBillTouched.value && !mergedBillNumbers.value.trim() ? '请输入合单单号，一行一个' : '')
const notifySynced = ref(form.party.syncByDefault)
const notifyValue = ref(fields.收货人.value)
const usePreReviewCleanFields = completePreReviewSample || portReview.value
if (usePreReviewCleanFields) {
  const completeValues = {
    发货人: portReview.value ? '' : 'LUCKY LOGISTICS CO., LTD.\n18 DEMO ROAD\nSHENZHEN, CHINA',
    收货人: 'SAMPLE TRADING COMPANY\n88 EXAMPLE STREET\nSINGAPORE',
    显示费用: '否', 货物申报类型: '直单', 税号类型: 'VAT',
    货描: portReview.value ? '' : autoFilledCargoDescription ?? 'EMBEDDED STEEL PLATE',
    ...(portReview.value ? { '提单备注-BL显示': 'FINAL DELIVERY: ' + portReviewSample.original } : {}),
  }
  for (const [label, field] of Object.entries(fields)) {
    const value = completeValues[label as keyof typeof completeValues] ?? field.value
    field.value = value
    field.sources = value && !(label === '货描' && autoFilledCargoDescription) ? [{ id: 'verified-file', kind: 'file', original: value, cleaned: value, processedAt: props.record!.createdAt }] : []
  }
  if (customerReply && autoFilledCargoDescription) {
    const kind = customerReply.channel === '附件' ? 'file' : customerReply.channel === '补充链接' ? 'customer' : 'mail'
    adoptFieldSource('货描', autoFilledCargoDescription, kind, '2026-04-25 ' + customerReply.receivedAt)
  }
}
const preReviewContainerSnapshot = usePreReviewCleanFields ? JSON.stringify(Array.from({ length: 3 }, (_, index) => ({
  id: index + 1, number: 'CSQU' + (3054383 + index), seal: 'DEMO-SEAL-0' + (index + 1), boxType: '40HQ', vgmWeight: '',
  cargo: [{ id: index + 1, hsCode: '732690', description: fields.货描.value || 'EMBEDDED STEEL PLATE', pieces: 20, weight: 500, volume: 2.5, package: 'Package', wood: '无木质包装', nature: 'General' }],
}))) : undefined
const mskContainerSnapshot = isMsk ? JSON.stringify([1, 2].map(id => ({
  id, number: 'MSK-DEMO-BOX-0' + id, seal: 'DEMO-SEAL-0' + id, boxType: '承运人封条', vgmWeight: '',
  cargo: [{
    id, hsCode: id === 1 ? 'msk-cargo-1' : '', description: '', pieces: 20, weight: 500,
    volume: 2.5, package: '', wood: id === 1 ? '无木质包装' : '', nature: '',
  }],
}))) : undefined
const templateIssues = computed(() => form.template ? props.record?.templateIssues ?? [] : [])
const cargoFields = { packaging: '包装种类', hsCode: 'HS CODE', ncmCode: 'NCM 代码', marks: '唛头', description: '货描' } as const
type CargoKey = keyof typeof cargoFields
const cargoFieldOptions = Object.entries(cargoFields).map(([key, label]) => ({ key, label }))
type CargoGroup = Record<CargoKey, string> & { id: number }
const firstCargoId = ref(1)
const extraCargo = ref<CargoGroup[]>([])
const firstCargo: CargoGroup = {
  get id() { return firstCargoId.value },
  get packaging() { return msk.packaging }, set packaging(value) { msk.packaging = value },
  get hsCode() { return msk.hsCode }, set hsCode(value) { msk.hsCode = value },
  get ncmCode() { return msk.ncmCode }, set ncmCode(value) { msk.ncmCode = value },
  get marks() { return fields.唛头.value }, set marks(value) { fields.唛头.value = value },
  get description() { return fields.货描.value }, set description(value) { fields.货描.value = value },
}
const cargoGroups = computed(() => [firstCargo, ...extraCargo.value])
const cargoOptions = computed(() => isMsk ? cargoGroups.value.map((group, index) => ({ value: 'msk-cargo-' + group.id, label: ['货物 ' + (index + 1), group.hsCode, group.description].filter(Boolean).join(' · ') })) : undefined)
let nextCargoId = 2
const collapsedCargo = ref<number[]>([])
const cargoOperation = ref<'batch' | 'reference'>()
const cargoAnchor = ref<HTMLElement>()
const cargoIndex = ref(0)
function openCargoOperation(kind: 'batch' | 'reference', index: number, event: MouseEvent) {
  cargoIndex.value = index
  cargoAnchor.value = event.currentTarget as HTMLElement
  cargoOperation.value = kind
}
function insertCargo(index: number, copy = false, count = 1) {
  if (!Number.isInteger(count) || count < 1 || count > 100) return
  const source = cargoGroups.value[index]!
  extraCargo.value.splice(index, 0, ...Array.from({ length: count }, () => ({
    ...(copy ? source : { packaging: '', hsCode: '', ncmCode: '', marks: '', description: '' }), id: nextCargoId++,
  })))
  cargoOperation.value = undefined
}
function removeCargo(index: number) {
  if (!extraCargo.value.length) return
  const cleared = containerPreview.value?.clearCargoReference('msk-cargo-' + cargoGroups.value[index]!.id)
  if (cleared) ElMessage({ message: '已清空对应箱货关联，请重新选择货物', type: 'warning', customClass: 'lucky-theme', appendTo: workspace.value })
  if (index === 0) {
    const first = extraCargo.value.shift()!
    firstCargoId.value = first.id
    for (const key of Object.keys(cargoFields) as CargoKey[]) firstCargo[key] = first[key]
  }
  else extraCargo.value.splice(index - 1, 1)
}
function fillCargo(overwrite: boolean, selection: string[]) {
  const source = cargoGroups.value[cargoIndex.value]!
  cargoGroups.value.slice(cargoIndex.value + 1).forEach(group => (selection as CargoKey[]).forEach(key => {
    if (overwrite || !group[key]) group[key] = source[key]
  }))
  cargoOperation.value = undefined
}
const containerPreview = ref<InstanceType<typeof BillContainerPreview>>()
const savedDraft = ref('')
const draftSaved = ref(false)
const draftValues = () => ({
  values: Object.fromEntries(Object.entries(fields).map(([key, field]) => [key, field.value])),
  notifySynced: notifySynced.value, notifyValue: notifyValue.value, partyExtensions,
  adoptedSources,
  submissionChannel: submissionChannel.value, submissionAccount: submissionAccount.value,
  mergedBillNumbers: mergedBillNumbers.value, additionalParties: additionalParties.value,
  sharedPartyOwners: isMsk ? Object.fromEntries(additionalPartyTypes.filter(type => sharedPartyOwners.value[type]).map(type => [type, sharedPartyOwners.value[type]])) : undefined,
  containers: containerPreview.value?.snapshot(),
  msk: isMsk ? msk : undefined,
  cargoGroups: isMsk ? cargoGroups.value.map(group => ({ ...group })) : undefined,
})
const snapshot = () => JSON.stringify(draftValues())
const savedValues = computed(() => savedDraft.value ? JSON.parse(savedDraft.value) as ReturnType<typeof draftValues> : undefined)
const fieldChanged = (name: keyof typeof fields) => !!savedValues.value && fields[name].value !== savedValues.value.values[name]
function mskFieldChanged(key: 'freeTimeType' | 'demurrage' | 'detention' | 'transitTerms' | 'cuit' | 'eori' | 'declarationMode') {
  const saved = savedValues.value?.msk
  return !!saved && msk[key] !== saved[key]
}
function mskCompanyChanged(role: typeof mskRoles[number]) {
  const saved = savedValues.value?.msk
  if (!saved) return false
  if (role === '通知方') {
    const savedCode = saved.notifyCodeSynced ? saved.companies.收货人 : saved.companies.通知方
    return mskNotifyCode.value !== savedCode
  }
  if (role === '收货人' && msk.toOrder !== saved.toOrder) return true
  return msk.companies[role] !== saved.companies[role]
}
function cargoChanged(group: CargoGroup, key: CargoKey) {
  const saved = savedValues.value
  if (!saved) return false
  if (!saved.cargoGroups && group.id === 1) return group[key] !== (key === 'marks' ? saved.values.唛头 : key === 'description' ? saved.values.货描 : saved.msk?.[key])
  return group[key] !== (saved.cargoGroups?.find(item => item.id === group.id)?.[key] ?? '')
}
const savedNotify = computed(() => savedValues.value?.notifySynced ? savedValues.value.values.收货人 : savedValues.value?.notifyValue)
const dirty = computed(() => !!savedDraft.value && snapshot() !== savedDraft.value)
watch(() => props.record && [props.record.origin, props.record.destination, props.record.placeOfReceipt, props.record.placeOfDelivery, props.record.mergeType, props.record.mergeNo], () => {
  const record = props.record
  if (!record || record.bill !== props.billNumber || !savedDraft.value || dirty.value) return
  syncPortsFromList(record)
  syncMergeFromList(record)
  savedDraft.value = snapshot()
})
watch(() => [props.record?.tag, props.record?.note, props.record?.feedback] as const, ([tag, note, feedback]) => {
  collaboration.tags = [...(tag ?? [])]
  collaboration.note = note === '—' ? '' : note ?? ''
  collaboration.feedback = feedback === '—' ? '' : feedback ?? ''
})
function saveDraft() {
  persistDraft(false)
}
function recordValues(): BillFormValues {
  return { origin: fields.装货港.value, destination: fields.卸货港.value, placeOfReceipt: fields.起运地.value, placeOfDelivery: fields.目的地.value, mergeType: fields.单据类型.value, mergeNo: fields.单据类型.value === '合单' ? mergedBillNumbers.value || '—' : '—', detailDraft: snapshot(), savedFieldIssues: qualityIssues.value, ...(portReview.value ? { portConflictResolved: portConflictResolved.value } : {}) }
}
function persistDraft(submitted: boolean) {
  const values = recordValues()
  savedDraft.value = values.detailDraft
  draftSaved.value = true
  ElMessage({ message: submitted ? '已完成模拟提交，未向船公司发送数据' : '草稿已保存', type: 'success', duration: 2000, customClass: 'lucky-theme', appendTo: workspace.value, grouping: true })
  emit('record-saved', { ...values, ...(submitted ? { preReviewSubmitted: true } : {}) })
}

const billTypeRevision = ref(0)
const mergedSplitOpen = ref(false)
const mergedSplitConfirmOpen = ref(false)
const mergedSplitModes = ref<Record<string, '转为单票' | '保留拆单'>>({})
const mergedSplitRoles = ref<Record<string, SplitBillRole>>({})
const mergedSplitError = ref('')
const splitValidationVisible = ref(false)
const explicitlyRetainedSplitKeys = new Set<string>()
const mergedSplitMail = ref<BillMailPreviewRecord | null>(null)
const mergedSplitMailOpen = ref(false)
const mergedSplitMailHost = ref<HTMLElement>()
const splitTypeControl = ref<HTMLElement>()
const splitItems = computed<SplitBillEntry[]>(() => {
  const current = props.record
  const group = current && props.detailState?.[1].find(item => item.mainKey === current.key || item.childKeys.includes(current.key))
  if (!current || !group) return []
  return [group.mainKey, ...group.childKeys].flatMap(key => {
    const record = props.detailState?.[0].find(item => item.key === key)
    return record ? [{ ...record, relation: key === group.mainKey ? '主单' as const : '子单' as const, isCurrent: key === current.key, locked: !!record.preReviewSubmitted || record.statusLabel === '已提交船公司' }] : []
  })
})
const mergedBillItems = computed<MergedBillEntry[]>(() => [...new Set(mergedBillNumbers.value.split(/\r?\n/).map(value => value.trim()).filter(Boolean))]
  .map(bill => {
    const record = props.detailState?.[0].find(item => item.bill === bill)
    return record
      ? { bill, matched: true, isCurrent: record.key === props.record?.key, key: record.key, billKind: record.billKind, statusLabel: record.statusLabel, status: record.status, locked: !!record.preReviewSubmitted || record.statusLabel === '已提交船公司', content: record.content, handler: record.handler, customer: record.customer, customerEmail: record.customerEmail, carrier: record.carrier, bookingNo: record.bookingNo, createdAt: record.createdAt }
      : { bill, matched: false, isCurrent: bill === props.record?.bill }
  }))
const mergeToSplitOpen = ref(false)
const mergeToSplitRoles = ref<Record<string, '主单' | '子单'>>({})
const mergeToSplitError = ref('')
const mergeToSplitConfirmOpen = ref(false)
const mergeToSplitMains = computed(() => mergedBillItems.value.filter(item => item.matched && mergeToSplitRoles.value[item.bill] === '主单'))
const mergeToSplitChildren = computed(() => mergedBillItems.value.filter(item => item.matched && mergeToSplitRoles.value[item.bill] === '子单'))
const mergeToSplitMainBill = computed(() => mergeToSplitMains.value.length === 1 ? mergeToSplitMains.value[0]!.bill : '')
const mergeToSplitPlanError = computed(() => {
  if (props.record?.bill && !mergedBillItems.value.some(item => item.bill === props.record?.bill)) return '合单单号中必须包含当前单据，请补充后再转换。'
  if (mergedBillItems.value.some(item => !item.matched)) return '存在暂无独立内容的合单单号，请先补齐对应委托后再转换为拆单。'
  if (mergeToSplitMains.value.length > 1) return '一个拆单组只能有一个主单。'
  if (!mergeToSplitMains.value.length) return '请指定一个合单单号作为主单。'
  if (!mergeToSplitChildren.value.length) return '请至少保留一个合单单号作为子单。'
  return ''
})
const displayedMergeToSplitError = computed(() => mergeToSplitError.value || mergeToSplitPlanError.value)
watch(mergeToSplitOpen, async open => {
  if (open) return
  mergeToSplitConfirmOpen.value = false
  mergedSplitMailOpen.value = false
  mergedSplitMail.value = null
  mergeToSplitError.value = ''
  await nextTick()
  splitTypeControl.value?.querySelector<HTMLElement>('input:checked')?.focus({ preventScroll: true })
})
function openMergeToSplit() {
  mergeToSplitError.value = ''
  const defaultMain = mergedBillItems.value.find(item => item.isCurrent && item.matched)?.bill
    ?? mergedBillItems.value.find(item => item.matched)?.bill ?? ''
  mergeToSplitRoles.value = Object.fromEntries(mergedBillItems.value.map(item => [item.bill, item.matched && item.bill === defaultMain ? '主单' : '子单']))
  mergeToSplitOpen.value = true
}
function setMergeToSplitConfirmationVisible(open: boolean) {
  mergeToSplitConfirmOpen.value = open && !displayedMergeToSplitError.value
}
function confirmMergeToSplit() {
  mergeToSplitConfirmOpen.value = false
  applyMergedBillToSplit({
    current: props.record,
    records: props.detailState?.[0] ?? [],
    groups: props.detailState?.[1] ?? [],
    request: {
      mainBill: mergeToSplitMainBill.value,
      bills: mergedBillItems.value.map(item => item.bill),
      reject: message => { mergeToSplitError.value = message },
      apply: record => {
        const saved = savedValues.value
        syncMergeFromList(record)
        if (saved) {
          saved.values.单据类型 = fields.单据类型.value
          saved.mergedBillNumbers = mergedBillNumbers.value
          savedDraft.value = JSON.stringify(saved)
        }
        mergeToSplitOpen.value = false
      },
    },
    isLocked: record => !!record.preReviewSubmitted || record.statusLabel === '已提交船公司',
    groupFor: key => props.detailState?.[1].find(group => group.mainKey === key || group.childKeys.includes(key)),
    onSuccess: () => ElMessage({ message: '已由合单转换为拆单', type: 'success', customClass: 'lucky-theme' }),
  })
}
const splitAssignments = computed(() => splitItems.value.map(item => ({
  key: item.key, bill: item.bill,
  role: mergedSplitModes.value[item.key] === '保留拆单' ? mergedSplitRoles.value[item.key] ?? item.relation : '单票' as const,
})))
const mergedSplitSingles = computed(() => splitAssignments.value.filter(item => item.role === '单票').map(item => item.bill))
const mergedSplitRetained = computed(() => splitAssignments.value.filter(item => item.role !== '单票').map(item => item.bill + '（' + item.role + '）'))
const splitPlanError = computed(() => validateSplitPlan(splitItems.value, splitAssignments.value))
const displayedSplitError = computed(() => mergedSplitError.value || (splitValidationVisible.value ? splitPlanError.value : ''))
watch(mergedSplitOpen, async open => {
  if (open) return
  mergedSplitConfirmOpen.value = false
  mergedSplitMailOpen.value = false
  mergedSplitMail.value = null
  await nextTick()
  splitTypeControl.value?.querySelector<HTMLElement>('input:checked')?.focus({ preventScroll: true })
})
function openMergedSplitMail(record: SplitBillEntry | MergedBillEntry) {
  mergedSplitMail.value = {
    bill: record.bill,
    content: record.content ?? '暂无独立内容',
    customer: record.customer ?? '—',
    customerEmail: record.customerEmail ?? '—',
    carrier: record.carrier ?? '—',
    billKind: record.billKind ?? '单票',
    bookingNo: record.bookingNo ?? '—',
    createdAt: record.createdAt ?? '—',
  }
  mergedSplitMailOpen.value = true
}
function changeBillType(value: string | number | boolean | undefined) {
  if (submittedReadOnly.value || typeof value !== 'string') return
  const current = splitItems.value.find(item => item.isCurrent)
  if (current && value === '单票' && fields.单据类型.value === '拆单') {
    billTypeRevision.value += 1
    if (current.locked) return
    setSplitDefaults('default')
    splitValidationVisible.value = splitItems.value.some(item => item.locked)
    mergedSplitOpen.value = true
    return
  }
  if (value === '拆单' && fields.单据类型.value === '合单') {
    billTypeRevision.value += 1
    openMergeToSplit()
    return
  }
  if (value === '拆单' && props.record?.billKind !== '主单' && props.record?.billKind !== '子单') {
    billTypeRevision.value += 1
    return
  }
  fields.单据类型.value = value
}
function setSplitDefaults(scope: 'default' | 'current' | 'all') {
  explicitlyRetainedSplitKeys.clear()
  const current = splitItems.value.find(item => item.isCurrent)
  const convertGroup = scope === 'all' || (scope === 'default' && (current?.relation === '主单' || splitItems.value.length === 2))
  mergedSplitModes.value = Object.fromEntries(splitItems.value.map(item => [item.key, !item.locked && (convertGroup || item.isCurrent) ? '转为单票' : '保留拆单']))
  mergedSplitRoles.value = Object.fromEntries(splitItems.value.map(item => [item.key, item.relation]))
  if (scope === 'current') {
    for (const item of splitItems.value) if (!item.isCurrent && !item.locked) explicitlyRetainedSplitKeys.add(item.key)
  }
  mergedSplitError.value = ''
}
function applySplitShortcut(all: boolean) {
  setSplitDefaults(all ? 'all' : 'current')
  splitValidationVisible.value = true
}
function changeSplitMode(item: SplitBillEntry) {
  mergedSplitError.value = ''
  splitValidationVisible.value = true
  if (mergedSplitModes.value[item.key] === '保留拆单') {
    explicitlyRetainedSplitKeys.add(item.key)
    return
  }
  explicitlyRetainedSplitKeys.delete(item.key)
  if (item.relation === '主单' && !explicitlyRetainedSplitKeys.size) {
    setSplitDefaults('all')
  }
}
function changeSplitRole(item: SplitBillEntry) {
  explicitlyRetainedSplitKeys.add(item.key)
  mergedSplitError.value = ''
  splitValidationVisible.value = true
}
function setSplitConfirmationVisible(open: boolean) {
  if (open) splitValidationVisible.value = true
  mergedSplitConfirmOpen.value = open && !displayedSplitError.value
}
function dismissSplitConfirmation(event: KeyboardEvent) {
  if (!mergedSplitConfirmOpen.value) return
  event.stopPropagation()
  event.preventDefault()
  mergedSplitConfirmOpen.value = false
}
function confirmMergedSplit() {
  mergedSplitConfirmOpen.value = false
  emit('convert-split-bill', {
    assignments: splitAssignments.value,
    reject: message => { mergedSplitError.value = message },
    apply: record => {
      const saved = savedValues.value
      syncMergeFromList(record)
      if (saved) {
        saved.values.单据类型 = fields.单据类型.value
        saved.mergedBillNumbers = mergedBillNumbers.value
        savedDraft.value = JSON.stringify(saved)
      }
      mergedSplitOpen.value = false
    },
  })
}
function discardDraft() {
  const draft = JSON.parse(savedDraft.value)
  for (const label of Object.keys(adoptedSources)) applyAdoptedSource(label)
  for (const [label, source] of Object.entries(draft.adoptedSources ?? {})) applyAdoptedSource(label, source as SourceRecord)
  for (const [key, field] of Object.entries(fields)) {
    if (!(form.file.issueModeReadonly && key === '出单方式')) field.value = draft.values[key]
  }
  if (isMsk && draft.msk) Object.assign(msk, draft.msk, { charges: restoreMskFees(createMskFees(mskCompanies), draft.msk.charges) })
  firstCargoId.value = draft.cargoGroups?.[0]?.id ?? 1
  extraCargo.value = draft.cargoGroups?.slice(1) ?? []
  nextCargoId = Math.max(nextCargoId, ...cargoGroups.value.map(group => group.id + 1))
  collapsedCargo.value = []
  cargoOperation.value = undefined
  notifySynced.value = draft.notifySynced
  notifyValue.value = draft.notifyValue
  additionalParties.value = draft.additionalParties ?? []
  sharedPartyOwners.value = draft.sharedPartyOwners ?? {}
  Object.assign(partyExtensions, draft.partyExtensions)
  mergedBillNumbers.value = draft.mergedBillNumbers ?? ''
  submissionChannel.value = draft.submissionChannel
  submissionAccount.value = draft.submissionAccount
  if (draft.containers) containerPreview.value?.restore(draft.containers)
}
const reviewHighlight = ref<InstanceType<typeof RequirementLocationHighlight>>()
function clearReviewLocation() { reviewHighlight.value?.clear() }
function highlightReviewLocation(...elements: (HTMLElement | null | undefined)[]) { reviewHighlight.value?.highlight(...elements) }
async function locateReview(target: DetailTarget) {
  if (target === 'pre-review-form') {
    portRulesOpen.value = true
    await nextTick()
    const element = workspace.value?.querySelector<HTMLElement>('.bill-port-rules')
    element?.scrollIntoView({ block: 'center', behavior: 'instant' })
    highlightReviewLocation(element)
    element?.querySelector<HTMLElement>('button')?.focus({ preventScroll: true })
    return
  }
  // A concrete target takes priority over the fill guide: close the guide so it never covers the located field.
  portRulesOpen.value = false
  if (target === 'pre-review-port') {
    const element = workspace.value?.querySelector<HTMLElement>('[data-pre-review-field="卸货港"]')
    element?.scrollIntoView({ block: 'center', behavior: 'instant' })
    highlightReviewLocation(element)
    element?.focus({ preventScroll: true })
    return
  }
  if (target === 'pre-review-quality') {
    await runTool('AI 质检')
    return
  }
  if (isMskReviewTarget(target)) {
    const selectors = {
      'msk-template-issues': '.bill-template-issues > summary',
      'msk-notify-sync': '[data-msk-notify] .bill-party-field__heading',
      'msk-cargo-operations': '.bill-msk-cargo__actions',
    }
    const element = workspace.value?.querySelector<HTMLElement>(selectors[target])
    element?.scrollIntoView({ block: 'center', behavior: 'instant' })
    highlightReviewLocation(element)
    return
  }
  if (target === 'summary' || target === 'detail-actions' || target === 'detail-ports' || target === 'long-text') {
    const selectors = {
      summary: '.bill-detail-summary__items',
      'detail-actions': '.bill-detail-actions',
      'detail-ports': '.bill-detail-file-column',
      'long-text': 'textarea[aria-label="发货人"]',
    }
    const element = workspace.value?.querySelector<HTMLElement>(selectors[target])
    element?.scrollIntoView({ block: 'center', behavior: 'instant' })
    highlightReviewLocation(element)
    return
  }
  if (target === 'collaboration') {
    const trigger = summary.value?.querySelector<HTMLElement>('[aria-label="复制链接"]')
    trigger?.scrollIntoView({ block: 'nearest', behavior: 'auto' })
    highlightReviewLocation(trigger)
    return
  }
  if (target === 'party-overflow') {
    const field = workspace.value?.querySelector<HTMLElement>('.bill-detail-long-link-field')
    field?.scrollIntoView({ block: 'center', behavior: 'instant' })
    highlightReviewLocation(field)
    return
  }
  if (target === 'merge') {
    const group = workspace.value?.querySelector<HTMLElement>('[role="radiogroup"][aria-label="单据类型"]')
    const field = group?.closest<HTMLElement>('.bill-detail-type')
    field?.scrollIntoView({ block: 'center', behavior: 'auto' })
    highlightReviewLocation(field, workspace.value?.querySelector<HTMLElement>('.bill-detail-merged-bills'))
    group?.querySelector<HTMLElement>('input:checked')?.focus({ preventScroll: true })
    return
  }
  evidenceTab.value = 'mail'
  if (target === 'pre-review-mail') {
    expandedMail.value = preReviewMailKey()
    await nextTick()
    const mail = workspace.value?.querySelector<HTMLElement>('[data-pre-review-mail="' + expandedMail.value + '"]')
    mail?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
    highlightReviewLocation(mail)
    return
  }
  if (target === 'mail-extraction') {
    expandedMail.value = 'original'
    await nextTick()
    const trigger = workspace.value?.querySelector<HTMLElement>('[aria-label="智能识别"]')
    trigger?.scrollIntoView({ block: 'center', behavior: 'instant' })
    highlightReviewLocation(trigger)
    return
  }
  const submission = visibleCustomerSubmissions.value[0]
  if (!submission) return
  expandedMail.value = submission.id
  submission.unread = false
  await nextTick()
  const mail = workspace.value?.querySelector<HTMLElement>(`[data-submission-id="${submission.id}"]`)
  const heading = mail?.querySelector<HTMLElement>('.pattern-mail-heading')
  const trigger = mail?.querySelector<HTMLElement>('.bill-customer-reference-trigger')
  heading?.scrollIntoView({ block: 'nearest', behavior: 'auto' })
  highlightReviewLocation(target === 'reference' ? trigger : heading)
  if (target === 'reference') trigger?.focus({ preventScroll: true })
}
defineExpose({ dirty, saveDraft, discardDraft, locateReview, clearReviewLocation, openPreReviewGuideOnEntry })
const notify = computed({
  get: () => notifySynced.value ? fields.收货人.value : notifyValue.value,
  set: (value: string) => {
    if (form.party.lockSyncedDetails && notifySynced.value) return
    notifySynced.value = false
    notifyValue.value = value
  },
})
watch(() => [notify.value, ...Object.values(fields).map(field => field.value)], () => {
  for (const [label, source] of Object.entries(adoptedSources)) {
    if ((label === '通知方' ? notifyValue.value : currentCustomerValue(label)) !== source.cleaned) applyAdoptedSource(label)
  }
})
watch(notifySynced, () => { if (!form.party.lockSyncedDetails) notifyValue.value = fields.收货人.value }, { flush: 'sync' })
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
type CustomerSubmission = { id: string; fields: CustomerPreviewField[]; containerSnapshot?: string; time: string; unread: boolean; baseline: Record<string, string>; containerBaseline?: string }
const customerSubmissions = ref<CustomerSubmission[]>([])
const activeCustomerId = ref('')
const customerSubmission = computed(() => customerSubmissions.value.find(item => item.id === activeCustomerId.value))
const visibleCustomerSubmissions = computed(() => completePreReviewSample || showPreReviewMail.value ? []
  : props.reviewVersion === 'baseline' ? customerSubmissions.value.filter(item => item.id === 'customer-1') : customerSubmissions.value)
const customerUnread = computed(() => visibleCustomerSubmissions.value.some(item => item.unread))
const selectedCustomerFields = ref<string[]>([])
const referenceTreeOpen = ref(false)
const referenceTreeSelection = ref<string[]>([])
const customerReferenceError = ref('')
const detailFormBody = ref<HTMLElement>()
const showBackToTop = ref(false)
const portRuleGroups = [
  {
    title: '客户备注',
    notes: [
      { title: '', important: false, paragraphs: ['如有转运等特殊要求，请在提单品名中按船司格式补充；不确定时先向相关单证人员确认。', '提单类型未勾选时默认出正本。请核对要求后选择；如需电放，需先完成正本流程。'] },
    ],
  },
  {
    title: '海关规则',
    notes: [
      { title: '截单与单证', important: true, paragraphs: ['ENS 舱单表须在各船规定的 ENS CUT OFF 时间前提供，相关单证信息请认真填写。', '如有分开截单要求，请在截单前申请，并另行提供分开截单保函。'] },
      { title: '货物及相关方信息', important: true, paragraphs: ['请提供出运货物的六位或六位以上 HS CODE。如需展示在提单上，请补充在货描内；收货人为 TO ORDER 时，第一通知人不可为银行。'] },
      { title: '表单填写提醒', important: false, paragraphs: ['请完整填写表单内容；件毛体数据最多保留两位小数。目的港代理信息默认展示，表三为目的港截单要求，请按要求提供截单资料。'] },
    ],
  },
]
function closePortRulesOnEscape(event: KeyboardEvent) {
  if (!portRulesOpen.value) return
  event.stopPropagation()
  portRulesOpen.value = false
}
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
  if (!submission || !visibleCustomerSubmissions.value.some(item => item.id === submission.id) || !selectedCustomerFields.value.length) return
  if (referenceBlocked(selectedCustomerFields.value)) return
  const conflicts = selectedCustomerFields.value.filter(label => label === '箱号列表'
    ? containerPreview.value?.snapshot() !== submission.containerBaseline && containerPreview.value?.snapshot() !== submission.containerSnapshot
    : currentCustomerValue(label) !== submission.baseline[label] && currentCustomerValue(label) !== submission.fields.find(field => field.label === label)?.value)
  if (conflicts.length && !overwrite) { overwriteCustomerOpen.value = true; customerReferenceError.value = `以下内容已在详情中修改，确认采用客户值将覆盖以下已修改内容：${conflicts.join('、')}`; return }
  submission.fields.filter(field => selectedCustomerFields.value.includes(field.label)).forEach(field => {
    if (field.label === '合单单号') mergedBillNumbers.value = field.value
    else {
      const party = additionalParties.value.find(item => item.type === field.label)
      if (party) party.value = field.value
      else adoptFieldSource(field.label, field.value, 'customer', submission.time)
    }
  })
  if (selectedCustomerFields.value.includes('箱号列表') && submission.containerSnapshot) containerPreview.value?.restore(submission.containerSnapshot)
  customerReferenceError.value = ''
  ElMessage({ message: '已引用选中内容，请核对并保存草稿', type: 'success', customClass: 'lucky-theme', appendTo: workspace.value, grouping: true })
}
function toggleCustomerMail(id: string) {
  referenceTreeOpen.value = false
  expandedMail.value = expandedMail.value === id ? '' : id
  const submission = customerSubmissions.value.find(item => item.id === id)
  if (submission) submission.unread = false
}
const customerGroups = computed(() => [...new Set(customerSubmission.value?.fields.map(field => field.group))])
const overwriteCustomerOpen = ref(false)
const customerReferenceKeys = computed(() => [...(customerSubmission.value?.fields.map(field => field.label) ?? []), ...(customerSubmission.value?.containerSnapshot ? ['箱号列表'] : [])])
const referenceTreeGroups = computed(() => customerGroups.value.map(group => ({ group, fields: customerSubmission.value?.fields.filter(field => field.group === group) ?? [] })))
function prepareReferenceTree(id: string) {
  activeCustomerId.value = id
  referenceTreeSelection.value = [...customerReferenceKeys.value]
  referenceTreeOpen.value = true
}
function closeReferenceTreeOnEscape(event: KeyboardEvent) {
  if (event.key !== 'Escape' || !referenceTreeOpen.value) return
  event.preventDefault()
  event.stopPropagation()
  referenceTreeOpen.value = false
  void nextTick(() => workspace.value?.querySelector<HTMLElement>(`.bill-customer-submission[data-submission-id="${activeCustomerId.value}"] .bill-customer-reference-trigger`)?.focus({ preventScroll: true }))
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
watch(() => props.reviewVersion, () => {
  clearReviewLocation()
  referenceTreeOpen.value = false
  overwriteCustomerOpen.value = false
  activeCustomerId.value = ''
  referenceTreeSelection.value = []
  selectedCustomerFields.value = []
  customerReferenceError.value = ''
  if (!visibleCustomerSubmissions.value.some(item => item.id === expandedMail.value)) expandedMail.value = ''
}, { flush: 'sync' })
watch([evidenceTab, expandedMail], ([tab, mail]) => { if (tab !== 'mail' || mail !== activeCustomerId.value) referenceTreeOpen.value = false })
onDeactivated(() => { referenceTreeOpen.value = false; clearReviewLocation() })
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

const customerCandidates = computed<CustomerPreviewField[]>(() => {
  const candidates: CustomerPreviewField[] = [
    ...portFields.map(label => ({ label, group: '文件信息', value: fields[label].value, kind: 'select' as const, options: [...new Set(fields[label].sources.map(source => source.cleaned))] })),
    { label: '显示费用', group: '付款信息', column: 2, value: fields.显示费用.value, kind: 'radio', options: ['是', '否'] },
    { label: '货物申报类型', group: form.customs.title, column: 1, value: fields.货物申报类型.value, kind: 'radio', options: ['直单', '货代单'] },
    ...(form.customs.taxType ? [{ label: '税号类型', group: form.customs.title, column: 2, value: fields.税号类型.value, kind: 'select' as const, options: ['VAT', 'EORI'] }] : []),
    ...(['发货人', '收货人'] as const).map((label, index) => ({ label, group: '相关方', column: index + 1, value: fields[label].value, kind: 'textarea' as const, maxLines: form.party.maxLines, maxLength: form.party.maxLength })),
    ...(!(form.party.lockSyncedDetails && notifySynced.value) ? [{ label: '通知方', group: '相关方', column: 1, value: notify.value, kind: 'textarea' as const, maxLines: form.party.maxLines, maxLength: form.party.maxLength }] : []),
    ...additionalParties.value.map((party, index) => ({ label: party.type, group: '相关方', column: index % 2 + 1, value: party.value, kind: 'textarea' as const, maxLines: 5, maxLength: 300 })),
    ...(['货描', '唛头'] as const).map((label, index) => ({ label, group: '货物信息', column: index + 1, value: fields[label].value, kind: 'textarea' as const, ...(label === '货描' ? form.cargo.description : form.cargo.marks) })),
  ]
  if (fields.单据类型.value === '合单') candidates.push({ label: '合单单号', group: '提单基础信息', column: 2, value: mergedBillNumbers.value, kind: 'textarea', ...form.mergedBill })
  return candidates
})
function openCustomerPreview() {
  const previewFields = customerCandidates.value.filter(field => customerFieldError(field))
  const previewSnapshot = containerPreview.value?.hasErrors ? containerPreview.value.snapshot() : undefined
  if (!previewFields.length && !previewSnapshot) {
    ElMessage({ message: '当前提单无需客户协作补充资料', type: 'info', customClass: 'lucky-theme bill-collaboration-notice', appendTo: workspace.value, grouping: true })
    return
  }
  customerPreviewFields.value = previewFields
  customerContainerSnapshot.value = previewSnapshot
  customerPreviewKey.value += 1
  customerPreviewOpen.value = true
}
const companyError = (role: typeof mskRoles[number]) =>
  !(role === '收货人' && msk.toOrder) && !(role === '通知方' ? mskNotifyCode.value : msk.companies[role])
    ? `${role}公司名称不能为空` : ''
const requiredError = (value: string, label: string) => value.trim() ? '' : `${label}不能为空`
const nonnegativeIntegerError = (value: number) => Number.isInteger(value) && value >= 0 ? '' : '请输入非负整数'
const mskDeclarationError = computed(() => requiredError(msk.declarationMode, '货物申报模式'))
const mskTransitError = computed(() => msk.freeTime.includes('转运条款') ? requiredError(msk.transitTerms, '转运条款') : '')
function briefingModule(group: string) {
  if (group === '文件信息' || group === '提单基础信息') return '文件信息'
  if (group === '付款信息') return '费用与用箱'
  if (group === '相关方' || group === '货物信息') return group
  if (group === form.customs.title) return '申报与条款'
  return '表单校验'
}
const fieldQualityIssues = computed(() => customerCandidates.value.flatMap(field => {
  if (field.label === '卸货港' && portConflictError.value) return []
  const error = customerFieldError(field)
  return error ? [{ label: field.label, module: briefingModule(field.group), message: error.startsWith(field.label) ? error : field.label + '：' + error }] : []
}))
function formIssue(key: string, module: string, message: string, label: string): ReviewIssue | undefined {
  return message ? { key, module, message, label, source: 'form', target: 'field' } : undefined
}
function qualityField(issue: ReviewIssue) {
  if (issue.target === 'template') return '模板导入异常'
  if (issue.target === 'mail') return '补料往来'
  return issue.label
}
function qualityTarget(issue: ReviewIssue) {
  if (issue.target === 'template') return detailFormBody.value?.querySelector<HTMLElement>('.bill-template-issues > summary')
  if (issue.target === 'mail') return workspace.value?.querySelector<HTMLElement>('[data-pre-review-mail="' + preReviewMailKey() + '"]')
  if (issue.key === 'form-container') return detailFormBody.value?.querySelector<HTMLElement>('.bill-container-preview')
  const cargo = /^form-cargo-(\d+)-/.exec(issue.key)
  if (cargo) return detailFormBody.value?.querySelectorAll<HTMLElement>('.bill-msk-cargo__header')[Number(cargo[1]) - 1]
  const label = issue.label
  const control = detailFormBody.value?.querySelector<HTMLElement>('[aria-label="' + CSS.escape(label) + '"]')
  const companyLookup = label.endsWith('公司名称') && detailFormBody.value?.querySelector<HTMLElement>(
    '[aria-label="查询' + CSS.escape(label.slice(0, -4)) + '公司"]',
  )
  return (control || companyLookup || undefined)?.closest<HTMLElement>('.el-form-item, .bill-party-details')
}
async function locateReviewIssue(issue: ReviewIssue) {
  if (issue.target === 'mail') {
    await locateReview('pre-review-mail')
    const field = qualityTarget(issue)
    if (!field) return
    lastErrorTarget.value = field
    currentError.value = issue.key
    toolOpen.value = false
    if (!field.hasAttribute('tabindex')) field.tabIndex = -1
    field.focus({ preventScroll: true })
    return
  }
  const field = qualityTarget(issue)
  if (field) await focusQualityTarget(field, issue.key)
}
async function focusQualityTarget(field: HTMLElement, issue = '') {
  finalCheckOpen.value = true
  lastErrorTarget.value = field
  currentError.value = issue
  toolOpen.value = false
  await nextTick()
  field.scrollIntoView({ block: 'center', behavior: 'instant' })
  highlightReviewLocation(field)
  if (!field.hasAttribute('tabindex')) field.tabIndex = -1
  field.focus({ preventScroll: true })
}
const finalCheckOpen = ref(false)
const lastErrorTarget = ref<HTMLElement>()
const currentError = ref('')
function orderedQualityTargets() {
  return reviewIssues.value.flatMap(issue => {
    const field = qualityTarget(issue)
    return field ? [{ issue, field }] : []
  }).sort((a, b) => a.field.compareDocumentPosition(b.field) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : a.field === b.field ? 0 : 1)
}
function stepQualityError(direction: 1 | -1) {
  const targets = orderedQualityTargets()
  const last = lastErrorTarget.value
  const position = targets.findIndex(entry => entry.issue.key === currentError.value)
  const relative = direction === 1 ? targets : [...targets].reverse()
  const next = position >= 0 ? targets[(position + direction + targets.length) % targets.length]
    : relative.find(({ field }) => !last || last.compareDocumentPosition(field) & (direction === 1 ? Node.DOCUMENT_POSITION_FOLLOWING : Node.DOCUMENT_POSITION_PRECEDING)) ?? relative[0]
  if (next) void locateReviewIssue(next.issue)
}
function handleQualityShortcut(event: KeyboardEvent) {
  const preview = workspace.value?.closest('.bill-detail-preview')
  if (props.record?.preReviewSubmitted || !preview || !reviewIssues.value.length || event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return
  const target = event.target
  if (!(target instanceof HTMLElement)) return
  const control = target.closest('input, textarea, select, [contenteditable], [role="textbox"], [role="combobox"]')
  // Toggles and a collapsed select (after picking an option) are not receiving text,
  // so the shortcut keeps working right after an error is fixed with them.
  const passive = control instanceof HTMLInputElement && (
    control.type === 'radio' || control.type === 'checkbox' ||
    (control.getAttribute('role') === 'combobox' && control.getAttribute('aria-expanded') === 'false' && control.value === '')
  )
  if (control && !passive) return
  const dialog = target.closest('[role="dialog"]:not(.bill-detail-preview)')
  const detailReview = dialog?.matches('.review-panel[data-review-page="detail"]')
  if (target !== document.body && !preview.contains(target) && !detailReview) return
  if (dialog && !detailReview && !(toolOpen.value && activeTool.value === 'AI 质检')) return
  if (['[', '【', ']', '】'].includes(event.key)) {
    event.preventDefault()
    stepQualityError(event.key === '[' || event.key === '【' ? -1 : 1)
  }
}
const preReviewSupplementIssue = computed<ReviewIssue | undefined>(() => (
  supplementRequest?.material === '货描确认' && customerReply && !autoFilledCargoDescription
    ? {
        key: 'supplement-cargo-description',
        module: '货物信息',
        message: '货描：客户补充内容存在多个取值或无法形成唯一有效值，请人工核对',
        label: '货描',
        source: 'supplement',
        target: 'mail',
      }
    : undefined
))
const reviewIssues = computed<ReviewIssue[]>(() => {
  const issues: Array<ReviewIssue | undefined> = [
    formIssue('form-port-conflict', '文件信息', portConflictError.value && '卸货港：' + portConflictError.value, '卸货港'),
    formIssue('form-port-delivery', '文件信息', portDeliveryError.value, '目的地'),
    formIssue('form-port-remark', '文件信息', portRemarkError.value, '提单备注-BL显示'),
    formIssue('form-outbound-method', '文件信息', requiredError(fields.出单方式.value, '出单方式'), '出单方式'),
    ...fieldQualityIssues.value.map(issue => formIssue('form-field-' + issue.label, issue.module, issue.message, issue.label)),
    formIssue(
      'form-description-mismatch',
      '货物信息',
      completePreReviewSample && autoFilledCargoDescription && fields.货描.value.trim() && fields.货描.value !== autoFilledCargoDescription
        ? '货描与客户补充资料不一致，请核对' : '',
      '货描',
    ),
    formIssue('form-long-link', '相关方', longLinkError.value, '超长链接'),
    formIssue(
      'form-email-limit',
      '接收设置',
      form.receiptEmail.maxEntries && entryLines(fields.回执接收邮箱.value) > form.receiptEmail.maxEntries
        ? `最多填写 ${form.receiptEmail.maxEntries} 个邮箱` : '',
      '回执接收邮箱',
    ),
    formIssue('form-container', '箱号列表', containerPreview.value?.hasErrors ? '箱号列表：请核对标红字段' : '', '箱号列表'),
    ...(form.party.companyLookup ? mskRoles.map(role => formIssue('form-company-' + role, '相关方', companyError(role), role + '公司名称')) : []),
    ...(form.customs.europeanDeclaration ? [
      formIssue('form-declaration-mode', '申报与条款', mskDeclarationError.value, '货物申报模式'),
      formIssue('form-eori', '申报与条款', mskEoriError.value && `EORI：${mskEoriError.value}`, 'EORI'),
    ] : []),
    ...(form.cargo.classification ? cargoGroups.value.flatMap((group, index) => {
      const number = index + 1
      const prefix = '货物 ' + number + '：'
      const errors: [CargoKey, string][] = [
        ['packaging', requiredError(group.packaging, '包装种类')],
        ['hsCode', requiredError(group.hsCode, 'HS CODE')],
        ...(['marks', 'description'] as const).map(key => [key, billTextFieldError(group[key], {
          label: cargoFields[key],
          required: true,
          ...(key === 'marks' ? form.cargo.marks : form.cargo.description),
        })] as [CargoKey, string]),
      ]
      return errors.map(([key, error]) => formIssue('form-cargo-' + number + '-' + key, '货物信息', error ? prefix + error : '', '货物 ' + number))
    }) : []),
    ...(form.file.displayOptions ? [
      formIssue('form-transit', '费用与用箱', mskTransitError.value, '转运条款'),
      ...(msk.freeTime.includes('免用箱') ? [
        formIssue('form-demurrage', '费用与用箱', nonnegativeIntegerError(msk.demurrage) ? '免堆期天数：请输入非负整数' : '', '免堆期天数'),
        formIssue('form-detention', '费用与用箱', nonnegativeIntegerError(msk.detention) ? '免箱期天数：请输入非负整数' : '', '免箱期天数'),
      ] : []),
    ] : []),
    ...templateIssues.value.map((issue, index): ReviewIssue => ({
      key: 'template-' + index,
      module: '模板导入',
      message: issue.description,
      label: issue.field,
      source: 'template',
      target: 'template',
    })),
    preReviewSupplementIssue.value,
  ]
  return issues.filter((issue): issue is ReviewIssue => !!issue)
})
const qualityIssues = computed(() => reviewIssues.value.map(issue => issue.message))
const preReviewWaiting = computed<{ message: string } | undefined>(() => {
  if (!supplementRequest) return
  if (!customerReply) return { message: '正在等待客户补充' + supplementRequest.material }
  if (supplementRequest.material === '货描确认') return
  return { message: '客户已回复，但尚未补齐' + supplementRequest.material }
})
const preReviewAutomated = computed(() => [
  autoFilledCargoDescription ? '已从客户补充邮件提取并回填货描' : '',
  portConflictResolved.value && adoptedSources.卸货港 ? '已采用' + adoptedSources.卸货港.label + '中的卸货港' : '',
  form.template && !templateIssues.value.length ? '已按标准模板导入基础字段' : '',
].filter(Boolean))
const preReviewBriefing = computed(() => buildPreReviewBriefing({
  issues: reviewIssues.value,
  waiting: preReviewWaiting.value,
  automated: preReviewAutomated.value,
  submitted: submittedReadOnly.value,
}))
const preReviewContextLabel = computed(() => {
  const command = props.preReviewCommand
  const label = command ? preReviewCommands.find(item => item.key === command)?.label : ''
  return label ? '来自 Agent · ' + label : ''
})
const preReviewGuideCount = computed(() => preReviewBriefing.value.humanCount + preReviewBriefing.value.waitingCount)
const preReviewGuideDescription = computed(() => preReviewBriefing.value.state === 'submitted'
  ? '当前委托已模拟提交'
  : preReviewBriefing.value.humanCount && preReviewBriefing.value.waitingCount
    ? preReviewBriefing.value.humanCount + ' 项需要处理，另有 ' + preReviewBriefing.value.waitingCount + ' 项等待客户反馈'
    : preReviewBriefing.value.humanCount
      ? preReviewBriefing.value.humanCount + ' 项需要处理'
    : preReviewBriefing.value.waitingCount
      ? preReviewBriefing.value.waitingCount + ' 项等待客户反馈'
      : '预审未发现待处理项')
async function openPreReviewGuideOnEntry() {
  if (props.reviewVersion !== 'proposal' || preReviewBriefing.value.humanCount <= 0) return
  await nextTick()
  portRulesOpen.value = true
}
async function locatePreReviewBriefing(item: PreReviewBriefingItem) {
  portRulesOpen.value = false
  await nextTick()
  if (item.kind === 'waiting') {
    await locateReview('pre-review-mail')
    return
  }
  const issue = reviewIssues.value.find(candidate => item.issueKeys.includes(candidate.key))
  if (issue) await locateReviewIssue(issue)
}
async function submitDemo() {
  if (submittedReadOnly.value) return
  finalCheckOpen.value = true
  if (fields.单据类型.value === '合单') mergedBillTouched.value = true
  const issueCount = reviewIssues.value.length
  if (issueCount) {
    ElMessage({ message: '未提交：还有 ' + issueCount + ' 项问题，修正后再提交', type: 'warning', customClass: 'lucky-theme', appendTo: workspace.value })
    await nextTick()
    const first = orderedQualityTargets()[0]
    if (first) await locateReviewIssue(first.issue)
    return
  }
  persistDraft(true)
}

async function runTool(label: string) {
  if (label === '复制链接') { openCustomerPreview(); return }
  if (label === '发送邮件') { previewRecordsRef.value?.openComposer(); return }
  if (props.record && ['强制提交船司', '提交船公司', '提交预览件'].includes(label)) {
    await submitDemo()
    return
  }
  if (['强制提交船司', '提交船公司', '提交预览件'].includes(label) && fields.单据类型.value === '合单') {
    mergedBillTouched.value = true
    if (mergedBillError.value) return
  }
  activeTool.value = label
  toolMessage.value = ''
  if (['强制提交船司', '提交船公司', '提交预览件'].includes(label)) toolMessage.value = '当前为本地交互预览，尚未接入提交服务，不会向船公司发送数据。'
  toolOpen.value = true
}
const workspace = ref<HTMLElement>()
const textEdit = ref<BillTextEdit>()
const longLinkRules = { label: '超长链接', url: true, maxLength: 4000 } as const
function partyOverflow(shipper: string, consignee: string, notifyParty: string) {
  return [shipper, consignee, notifyParty].flatMap((value, index) => {
    const excess = splitBillPartyText(value).excess
    return excess ? ['*'.repeat(index + 1) + excess] : []
  }).join('\n')
}
const overflowText = computed(() => partyOverflow(fields.发货人.value, fields.收货人.value, notify.value))
const longLinkValue = computed(() => [fields.超长链接.value, overflowText.value].filter(Boolean).join('\n'))
const longLinkError = computed(() =>
  billTextFieldError(longLinkValue.value, { label: longLinkRules.label, maxLength: longLinkRules.maxLength }) ||
  billTextFieldError(fields.超长链接.value, longLinkRules))
const longLinkModified = computed(() => {
  const saved = savedValues.value
  if (!saved) return false
  return fieldChanged('超长链接') || overflowText.value !== partyOverflow(
    saved.values.发货人 ?? '', saved.values.收货人 ?? '', savedNotify.value ?? '',
  )
})
function openTextEditor(edit: BillTextEdit) {
  if (submittedReadOnly.value) return
  textEdit.value = edit
}
function editLongField(label: '超长链接' | '提单备注-BL显示' | '提单备注-BL不显示') {
  const field = fields[label]
  const rules = label === '超长链接' ? longLinkRules : { label }
  openTextEditor({ ...rules, value: field.value, apply: value => { field.value = value } })
}
function applyTextEdit(value: string) {
  const edit = textEdit.value
  if (edit && edit.value !== value) edit.apply(value)
}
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
  if (!selectedForm) return
  if (props.record?.detailDraft) {
    savedDraft.value = props.record.detailDraft
    discardDraft()
    syncMergeFromList(props.record)
    if (isMsk) savedDraft.value = snapshot()
    draftSaved.value = true
  }
  const submittedFields: CustomerPreviewField[] = [
    { label: '发货人', group: '相关方', kind: 'textarea', value: 'LUCKY LOGISTICS CO., LTD.\n18 DEMO ROAD\nSHENZHEN, CHINA' },
    { label: '收货人', group: '相关方', kind: 'textarea', value: 'SAMPLE TRADING COMPANY\n88 EXAMPLE STREET\nSINGAPORE' },
    { label: '通知方', group: '相关方', kind: 'textarea', value: 'SAMPLE TRADING COMPANY\n88 EXAMPLE STREET\nSINGAPORE' },
    ...(['起运地', '装货港', '卸货港', '目的地'] as const).map(label => ({ label, group: '文件信息', kind: 'text' as const, value: fields[label].sources[0]?.cleaned ?? fields[label].value })),
    { label: '显示费用', group: '付款信息', kind: 'text', value: '是' },
    { label: '货物申报类型', group: form.customs.title, kind: 'text', value: '直单' },
    ...(form.customs.taxType ? [{ label: '税号类型', group: form.customs.title, kind: 'text' as const, value: 'VAT' }] : []),
  ]
  const containers = JSON.parse(containerPreview.value!.snapshot())
  for (const box of containers) {
    box.boxType = isMsk ? '承运人封条' : '40HQ'
    for (const cargo of box.cargo) { cargo.hsCode = isMsk ? 'msk-cargo-1' : '732690'; cargo.wood = '无木质包装' }
  }
  const baseline = Object.fromEntries(submittedFields.map(field => [field.label, currentCustomerValue(field.label)]))
  const containerBaseline = containerPreview.value?.snapshot()
  customerSubmissions.value = [
    { id: 'customer-2', fields: submittedFields.map(field => field.label === '发货人' ? { ...field, value: 'LUCKY LOGISTICS CO., LTD.\n88 UPDATED ROAD\nSHENZHEN, CHINA' } : { ...field }), containerSnapshot: JSON.stringify(containers), time: '2026-12-11 10:30:00', unread: true, baseline, containerBaseline },
    { id: 'customer-1', fields: submittedFields, containerSnapshot: JSON.stringify(containers), time: '2026-12-10 10:30:00', unread: true, baseline: { ...baseline }, containerBaseline },
  ]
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
onMounted(() => window.addEventListener('keydown', handleQualityShortcut))
onActivated(() => { updateSummaryTools(); window.addEventListener('keydown', handleQualityShortcut) })
onDeactivated(() => window.removeEventListener('keydown', handleQualityShortcut))
onBeforeUnmount(() => window.removeEventListener('keydown', handleQualityShortcut))
onBeforeUnmount(() => { referenceTreeOpen.value = false; clearReviewLocation(); summaryObserver?.disconnect(); materialObserver?.disconnect() })
watch(() => props.billNumber, () => updateSummaryTools(), { flush: 'post' })
const issueSource = computed(() => fields.出单方式.sources.find(source => source.cleaned === fields.出单方式.value))
const portFields = ['起运地', '装货港', '卸货港', '目的地'] as const
const tools = [
  { label: 'AI 质检', icon: Sparkles },
  { label: '发送邮件', icon: Mail },
  { label: '复制链接', icon: Link },
]
</script>

<template>
  <RequirementLocationHighlight ref="reviewHighlight" />
  <div v-if="selectedForm" ref="workspace" class="bill-detail-workspace">
    <div class="bill-detail-workspace__panes">
      <aside class="bill-detail-evidence" aria-label="原始资料">
        <div class="bill-detail-evidence__tabs">
          <LuckyTabs v-model="evidenceTab" variant="document" stretch>
            <ElTabPane name="materials"><template #label>提单补料<span class="bill-mail-total">1</span></template></ElTabPane>
            <ElTabPane name="mail"><template #label>往来邮件<span class="bill-mail-total">{{ mailHistory.length + 1 + visibleCustomerSubmissions.length }}</span><LuckyBadge v-if="customerUnread" dot aria-label="有未读邮件" /></template></ElTabPane>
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
          <BillPreviewRecords ref="previewRecordsRef" :append-to="workspace" :readonly="submittedReadOnly" :issues="qualityIssues" :bill="billNumber || 'DEMO-MBL-001'" @count="previewRecordCount = $event" />
        </div>
        <div v-show="evidenceTab === 'mail'" class="bill-detail-mail">
          <div class="bill-detail-mail__history-bar">
          <LuckyButton class="bill-detail-mail__history" text @click="showMailHistory = !showMailHistory">{{ showMailHistory ? '收起系统邮件' : '显示系统邮件' }}<ChevronDown :size="16" :class="{ 'is-open': showMailHistory }" /></LuckyButton>
          </div>
          <section v-for="submission in visibleCustomerSubmissions" :key="submission.id" :data-submission-id="submission.id" class="bill-detail-mail__message bill-customer-submission" :class="{ 'is-expanded': expandedMail === submission.id }">
            <PatternMailHeader subject="客户已提交补充资料" :time="submission.time" direction="received" sender="customer@lucky.example" recipient="operations@lucky.example" collapsible :expanded="expandedMail === submission.id" :unread="submission.unread" excerpt="客户已填写相关方、港口及箱货资料，请核对并引用。" @toggle="toggleCustomerMail(submission.id)">
              <template #actions>
                <LuckyPopover v-if="!submittedReadOnly" :visible="referenceTreeOpen && activeCustomerId === submission.id" @update:visible="referenceTreeOpen = $event" trigger="manual" placement="bottom-end" :width="280" :append-to="workspace" popper-class="bill-customer-reference-popper" :show-arrow="false" :popper-options="{ modifiers: [{ name: 'preventOverflow', options: { altAxis: true, padding: 12 } }] }">
                  <template #reference><LuckyButton link class="bill-customer-reference-trigger" aria-label="一键引用" @click.stop="prepareReferenceTree(submission.id)"><CornerUpRight :size="16" />一键引用</LuckyButton></template>
                  <div class="bill-customer-reference-tree" @click.stop>
                    <div class="bill-customer-reference-tree__heading"><strong>选择引用内容</strong><span>{{ referenceTreeSelection.length }} / {{ customerReferenceKeys.length }}</span></div>
                    <div class="bill-customer-reference-tree__list">
                      <section v-for="item in referenceTreeGroups" :key="item.group" class="bill-customer-reference-tree__group">
                        <div class="bill-customer-reference-tree__row"><LuckyCheckbox :model-value="isReferenceTreeGroupChecked(item.group)" :indeterminate="isReferenceTreeGroupIndeterminate(item.group)" @update:model-value="setReferenceTreeGroup(item.group, $event)">{{ item.group }}</LuckyCheckbox></div>
                        <div v-for="field in item.fields" :key="field.label" class="bill-customer-reference-tree__row bill-customer-reference-tree__row--child"><LuckyCheckbox :model-value="referenceTreeSelection.includes(field.label)" @update:model-value="setReferenceTreeKeys([field.label], $event)">{{ field.label }}</LuckyCheckbox></div>
                      </section>
                      <div v-if="submission.containerSnapshot" class="bill-customer-reference-tree__row"><LuckyCheckbox :model-value="referenceTreeSelection.includes('箱号列表')" @update:model-value="setReferenceTreeKeys(['箱号列表'], $event)">箱号列表 · 整表</LuckyCheckbox></div>
                    </div>
                    <div class="bill-customer-reference-tree__footer"><LuckyButton link @click="setReferenceTreeKeys(customerReferenceKeys, true)">全选</LuckyButton><span /><LuckyButton @click="referenceTreeOpen = false">取消</LuckyButton><LuckyButton type="primary" :disabled="!referenceTreeSelection.length" @click="confirmReferenceTree">确定</LuckyButton></div>
                  </div>
                </LuckyPopover>
              </template>
            </PatternMailHeader>
            <div v-if="expandedMail === submission.id" class="bill-customer-submission__body">
              <BillCustomerFormPreview :fields="submission.fields" :container-snapshot="submission.containerSnapshot" :msk-cargo="cargoOptions" :readonly="true" :submitted-at="submission.time" />
              <p v-if="customerReferenceError" role="alert">{{ customerReferenceError }}</p>
            </div>
          </section>

          <section v-if="showPreReviewMail && customerReply" class="bill-detail-mail__message" data-pre-review-mail="pre-review-reply">
            <PatternMailHeader :subject="'客户回复 · ' + customerReply.channel" :time="'2026-04-25 ' + customerReply.receivedAt" direction="received" collapsible :expanded="expandedMail === 'pre-review-reply'" :excerpt="customerReply.text" :sender="detailMail.customerEmail" @toggle="expandedMail = expandedMail === 'pre-review-reply' ? '' : 'pre-review-reply'" />
            <div v-if="expandedMail === 'pre-review-reply'" class="bill-detail-mail__reply"><p v-for="(line, index) in customerReply.text.split('\n')" :key="index">{{ line }}</p><small v-if="completePreReviewSample && autoFilledCargoDescription">演示：Agent 已提取并更新表单</small></div>
          </section>
          <section v-if="showPreReviewMail && supplementRequest" class="bill-detail-mail__message" data-pre-review-mail="pre-review-request">
            <PatternMailHeader subject="补料请求 · 模拟邮件" :time="'2026-04-25 ' + supplementRequest.sentAt" direction="sent" collapsible :expanded="expandedMail === 'pre-review-request'" :excerpt="'请补充' + supplementRequest.material" sender="operations@lucky.example" :recipient="detailMail.customerEmail" @toggle="expandedMail = expandedMail === 'pre-review-request' ? '' : 'pre-review-request'" />
            <div v-if="expandedMail === 'pre-review-request'" class="bill-detail-mail__reply"><p>请补充{{ supplementRequest.material }}，可通过附件、补充链接或回复邮件提交。</p></div>
          </section>
          <section v-for="mail in showMailHistory && !showPreReviewMail && !completePreReviewSample ? mailHistory : []" :key="mail.id" class="bill-detail-mail__message" :class="{ 'is-expanded': expandedMail === mail.id }">
            <PatternMailHeader :subject="mail.subject" :time="mail.time" direction="sent" collapsible :expanded="expandedMail === mail.id" :excerpt="mail.body" sender="operations@lucky.example" :recipient="detailMail.customerEmail" @toggle="expandedMail = expandedMail === mail.id ? '' : mail.id" />
            <div v-if="expandedMail === mail.id" class="bill-detail-mail__reply"><p>{{ mail.body }}</p></div>
          </section>
          <section class="bill-detail-mail__message" :class="{ 'is-expanded': expandedMail === 'original' }">
            <PatternMailHeader v-if="expandedMail !== 'original'" :subject="`${detailMail.content} · ${detailMail.billKind}`" :time="detailMail.createdAt" :excerpt="`${detailMail.bill}，请按附件资料办理提单补料，核对收发货人、箱号、件毛体及船公司信息。`" direction="received" collapsible @toggle="expandedMail = 'original'" />
            <PatternMailDialog v-else :row="detailMail" :extraction-text="extractionText" :append-to="workspace" embedded expanded @toggle="expandedMail = ''"><template #body-actions><BillMailExtraction v-if="!submittedReadOnly" :append-to="workspace" :text="extractionText" @adopt="adoptMailFields($event)" /></template></PatternMailDialog>
          </section>
        </div>
      </aside>
      <div class="bill-detail-form" aria-label="提单信息">
        <header class="bill-detail-form__header">
          <div class="bill-detail-actions">
            <div class="bill-detail-actions__context"><LuckyButton @click="emit('return-list')">返回列表</LuckyButton><LuckyTag status="info" variant="outline">MBL</LuckyTag><LuckyTag :status="submittedReadOnly ? 'success' : props.statusTone ?? 'warning'">{{ submittedReadOnly ? '已模拟提交' : props.statusLabel ?? '待生成预览件' }}</LuckyTag></div>
            <div class="bill-detail-actions__buttons"><BillCutoffCountdown :text="props.record?.cutoffSecondary" :within5h="props.record?.cutoffWithin5h" /><LuckyButton v-for="action in detailButtons.filter(action => action !== '保存草稿')" :key="action" type="primary" @click="action === '处理' ? emit('row-action', '处理') : runTool(action)">{{ action }}</LuckyButton><div v-if="detailButtons.includes('保存草稿')" class="bill-detail-save-actions" role="group" aria-label="草稿与更多操作"><LuckyButton class="bill-detail-save-button" :title="draftSaved && !dirty ? '已保存到本次会话，刷新后不保留；未提交服务器' : '仅保存到本次会话，刷新后不保留'" @click="saveDraft">保存草稿</LuckyButton><ElDropdown ref="actionDropdown" @keydown.esc.stop.prevent="actionDropdown?.handleClose()" trigger="click" placement="bottom-end" :append-to="workspace" popper-class="lucky-theme receipt-actions-menu" @command="emit('row-action', $event)">
              <LuckyButton class="bill-detail-save-more" aria-label="更多委托操作" :disabled="!props.rowActions?.length"><ChevronDown :size="16" :stroke-width="1.75" /></LuckyButton>
              <template #dropdown><ElDropdownMenu @keydown.esc.stop.prevent="actionDropdown?.handleClose()"><ElDropdownItem v-for="(action, index) in props.rowActions" :key="action" :command="action" :divided="index > 0 && ['转为拆单', '关闭'].includes(action) && !['转为拆单', '关闭'].includes(props.rowActions![index - 1]!)">{{ action }}</ElDropdownItem></ElDropdownMenu></template>
            </ElDropdown></div></div>
          </div>
          <div ref="summary" class="bill-detail-summary" :class="{ 'bill-detail-summary--compact': compactTools }">
            <div class="bill-detail-summary__items"><LuckyTag variant="outline" :class="{ 'pattern-bill-kind--single': (props.record?.billKind ?? '单票') === '单票' }" :status="props.record?.billKind === '主单' || props.record?.billKind === '子单' ? 'warning' : props.record?.billKind === '合票' ? 'success' : 'progress'">{{ props.record?.billKind ?? '单票' }}</LuckyTag><span>{{ props.billNumber ?? 'DEMO-MBL-001' }}</span><LuckyButton text class="bill-detail-icon-action" aria-label="复制提单号" @click="copyBillNumber"><Copy :size="14" /></LuckyButton><span class="bill-detail-summary__muted">客户：<b>{{ props.record?.customer ?? '样例客户' }}</b></span><span class="bill-detail-summary__muted">船公司：<b v-if="isMsk">MSK</b><LuckySelect value-on-clear="" v-else v-model="submissionChannel" :disabled="submittedReadOnly" :class="{ 'is-modified': savedValues && submissionChannel !== savedValues.submissionChannel }" class="bill-detail-channel-select" aria-label="补料提交渠道" @change="changeSubmissionChannel" filterable clearable><ElOption v-for="channel in submissionChannels" :key="channel.value" :value="channel.value" :label="channel.label" /></LuckySelect></span><span class="bill-detail-summary__muted">账号：<LuckySelect value-on-clear="" v-model="submissionAccount" :disabled="submittedReadOnly" :class="{ 'is-modified': savedValues && submissionAccount !== savedValues.submissionAccount }" class="bill-detail-account-select" aria-label="补料提交账号" filterable clearable><ElOption v-for="account in submissionAccounts" :key="account" :value="account" :label="account" /></LuckySelect></span></div>
            <div class="bill-detail-summary__tools"><LuckyButton v-for="tool in (submittedReadOnly ? tools.filter(item => item.label === 'AI 质检') : tools)" :key="tool.label" type="primary" text :aria-label="tool.label" :title="tool.label" @click="runTool(tool.label)"><component :is="tool.icon" :size="14" /><span class="bill-detail-tool__label">{{ tool.label }}</span></LuckyButton><BillSourceHelp /></div>
          </div>
          <div class="bill-detail-collaboration">
            <LuckyTag v-if="reviewVersion === 'proposal' && reviewIssues.length && !record?.preReviewSubmitted" status="danger" class="bill-detail-error-count" role="status" :aria-label="reviewIssues.length + ' 项错误'" title="[ / 【 上一条错误，] / 】 下一条错误">
              <span class="bill-detail-error-count__content"><CircleAlert :size="14" aria-hidden="true" />{{ reviewIssues.length }}</span>
            </LuckyTag>
            <LuckyTag class="bill-detail-handler">处理人：{{ props.record?.handler ?? 'Demo' }}</LuckyTag>
            <span v-for="key in (['tags', 'note', 'feedback'] as const)" :key="key" class="bill-detail-collaboration__item">
              <LuckyTooltip v-if="collaborationValue(key)" :content="collaborationValue(key)" :show-after="300" :append-to="workspace">
                <LuckyCapsule :disabled="submittedReadOnly" class="pattern-supplement-entry bill-detail-collaboration__text" :aria-label="`修改${collaborationLabels[key]}：${collaborationValue(key)}`" @click="openEditor(key)"><span class="pattern-supplement-entry__text">{{ collaborationValue(key) }}</span></LuckyCapsule>
              </LuckyTooltip>
              <LuckyCapsule v-else-if="!submittedReadOnly" class="pattern-supplement-empty" appearance="dashed" @click="openEditor(key)"><Plus :size="16" :stroke-width="1.75" />{{ collaborationLabels[key] }}</LuckyCapsule>
            </span>
          </div>
        </header>
        <div ref="detailFormBody" class="bill-detail-form__body" @scroll.passive="updateBackToTop">
          <p v-if="submittedReadOnly && reviewVersion !== 'proposal'" role="status" class="bill-pre-review-ready">已模拟提交 · 未发送船公司</p>
          <details v-if="templateIssues.length" class="bill-detail-group bill-template-issues" open>
            <summary><CircleAlert :size="16" />标准模板导入异常（{{ templateIssues.length }} 条） <LuckyTag status="neutral">{{ form.template }}</LuckyTag></summary>
            <LuckyTable :data="templateIssues" border aria-label="标准模板导入异常">
              <LuckyTableColumn prop="type" label="异常类型" width="120" />
              <LuckyTableColumn prop="field" label="字段" min-width="120" />
              <LuckyTableColumn prop="description" label="问题描述" min-width="240" />
            </LuckyTable>
          </details>
          <LuckyForm :disabled="submittedReadOnly" require-asterisk-position="right" class="bill-detail-fields" label-position="left" label-width="var(--bill-detail-label-width, 128px)">
          <fieldset :disabled="submittedReadOnly" class="bill-detail-fieldset">
          <div class="bill-detail-group bill-detail-basics">
            <h3>提单基础信息<LuckyTag v-if="form.template && !templateIssues.length" status="success">标准模板导入成功</LuckyTag><LuckyTag v-if="form.template && !templateIssues.length" status="neutral">{{ form.template }}</LuckyTag></h3>
            <div class="bill-detail-basics-row">
            <div class="bill-detail-basics-left">
            <LuckyFormItem class="bill-detail-contract"><template #label><BillFieldSource v-model:value="contractNumber" label="合约号" :sources="[]" default-kind="system" /></template><span>{{ contractNumber }}</span></LuckyFormItem>
            <LuckyFormItem class="bill-detail-type" :class="{ 'is-modified': fieldChanged('单据类型') }" required>
              <template #label><BillFieldSource v-model:value="fields.单据类型.value" label="单据类型" :sources="fields.单据类型.sources" /></template>
              <div ref="splitTypeControl"><LuckyRadioGroup :key="billTypeRevision" :model-value="fields.单据类型.value" aria-label="单据类型" @update:model-value="changeBillType"><LuckyRadio value="单票" :disabled="splitItems.some(item => item.isCurrent && item.locked)">单票</LuckyRadio><LuckyRadio value="合单" :disabled="!!splitItems.length">合单</LuckyRadio><LuckyRadio value="拆单" :disabled="!!record && record.billKind !== '主单' && record.billKind !== '子单' && fields.单据类型.value !== '合单'">拆单</LuckyRadio></LuckyRadioGroup></div>
            </LuckyFormItem>
            </div>
            <LuckyFormItem v-if="fields.单据类型.value === '合单'" label-position="top" required :error="mergedBillError" class="bill-detail-merged-bills">
              <template #label><BillFieldSource v-model:value="mergedBillNumbers" label="合单单号" :sources="[]" default-kind="manual" /></template>
              <LuckyInput v-model="mergedBillNumbers" :class="{ 'is-modified': savedValues && mergedBillNumbers !== savedValues.mergedBillNumbers }" type="textarea" :rows="3" :maxlength="form.mergedBill.maxLength" :show-word-limit="!!form.mergedBill.maxLength" placeholder="请输入合单单号，一行一个" aria-label="合单单号" @blur="mergedBillTouched = true" />
              <small v-if="form.mergedBill.maxEntries">{{ entryLines(mergedBillNumbers) }}/{{ form.mergedBill.maxEntries }}</small>
            </LuckyFormItem>
            </div>
          </div>
          <div class="bill-detail-group">
            <h3>相关方</h3>
            <div class="bill-detail-party-grid">
              <template v-if="form.party.companyLookup">
                <BillPartyPreview v-for="role in mskRoles" :key="role" :data-msk-notify="role === '通知方' ? '' : undefined" :max-lines="form.party.maxLines" :lock-synced-details="form.party.lockSyncedDetails" hide-extensions split-overflow :label="role"
                  :value="role === '通知方' ? notify : fields[role].value" :synced="role === '通知方' && notifySynced"
                  :saved-value="role === '通知方' ? savedNotify : savedValues?.values[role]"
                  :saved-synced="role === '通知方' ? savedValues?.notifySynced : undefined"
                  :sources="role === '通知方' ? notifySources : fields[role].sources"
                  @update:value="value => { if (role === '通知方') notify = value; else fields[role].value = value }" @edit-text="openTextEditor">
                  <template #title>
                    <ElDropdown :disabled="submittedReadOnly" trigger="click" :hide-on-click="false" :append-to="workspace" popper-class="lucky-theme bill-msk-party-type-menu" :class="{ 'is-modified': savedValues && additionalPartyTypes.some(type => (sharedPartyOwners[type] === role) !== (savedValues?.sharedPartyOwners?.[type] === role)) }" @command="toggleSharedParty(role, $event)">
                      <LuckyButton text class="bill-detail-msk-party-types" :aria-label="role + '相关方类型'" :title="[role, ...sharedPartyTypes(role)].join('、')">
                        <span class="bill-detail-msk-party-types__text">{{ [role, ...sharedPartyTypes(role)].join('、') }}</span><ChevronDown :size="14" aria-hidden="true" />
                      </LuckyButton>
                      <template #dropdown>
                        <ElDropdownMenu>
                          <ElDropdownItem disabled><Check :size="16" />{{ role }}（主要类型）</ElDropdownItem>
                          <ElDropdownItem v-for="type in additionalPartyTypes" :key="type" :command="type" role="menuitemcheckbox" :aria-checked="sharedPartyOwners[type] === role" :disabled="sharedPartyOwners[type] !== role && !availablePartyTypes.includes(type)">
                            <Check :size="16" :style="{ visibility: sharedPartyOwners[type] === role ? 'visible' : 'hidden' }" aria-hidden="true" />{{ type }}<span v-if="sharedPartyOwners[type] !== role && !availablePartyTypes.includes(type)">（已使用）</span>
                          </ElDropdownItem>
                        </ElDropdownMenu>
                      </template>
                    </ElDropdown>
                  </template>
                  <template v-if="role !== '发货人'" #actions>
                    <div class="bill-detail-party-options">
                      <LuckyCheckbox v-if="role === '收货人'" :model-value="msk.toOrder" @update:model-value="updateToOrder($event === true)">TO ORDER</LuckyCheckbox>
                      <template v-if="role === '通知方'">
                        <LuckyCheckbox :disabled="msk.toOrder" v-model="notifySynced">同收货人详情</LuckyCheckbox>
                        <LuckyCheckbox v-model="msk.notifyCodeSynced" :disabled="msk.toOrder || !msk.companies.收货人">同收货人 Code</LuckyCheckbox>
                      </template>
                    </div>
                  </template>
                  <template #company>
                    <LuckyFormItem class="bill-detail-msk-company" :class="{ 'is-modified': mskCompanyChanged(role) }" :required="role !== '收货人' || !msk.toOrder" label-position="top" label-width="0" label="公司名称" :error="companyError(role)">
                      <template #label><BillFieldSource :value="role === '通知方' ? mskNotifyCode : msk.companies[role]" :label="role + '公司名称'" display-label="公司名称" :sync-label="role === '通知方' && msk.notifyCodeSynced ? '同步自收货人 Code' : undefined" :sources="role === '收货人' && msk.toOrder ? [] : companySources(role === '通知方' ? mskNotifyCode : msk.companies[role], role === '通知方' && msk.notifyCodeSynced ? '收货人' : role)" :reference-disabled="true" :reference-hint="role === '通知方' && msk.notifyCodeSynced ? '取值随收货人 Code 同步。' : '通过公司查询选择公司。'" :default-kind="msk.toOrder && role === '收货人' ? 'system' : 'manual'" /></template>
                      <LuckyInput v-if="role === '通知方' && msk.notifyCodeSynced" :model-value="mskNotifyCode" class="bill-detail-msk-readonly" readonly disabled aria-label="通知方公司名称" />
                      <LuckyInput v-else-if="role === '收货人' && msk.toOrder" model-value="TO ORDER" class="bill-detail-msk-readonly" readonly disabled aria-label="收货人公司名称" />
                      <div v-else class="bill-detail-msk-company__entry">
                        <LuckyButton class="bill-detail-msk-lookup" :class="{ 'is-empty': !msk.companies[role] }" :aria-label="'查询' + role + '公司'" @click="openCompanyLookup(role, false, $event)">
                          <Search :size="14" /><span>{{ mskCompanies.find(company => company.code === msk.companies[role])?.name ?? '点击查询公司' }}</span>
                        </LuckyButton>
                        <LuckyButton link type="primary" class="bill-detail-msk-company__create" :aria-label="'新建' + role + '公司'" @click="openCompanyLookup(role, true, $event)"><Plus :size="14" />新建</LuckyButton>
                      </div>
                    </LuckyFormItem>
                    <p v-if="role === '通知方' ? !msk.notifyCodeSynced && mskNotifyCode : msk.companies[role] && !(role === '收货人' && msk.toOrder)" class="bill-detail-msk-code">MSK Code：{{ role === '通知方' ? mskNotifyCode : msk.companies[role] }}</p>
                  </template>
                </BillPartyPreview>
              </template>
              <BillPartyPreview v-if="!form.party.companyLookup" :max-lines="form.party.maxLines" v-model:value="fields.发货人.value" v-model:extensions="partyExtensions.发货人" :saved-value="savedValues?.values.发货人" :saved-extensions="savedValues?.partyExtensions.发货人" label="发货人" split-overflow :sources="fields.发货人.sources" @edit-text="openTextEditor" />
              <BillPartyPreview v-if="!form.party.companyLookup" :max-lines="form.party.maxLines" v-model:value="fields.收货人.value" v-model:extensions="partyExtensions.收货人" :saved-value="savedValues?.values.收货人" :saved-extensions="savedValues?.partyExtensions.收货人" label="收货人" split-overflow :sources="fields.收货人.sources" @edit-text="openTextEditor" />
              <BillPartyPreview v-if="!form.party.companyLookup" :max-lines="form.party.maxLines" v-model:value="notify" v-model:extensions="partyExtensions.通知方" :saved-value="savedNotify" :saved-extensions="savedValues?.partyExtensions.通知方" label="通知方" split-overflow :sources="notifySources" :synced="notifySynced" @edit-text="openTextEditor"><template #actions><div class="bill-detail-party-options"><LuckyCheckbox v-model="notifySynced" :class="{ 'is-modified': savedValues && notifySynced !== savedValues.notifySynced }">同收货人详情</LuckyCheckbox></div></template></BillPartyPreview>
              <LuckyFormItem class="bill-detail-long-link-field" :class="{ 'is-modified': longLinkModified }" :label-width="0" :error="longLinkError">
                <div class="bill-detail-long-link">
                  <label>
                    <span><BillFieldSource v-model:value="fields.超长链接.value" label="超长链接" :sources="fields.超长链接.sources" /></span>
                    <LuckyInput :model-value="longLinkValue" :readonly="!!overflowText" type="textarea" :rows="7" placeholder="请输入" aria-label="超长链接" resize="none" title="双击打开文本编辑器" @update:model-value="fields.超长链接.value = $event" @dblclick="editLongField('超长链接')" />
                  </label>
                  <small>{{ [...longLinkValue].length }}/{{ longLinkRules.maxLength }}</small>
                </div>
                <div v-if="overflowText" class="bill-detail-long-link__hint">超限内容随相关方更新。双击可编辑手填内容。</div>
              </LuckyFormItem>
              <BillPartyPreview v-for="party in additionalParties" :key="party.type" v-model:value="party.value" v-model:extensions="party.extensions" :saved-value="savedValues?.additionalParties?.find(saved => saved.type === party.type)?.value ?? ''" :saved-extensions="savedValues?.additionalParties?.find(saved => saved.type === party.type)?.extensions" :label="party.type" :sources="[]" @edit-text="openTextEditor">
                <template #actions><LuckyButton text class="bill-detail-party-delete bill-detail-icon-action" :aria-label="`删除${party.type}`" @click="removeParty(party.type)"><Trash2 :size="16" /></LuckyButton></template>
              </BillPartyPreview>
              <div v-if="availablePartyTypes.length" class="bill-detail-add-party"><span>添加更多相关方</span><div class="bill-detail-add-party__buttons"><LuckyButton v-for="type in availablePartyTypes" :key="type" @click="addParty(type)"><Plus :size="16" />添加{{ type }}</LuckyButton></div></div>
            </div>
          </div>
          <div class="bill-detail-group bill-detail-file-info">
            <h3>文件信息<LuckyButton class="bill-detail-text-action" type="primary" text @click="exportPorts"><FileOutput :size="14" /><span>导出港地</span></LuckyButton></h3>
            <div class="bill-detail-file-layout">
              <div class="bill-detail-file-column">
                <LuckyFormItem v-for="field in portFields" :key="field" :class="{ 'is-modified': fieldChanged(field) || (field === '卸货港' && portReferenceChanged) }" :data-pre-review-field="portReview ? field : undefined" :tabindex="portReview && (field === '卸货港' || field === '目的地') ? -1 : undefined" :label="field" required :error="(field === '卸货港' ? portConflictError : field === '目的地' && finalCheckOpen ? portDeliveryError : '') || (!fields[field].value ? field + '不能为空' : '')">
                  <template #label><BillFieldSource v-if="portReview && field === '卸货港'" v-model:value="fields.卸货港.value" label="卸货港" :sources="portComparison" compare @reference="adoptPort" /><BillFieldSource v-else v-model:value="fields[field].value" :label="field" :sources="fields[field].sources" /></template>
                  <LuckySelect value-on-clear="" :append-to="workspace" v-model="fields[field].value" placeholder="请选择" filterable allow-create :aria-label="field" clearable><ElOption v-for="value in [...new Set([fields[field].value, ...fields[field].sources.map(source => source.cleaned), ...(portReview && field === '目的地' ? [portReviewSample.proposed] : [])])].filter(Boolean)" :key="value" :label="value" :value="value" /></LuckySelect>
                  <div v-if="field === '卸货港' && portReferenceChanged" class="bill-pre-review-port" aria-live="polite">
                    <span>已确认使用{{ adoptedSources.卸货港?.label }}来源取值</span>
                  </div>
                </LuckyFormItem>
              </div>
              <div class="bill-detail-file-column">
                <LuckyFormItem label="出单方式" :error="finalCheckOpen ? requiredError(fields.出单方式.value, '出单方式') : ''" :class="{ 'is-modified': fieldChanged('出单方式') }" required><template #label><BillFieldSource v-model:value="fields.出单方式.value" label="出单方式" :sources="fields.出单方式.sources" :reference-disabled="form.file.issueModeReadonly" reference-hint="出单方式由标准模板提供，当前为只读。" /></template><div class="bill-detail-field-control"><LuckySelect value-on-clear="" :append-to="workspace" v-model="fields.出单方式.value" :disabled="form.file.issueModeReadonly" :class="{ 'bill-detail-msk-issue-mode': form.file.issueModeReadonly }" aria-label="出单方式" filterable clearable><ElOption v-for="record in fields.出单方式.sources" :key="record.id" :label="record.cleaned" :value="record.cleaned" /></LuckySelect><LuckyTooltip v-if="issueSource?.lowConfidence" placement="top-start" :show-after="200" :append-to="workspace" :content="issueSource.lowConfidenceReason || '识别服务未返回具体原因，请核对原始资料。'"><LuckyButton text class="bill-detail-confidence" aria-label="出单方式识别置信度低"><span /></LuckyButton></LuckyTooltip></div></LuckyFormItem>
                <template v-if="form.file.displayOptions">
                  <LuckyFormItem label="提单展示信息"><template #label><BillFieldSource :value="msk.freeTime.join('、')" label="提单展示信息" :sources="[]" default-kind="system" /></template><ElCheckboxGroup v-model="msk.freeTime" class="bill-detail-display-options"><LuckyCheckbox v-for="option in ['免用箱', '目的港代理', '转运条款', '转货船舶']" :key="option" :value="option" :class="{ 'is-modified': savedValues?.msk && msk.freeTime.includes(option) !== savedValues.msk.freeTime.includes(option) }">{{ option }}</LuckyCheckbox></ElCheckboxGroup></LuckyFormItem>
                  <template v-if="msk.freeTime.includes('免用箱')">
                    <LuckyFormItem :class="{ 'is-modified': mskFieldChanged('freeTimeType') }" label="免用箱类型"><template #label><BillFieldSource :value="msk.freeTimeType" label="免用箱类型" :sources="[]" default-kind="system" /></template><LuckySelect value-on-clear="" filterable :append-to="workspace" clearable v-model="msk.freeTimeType" aria-label="免用箱类型"><ElOption v-for="option in ['免箱 7 天 / 免堆 14 天', '免箱 14 天 / 免堆 14 天']" :key="option" :value="option" /></LuckySelect></LuckyFormItem>
                    <LuckyFormItem :class="{ 'is-modified': mskFieldChanged('demurrage') }" :error="nonnegativeIntegerError(msk.demurrage)" label="免堆期天数"><template #label><BillFieldSource :value="String(msk.demurrage)" label="免堆期天数" :sources="[]" default-kind="system" /></template><LuckyInput v-model.number="msk.demurrage" type="number" min="0" aria-label="免堆期天数" /></LuckyFormItem>
                    <LuckyFormItem :class="{ 'is-modified': mskFieldChanged('detention') }" :error="nonnegativeIntegerError(msk.detention)" label="免箱期天数"><template #label><BillFieldSource :value="String(msk.detention)" label="免箱期天数" :sources="[]" default-kind="system" /></template><LuckyInput v-model.number="msk.detention" type="number" min="0" aria-label="免箱期天数" /></LuckyFormItem>
                  </template>
                  <LuckyFormItem :class="{ 'is-modified': mskFieldChanged('transitTerms') }" v-if="msk.freeTime.includes('转运条款')" label="转运条款" required :error="mskTransitError"><template #label><BillFieldSource :value="msk.transitTerms" label="转运条款" :sources="[]" default-kind="manual" /></template><LuckyInput v-model="msk.transitTerms" aria-label="转运条款" /></LuckyFormItem>
                  <LuckyFormItem :class="{ 'is-modified': mskFieldChanged('cuit') }" label="CUIT"><template #label><BillFieldSource :value="msk.cuit" label="CUIT" :sources="[]" default-kind="manual" /></template><LuckyInput v-model="msk.cuit" aria-label="CUIT" /></LuckyFormItem>
                </template>
                <LuckyFormItem v-else label="提单展示信息"><template #label><BillFieldSource v-model:value="fields.提单展示信息.value" label="提单展示信息" :sources="fields.提单展示信息.sources" /></template><div class="bill-detail-display-options"><LuckyCheckbox v-for="option in ['单箱重量', '目的港代理']" :key="option" :model-value="displayOptions.includes(option)" :class="{ 'is-modified': savedValues && displayOptions.includes(option) !== savedValues.values.提单展示信息?.split('、').includes(option) }" @update:model-value="(checked: boolean | string | number) => toggleDisplayOption(option, checked)">{{ option }}</LuckyCheckbox></div></LuckyFormItem>
                <LuckyFormItem v-for="field in form.file.remarks" :key="field" :class="{ 'is-modified': fieldChanged(field) }" :label="field" label-position="top" :data-pre-review-field="portReview && field === '提单备注-BL显示' ? field : undefined" :tabindex="portReview && field === '提单备注-BL显示' ? -1 : undefined" :error="field === '提单备注-BL显示' && finalCheckOpen ? portRemarkError : ''"><template #label><BillFieldSource v-model:value="fields[field].value" :label="field" :sources="fields[field].sources" /></template><LuckyInput v-model="fields[field].value" type="textarea" :rows="3" placeholder="请输入" :aria-label="field" resize="none" title="双击打开文本编辑器" @dblclick="editLongField(field)" /></LuckyFormItem>
              </div>
            </div>
          </div>
          <div v-if="form.receiver" class="bill-detail-group">
            <h3>提单接收方</h3>
            <div class="bill-detail-party-grid">
              <LuckyFormItem label="公司 Code"><template #label><BillFieldSource :value="mskCompanies[2]!.code" label="公司 Code" :sources="[]" default-kind="system" /></template><LuckyInput :model-value="mskCompanies[2]!.code" class="bill-detail-msk-readonly" readonly disabled aria-label="提单接收方公司 Code" /></LuckyFormItem>
              <LuckyFormItem label="公司名称"><template #label><BillFieldSource :value="mskCompanies[2]!.name" label="公司名称" :sources="[]" default-kind="system" /></template><LuckyInput :model-value="mskCompanies[2]!.name" class="bill-detail-msk-readonly" readonly disabled aria-label="提单接收方公司名称" /></LuckyFormItem>
            </div>
          </div>
          <div class="bill-detail-group">
            <h3>付款信息</h3>
            <div class="bill-detail-payment-grid">
              <LuckyFormItem v-if="form.payment === 'terms'" label="付款方式" :class="{ 'is-modified': fieldChanged('付款方式') }" required><template #label><BillFieldSource v-model:value="fields.付款方式.value" label="付款方式" :sources="fields.付款方式.sources" /></template><LuckyRadioGroup v-model="fields.付款方式.value" aria-label="付款方式"><LuckyRadio value="预付">预付</LuckyRadio><LuckyRadio value="到付">到付</LuckyRadio></LuckyRadioGroup></LuckyFormItem>
              <LuckyFormItem label="显示费用" :class="{ 'is-modified': fieldChanged('显示费用') }" required :error="fields.显示费用.value ? '' : '显示费用不能为空'"><template #label><BillFieldSource v-model:value="fields.显示费用.value" label="显示费用" :sources="fields.显示费用.sources" /></template><LuckyRadioGroup v-model="fields.显示费用.value" aria-label="显示费用"><LuckyRadio value="是">是</LuckyRadio><LuckyRadio value="否">否</LuckyRadio></LuckyRadioGroup></LuckyFormItem>
            </div>
            <BillMskPayment v-if="form.payment === 'fee-groups'" :groups="msk.charges" :saved-groups="savedValues?.msk?.charges" :payers="mskCompanies" :append-to="workspace" />
          </div>
          <div class="bill-detail-group">
            <h3>{{ form.customs.title }}</h3>
            <div class="bill-detail-turkey-fields">
              <div class="bill-detail-file-column">
              <LuckyFormItem label="货物申报类型" :class="{ 'is-modified': fieldChanged('货物申报类型') }" required :error="fields.货物申报类型.value ? '' : '货物申报类型不能为空'"><template #label><BillFieldSource v-model:value="fields.货物申报类型.value" label="货物申报类型" :sources="fields.货物申报类型.sources" /></template><LuckyRadioGroup v-model="fields.货物申报类型.value" aria-label="货物申报类型"><LuckyRadio value="直单">直单</LuckyRadio><LuckyRadio value="货代单">货代单</LuckyRadio></LuckyRadioGroup></LuckyFormItem>
                <LuckyFormItem v-if="form.customs.europeanDeclaration" :class="{ 'is-modified': mskFieldChanged('declarationMode') }" label="货物申报模式" required :error="mskDeclarationError"><template #label><BillFieldSource :value="msk.declarationMode" label="货物申报模式" :sources="[]" default-kind="manual" /></template><LuckySelect value-on-clear="" filterable :append-to="workspace" clearable v-model="msk.declarationMode" aria-label="货物申报模式"><ElOption value="承运人申报" /><ElOption value="自行申报" /></LuckySelect></LuckyFormItem>
              </div>
              <div class="bill-detail-file-column">
                <LuckyFormItem v-if="form.customs.europeanDeclaration" :class="{ 'is-modified': mskFieldChanged('eori') }" label="EORI" required :error="mskEoriError"><template #label><BillFieldSource :value="msk.eori" label="EORI" :sources="[]" default-kind="manual" /></template><LuckyInput v-model="msk.eori" aria-label="EORI" /></LuckyFormItem>
              <LuckyFormItem v-if="form.customs.taxType" label="税号类型" :class="{ 'is-modified': fieldChanged('税号类型') }" required :error="fields.税号类型.value ? '' : '税号类型不能为空'"><template #label><BillFieldSource v-model:value="fields.税号类型.value" label="税号类型" :sources="fields.税号类型.sources" /></template><LuckySelect value-on-clear="" :append-to="workspace" v-model="fields.税号类型.value" placeholder="请选择" filterable allow-create aria-label="税号类型" clearable><ElOption v-for="value in ['VAT', 'EORI']" :key="value" :label="value" :value="value" /></LuckySelect></LuckyFormItem>
              </div>
            </div>
          </div>
          <div class="bill-detail-group">
            <h3>通知信息</h3>
            <BillTextPreview v-model:value="fields.回执接收邮箱.value" :class="{ 'is-modified': fieldChanged('回执接收邮箱') }" label="回执接收邮箱" :sources="fields.回执接收邮箱.sources"  :limit="form.receiptEmail.maxLength" :max-entries="form.receiptEmail.maxEntries" />
          </div>
          <div class="bill-detail-group">
            <h3>货物信息</h3>
            <template v-if="form.cargo.classification">
              <section v-for="(group, index) in cargoGroups" :key="group.id" class="bill-msk-cargo">
                <BillSectionHeading class="bill-msk-cargo__header" :title="'货物 ' + (index + 1)" :expanded="!collapsedCargo.includes(group.id)" @toggle="collapsedCargo = collapsedCargo.includes(group.id) ? collapsedCargo.filter(id => id !== group.id) : [...collapsedCargo, group.id]">
                  <template #icon><Box :size="16" /></template>
                  <div class="bill-msk-cargo__actions">
                    <LuckyButton text class="bill-container-row-action" title="新增空白货物分组" aria-label="新增空白货物分组" @click="insertCargo(index)"><CirclePlus :size="16" /></LuckyButton>
                    <LuckyButton text class="bill-container-row-action" title="批量新增或复制货物分组" aria-label="批量新增或复制货物分组" @click="openCargoOperation('batch', index, $event)"><ListPlus :size="16" /></LuckyButton>
                    <LuckyButton text class="bill-container-row-action" title="向下引用货物字段" aria-label="向下引用货物字段" :disabled="index === cargoGroups.length - 1" @click="openCargoOperation('reference', index, $event)"><Copy :size="16" /></LuckyButton>
                    <LuckyButton text class="bill-container-row-action" title="删除货物分组" aria-label="删除货物分组" :disabled="cargoGroups.length === 1" @click="removeCargo(index)"><Trash2 :size="16" /></LuckyButton>
                  </div>
                </BillSectionHeading>
                <div v-show="!collapsedCargo.includes(group.id)" class="bill-detail-party-grid">
                  <div class="bill-msk-cargo__column">
              <LuckyFormItem :class="{ 'is-modified': cargoChanged(group, 'packaging') }" label="包装种类" required :error="requiredError(group.packaging, '包装种类')"><template #label><BillFieldSource :value="group.packaging" label="包装种类" :sources="[]" default-kind="manual" /></template><LuckySelect value-on-clear="" :append-to="workspace" clearable v-model="group.packaging" aria-label="包装种类" filterable><ElOption value="DRUMS" /><ElOption value="CARTONS" /><ElOption value="PALLETS" /></LuckySelect></LuckyFormItem>
              <LuckyFormItem :class="{ 'is-modified': cargoChanged(group, 'ncmCode') }" label="NCM 代码"><template #label><BillFieldSource :value="group.ncmCode" label="NCM 代码" :sources="[]" default-kind="manual" /></template><LuckyInput v-model="group.ncmCode" aria-label="NCM 代码" /></LuckyFormItem>
                    <BillTextPreview v-model:value="group.marks" :class="{ 'is-modified': cargoChanged(group, 'marks') }" label="唛头" :sources="group.id === 1 ? fields.唛头.sources : []" :limit="form.cargo.marks.maxLength" :max-lines="form.cargo.marks.maxLines" required assisted-edit @edit-text="openTextEditor" />
                  </div>
                  <div class="bill-msk-cargo__column">
              <LuckyFormItem :class="{ 'is-modified': cargoChanged(group, 'hsCode') }" label="HS CODE" required :error="requiredError(group.hsCode, 'HS CODE')"><template #label><BillFieldSource :value="group.hsCode" label="HS CODE" :sources="[]" default-kind="manual" /></template><LuckyInput v-model="group.hsCode" aria-label="货物 HS CODE" /></LuckyFormItem>
                    <BillTextPreview v-model:value="group.description" :class="{ 'is-modified': cargoChanged(group, 'description') }" label="货描" :sources="group.id === 1 ? fields.货描.sources : []" :limit="form.cargo.description.maxLength" :max-lines="form.cargo.description.maxLines" required assisted-edit @edit-text="openTextEditor" />
                  </div>
                </div>
              </section>
              <BillRowOperationPopover :operation="cargoOperation" :anchor="cargoAnchor" :append-to="workspace" unit="组货物" :max-amount="100"
                :fields="cargoFieldOptions" :target-count="cargoGroups.length - cargoIndex - 1" reference-label="货物"
                :target-label="'应用到下方 ' + (cargoGroups.length - cargoIndex - 1) + ' 组货物'" @close="cargoOperation = undefined"
                @batch="(copy, count) => insertCargo(cargoIndex, copy, count)" @reference="fillCargo" />
            </template>
            <div v-else class="bill-detail-party-grid">
              <BillTextPreview v-model:value="fields.货描.value" :class="{ 'is-modified': fieldChanged('货描') }" label="货描" :sources="fields.货描.sources" :limit="form.cargo.description.maxLength" :max-lines="form.cargo.description.maxLines" required assisted-edit @edit-text="openTextEditor" />
              <BillTextPreview v-model:value="fields.唛头.value" :class="{ 'is-modified': fieldChanged('唛头') }" label="唛头" :sources="fields.唛头.sources" :limit="form.cargo.marks.maxLength" :max-lines="form.cargo.marks.maxLines" required assisted-edit @edit-text="openTextEditor" />
            </div>
          </div>
          </fieldset>
          </LuckyForm>
          <BillContainerPreview :readonly="submittedReadOnly" ref="containerPreview" :initial-snapshot="mskContainerSnapshot ?? preReviewContainerSnapshot" :msk-cargo="cargoOptions" :saved-snapshot="savedValues?.containers" @edit-text="openTextEditor" />
        </div>
          <div class="bill-detail-form__floating-actions">
            <LuckyPopover v-model:visible="portRulesOpen" trigger="click" placement="left-end" :width="520" :append-to="workspace" popper-class="bill-port-guide-popper" :show-arrow="false" :popper-options="{ strategy: 'fixed' }">
              <template #reference><LuckyButton class="bill-detail-port-rules" aria-label="填写引导" title="填写引导" :aria-expanded="portRulesOpen" :aria-description="reviewVersion === 'proposal' ? preReviewGuideDescription : undefined" @keydown.esc="closePortRulesOnEscape"><Bell :size="20" fill="currentColor" /><span v-if="reviewVersion === 'proposal' && preReviewGuideCount" class="bill-detail-port-rules__count" :class="{ 'bill-detail-port-rules__count--waiting': !preReviewBriefing.humanCount }" aria-hidden="true">{{ preReviewGuideCount }}</span></LuckyButton></template>
              <LuckyFloatingFrame class="bill-port-rules" title="提单填写引导" close-label="关闭填写引导" aria-label="提单填写引导" @close="portRulesOpen = false" @keydown.esc.stop="portRulesOpen = false">
                <div class="bill-port-rules__body">
                  <PreReviewBriefing v-if="reviewVersion === 'proposal'" :briefing="preReviewBriefing" :context-label="preReviewContextLabel" embedded @locate="locatePreReviewBriefing" />
                  <section v-for="group in portRuleGroups" :key="group.title" class="bill-port-rules__group">
                    <h3>{{ group.title }}</h3>
                    <div class="bill-port-rules__card">
                      <div v-for="note in group.notes" :key="note.paragraphs[0]" class="bill-port-rules__note">
                        <h4 v-if="note.title">
                          <CircleAlert v-if="note.important" :size="16" :stroke-width="1.75" aria-hidden="true" />
                          {{ note.title }}
                        </h4>
                        <p v-for="paragraph in note.paragraphs" :key="paragraph">{{ paragraph }}</p>
                      </div>
                    </div>
                  </section>
                </div>
              </LuckyFloatingFrame>
            </LuckyPopover>
            <LuckyButton v-if="showBackToTop" class="bill-detail-back-top" aria-label="回到顶部" title="回到顶部" @click="returnToFormTop"><ChevronDown :size="20" /></LuckyButton>
          </div>
      </div>
    </div>
    <BillTextEditor v-if="textEdit" :edit="textEdit" :append-to="workspace" @close="textEdit = undefined" @apply="applyTextEdit" />
    <BillMskCompanyLookup v-if="lookupRole" :companies="mskCompanies" :favorites="favoriteCompanies" :create-company="saveAndApplyCompany"
      :start-in-create="startCompanyCreate" :party-role="lookupRole" :current-code="msk.companies[lookupRole]"
      :details="lookupRole === '通知方' ? notify : fields[lookupRole].value" :details-locked="lookupRole === '通知方' && notifySynced"
      :saved-draft="companyDraft" :append-to="workspace"
      @close="closeCompanyLookup" @select="applyCompany" @favorite="toggleCompanyFavorite" @save-draft="persistCompanyDraft" />
    <LuckyDialog v-if="mergedSplitOpen" v-model="mergedSplitOpen" title="拆单改单票" width="min(1200px, calc(100vw - 32px))" top="8vh" append-to-body modal-class="bill-merged-split-overlay" :close-on-click-modal="false">
      <div class="bill-merged-split-shortcuts">
        <span>快捷处理</span>
        <div class="bill-merged-split-shortcut-buttons">
          <LuckyButton @click="applySplitShortcut(false)">仅当前单据转为单票</LuckyButton><LuckyButton @click="applySplitShortcut(true)">整个拆单组改为单票</LuckyButton>
        </div>
      </div>
      <LuckyTable :data="splitItems" row-key="key" max-height="50vh" :scrollbar-tabindex="0" class="bill-merged-split-table" aria-label="拆单委托">
        <LuckyTableColumn label="处理方式" width="120" :resizable="false">
          <template #default="{ row: item }">
            <LuckySelect v-model="mergedSplitModes[item.key]" :aria-label="'处理方式 ' + item.bill" :disabled="item.locked" append-to="body" popper-class="bill-merged-split-popper" @change="changeSplitMode(item)">
              <ElOption label="转为单票" value="转为单票" /><ElOption label="保留拆单" value="保留拆单" />
            </LuckySelect>
          </template>
        </LuckyTableColumn>
        <LuckyTableColumn label="提单号" width="220" :resizable="false">
          <template #default="{ row: item }">
            <div class="bill-merged-split-number"><span class="bill-merged-split-no">{{ item.bill }}</span><span v-if="item.isCurrent" class="bill-merged-split-current">当前单据</span></div>
            <div class="bill-merged-split-meta"><small v-if="item.handler">处理人：{{ item.handler }}</small><LuckyTag variant="outline" status="warning">{{ item.relation }}</LuckyTag></div>
          </template>
        </LuckyTableColumn>
        <LuckyTableColumn label="委托状态" width="116" :resizable="false">
          <template #default="{ row: item }">
            <div class="pattern-cell-stack"><LuckyTag :status="item.status" size="small">{{ item.statusLabel }}</LuckyTag><small v-if="item.locked">关系已锁定</small></div>
          </template>
        </LuckyTableColumn>
        <LuckyTableColumn label="转换后关系" width="112" :resizable="false">
          <template #default="{ row: item }">
            <LuckySelect v-if="mergedSplitModes[item.key] === '保留拆单'" v-model="mergedSplitRoles[item.key]" :aria-label="'转换后关系 ' + item.bill" :disabled="item.locked" append-to="body" popper-class="bill-merged-split-popper" @change="changeSplitRole(item)">
              <ElOption label="主单" value="主单" /><ElOption label="子单" value="子单" />
            </LuckySelect>
            <span v-else>单票</span>
          </template>
        </LuckyTableColumn>
        <LuckyTableColumn label="委托内容" min-width="232" :resizable="false">
          <template #default="{ row: item }"><button type="button" class="pattern-content-text bill-merged-split-content" :title="item.content" :aria-label="'预览原始邮件：' + item.bill" @click="openMergedSplitMail(item)">{{ item.content }}</button></template>
        </LuckyTableColumn>
      </LuckyTable>
      <p v-if="displayedSplitError" role="alert" class="el-form-item__error bill-merged-split-error">{{ displayedSplitError }}</p>
      <div ref="mergedSplitMailHost">
        <PatternMailDialog v-if="mergedSplitMail" v-model="mergedSplitMailOpen" :row="mergedSplitMail" :append-to="mergedSplitMailHost" match-expanded-style />
      </div>
      <template #footer>
        <LuckyButton @click="mergedSplitOpen = false">取消</LuckyButton>
        <LuckyPopover :visible="mergedSplitConfirmOpen" trigger="click" placement="top-end" :width="360" :teleported="false" :show-arrow="false" @update:visible="setSplitConfirmationVisible">
          <template #reference><LuckyButton type="primary" @keydown.esc="dismissSplitConfirmation">确定</LuckyButton></template>
          <div role="group" aria-label="确认拆单结果" class="bill-merged-split-confirm" @keydown.esc="dismissSplitConfirmation">
            <strong><CircleAlert :size="16" aria-hidden="true" />请确认拆单后的处理结果</strong>
            <div v-if="mergedSplitSingles.length">转为单票：{{ mergedSplitSingles.join('、') }}</div>
            <div v-if="mergedSplitRetained.length">保留拆单：{{ mergedSplitRetained.join('、') }}</div>
            <div class="bill-merged-split-confirm-actions"><LuckyButton @click="mergedSplitConfirmOpen = false">取消</LuckyButton><LuckyButton type="primary" @click="confirmMergedSplit">确定</LuckyButton></div>
          </div>
        </LuckyPopover>
      </template>
    </LuckyDialog>
    <LuckyDialog v-if="mergeToSplitOpen" v-model="mergeToSplitOpen" title="合单拆单" width="min(1200px, calc(100vw - 32px))" top="8vh" append-to-body modal-class="bill-merged-split-overlay" :close-on-click-modal="false">
      <div class="bill-merged-split-shortcuts"><span>处理方式</span><span>指定一个主单，其余合单单号作为子单</span></div>
      <LuckyTable :data="mergedBillItems" row-key="bill" max-height="50vh" :scrollbar-tabindex="0" class="bill-merged-split-table" aria-label="合单委托">
        <LuckyTableColumn label="处理方式" width="120" :resizable="false">
          <template #default="{ row: item }">
            <LuckySelect v-if="item.matched" v-model="mergeToSplitRoles[item.bill]" :aria-label="'处理方式 ' + item.bill" :disabled="item.locked" append-to="body" popper-class="bill-merged-split-popper" @change="mergeToSplitError = ''">
              <ElOption label="设为主单" value="主单" /><ElOption label="设为子单" value="子单" />
            </LuckySelect>
            <span v-else class="bill-detail-summary__muted">暂无独立内容</span>
          </template>
        </LuckyTableColumn>
        <LuckyTableColumn label="合单单号" width="230" :resizable="false">
          <template #default="{ row: item }">
            <div class="bill-merged-split-number"><span class="bill-merged-split-no">{{ item.bill }}</span><span v-if="item.isCurrent" class="bill-merged-split-current">当前单据</span></div>
            <div v-if="item.matched" class="bill-merged-split-meta"><small v-if="item.handler">处理人：{{ item.handler }}</small></div>
          </template>
        </LuckyTableColumn>
        <LuckyTableColumn label="委托状态" width="116" :resizable="false">
          <template #default="{ row: item }">
            <div v-if="item.matched && item.status && item.statusLabel" class="pattern-cell-stack">
              <LuckyTag :status="item.status" size="small">{{ item.statusLabel }}</LuckyTag>
              <small v-if="item.locked">关系已锁定</small>
            </div>
            <span v-else>-</span>
          </template>
        </LuckyTableColumn>
        <LuckyTableColumn label="客户 / 船公司" width="180" :resizable="false">
          <template #default="{ row: item }">
            <div v-if="item.matched" class="pattern-cell-stack"><span>{{ item.customer }}</span><small>{{ item.carrier }}</small></div>
            <span v-else>-</span>
          </template>
        </LuckyTableColumn>
        <LuckyTableColumn label="委托内容" min-width="232" :resizable="false">
          <template #default="{ row: item }">
            <button v-if="item.matched" type="button" class="pattern-content-text bill-merged-split-content" :title="item.content" :aria-label="'预览原始邮件：' + item.bill" @click="openMergedSplitMail(item)">{{ item.content }}</button>
            <span v-else class="bill-detail-summary__muted">暂无独立内容</span>
          </template>
        </LuckyTableColumn>
      </LuckyTable>
      <p v-if="displayedMergeToSplitError" role="alert" class="el-form-item__error bill-merged-split-error">{{ displayedMergeToSplitError }}</p>
      <div ref="mergedSplitMailHost"><PatternMailDialog v-if="mergedSplitMail" v-model="mergedSplitMailOpen" :row="mergedSplitMail" :append-to="mergedSplitMailHost" match-expanded-style /></div>
      <template #footer>
        <LuckyButton @click="mergeToSplitOpen = false">取消</LuckyButton>
        <LuckyPopover :visible="mergeToSplitConfirmOpen" trigger="click" placement="top-end" :width="340" :teleported="false" :show-arrow="false" @update:visible="setMergeToSplitConfirmationVisible">
          <template #reference><LuckyButton type="primary" @keydown.esc="mergeToSplitConfirmOpen = false">确定</LuckyButton></template>
          <div role="group" aria-label="确认合单拆单" class="bill-merged-split-confirm" @keydown.esc="mergeToSplitConfirmOpen = false">
            <strong><CircleAlert :size="16" aria-hidden="true" />请确认转换为拆单</strong>
            <div>主单：{{ mergeToSplitMainBill }}</div>
            <div>子单：{{ mergeToSplitChildren.map(item => item.bill).join('、') }}</div>
            <div class="bill-merged-split-confirm-actions"><LuckyButton @click="mergeToSplitConfirmOpen = false">取消</LuckyButton><LuckyButton type="primary" @click="confirmMergeToSplit">确定</LuckyButton></div>
          </div>
        </LuckyPopover>
      </template>
    </LuckyDialog>
    <LuckyDialog v-model="mailOverwriteOpen" title="确认覆盖已有内容" width="480px" :append-to="workspace">
      <p>以下字段已有不同内容：{{ pendingMailFields.filter(item => currentCustomerValue(item.label) && currentCustomerValue(item.label) !== item.value).map(item => item.label).join('、') }}。确定采用将覆盖这些字段。</p>
      <template #footer><LuckyButton @click="mailOverwriteOpen = false">取消</LuckyButton><LuckyButton type="primary" @click="adoptMailFields(pendingMailFields, true)">确定采用</LuckyButton></template>
    </LuckyDialog>
    <LuckyDialog v-model="overwriteCustomerOpen" title="确认覆盖已修改的内容" width="480px" :append-to="workspace" @keydown.esc.stop="overwriteCustomerOpen = false">
      <p>{{ customerReferenceError }}</p>
      <template #footer><LuckyButton @click="overwriteCustomerOpen = false">取消</LuckyButton><LuckyButton type="primary" @click="referenceCustomerSubmission(true); overwriteCustomerOpen = false">采用客户值</LuckyButton></template>
    </LuckyDialog>
    <PatternRecordEditor v-model="editorOpen" v-model:text="editorText" v-model:tags="editorTags" :mode="editorMode" :title="editorTitle" :reference="props.billNumber ?? 'DEMO-MBL-001'" :options="props.tagOptions" :append-to="workspace" @save="saveEditor" />
    <LuckyDialog v-model="customerPreviewOpen" title="客户填写表单预览" width="min(1000px, calc(100vw - 64px))" top="5vh" class="bill-customer-dialog" :append-to="workspace" @keydown.esc.stop.prevent="customerPreviewOpen = false">
      <BillCustomerFormPreview v-if="customerPreviewOpen" :key="customerPreviewKey" :fields="customerPreviewFields" :container-snapshot="customerContainerSnapshot" :msk-cargo="cargoOptions" />
      <template #footer><LuckyButton @click="customerPreviewOpen = false">关闭预览</LuckyButton><LuckyButton type="primary" @click="copyCustomerInvitation">复制填写邀请</LuckyButton></template>
    </LuckyDialog>

    <LuckyDialog v-model="toolOpen" :title="activeTool" width="520px" :append-to="workspace" @keydown.esc.stop.prevent="toolOpen = false">
      <template v-if="activeTool === 'AI 质检'"><p>本地表单校验（未接入 AI 服务）<template v-if="reviewIssues.length"> · [ / ] 或 【 / 】切换错误</template></p><ul><li v-for="issue in reviewIssues" :key="issue.key"><span>{{ issue.message }}</span> <LuckyButton link type="primary" :aria-label="'定位' + qualityField(issue)" @click="locateReviewIssue(issue)">定位</LuckyButton></li></ul><p v-if="!reviewIssues.length">已检查的字段未发现错误。</p></template>
      <p v-else>{{ toolMessage }}</p>
    </LuckyDialog>
  </div>
  <div v-else class="pattern-frame__content">
    <p>当前暂未配置 {{ carrierName }} 校对表单。</p>
    <LuckyButton @click="emit('return-list')">返回列表</LuckyButton>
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
.bill-detail-port-rules.el-button { position: relative; overflow: visible; color: var(--lucky-color-palette-warning-primary); }
.bill-detail-port-rules__count { position: absolute; top: calc(var(--lucky-space-4) * -1); right: calc(var(--lucky-space-4) * -1); display: inline-grid; place-items: center; min-width: var(--lucky-space-20); height: var(--lucky-space-20); padding: 0 var(--lucky-space-4); border: var(--lucky-border-width) solid var(--lucky-color-neutral-white); border-radius: var(--lucky-radius-pill); background: var(--lucky-color-palette-danger-primary); color: var(--lucky-color-neutral-white); font-size: var(--lucky-font-size-caption); line-height: var(--lucky-line-height-caption); font-weight: var(--lucky-font-weight-body-semibold); pointer-events: none; }
.bill-detail-port-rules__count--waiting { background: var(--lucky-color-palette-warning-primary); }
.bill-detail-form .bill-detail-port-rules.el-button:hover { background: var(--lucky-color-neutral-white); color: var(--lucky-color-palette-warning-primary); }
.bill-detail-back-top { width: 40px; height: 40px; padding: 0; color: var(--lucky-color-neutral-regular); }
.bill-detail-back-top :deep(svg) { transform: rotate(180deg); }
.bill-detail-workspace :deep(.bill-port-guide-popper) { max-width: calc(100vw - var(--lucky-space-32)); padding: 0; border: 0; background: transparent; box-shadow: none; }
.bill-port-rules { display: flex; flex-direction: column; max-height: min(560px, 70vh); text-align: start; }
.bill-port-rules__body { min-height: 0; overflow-y: auto; }
.bill-port-rules__group + .bill-port-rules__group { margin-top: var(--lucky-space-16); }
.bill-port-rules__group h3 { margin: 0 0 var(--lucky-space-12); padding: var(--lucky-space-2) 0 var(--lucky-space-2) var(--lucky-space-12); border-inline-start: var(--lucky-space-4) solid var(--lucky-color-brand-primary); font-size: var(--lucky-font-size-h7); line-height: var(--lucky-line-height-h7); font-weight: var(--lucky-font-weight-h7); }
.bill-port-rules__card { padding: var(--lucky-space-12); border: var(--lucky-border-width) solid var(--lucky-color-neutral-border-lighter); border-radius: var(--lucky-radius-small); background: var(--lucky-color-neutral-border-extralight); overflow-wrap: anywhere; }
.bill-port-rules__note + .bill-port-rules__note { margin-top: var(--lucky-space-8); padding-top: var(--lucky-space-8); border-top: var(--lucky-border-width) solid var(--lucky-color-neutral-border-lighter); }
.bill-port-rules__note h4 { display: flex; align-items: center; gap: var(--lucky-space-4); margin: 0 0 var(--lucky-space-4); font-size: var(--lucky-font-size-h7); line-height: var(--lucky-line-height-h7); font-weight: var(--lucky-font-weight-h7); }
.bill-port-rules__note h4 > svg { flex: none; color: var(--lucky-color-palette-warning-primary); }
.bill-port-rules__note p { margin: 0; }
.bill-port-rules__note p + p { margin-top: var(--lucky-space-4); }
.bill-detail-actions, .bill-detail-summary, .bill-detail-collaboration { display: flex; align-items: center; flex-wrap: wrap; gap: var(--lucky-space-12); padding: var(--lucky-space-8) var(--lucky-space-12); border-bottom: var(--lucky-border-width) solid var(--lucky-color-neutral-border-lighter); }
.bill-detail-actions { justify-content: space-between; }
.bill-detail-actions__context, .bill-detail-actions__buttons { display: flex; flex-wrap: wrap; align-items: center; gap: var(--lucky-space-16); }
.bill-detail-actions__context { gap: var(--lucky-space-12); }
.bill-detail-save-actions { display: inline-flex; align-items: center; }
.bill-detail-save-actions :deep(.el-dropdown) { display: inline-flex; }
.bill-detail-save-button { border-top-right-radius: 0; border-bottom-right-radius: 0; }
.bill-detail-save-more { width: var(--lucky-space-32); padding: 0; margin: 0; border-left: 0; border-top-left-radius: 0; border-bottom-left-radius: 0; }
.bill-detail-collaboration__item { display: inline-flex; align-items: center; min-width: 0; }
.bill-detail-summary { justify-content: space-between; }
.bill-detail-summary__items, .bill-detail-summary__tools { display: flex; flex-wrap: wrap; align-items: center; gap: var(--lucky-space-12); }
.bill-detail-summary__items > span { display: inline-flex; align-items: center; gap: var(--lucky-space-4); }
.bill-detail-summary__muted { color: var(--lucky-color-neutral-secondary); }
.bill-detail-summary__muted b { color: var(--lucky-color-neutral-primary); font-weight: var(--lucky-font-weight-regular); }
.bill-detail-summary__tools { margin-left: auto; flex-shrink: 0; flex-wrap: nowrap; }
.bill-detail-summary__items { flex: 1; min-width: 0; }
.bill-detail-collaboration { gap: var(--lucky-space-8); }
.bill-detail-collaboration__text.el-button { --pattern-supplement-max-width: 220px; }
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
.bill-detail-required { color: var(--lucky-color-status-danger-text); }
.bill-detail-msk-party-types.el-button { height: var(--lucky-space-24); min-width: 0; padding: 0; background: transparent; color: var(--lucky-color-neutral-primary); font: inherit; }
.bill-detail-msk-party-types :deep(> span) { min-width: 0; gap: var(--lucky-space-4); }
.bill-detail-msk-party-types__text { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.bill-detail-msk-party-types :deep(svg) { flex-shrink: 0; color: var(--lucky-color-neutral-secondary); }
.bill-detail-msk-party-types:hover :deep(svg) { color: var(--lucky-color-brand-primary); }
.bill-party-field__heading :deep(.el-dropdown) { min-width: 0; max-width: 100%; font: inherit; }
.bill-party-field__heading :deep(.el-dropdown.is-modified) { background: var(--lucky-color-status-success-bg); border-radius: var(--lucky-radius-small); }
.bill-detail-party-options { display: flex; flex-wrap: wrap; gap: 0 var(--lucky-space-24); }
.bill-detail-party-options :deep(.el-checkbox) { margin-right: 0; }
.bill-detail-msk-company__entry { position: relative; width: 100%; }
.bill-detail-msk-company__create.el-button { position: absolute; right: var(--lucky-space-8); top: 50%; transform: translateY(-50%); margin: 0; }
.bill-detail-msk-company__entry .bill-detail-msk-lookup.el-button { padding-inline: var(--lucky-space-8); }
.bill-detail-msk-lookup :deep(> span > span) { overflow: hidden; text-overflow: ellipsis; }
.bill-detail-msk-company .bill-detail-msk-lookup { justify-content: space-between; width: 100%; }
.bill-detail-msk-lookup :deep(> span) { display: flex; justify-content: flex-start; gap: var(--lucky-space-8); width: 100%; padding-right: var(--lucky-space-56); }
.bill-detail-msk-lookup :deep(svg) { flex-shrink: 0; color: var(--lucky-color-neutral-regular); }
.bill-detail-msk-lookup.is-empty { color: var(--lucky-color-neutral-placeholder); }
.bill-detail-msk-company.is-error .bill-detail-msk-lookup { border-color: var(--lucky-color-palette-danger-primary); }
.bill-detail-msk-issue-mode { --el-select-disabled-color: var(--lucky-color-neutral-regular); }
.bill-detail-msk-readonly :deep(.el-input__inner:disabled) { color: var(--lucky-color-neutral-regular); -webkit-text-fill-color: var(--lucky-color-neutral-regular); }
.bill-detail-msk-code { margin: 0 0 var(--lucky-space-8); color: var(--lucky-color-brand-primary); font-size: var(--lucky-font-size-t5); }
.bill-detail-party-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--lucky-space-8) var(--lucky-space-24); }
.bill-detail-long-link-field { align-self: start; }
.bill-detail-long-link__hint { padding-top: var(--lucky-space-4); color: var(--lucky-color-neutral-secondary); font-size: var(--lucky-font-size-t5); }
.bill-detail-long-link { position: relative; width: 100%; min-width: 0; }
.bill-detail-long-link label { display: grid; }
.bill-detail-long-link label > span { display: flex; align-items: center; gap: var(--lucky-space-8); min-height: var(--lucky-space-28); color: var(--lucky-color-neutral-regular); }
.bill-detail-long-link small { position: absolute; right: var(--lucky-space-8); bottom: var(--lucky-space-4); color: var(--lucky-color-neutral-secondary); font-size: var(--lucky-font-size-t5); }
.bill-detail-add-party { display: grid; align-content: center; justify-items: center; min-height: calc(var(--lucky-space-64) * 3); gap: var(--lucky-space-16); padding: var(--lucky-space-24) 0; color: var(--lucky-color-neutral-secondary); }
.bill-detail-add-party__buttons { display: flex; flex-wrap: wrap; justify-content: center; gap: var(--lucky-space-16); }
.bill-detail-add-party__buttons :deep(svg) { color: var(--lucky-color-neutral-secondary); }
.bill-detail-add-party__buttons :deep(.el-button:is(:hover, :focus-visible) svg) { color: var(--el-color-primary); }
.bill-detail-handler { border-radius: var(--lucky-radius-pill); }
.bill-detail-collaboration .bill-detail-error-count { --lucky-tag-text: var(--lucky-color-palette-danger-primary); border-radius: var(--lucky-radius-pill); }
.bill-detail-error-count__content { display: inline-flex; align-items: center; gap: var(--lucky-space-4); }
.bill-detail-party-delete { margin-left: auto; }
.bill-detail-file-layout, .bill-detail-payment-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--lucky-space-16) var(--lucky-space-24); }
.bill-pre-review-port { width: 100%; color: var(--lucky-color-neutral-regular); font-size: var(--lucky-font-size-t5); }
.bill-merged-split-shortcuts { display: flex; flex-wrap: wrap; align-items: center; gap: var(--lucky-space-16); margin-bottom: var(--lucky-space-16); }
.bill-merged-split-shortcuts > span { color: var(--lucky-color-neutral-regular); font-size: var(--lucky-font-size-body); }
.bill-merged-split-shortcut-buttons { display: flex; flex-wrap: wrap; gap: var(--lucky-space-8); }
.bill-merged-split-shortcut-buttons :deep(.el-button + .el-button) { margin-inline-start: 0; }
.bill-merged-split-table { border: var(--lucky-border-width) solid var(--lucky-border-color-weak); border-radius: var(--lucky-radius-small); }
.bill-merged-split-table :deep(small) { color: var(--lucky-color-neutral-primary); font-size: var(--lucky-font-size-caption); line-height: var(--lucky-line-height-caption); }
.bill-merged-split-table :deep(.pattern-cell-stack small) { color: var(--lucky-color-neutral-regular); }
.bill-merged-split-meta { display: flex; flex-wrap: wrap; align-items: center; gap: var(--lucky-space-4) var(--lucky-space-8); margin-top: var(--lucky-space-4); }
.bill-merged-split-table :deep(.bill-merged-split-meta > small) { color: var(--lucky-color-neutral-regular); }
.bill-merged-split-number { display: flex; align-items: center; gap: var(--lucky-space-8); min-width: 0; }
.bill-merged-split-no { min-width: 0; overflow-wrap: anywhere; border: var(--lucky-border-width) solid var(--lucky-color-neutral-border-base); border-radius: var(--lucky-radius-small); padding: var(--lucky-space-4); }
.bill-merged-split-current { flex: none; color: var(--lucky-color-brand-primary); font-size: var(--lucky-font-size-caption); }
:global(.el-overlay.bill-merged-split-overlay) { z-index: calc(var(--lucky-z-review) + 2) !important; }
:global(.bill-merged-split-popper) { z-index: calc(var(--lucky-z-review) + 3) !important; }
.bill-merged-split-content { display: -webkit-box; overflow: hidden; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
.bill-merged-split-confirm { display: grid; gap: var(--lucky-space-8); text-align: left; color: var(--lucky-color-neutral-primary); }
.bill-merged-split-confirm strong { display: flex; align-items: center; gap: var(--lucky-space-8); }
.bill-merged-split-confirm strong svg { color: var(--lucky-color-palette-danger-primary); }
.bill-merged-split-confirm-actions { display: flex; justify-content: flex-end; gap: var(--lucky-space-16); }
.bill-merged-split-confirm-actions :deep(.el-button + .el-button) { margin-left: 0; }
.bill-merged-split-error { margin: var(--lucky-space-4) 0 0; }
.bill-detail-fieldset { display: contents; }
.bill-pre-review-ready { margin: 0 0 var(--lucky-space-16); padding: var(--lucky-space-8) var(--lucky-space-12); background: var(--lucky-color-palette-success-extralight); color: var(--lucky-color-palette-success-deep); border-radius: var(--lucky-radius-small); }
.bill-detail-file-column { display: grid; align-content: start; gap: var(--lucky-space-8); min-width: 0; }
.bill-detail-display-options { display: flex; flex-wrap: wrap; gap: var(--lucky-space-16) var(--lucky-space-24); }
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

<style scoped>
.bill-template-issues > summary { cursor: pointer; color: var(--lucky-color-palette-danger-primary); font-size: var(--lucky-font-size-t5); font-weight: 600; }
.bill-template-issues > summary > svg { vertical-align: text-bottom; margin-inline: var(--lucky-space-4); }
.bill-template-issues > summary > .el-tag { margin-inline-start: var(--lucky-space-8); }
.bill-template-issues[open] > summary { margin-bottom: var(--lucky-space-8); }
.bill-msk-cargo__column { display: grid; align-content: start; gap: var(--lucky-space-8); min-width: 0; }
.bill-msk-cargo + .bill-msk-cargo { margin-top: var(--lucky-space-12); }
.bill-msk-cargo__actions { display: flex; gap: var(--lucky-space-4); }
</style>
