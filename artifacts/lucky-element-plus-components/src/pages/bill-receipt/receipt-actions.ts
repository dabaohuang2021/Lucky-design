export type ReceiptAction = '处理' | '标记已提交' | '指定提单号' | '提交 VGM' | '提交舱单' | '转为拆单' | '关闭' | '处理异常'

export const receiptActionMatrix: Record<string, ReceiptAction[]> = {
  'pending-review': ['处理', '标记已提交', '指定提单号', '转为拆单', '关闭'],
  'preview-pending': ['标记已提交', '指定提单号', '提交 VGM', '提交舱单', '转为拆单', '关闭'],
  'carrier-pending': ['标记已提交', '提交 VGM', '提交舱单', '转为拆单', '关闭'],
  'preview-submit-exception': ['标记已提交', '提交舱单', '关闭'],
  'preview-compare-exception': ['标记已提交', '转为拆单', '关闭'],
  'carrier-submit-exception': ['标记已提交', '提交 VGM', '提交舱单', '关闭'],
  'draft-exception': ['提交 VGM', '提交舱单', '处理异常'],
  'copy-exception': ['提交 VGM'],
  'preview-processing': ['转为拆单', '关闭'],
  'carrier-processing': ['转为拆单', '关闭'],
  carrier: ['提交 VGM', '提交舱单'],
  draft: ['提交 VGM', '提交舱单'],
  vc: ['提交 VGM', '提交舱单'],
  closed: [],
}

export function receiptActions(row: { statusKey: string; statusChildKey: string }) {
  return receiptActionMatrix[row.statusChildKey] ?? receiptActionMatrix[row.statusKey] ?? []
}

type ReceiptDetailButton = '处理' | '强制提交船司' | '提交船公司' | '提交预览件' | '保存草稿'
export const receiptDetailButtonMatrix: Record<string, ReceiptDetailButton[]> = {
  待处理: ['处理'],
  待生成预览件: ['提交船公司', '提交预览件', '保存草稿'],
  待提交船公司: ['提交预览件', '保存草稿'],
  预览件提交异常: ['提交预览件', '保存草稿'],
  预览件对比异常: ['强制提交船司', '提交船公司', '提交预览件', '保存草稿'],
  提交船公司异常: ['提交船公司', '提交预览件', '保存草稿'],
  草稿异常: [],
  COPY件异常: ['提交船公司', '提交预览件', '保存草稿'],
  提交预览件中: [],
  提交船公司中: ['保存草稿'],
  已提交船公司: [],
  草稿已出: [],
  VC已出: [],
  已关闭: [],
}

export function receiptVgmStatus(row: { statusKey: string; statusChildKey: string }) {
  if (row.statusKey === 'exception') return '提交失败'
  if (row.statusKey === 'carrier' || row.statusKey === 'vc') return '已提交'
  if (row.statusChildKey === 'pending-review') return '待提交'
  return '提交中'
}

export type ReceiptActionValues = {
  scope: 'container' | 'container-vgm'
  bill: string
  relatedKey: string
  role: '主单' | '子单'
}

export type ReceiptSplitGroup = { mainKey: string; childKeys: string[] }
