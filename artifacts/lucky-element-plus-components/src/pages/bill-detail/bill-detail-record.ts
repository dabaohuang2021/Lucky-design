import type { LuckyStatus } from '../../components/types'
import type { PreReviewMock } from '../bill-receipt/pre-review-demo'

export type BillSupplementPatch = { tag: string[] } | { note: string } | { feedback: string }
export type BillFormValues = Pick<BillDetailRecord, 'origin' | 'destination' | 'placeOfReceipt' | 'placeOfDelivery' | 'mergeType' | 'mergeNo'> & { detailDraft: string; savedFieldIssues: string[]; portConflictResolved?: boolean; preReviewSubmitted?: boolean }

export type SplitBillEntry = Pick<BillDetailRecord, 'key' | 'bill' | 'statusLabel' | 'status' | 'content' | 'handler' | 'customer' | 'customerEmail' | 'carrier' | 'billKind' | 'bookingNo' | 'createdAt'> & { relation: '主单' | '子单'; isCurrent: boolean; locked: boolean }
export type SplitBillRole = '主单' | '子单' | '单票'
export type SplitBillRequest = {
  assignments: { key: string; role: SplitBillRole }[]
  apply: (record: BillDetailRecord) => void
  reject: (message: string) => void
}

export type MergedBillEntry = {
  bill: string
  matched: boolean
  isCurrent: boolean
  key?: string
  billKind?: BillDetailRecord['billKind']
  statusLabel?: string
  status?: LuckyStatus
  locked?: boolean
  content?: string
  handler?: string
  customer?: string
  customerEmail?: string
  carrier?: string
  bookingNo?: string
  createdAt?: string
}

export type MergedBillToSplitRequest = {
  mainBill: string
  bills: string[]
  apply: (record: BillDetailRecord) => void
  reject: (message: string) => void
}

export function validateSplitPlan(
  members: Pick<SplitBillEntry, 'key' | 'relation' | 'locked'>[],
  assignments: SplitBillRequest['assignments'],
): string {
  const originalMain = members.find(item => item.relation === '主单')?.key
  const originalChildren = members.filter(item => item.relation === '子单')
  const mains = assignments.filter(item => item.role === '主单')
  const children = assignments.filter(item => item.role === '子单')
  if (mains.length > 1) return '一个拆单组只能有一个主单。'
  if (members.some(item => item.locked && (item.relation === '主单'
    ? mains[0]?.key !== item.key || children.length !== originalChildren.length || originalChildren.some(child => !children.some(next => next.key === child.key))
    : mains[0]?.key !== originalMain || !children.some(child => child.key === item.key)))) {
    return '方案会改变已提交船公司的委托关系，请调整后重试。'
  }
  if (children.length && !mains.length) return '保留拆单时，请指定一个主单。'
  if (mains.length && !children.length) return '保留拆单时，请指定至少一个子单。'
  return members.some(item => assignments.find(next => next.key === item.key)?.role !== item.relation)
    ? '' : '处理结果没有变化，请先调整处理方式。'
}

export type BillTemplateIssue = { type: string; field: string; description: string }

export type BillDetailRecord = {
  key: string
  bill: string
  billKind: '主单' | '子单' | '单票' | '合票'
  status: LuckyStatus
  statusLabel: string
  customer: string
  customerEmail: string
  carrier: string
  handler: string
  content: string
  bookingNo: string
  createdAt: string
  cutoffSecondary: string
  cutoffWithin5h: boolean
  origin: string
  destination: string
  placeOfReceipt?: string
  placeOfDelivery?: string
  mergeType: string
  mergeNo: string
  tag: string[]
  note: string
  feedback: string
  templateIssues?: BillTemplateIssue[]
  preReview?: PreReviewMock
  detailDraft?: string
  savedFieldIssues?: readonly string[]
  portConflictResolved?: boolean
  preReviewSubmitted?: boolean
}
