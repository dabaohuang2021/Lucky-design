<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { ElOption } from 'element-plus'
import { LuckyButton, LuckyDialog, LuckyInput, LuckyRadio, LuckyRadioGroup, LuckySelect, LuckyTable, LuckyTableColumn } from '../../components'

type Company = { name: string; code: string; country: string; address: string }
const props = defineProps<{ companies: Company[]; favorites: string[]; appendTo?: HTMLElement }>()
const emit = defineEmits<{ close: []; select: [code: string]; favorite: [code: string] }>()
const mode = ref('name')
const name = ref('')
const country = ref('')
const code = ref('')
const busy = ref(false)
const searched = ref(false)
const results = ref<Company[]>([])
const validated = ref<Record<string, 'checking' | 'available'>>({})
const timers = new Set<ReturnType<typeof setTimeout>>()
const countries = computed(() => [...new Set(props.companies.map(company => company.country))])
const visible = computed(() => mode.value === 'favorites' ? props.companies.filter(company => props.favorites.includes(company.code)) : results.value)
const canSearch = computed(() => mode.value === 'code' ? !!code.value.trim() : !!name.value.trim() && !!country.value)
function delayed(callback: () => void) {
  const timer = setTimeout(() => { timers.delete(timer); callback() }, 400)
  timers.add(timer)
}
onBeforeUnmount(() => timers.forEach(clearTimeout))
function search() {
  if (busy.value || !canSearch.value) return
  const byCode = mode.value === 'code'
  const keyword = (byCode ? code.value : name.value).trim().toLowerCase()
  const selectedCountry = country.value
  busy.value = true
  results.value = []
  delayed(() => {
    results.value = props.companies.filter(company => byCode
      ? company.code.toLowerCase() === keyword
      : company.country === selectedCountry && company.name.toLowerCase().includes(keyword))
    searched.value = true
    busy.value = false
  })
}
function validate(companyCode: string) {
  validated.value[companyCode] = 'checking'
  delayed(() => { validated.value[companyCode] = 'available' })
}
</script>

<template>
  <LuckyDialog :model-value="true" title="查询 MSK 公司" width="min(960px, calc(100vw - 32px))"
    :append-to="appendTo" @update:model-value="(open: boolean) => { if (!open) emit('close') }">
    <p class="msk-company-lookup__hint">当前使用脱敏样例模拟 MSK 查询与校验。</p>
    <LuckyRadioGroup v-model="mode" aria-label="公司查询方式">
      <LuckyRadio value="name">公司名称 + 国家</LuckyRadio>
      <LuckyRadio value="code">公司 Code</LuckyRadio>
      <LuckyRadio value="favorites">已收藏</LuckyRadio>
    </LuckyRadioGroup>
    <form v-if="mode !== 'favorites'" class="msk-company-lookup__search" @submit.prevent="search">
      <template v-if="mode === 'name'">
        <LuckyInput v-model="name" aria-label="查询公司名称" placeholder="输入公司名称" />
        <LuckySelect v-model="country" :append-to="appendTo" aria-label="公司国家" placeholder="选择国家" filterable>
          <ElOption v-for="option in countries" :key="option" :value="option" />
        </LuckySelect>
      </template>
      <LuckyInput v-else v-model="code" aria-label="查询公司 Code" placeholder="输入完整公司 Code" />
      <LuckyButton native-type="submit" type="primary" :loading="busy" :disabled="!canSearch">查询</LuckyButton>
    </form>
    <LuckyTable :data="visible" row-key="code" max-height="360" :empty-text="mode === 'favorites' ? '暂无收藏公司' : busy ? '正在查询…' : searched ? '未找到符合条件的公司' : '请输入查询条件'">
      <LuckyTableColumn label="公司名称" prop="name" min-width="170" />
      <LuckyTableColumn label="地址" prop="address" min-width="160" />
      <LuckyTableColumn label="MSK Code" prop="code" min-width="150" />
      <LuckyTableColumn label="操作" min-width="230">
        <template #default="{ row }">
          <div class="msk-company-lookup__actions">
            <LuckyButton link :loading="validated[row.code] === 'checking'" @click="validate(row.code)">校验可用性</LuckyButton>
            <span v-if="validated[row.code] === 'available'" role="status">模拟校验可用</span>
            <LuckyButton link :aria-pressed="favorites.includes(row.code)" @click="emit('favorite', row.code)">{{ favorites.includes(row.code) ? '取消收藏' : '收藏' }}</LuckyButton>
            <LuckyButton link type="primary" @click="emit('select', row.code)">采用</LuckyButton>
          </div>
        </template>
      </LuckyTableColumn>
    </LuckyTable>
    <template #footer><LuckyButton @click="emit('close')">关闭</LuckyButton></template>
  </LuckyDialog>
</template>

<style scoped>
.msk-company-lookup__hint { margin: 0 0 var(--lucky-space-8); color: var(--lucky-color-neutral-regular); }
.msk-company-lookup__search { display: flex; gap: var(--lucky-space-8); margin-block: var(--lucky-space-12); }
.msk-company-lookup__actions { display: flex; flex-wrap: wrap; gap: var(--lucky-space-8); align-items: center; }
.msk-company-lookup__actions :deep(.el-button + .el-button) { margin-left: 0; }
</style>
