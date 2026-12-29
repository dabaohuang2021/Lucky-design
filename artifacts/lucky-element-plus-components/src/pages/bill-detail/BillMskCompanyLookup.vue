<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, reactive, ref, watch } from 'vue'
import { ArrowLeft, CircleCheck, Plus, Search, Star } from '@lucide/vue'
import { ElMessage, ElOption, ElTabPane } from 'element-plus'
import { LuckyButton, LuckyCheckbox, LuckyDialog, LuckyForm, LuckyFormItem, LuckyInput, LuckyRadio, LuckyRadioGroup, LuckySelect, LuckyTabs } from '../../components'

import BillLongTextField from './BillLongTextField.vue'
import type { MskCompany, MskCompanyDraft } from './use-msk-form'

const props = defineProps<{ companies: MskCompany[]; favorites: string[]; appendTo?: HTMLElement; startInCreate?: boolean; partyRole: string; currentCode: string; details: string; detailsLocked: boolean; savedDraft?: MskCompanyDraft; createCompany: (draft: MskCompanyDraft) => string }>()
const emit = defineEmits<{ close: []; select: [code: string, copyDetails: boolean]; favorite: [code: string]; saveDraft: [draft?: MskCompanyDraft] }>()
const mode = ref('name')
const name = ref(!props.startInCreate && !props.currentCode ? props.details.split('\n', 1)[0]?.trim() ?? '' : '')
const country = ref('')
const code = ref('')
const favoriteQuery = ref('')
const selections = reactive<Record<string, string>>({})
const selected = computed({
  get: () => selections[mode.value] ?? props.currentCode,
  set: code => { selections[mode.value] = code },
})
const copyDetails = ref(false)
const resultsPane = ref<HTMLElement>()
const scrollByTab: Record<string, number> = {}
const searchField = ref<{ $el: HTMLElement }>()
function focusSearchField() { searchField.value?.$el.querySelector<HTMLInputElement>('input')?.focus({ preventScroll: true }) }
const confirmingExit = ref(false)
let pendingExit: (() => void) | undefined
const touched = reactive<Partial<Record<keyof MskCompanyDraft, boolean>>>({})
const saved = ref(props.savedDraft)
const blankDraft: MskCompanyDraft = { name: '', country: '', address: '', email: '', poBox: '', postalCode: '', city: '', phone: '', taxId: '' }
const busyMode = ref('')
const results = reactive<Partial<Record<string, MskCompany[]>>>({})
const resultKeyword = ref('')
const validated = ref<Record<string, 'checking' | 'available'>>({})
const timers = new Set<ReturnType<typeof setTimeout>>()
const countries = computed(() => [...new Set([...props.companies.map(company => company.country), 'Saudi Arabia'])])
const creating = ref(!!props.startInCreate)
const attempted = ref(false)
const createError = ref('')
const draft = reactive({ ...blankDraft, ...props.savedDraft })
const leftFields = [
  { key: 'email', label: '邮箱' }, { key: 'poBox', label: 'P.O. Box' }, { key: 'postalCode', label: '邮编' },
] as const
const rightFields = [{ key: 'city', label: '城市' }, { key: 'phone', label: '电话' }, { key: 'taxId', label: '税号' }] as const
const errors = computed<Partial<Record<keyof MskCompanyDraft, string>>>(() => {
  const result: Partial<Record<keyof MskCompanyDraft, string>> = {}
  for (const { key, label } of [{ key: 'name', label: '公司名称' }, { key: 'country', label: '国家地区' }, { key: 'address', label: '地址' }, ...leftFields, ...rightFields] as const) {
    if (key !== 'taxId' && !draft[key].trim()) result[key] = `请填写${label}`
  }
  if (!result.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim())) result.email = '请输入有效的邮箱地址'
  const postal = draft.postalCode.trim()
  if (!result.postalCode && (postal.length < 5 || postal.length > 9 || !/^\d+(?:[ -]\d+)?$/.test(postal) || /^(\d)\1*$/.test(postal.replace(/[ -]/g, '')))) {
    result.postalCode = '邮编须为 5～9 个字符，数字不能全部相同，中间可含一个空格或短横线'
  }
  return result
})
function startCreate() {
  if (!saved.value && !draft.name && mode.value === 'name') draft.name = name.value.trim()
  if (!saved.value && !draft.country && mode.value === 'name') draft.country = country.value
  creating.value = true
}
function fieldError(key: keyof MskCompanyDraft) {
  return attempted.value || touched[key] ? errors.value[key] ?? '' : ''
}
function saveDraft() {
  saved.value = { ...draft }
  emit('saveDraft', saved.value)
  ElMessage({ message: '公司资料已暂存', type: 'success', appendTo: props.appendTo })
  creating.value = false
}
function confirmExit(action: () => void) {
  if (confirmingExit.value) return
  if (JSON.stringify(draft) === JSON.stringify(saved.value ?? blankDraft)) {
    action()
    return
  }
  pendingExit = action
  confirmingExit.value = true
}
function adoptSelection() {
  const code = selected.value
  const replaceDetails = copyDetails.value && companyDetailsDiffer.value
  confirmExit(() => emit('select', code, replaceDetails))
}
function toggleFavorite(company: MskCompany) {
  const removing = props.favorites.includes(company.code)
  if (removing && mode.value === 'favorites' && selected.value === company.code) selected.value = ''
  emit('favorite', company.code)
  ElMessage({ message: removing ? '已取消收藏' : '已收藏公司', type: 'success', appendTo: props.appendTo })
}
function submitCompany() {
  attempted.value = true
  createError.value = ''
  if (Object.keys(errors.value).length) return
  const company = { ...draft }
  for (const key of Object.keys(company) as (keyof MskCompanyDraft)[]) company[key] = company[key].trim()
  createError.value = props.createCompany(company)
}
const visible = computed(() => {
  if (mode.value !== 'favorites') return results[mode.value] ?? []
  const query = favoriteQuery.value.trim().toLowerCase()
  return props.companies.filter(company => props.favorites.includes(company.code)
    && (company.name.toLowerCase().includes(query) || company.address.toLowerCase().includes(query)))
})
const canSearch = computed(() => mode.value === 'code' ? !!code.value.trim() : !!name.value.trim() && !!country.value)
const selectedCompany = computed(() => visible.value.find(company => company.code === selected.value))
const canConfirm = computed(() => !!selectedCompany.value)
const companyDetailsDiffer = computed(() => !!selectedCompany.value && !props.detailsLocked
  && props.details.split('\n')[0]?.trim().toLowerCase() !== selectedCompany.value.name.toLowerCase())
