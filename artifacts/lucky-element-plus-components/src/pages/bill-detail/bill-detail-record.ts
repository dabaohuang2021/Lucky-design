import type { LuckyStatus } from '../../components/types'
import type { PreReviewMock } from '../bill-receipt/pre-review-demo'

export type BillSupplementPatch = { tag: string[] } | { note: string } | { feedback: string }
export type BillFormValues = Pick<BillDetailRecord, 'origin' | 'destination' | 'placeOfReceipt' | 'placeOfDelivery' | 'mergeType' | 'mergeNo'> & { detailDraft: string; savedFieldIssues: string[]; portConflictResolved?: boolean; preReviewSubmitted?: boolean }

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
