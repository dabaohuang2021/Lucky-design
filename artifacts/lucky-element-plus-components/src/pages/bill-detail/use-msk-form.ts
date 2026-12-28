import { computed, reactive, ref } from 'vue'
import { createMskFees } from './msk-payment'

export type MskCompanyDraft = {
  name: string; country: string; address: string; email: string
  poBox: string; postalCode: string; city: string; phone: string; taxId: string
}
export type MskCompany = Pick<MskCompanyDraft, 'name' | 'country' | 'address'> & Partial<MskCompanyDraft> & { code: string }

export function useMskForm(customer: string, enabled: boolean) {
  const customerKey = Array.from(customer, char => char.codePointAt(0)!.toString(36)).join('').toUpperCase()
  const companySamples = [
    { name: 'PACIFIC DEMO LOGISTICS', country: '中国', address: '18 Example Road, Qingdao, Shandong, China' },
    { name: 'HARBOR DEMO TRADING', country: '缅甸', address: '88 Demo Street, Yangon, Myanmar' },
    { name: 'OCEAN DEMO SERVICES', country: '中国', address: '26 Example Road, Shanghai, China' },
    { name: 'OCEAN DEMO FREIGHT', country: '中国', address: '15 Sample Avenue, Ningbo, Zhejiang, China', demoFavorite: true },
    { name: 'OCEAN DEMO SHIPPING', country: '中国', address: '8 Demo Wharf Road, Shenzhen, Guangdong, China' },
    { name: 'PACIFIC DEMO WAREHOUSING', country: '中国', address: '42 Example Logistics Park, Xiamen, Fujian, China', demoFavorite: true },
    { name: 'HARBOR DEMO DISTRIBUTION', country: '缅甸', address: '12 Sample Street, Mandalay, Myanmar', demoFavorite: true },
    { name: 'OCEAN DEMO SUPPLY', country: '新加坡', address: '17 Example Drive, Singapore 608521, Singapore', demoFavorite: true },
    { name: 'PACIFIC DEMO EXPRESS', country: '新加坡', address: '31 Sample Road, Singapore 498789, Singapore' },
    { name: 'HARBOR DEMO TRANSPORT', country: 'Saudi Arabia', address: '20 Example Avenue, Jeddah 21464, Saudi Arabia' },
    { name: 'OCEAN DEMO TRADING', country: 'Saudi Arabia', address: '16 Sample Road, Dammam 32241, Saudi Arabia' },
  ].map(({ demoFavorite, ...company }, index) => ({ company: { ...company, code: 'MSK-' + customerKey + '-' + (index + 1) }, demoFavorite }))
  const mskCompanies = reactive<MskCompany[]>(companySamples.map(sample => sample.company))
  const companyKey = 'lucky-msk-local-companies:' + customerKey
  const lookupRole = ref<typeof mskRoles[number]>()
  const favoriteKey = 'lucky-msk-company-favorites:' + customerKey
  const favoriteCompanies = ref(enabled ? companySamples.filter(sample => sample.demoFavorite).map(sample => sample.company.code) : [])
  if (enabled) {
    try {
      const companies = JSON.parse(localStorage.getItem(companyKey) ?? '[]')
      if (Array.isArray(companies)) mskCompanies.push(...companies)
      const saved = JSON.parse(localStorage.getItem(favoriteKey) ?? 'null')
      if (Array.isArray(saved)) favoriteCompanies.value = mskCompanies.filter(company => saved.includes(company.code)).map(company => company.code)
    } catch { /* Storage can be unavailable in private sessions. */ }
  }
  function toggleCompanyFavorite(code: string) {
    favoriteCompanies.value = favoriteCompanies.value.includes(code)
      ? favoriteCompanies.value.filter(value => value !== code)
      : [...favoriteCompanies.value, code]
    try { localStorage.setItem(favoriteKey, JSON.stringify(favoriteCompanies.value)) } catch { /* Keep in memory for this session. */ }
  }
  function adoptCompany(code: string) {
    if (lookupRole.value) msk.companies[lookupRole.value] = code
    lookupRole.value = undefined
  }
  function createCompany(draft: MskCompanyDraft) {
    const existing = mskCompanies.find(company => company.country === draft.country && company.name.toLowerCase() === draft.name.toLowerCase())
    if (existing) return '该国家地区已有同名公司，请返回查询并采用'
    const code = 'LOCAL-MSK-' + Array.from(crypto.getRandomValues(new Uint8Array(6)), byte => byte.toString(16).padStart(2, '0')).join('').toUpperCase()
    mskCompanies.push({ ...draft, code })
    try { localStorage.setItem(companyKey, JSON.stringify(mskCompanies.filter(company => company.code.startsWith('LOCAL-MSK-')))) } catch { /* Keep in memory for this session. */ }
    adoptCompany(code)
    return ''
  }
  const msk = reactive({
    toOrder: false, notifyCodeSynced: false,
    freeTime: ['免用箱', '转运条款'], freeTimeType: '免箱 7 天 / 免堆 14 天', detention: 7, demurrage: 14,
    transitTerms: '', cuit: '', eori: '', declarationMode: '', packaging: 'DRUMS', hsCode: '292129', ncmCode: '',
    charges: createMskFees(mskCompanies),
    companies: { 发货人: mskCompanies[0]!.code, 收货人: mskCompanies[1]!.code, 通知方: '' },
  })
  const mskEoriError = computed(() => !msk.eori ? '不得为空' : /^[A-Za-z0-9]{1,17}$/.test(msk.eori) ? '' : '最多 17 位，仅限字母和数字')
  const mskNotifyCode = computed(() => msk.notifyCodeSynced ? msk.companies.收货人 : msk.companies.通知方)
  const mskRoles = ['发货人', '收货人', '通知方'] as const
  return { msk, mskRoles, mskCompanies, lookupRole, favoriteCompanies, toggleCompanyFavorite, adoptCompany, createCompany, mskEoriError, mskNotifyCode }
}