watch(selectedCompany, () => { copyDetails.value = false })
watch([name, country], () => { delete results.name; selections.name = '' })
watch(code, () => { delete results.code; selections.code = '' })
watch([mode, creating], async ([tab, inCreate], [previousTab]) => {
  if (resultsPane.value) scrollByTab[previousTab] = resultsPane.value.scrollTop
  await nextTick()
  if (inCreate) return
  if (resultsPane.value) resultsPane.value.scrollTop = scrollByTab[tab] ?? 0
  focusSearchField()
})
function highlight(value: string) {
  const keyword = mode.value === 'favorites' ? favoriteQuery.value.trim().toLowerCase() : mode.value === 'name' ? resultKeyword.value : ''
  if (!keyword) return [{ value, match: false }]
  const lower = value.toLowerCase()
  const parts: { value: string; match: boolean }[] = []
  let offset = 0
  for (let index = lower.indexOf(keyword); index >= 0; index = lower.indexOf(keyword, offset)) {
    parts.push({ value: value.slice(offset, index), match: false }, { value: value.slice(index, index + keyword.length), match: true })
    offset = index + keyword.length
  }
  parts.push({ value: value.slice(offset), match: false })
  return parts
}
function delayed(callback: () => void) {
  const timer = setTimeout(() => { timers.delete(timer); callback() }, 400)
  timers.add(timer)
}
onBeforeUnmount(() => timers.forEach(clearTimeout))
function search() {
  if (busyMode.value || !canSearch.value) return
  const tab = mode.value
  const byCode = tab === 'code'
  const keyword = (byCode ? code.value : name.value).trim().toLowerCase()
  const selectedCountry = country.value
  delete selections[tab]
  if (resultsPane.value) resultsPane.value.scrollTop = 0
  busyMode.value = tab
  results[tab] = []
  delayed(() => {
    busyMode.value = ''
    const currentKeyword = (byCode ? code.value : name.value).trim().toLowerCase()
    if (currentKeyword !== keyword || (!byCode && country.value !== selectedCountry)) return
    results[tab] = props.companies.filter(company => byCode
      ? company.code.toLowerCase() === keyword
      : company.country === selectedCountry && company.name.toLowerCase().includes(keyword))
    if (!byCode) resultKeyword.value = keyword
  })
}
function findExistingCompany() {
  mode.value = 'name'
  name.value = draft.name.trim()
  country.value = draft.country
  creating.value = false
  void nextTick(search)
}
function validate(companyCode: string) {
  validated.value[companyCode] = 'checking'
  delayed(() => { validated.value[companyCode] = 'available' })
}
</script>

