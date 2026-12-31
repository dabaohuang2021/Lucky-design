import type { ReceiptSplitGroup } from '../bill-receipt/receipt-actions'
import type { BillDetailRecord, MergedBillToSplitRequest } from './bill-detail-record'

type Input<RecordType extends BillDetailRecord> = {
  current?: RecordType
  records: RecordType[]
  groups: ReceiptSplitGroup[]
  request: MergedBillToSplitRequest
  isLocked: (record: RecordType) => boolean
  groupFor: (key: string) => ReceiptSplitGroup | undefined
  onSuccess: () => void
}

export function applyMergedBillToSplit<RecordType extends BillDetailRecord>({ current, records, groups, request, isLocked, groupFor, onSuccess }: Input<RecordType>) {
  const { mainBill, bills, apply, reject } = request
  if (!current || current.mergeType !== '合单') return reject('当前委托不是合单，无法转换为拆单。')
  const normalizedBills = [...new Set(bills.map(value => value.trim()).filter(Boolean))]
  const entries = normalizedBills.map(bill => {
    const record = records.find(item => item.bill === bill)
    return record ? { bill, key: record.key } : { bill, key: '' }
  })
  if (entries.length < 2) return reject('合单至少需要两个合单单号，才能转换为拆单。')
  if (!entries.some(item => item.bill === current.bill)) return reject('合单单号中必须包含当前单据，请补充后再转换。')
  if (entries.some(item => !item.key)) return reject('存在暂无独立内容的合单单号，请先补齐对应委托后再转换为拆单。')
  const main = entries.find(item => item.bill === mainBill)
  const children = entries.filter(item => item.bill !== mainBill)
  if (!main?.key || !children.length) return reject('请指定一个合单单号作为主单，并保留至少一个子单。')
  const members = entries.map(item => records.find(record => record.key === item.key)!)
  if (members.some(isLocked)) return reject('存在已提交船公司的委托，当前合单不可转换为拆单。')
  const existingGroup = groupFor(current.key)
  const unrelatedMember = members.find(record => {
    const group = groupFor(record.key)
    return group && group !== existingGroup && [group.mainKey, ...group.childKeys].some(key => !entries.some(item => item.key === key))
  })
  if (unrelatedMember) return reject(`${unrelatedMember.bill} 已属于其他拆单组，请先调整该委托关系。`)

  for (const group of groups.filter(group => members.some(record => record.key === group.mainKey || group.childKeys.includes(record.key)))) {
    groups.splice(groups.indexOf(group), 1)
  }
  groups.push({ mainKey: main.key, childKeys: children.map(item => item.key) })
  for (const record of members) {
    const isMain = record.key === main.key
    record.billKind = isMain ? '主单' : '子单'
    record.mergeType = '拆单'
    record.mergeNo = isMain ? children.map(item => item.bill).join('\n') : main.bill
  }
  apply(current)
  onSuccess()
}
