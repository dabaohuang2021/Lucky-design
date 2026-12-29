export type BillSourceKind = 'file' | 'template' | 'history' | 'system' | 'customer' | 'carrier' | 'mail' | 'manual'

export type BillFieldSource = {
  id: string
  kind: BillSourceKind
  label?: string
  cleaned: string
  original: string
  processedAt: string
  lowConfidence?: boolean
  lowConfidenceReason?: string
}

export type BillSourceField = { value: string; sources: BillFieldSource[] }

// Local, anonymized source records. No cleaning service or production data is called.
function field(value: string, cleaned: string, alternative = cleaned): BillSourceField {
  return {
    value,
    sources: [
      { id: 'file', kind: 'file', cleaned, original: `  ${cleaned.replaceAll('\n', '\r\n')}  `, processedAt: '2026-12-03 09:30:00' },
      { id: 'mail', kind: 'mail', cleaned: alternative, original: ` ${alternative} `, processedAt: '2026-12-03 09:35:00' },
    ],
  }
}

export function createBillSourceFields(includeTextEditingSample = false) {
  const shipper = 'LUCKY LOGISTICS CO., LTD.\nEXPORT OPERATIONS DIVISION\nBUILDING 4, NO. 18 DEMO ROAD\nINDUSTRIAL PARK\nSHENZHEN CITY\nGUANGDONG PROVINCE\nCHINA'
  const consignee = 'SAMPLE TRADING COMPANY\nINTERNATIONAL TRADE DIVISION\n88 EXAMPLE STREET\nTOWER A, SOUTH DISTRICT\nSINGAPORE\nPOSTAL CODE 000000\nPHONE: +00 0000 0000'
  const shipperEditingSample = [
    '发货人：Lucky Logistics Co.，Ltd. 深圳',
    'Export   Operations　　Division',
    'Building 4，No. 18 Demo Road near the main gate of the industrial park',
    'Shenzhen，China',
  ].join('\n')
  const consigneeEditingSample = [
    'Sample Trading Company',
    'International Trade Division',
    '88 Example Street， Tower A',
    'Singapore 000000',
    'PHONE： +00  0000　　0000',
    '不显示内部联络信息',
  ].join('\n')
  const fields = {
    单据类型: field('单票', '单票'),
    发货人: field(
      includeTextEditingSample ? shipperEditingSample : shipper,
      shipper,
      'LUCKY LOGISTICS CO., LTD.\nEXPORT OPERATIONS DIVISION\n18 DEMO ROAD\nSHENZHEN, CHINA',
    ),
    收货人: field(includeTextEditingSample ? consigneeEditingSample : consignee, consignee, 'SAMPLE TRADING COMPANY\n88 EXAMPLE STREET\nSINGAPORE'),
    超长链接: field('', 'https://example.com/shipping-instruction'),
    起运地: field('', 'NINGBO, CHINA', 'SHANGHAI, CHINA'),
    装货港: field('', 'NINGBO, CHINA', 'SHANGHAI, CHINA'),
    卸货港: field('', 'COCHIN, INDIA'),
    目的地: field('', 'COCHIN, INDIA'),
    出单方式: field('Sea Waybill', 'Sea Waybill', 'Original B/L'),
    提单展示信息: field('', '单箱重量', '单箱重量、目的港代理'),
    '提单备注-BL显示': field('', 'PLEASE CONTACT CONSIGNEE BEFORE DELIVERY.'),
    '提单备注-BL不显示': field('', 'DEMO INTERNAL REFERENCE'),
    付款方式: field('预付', '预付', '到付'),
    显示费用: field('', '是', '否'),
    货物申报类型: field('', '直单', '货代单'),
    税号类型: field('', 'VAT'),
    回执接收邮箱: field('demo@lucky.example', 'demo@lucky.example', 'operations@lucky.example'),
    货描: field('FMBEDED PALTE', 'FMBEDED PALTE', 'EMBEDDED PLATE'),
    唛头: field('LUCKY OVERSEAS\nENGINEERING\n(TRIAL) CO.,\nLTD.', 'LUCKY OVERSEAS\nENGINEERING\n(TRIAL) CO.,\nLTD.'),
  }
  for (const kind of ['template', 'history', 'system', 'customer', 'carrier', 'manual'] as const) {
    fields.发货人.sources.push({ id: kind, kind, cleaned: shipper, original: shipper, processedAt: '2026-12-03 09:20:00' })
  }
  fields.出单方式.sources[0]!.lowConfidence = true
  fields.出单方式.sources[0]!.lowConfidenceReason = '文件为 Sea Waybill，邮件为 Original B/L，出单要求存在冲突，请核对原始资料。（脱敏样例）'
  return fields
}

export function createBillPartyExtensionFields() {
  return {
    永久账号号码: field('', 'DEMO-PAN-001'),
    进出口商代码: field('', 'DEMO-IEC-001'),
    销售税税号: field('', 'DEMO-GST-001'),
  }
}
