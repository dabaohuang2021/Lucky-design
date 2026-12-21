import { billPartyTextRules } from './bill-text-edit'

type TextLimit = { maxLength: number; maxLines?: number }
type CarrierForm = {
  template?: string
  party: TextLimit & { companyLookup: boolean; lockSyncedDetails: boolean; syncByDefault: boolean }
  mergedBill: { maxLength?: number; maxEntries?: number }
  file: { issueModeReadonly: boolean; displayOptions: boolean; remarks: readonly ('提单备注-BL显示' | '提单备注-BL不显示')[] }
  receiver: boolean
  payment: 'terms' | 'fee-groups'
  customs: { title: string; taxType: boolean; europeanDeclaration: boolean }
  receiptEmail: { maxLength: number; maxEntries?: number }
  cargo: { classification: boolean; description: TextLimit; marks: TextLimit }
}

const carrierForms: ReadonlyMap<string, CarrierForm> = new Map<string, CarrierForm>([
  ['COSCO', {
    party: { ...billPartyTextRules, companyLookup: false, lockSyncedDetails: false, syncByDefault: true },
    mergedBill: { maxLength: 2000 },
    file: { issueModeReadonly: false, displayOptions: false, remarks: ['提单备注-BL显示', '提单备注-BL不显示'] },
    receiver: false,
    payment: 'terms',
    customs: { title: '土耳其报关信息', taxType: true, europeanDeclaration: false },
    receiptEmail: { maxLength: 500 },
    cargo: { classification: false, description: { maxLength: 4000 }, marks: { maxLength: 4000 } },
  }],
  ['MSK', {
    template: 'MSK_标准模板_脱敏样例.xlsx',
    party: { maxLength: billPartyTextRules.maxLength, companyLookup: true, lockSyncedDetails: true, syncByDefault: false },
    mergedBill: { maxEntries: 20 },
    file: { issueModeReadonly: true, displayOptions: true, remarks: [] },
    receiver: true,
    payment: 'fee-groups',
    customs: { title: '欧线信息', taxType: false, europeanDeclaration: true },
    receiptEmail: { maxLength: 500, maxEntries: 5 },
    cargo: { classification: true, description: { maxLength: 10000, maxLines: 6 }, marks: { maxLength: 300, maxLines: 6 } },
  }],
])

export function billCarrierForm(carrier: string) {
  return carrierForms.get(carrier.trim().toUpperCase())
}