<template>
  <LuckyDialog :model-value="true" :title="creating ? '新建公司' : '查询 MSK 公司'" width="min(1000px, calc(100vw - 32px))" class="msk-company-dialog"
    top="5vh" :close-on-click-modal="false" :before-close="() => confirmExit(() => emit('close'))" @opened="focusSearchField"
    :append-to="appendTo">
    <template #header="{ titleId, titleClass }">
      <div v-if="creating" class="msk-company-create__heading">
        <LuckyButton text aria-label="返回查询公司" title="返回查询公司" @click="creating = false"><ArrowLeft :size="16" /></LuckyButton>
        <span :id="titleId" :class="titleClass">新建公司</span>
      </div>
      <template v-else>
        <span :id="titleId" class="msk-company-lookup__accessible-title">查询 MSK 公司</span>
        <LuckyTabs v-model="mode" variant="secondary" class="msk-company-lookup__tabs">
          <ElTabPane name="favorites" label="我的收藏" />
          <ElTabPane name="name" label="按公司名称查询" />
          <ElTabPane name="code" label="按客户代码查询" />
        </LuckyTabs>
      </template>
    </template>
    <p class="msk-company-context">{{ partyRole }}<template v-if="currentCode"> · 当前使用 {{ companies.find(company => company.code === currentCode)?.name ?? currentCode }}</template></p>
    <div v-if="creating" class="msk-company-create__body">
      <LuckyForm label-position="left" label-width="96px" require-asterisk-position="right" class="msk-company-create" @submit.prevent="submitCompany">
        <div>
          <LuckyFormItem label="公司名称" required :error="fieldError('name')"><LuckyInput v-model="draft.name" aria-label="公司名称" placeholder="请输入" @blur="touched.name = true" /></LuckyFormItem>
          <LuckyFormItem label="国家地区" required :error="fieldError('country')">
            <LuckySelect value-on-clear="" clearable v-model="draft.country" :append-to="appendTo" aria-label="国家地区" @blur="touched.country = true" filterable allow-create default-first-option>
              <ElOption v-for="option in countries" :key="option" :value="option" />
            </LuckySelect>
          </LuckyFormItem>
          <LuckyFormItem v-for="{ key, label } in leftFields" :key="key" :label="label" required :error="fieldError(key)"><LuckyInput v-model="draft[key]" :aria-label="label" placeholder="请输入" @blur="touched[key] = true" /></LuckyFormItem>
        </div>
        <div>
          <BillLongTextField v-model="draft.address" label="地址" form-label="地址"
            :rules="{ label: '地址', required: true }" :validation-error="fieldError('address')" :rows="6" allow-any-character @focusout="touched.address = true" />
          <LuckyFormItem v-for="{ key, label } in rightFields" :key="key" :label="label" :required="key !== 'taxId'" :error="fieldError(key)"><LuckyInput v-model="draft[key]" :aria-label="label" placeholder="请输入" @blur="touched[key] = true" /></LuckyFormItem>
        </div>
      </LuckyForm>
      <div v-if="createError" class="msk-company-create__error">
        <p role="alert">{{ createError }}</p>
        <LuckyButton link type="primary" @click="findExistingCompany">查看同名公司</LuckyButton>
      </div>
    </div>
    <template v-else>
      <LuckyInput ref="searchField" v-if="mode === 'favorites'" v-model="favoriteQuery" aria-label="检索收藏" placeholder="检索公司抬头或详细地址" clearable />
      <form v-else class="msk-company-lookup__search" @submit.prevent="search">
        <template v-if="mode === 'name'">
          <LuckyInput ref="searchField" v-model="name" aria-label="查询公司名称" placeholder="输入公司名称" clearable />
          <LuckySelect value-on-clear="" v-model="country" :append-to="appendTo" aria-label="公司国家" placeholder="选择国家地区" filterable clearable>
            <ElOption v-for="option in countries" :key="option" :value="option" />
          </LuckySelect>
        </template>
        <LuckyInput v-else ref="searchField" v-model="code" aria-label="查询公司 Code" placeholder="输入完整客户代码" clearable />
        <LuckyButton native-type="submit" type="primary" aria-label="查询" :loading="busyMode === mode" :disabled="!canSearch || !!busyMode"><Search :size="16" /></LuckyButton>
      </form>
      <div ref="resultsPane" class="msk-company-results-pane">
        <LuckyRadioGroup v-if="visible.length" v-model="selected" aria-label="选择公司" class="msk-company-lookup__results">
          <article v-for="company in visible" :key="company.code" class="msk-company-card" :class="{ 'is-selected': selected === company.code }" @click="selected = company.code">
            <LuckyRadio :value="company.code" :aria-label="company.name" />
            <div class="msk-company-card__content">
              <div class="msk-company-card__heading">
                <strong :title="company.name"><template v-for="(part, index) in highlight(company.name)" :key="index"><mark v-if="part.match">{{ part.value }}</mark><template v-else>{{ part.value }}</template></template></strong>
                <LuckyButton text class="msk-company-card__star" :aria-label="favorites.includes(company.code) ? '取消收藏' : '收藏'" :aria-pressed="favorites.includes(company.code)" @click.stop="toggleFavorite(company)"><Star :size="16" /></LuckyButton>
              </div>
              <div class="msk-company-card__address" :title="company.address"><template v-for="(part, index) in highlight(company.address)" :key="index"><mark v-if="part.match">{{ part.value }}</mark><template v-else>{{ part.value }}</template></template></div>
              <div class="msk-company-card__meta">
                <span>{{ company.code }}</span><span v-if="company.code === currentCode">当前使用</span>
                <LuckyButton link type="primary" :loading="validated[company.code] === 'checking'" @click.stop="validate(company.code)">校验公司</LuckyButton>
                <span v-if="validated[company.code] === 'available'" class="msk-company-card__active" role="status"><CircleCheck :size="15" />模拟可用</span>
              </div>
            </div>
          </article>
        </LuckyRadioGroup>
        <p v-else class="msk-company-lookup__empty" role="status">{{ mode === 'favorites' ? (favoriteQuery.trim() ? '未找到符合条件的收藏' : '暂无收藏公司') : busyMode === mode ? '正在查询…' : results[mode] ? '未找到符合条件的公司' : '请输入查询条件' }}</p>
      </div>
      <div class="msk-company-details-option">
        <LuckyCheckbox v-if="companyDetailsDiffer" v-model="copyDetails">同时将公司名称和地址写入{{ partyRole }}详细信息</LuckyCheckbox>
      </div>
    </template>
    <template #footer>
      <div class="msk-company-footer">
        <LuckyButton v-if="creating" text @click="saveDraft">暂存</LuckyButton>
        <LuckyButton v-else link type="primary" @click="startCreate"><Plus :size="16" />新建公司</LuckyButton>
        <div class="msk-company-footer__actions">
          <LuckyButton @click="confirmExit(() => emit('close'))">取消</LuckyButton>
          <LuckyButton v-if="creating" type="primary" @click="submitCompany">新建并采用</LuckyButton>
          <LuckyButton v-else type="primary" :disabled="!canConfirm" @click="adoptSelection">采用公司</LuckyButton>
        </div>
      </div>
    </template>
  </LuckyDialog>
  <LuckyDialog v-model="confirmingExit" title="放弃本次录入？" width="min(420px, calc(100vw - 32px))" :append-to="appendTo">
    <p>公司资料有未暂存的修改。</p>
    <template #footer>
      <LuckyButton @click="pendingExit?.()">放弃录入</LuckyButton>
      <LuckyButton type="primary" @click="confirmingExit = false; creating = true">继续编辑</LuckyButton>
    </template>
  </LuckyDialog>
