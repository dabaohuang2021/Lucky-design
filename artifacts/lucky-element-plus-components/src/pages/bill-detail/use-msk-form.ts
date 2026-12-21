import { computed, reactive, ref } from 'vue'
import { createMskFees } from './msk-payment'

export function useMskForm(customer: string, enabled: boolean) {
  const customerKey = Array.from(customer, char => char.codePointAt(0)!.toString(36)).join('').toUpperCase()
  const mskCompanies = [
    { name: 'PACIFIC DEMO LOGISTICS', country: '中国', address: '中国青岛，样例路 18 号' },
    { name: 'HARBOR DEMO TRADING', country: '缅甸', address: '缅甸仰光，样例街 88 号' },
    { name: 'OCEAN DEMO SERVICES', country: '中国', address: '中国上海，样例路 26 号' },
  ].map((company, index) => ({ ...company, code: 'MSK-' + customerKey + '-' + (index + 1) }))
  const lookupRole = ref<typeof mskRoles[number]>()
  const favoriteKey = 'lucky-msk-company-favorites:' + customerKey
  const favoriteCompanies = ref<string[]>([])
  if (enabled) {
    try {
      const saved = JSON.parse(localStorage.getItem(favoriteKey) ?? '[]')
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
  return { msk, mskRoles, mskCompanies, lookupRole, favoriteCompanies, toggleCompanyFavorite, adoptCompany, mskEoriError, mskNotifyCode }
}
