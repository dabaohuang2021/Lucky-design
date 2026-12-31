import type { DetailTarget } from '../../pattern-review/requirements'
import type { BillTemplateIssue } from '../bill-detail/bill-detail-record'
import { extractBillMailFields } from '../bill-detail/bill-mail-fields'
import { billLongTextError } from '../bill-detail/bill-text-edit'

export const preReviewCommands = [
  { key: 'cutoff', label: '即将截单', hint: '未来 5 小时内截单、未收到船公司确认件且仍可处理' },
  { key: 'ready', label: '最新通过预审', hint: '资料齐全、无字段错误或冲突，浏览确认后可提交' },
  { key: 'judgment', label: '需要我判断', hint: '有字段错误、来源冲突或待确认的缺失资料' },
  { key: 'waiting', label: '等待客户反馈', hint: '已发送补料邮件，尚未收到对应资料' },
] as const
export type PreReviewCommand = typeof preReviewCommands[number]['key']

export type PreReviewMock = {
  materialsComplete?: boolean
  checkedAt?: string
  portConflict?: boolean
  request?: {
    sentAt: string
    material: string
    response?: { channel: '附件' | '补充链接' | '补充邮件'; receivedAt: string; text: string }
  }
}

export const portReviewSample = {
  original: 'COCHIN, INDIA',
  proposed: 'CHENNAI, INDIA',
  conflict: '卸货港：原始附件与客户补充邮件的取值不一致',
  conflictPrompt: '多个来源取值不一致，请点击字段名选择引用',
  deliveryIssue: '目的地：仍沿用原附件的 COCHIN, INDIA，请核对是否适用新的卸货港',
  remarkIssue: '提单备注-BL显示：仍含旧目的地 COCHIN, INDIA，请核对备注',
} as const

export function portReviewAction(target?: DetailTarget) {
  if (target === 'pre-review-port') return '去核对卸货港'
}

export function supplementedCargoDescription(request: PreReviewMock['request']) {
  if (request?.material !== '货描确认' || !request.response) return
  const values = new Set(extractBillMailFields(request.response.text).filter(field => field.label === '货描').map(field => field.value))
  return values.size === 1 ? [...values][0] : undefined
}

type Row = {
  key: string; bill: string; customer: string; carrier: string; cutoff: string; cutoffSecondary: string
  cutoffWithin5h: boolean; statusKey: string; statusChildKey: string; statusLabel: string; exceptionDetail: string
  carrierConfirmed?: boolean; templateIssues?: readonly BillTemplateIssue[]; preReview?: PreReviewMock; savedFieldIssues?: readonly string[]; portConflictResolved?: boolean
  preReviewSubmitted?: boolean
}
type Sample = { state: 'ready' | 'judgment' | 'waiting'; evidence?: { source: string; text: string }; checkedAt?: string; target?: DetailTarget; awaitingConfirmation?: boolean }
export type PreReviewResult = Pick<Row, 'key' | 'bill' | 'customer' | 'carrier' | 'cutoff' | 'cutoffSecondary' | 'cutoffWithin5h' | 'statusLabel'> & { sample?: Sample; priorityReason: string }

function canProcess(row: Row) {
  return !row.preReviewSubmitted && !row.carrierConfirmed && (row.statusKey === 'pending' || row.statusKey === 'exception')
}

export function awaitsPreReviewConfirmation(row?: Pick<Row, 'preReview' | 'savedFieldIssues' | 'portConflictResolved' | 'preReviewSubmitted'>) {
  return !!(row?.preReview?.portConflict && row.portConflictResolved && row.savedFieldIssues?.length === 0 && !row.preReviewSubmitted)
}

