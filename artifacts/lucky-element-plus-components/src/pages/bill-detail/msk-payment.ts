export type MskFee = { name: string; payment: string; payer: string }
export type MskFeeGroup = { name: string; items: MskFee[] }

export function createMskFees(payers: { code: string }[]): MskFeeGroup[] {
  const group = (name: string, names: string[], payer: string) => ({
    name, items: names.map(name => ({ name, payment: '预付', payer })),
  })
  const destination = group('目的港费用', [
    'Documentation Fee - Destination', 'Equipment Positioning Service - Import (CY)',
    'Terminal Handling Service - Destination', 'Import Service',
  ], payers[0]!.code)
  destination.items.forEach((fee, index) => {
    if (index !== 1) Object.assign(fee, { payment: '到付', payer: '' })
  })
  return [
    group('起运港费用', ['Export Service', 'Documentation Fee - Origin', 'Terminal Handling Service - Origin'], payers[0]!.code),
    group('运费', ['Basic Ocean Freight', 'Freetime Extension Contracts', 'Peak Season Surcharge'], payers[1]!.code),
    destination,
  ]
}

export function restoreMskFees(defaults: MskFeeGroup[], saved: (Partial<MskFeeGroup> & Partial<MskFee>)[] = []) {
  return defaults.map(group => {
    const previous = saved.find(entry => entry.name === group.name)
    return {
      ...group,
      items: group.items.map(item => {
        const fee = previous?.items?.find(entry => entry.name === item.name) ?? previous
        return { ...item, payment: fee?.payment ?? item.payment, payer: fee?.payer ?? item.payer }
      }),
    }
  })
}
