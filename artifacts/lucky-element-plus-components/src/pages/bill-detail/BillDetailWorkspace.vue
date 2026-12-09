<script setup lang="ts">
import { computed, defineAsyncComponent, reactive, ref, watch, onMounted, onBeforeUnmount, onActivated } from 'vue'
import { ChevronDown, Copy, Download, FileOutput, Link, Mail, Plus, PencilLine, MessageSquareText, Sparkles, RotateCcw, Trash2 } from '@lucide/vue'
import { ElOption, ElTabPane } from 'element-plus'
import { LuckyBadge, LuckyButton, LuckyCapsule, LuckyCheckbox, LuckyDialog, LuckyForm, LuckyFormItem, LuckyInput, LuckyRadio, LuckyRadioGroup, LuckySelect, LuckyTabs, LuckyTag, LuckyTooltip } from '../../components'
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
  try { await navigator.clipboard.writeText(props.billNumber ?? 'DEMO-MBL-001') }
  catch { /* Clipboard can be unavailable outside a secure context. */ }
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
  notifySynced: notifySynced.value, notifyValue: notifyValue.value, collaboration,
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
const customerPreviewFields = ref<CustomerPreviewField[]>([])
const customerContainerSnapshot = ref<string>()
const customerPreviewKey = ref(0)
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
  savedDraft.value = snapshot()
  summaryObserver = new ResizeObserver(updateSummaryTools)
  if (summary.value) summaryObserver.observe(summary.value)
  document.fonts.ready.then(updateSummaryTools)
})
onActivated(updateSummaryTools)
onBeforeUnmount(() => summaryObserver?.disconnect())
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
            <ElTabPane name="materials"><template #label>提单补料<LuckyBadge :value="1" /></template></ElTabPane>
            <ElTabPane name="mail"><template #label>往来邮件<span class="bill-mail-total">{{ mailHistory.length + 1 }}</span></template></ElTabPane>
            <ElTabPane name="preview"><template #label>预览件记录<span class="bill-mail-total">{{ previewRecordCount }}</span></template></ElTabPane>
            <ElTabPane label="VC件" name="vc" disabled />
            <ElTabPane label="客户规则" name="rules" disabled />
          </LuckyTabs>
        </div>
        <div v-show="evidenceTab === 'materials'" class="bill-detail-evidence__body">
        <div class="bill-detail-evidence__file"><span title="脱敏样例_提单补料.pdf">脱敏样例_提单补料.pdf</span></div>
        <PatternPdfPreview src="/demo-mail/shipping-instruction.pdf" class="bill-detail-document">
          <template #toolbar-actions="{ resetZoom }"><LuckyButton text aria-label="还原比例" @click="resetZoom"><RotateCcw :size="16" /></LuckyButton><a class="bill-detail-document__download" href="/demo-mail/shipping-instruction.pdf" download="提单补料.pdf" aria-label="下载提单补料"><Download :size="16" /></a></template>
        </PatternPdfPreview>
        </div>
        <div v-show="evidenceTab === 'preview'" class="bill-detail-evidence__body">
          <BillPreviewRecords ref="previewRecordsRef" :append-to="workspace" :issues="mailIssues" :bill="billNumber || 'DEMO-MBL-001'" @count="previewRecordCount = $event" />
        </div>
        <div v-show="evidenceTab === 'mail'" class="bill-detail-mail">
          <LuckyButton class="bill-detail-mail__history" text @click="showMailHistory = !showMailHistory">{{ showMailHistory ? '收起系统邮件' : '显示系统邮件' }}<ChevronDown :size="16" :class="{ 'is-open': showMailHistory }" /></LuckyButton>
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
            <div class="bill-detail-actions__context"><LuckyButton @click="emit('return-list')">返回列表</LuckyButton><LuckyTag status="info" variant="outline">MBL</LuckyTag><LuckyTag>待生成预览件</LuckyTag></div>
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
        <div class="bill-detail-form__body">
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
              <BillPartyPreview v-model:value="fields.发货人.value" label="发货人" :sources="fields.发货人.sources" />
              <BillPartyPreview v-model:value="fields.收货人.value" label="收货人" :sources="fields.收货人.sources" />
              <BillPartyPreview v-model:value="notify" label="通知方" :sources="fields.收货人.sources" :synced="notifySynced"><template #sync><LuckyCheckbox v-model="notifySynced">同收货人</LuckyCheckbox></template></BillPartyPreview>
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
      </div>
    </div>
    <PatternRecordEditor v-model="editorOpen" v-model:text="editorText" v-model:tags="editorTags" :mode="editorMode" :title="editorTitle" :reference="props.billNumber ?? 'DEMO-MBL-001'" :options="props.tagOptions" :append-to="workspace" @save="saveEditor" />
    <LuckyDialog v-model="customerPreviewOpen" title="客户填写表单预览" width="min(1000px, calc(100vw - 64px))" top="5vh" class="bill-customer-dialog" :append-to="workspace" @keydown.esc.stop.prevent="customerPreviewOpen = false">
      <BillCustomerFormPreview v-if="customerPreviewOpen" :key="customerPreviewKey" :fields="customerPreviewFields" :container-snapshot="customerContainerSnapshot" />
      <template #footer><LuckyButton @click="customerPreviewOpen = false">关闭预览</LuckyButton></template>
    </LuckyDialog>
    <LuckyDialog v-model="toolOpen" :title="activeTool" width="520px" :append-to="workspace" @keydown.esc.stop.prevent="toolOpen = false">
      <template v-if="activeTool === 'AI 质检'"><p>本地必填检查（未接入 AI 服务）</p><ul><li v-for="issue in qualityIssues" :key="issue">{{ issue }}</li></ul><p v-if="!qualityIssues.length">已检查的必填字段均已填写。</p></template>
      <p v-else>{{ toolMessage }}</p>
    </LuckyDialog>
  </div>
</template>

<style scoped>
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
.bill-detail-form { display: flex; flex-direction: column; min-width: 0; min-height: 0; container-type: inline-size; }
.bill-detail-form__header { flex: none; }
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
.bill-detail-form__body { flex: 1; min-height: 0; overflow-y: auto; container-type: inline-size; }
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