function getSample(row: Row): Sample | undefined {
  if (!canProcess(row)) return
  const evidence = row.preReview
  const importIssues = row.templateIssues ?? []
  if (importIssues.length) return {
    state: 'judgment', target: 'msk-template-issues',
    evidence: { source: '模板导入异常表', text: importIssues.length + ' 条导入异常：' + [...new Set(importIssues.map(issue => issue.field))].join('、') },
  }
  const issues = row.savedFieldIssues ?? []
  if (evidence?.portConflict) {
    if (!row.portConflictResolved) return {
      state: 'judgment', target: 'pre-review-port',
      evidence: { source: '原始附件 · 客户补充邮件', text: portReviewSample.conflict },
    }
  }
  if (issues.length) return {
    state: 'judgment', target: 'pre-review-quality',
    evidence: { source: '已保存的表单校验', text: issues.length === 1 ? issues[0]! : issues[0] + '等 ' + issues.length + ' 项' },
  }
  if (awaitsPreReviewConfirmation(row)) return {
    state: 'ready', target: 'pre-review-form', awaitingConfirmation: true,
    evidence: { source: '已保存的表单校验', text: '资料齐全，校验通过，请人工确认后模拟提交。' },
  }
  const request = evidence?.request
  const description = supplementedCargoDescription(request)
  const requestSource = request ? '补料请求 · ' + request.sentAt : ''
  if (request && !request.response) return {
    state: 'waiting', evidence: { source: requestSource, text: '尚未收到' + request.material }, target: 'pre-review-mail',
  }
  if (request?.response && !description) {
    const conflictingDescriptions = request.material === '货描确认' && extractBillMailFields(request.response.text).some(field => field.label === '货描')
    return conflictingDescriptions ? { state: 'judgment', evidence: { source: request.response.channel + ' · ' + request.response.receivedAt, text: '同一份补充资料包含多个不同的货描值' }, target: 'pre-review-mail' }
      : { state: 'waiting', evidence: { source: requestSource, text: '客户 ' + request.response.receivedAt + ' 已回复，未提供' + request.material }, target: 'pre-review-mail' }
  }
  if (description) {
    const error = billLongTextError(description, { label: '货描', maxLength: 4000 })
    if (error && request?.response) return { state: 'judgment', evidence: { source: request.response.channel + ' · ' + request.response.receivedAt, text: '货描：' + error }, target: 'pre-review-mail' }
  }
  if (row.statusChildKey === 'preview-pending' && evidence?.materialsComplete && evidence.checkedAt && !row.exceptionDetail) return {
    state: 'ready', checkedAt: evidence.checkedAt,
    evidence: request?.response && description ? { source: request.response.channel + ' · ' + request.response.receivedAt, text: '已回填货描：' + description } : undefined,
    target: request?.response ? 'pre-review-mail' : 'pre-review-form',
  }
}

export function selectPreReviewResults(rows: readonly Row[], command: PreReviewCommand): PreReviewResult[] {
  const matched = rows.map(row => ({ row, sample: getSample(row) })).filter(({ row, sample }) => command === 'cutoff'
    ? row.cutoffWithin5h && canProcess(row) && sample?.state !== 'waiting'
    : sample?.state === command)
  return matched.sort((a, b) => command === 'ready'
    ? Number(!!b.sample?.awaitingConfirmation) - Number(!!a.sample?.awaitingConfirmation) || (b.sample?.checkedAt ?? '').localeCompare(a.sample?.checkedAt ?? '')
    : a.row.cutoff.localeCompare(b.row.cutoff)).map(({ row, sample }) => ({
    key: row.key, bill: row.bill, customer: row.customer, carrier: row.carrier, cutoff: row.cutoff, cutoffSecondary: row.cutoffSecondary, cutoffWithin5h: row.cutoffWithin5h, statusLabel: row.statusLabel, sample,
    priorityReason: command === 'cutoff'
      ? sample?.target === 'pre-review-port'
        ? '先核对卸货港冲突，再检查关联字段'
        : sample?.target === 'msk-template-issues'
          ? '先处理模板导入异常，再继续校对表单'
          : sample?.evidence
            ? '先处理已指出的问题，再继续核对委托'
            : '截单时间最近，先确认委托并进入校对'
      : command === 'ready'
        ? sample?.awaitingConfirmation ? '资料齐全，确认采用值后即可提交' : '资料齐全，浏览整单后即可提交'
        : command === 'judgment'
          ? '先处理预审指出的问题，Agent 会重新判断'
          : '先查看补料请求，确认客户还需补充什么',
  }))
}