</template>

<style scoped>
.msk-company-create { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--lucky-space-24); }
.msk-company-create > div { min-width: 0; display: grid; align-content: start; gap: var(--lucky-space-8); }
.msk-company-create :deep(.el-form-item__label) { justify-content: flex-start; color: var(--lucky-color-neutral-regular); }
.msk-company-create :deep(.el-form-item__content) { min-width: 0; }
.msk-company-create :deep(.el-form-item) { margin-bottom: 0; }
.msk-company-create__heading { display: flex; align-items: center; gap: var(--lucky-space-8); min-height: 32px; }
.msk-company-create__body { max-height: calc(90vh - 168px); overflow-y: auto; padding: 1px; }
.msk-company-context { margin: 0 0 var(--lucky-space-8); color: var(--lucky-color-neutral-regular); }
.msk-company-create :deep(.el-select) { width: 100%; }
.msk-company-create__error { color: var(--lucky-color-status-danger-text); }
@media (max-width: 640px) { .msk-company-create { grid-template-columns: 1fr; gap: var(--lucky-space-8); } }
.msk-company-footer, .msk-company-card__heading, .msk-company-card__meta { display: flex; align-items: center; gap: var(--lucky-space-8); }
.msk-company-footer { width: 100%; justify-content: space-between; }
.msk-company-footer__actions { display: flex; gap: var(--lucky-space-16); }
.msk-company-footer__actions :deep(.el-button + .el-button) { margin: 0; }
.msk-company-lookup__accessible-title { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
.msk-company-lookup__tabs { padding-right: var(--lucky-space-32); }
.msk-company-lookup__tabs :deep(.el-tabs__header) { margin-bottom: 0; }
.msk-company-lookup__tabs.lucky-tabs :deep(.el-tabs__item) {
  padding-inline: var(--lucky-space-12);
  font-size: var(--lucky-font-size-title);
  line-height: var(--lucky-line-height-title);
  font-weight: var(--lucky-font-weight-semibold);
  color: var(--lucky-color-neutral-regular);
}
.msk-company-lookup__tabs.lucky-tabs :deep(.el-tabs__item.is-active::after) { inset-inline: var(--lucky-space-12); }
.msk-company-lookup__tabs.lucky-tabs :deep(.el-tabs__active-bar + .el-tabs__item) { padding-left: 0; }
.msk-company-lookup__tabs.lucky-tabs :deep(.el-tabs__active-bar + .el-tabs__item.is-active::after) { left: 0; }
.msk-company-lookup__tabs.lucky-tabs :deep(.el-tabs__item.is-active) { color: var(--lucky-color-neutral-primary); }
.msk-company-lookup__search { display: flex; align-items: center; gap: var(--lucky-space-8); }
.msk-company-lookup__search :deep(.el-select) { flex: 0 0 160px; }
.msk-company-lookup__results.el-radio-group { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); width: 100%; gap: var(--lucky-space-8); align-items: stretch; padding: 1px; }
.msk-company-card { display: flex; align-items: flex-start; gap: var(--lucky-space-8); padding: var(--lucky-space-12); min-width: 0; border: 1px solid var(--lucky-color-neutral-border-light); border-radius: var(--lucky-radius-medium); cursor: pointer; }
.msk-company-results-pane { height: min(40vh, 360px); overflow-y: auto; margin-top: var(--lucky-space-16); }
.msk-company-details-option { min-height: 32px; }
.msk-company-card:hover { background: var(--lucky-color-neutral-border-extralight); }
.msk-company-card.is-selected { border-color: var(--lucky-color-brand-primary); background: color-mix(in srgb, var(--lucky-color-brand-primary) 5%, white); }
.msk-company-card__heading strong { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.msk-company-card__address { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; min-height: 2lh; }
.msk-company-card :deep(.el-radio) { margin: 0; height: var(--lucky-space-24); }
.msk-company-card :deep(.el-radio__label:empty) { display: none; }
.msk-company-card__content { flex: 1; min-width: 0; display: grid; gap: var(--lucky-space-4); overflow-wrap: anywhere; font-size: var(--lucky-font-size-t4); line-height: var(--lucky-line-height-t4); color: var(--lucky-color-neutral-primary); }
.msk-company-card mark { color: var(--lucky-color-brand-primary); background: transparent; }
.msk-company-card__meta { flex-wrap: wrap; color: var(--lucky-color-neutral-regular); }
.msk-company-card__active { margin-left: auto; display: inline-flex; align-items: center; gap: var(--lucky-space-4); color: var(--lucky-color-status-success-text); }
.msk-company-card__star { color: var(--lucky-color-neutral-placeholder); }
.msk-company-card__star[aria-pressed="true"] { color: var(--lucky-color-status-warning-text); }
.msk-company-card__star[aria-pressed="true"] svg { fill: currentColor; }
.msk-company-lookup__empty { min-height: 140px; display: grid; place-items: center; color: var(--lucky-color-neutral-regular); }
</style>
