<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { AlertCircle, Info, ChevronDown, ChevronRight, CirclePlus, Copy, ListPlus, Trash2 } from '@lucide/vue'
import { LuckyButton, LuckyForm, LuckyInput, LuckySelect, LuckyTable, LuckyTableField, LuckyTableColumn } from '../../components'

import { ElOption } from 'element-plus'

type ContainerRow = { id: number; number: string; seal: string; pieces: number; weight: number }
const containerRoot = ref<HTMLElement>()

const initialContainers: ContainerRow[] = [
  { id: 1, number: 'DEMO-BOX-01', seal: 'DEMO-SEAL-01', pieces: 19, weight: 11300 },
  { id: 2, number: 'DEMO-BOX-02', seal: 'DEMO-SEAL-02', pieces: 60, weight: 17810 },
  { id: 3, number: 'DEMO-BOX-03', seal: 'DEMO-SEAL-03', pieces: 29, weight: 17050 },
]
const containers = reactive(initialContainers.map(row => ({ ...row, boxType: row.id === 3 ? '40HQ' : '', hsCode: row.id === 3 ? '732690' : '', description: 'FMBEDED PALTE', volume: 70, package: 'Package', wood: row.id === 3 ? '无木质包装' : '', nature: 'General' })))
const expandedKeys = ref([1, 2])
const snapshot = () => JSON.stringify(containers)
const restore = (value: string) => { containers.splice(0, containers.length, ...JSON.parse(value)) }
defineExpose({ snapshot, restore })
const allExpanded = computed(() => expandedKeys.value.length === containers.length)
const totalPieces = computed(() => containers.reduce((sum, row) => sum + Number(row.pieces), 0))
const totalWeight = computed(() => containers.reduce((sum, row) => sum + Number(row.weight), 0))
const totalVolume = computed(() => containers.reduce((sum, row) => sum + Number(row.volume), 0))

function numericError(value: string | number, label: string) {
  if (String(value).trim() === '') return `${label}不能为空`
  if (!Number.isFinite(Number(value)) || Number(value) < 0) return `${label}须为非负数`
  if (label === '件数' && !Number.isInteger(Number(value))) return '件数须为整数'
  return ''
}

function toggleAll() {
  expandedKeys.value = allExpanded.value ? [] : containers.map(({ id }) => id)
}

function onExpandChange(_row: ContainerRow, rows: ContainerRow[]) {
  expandedKeys.value = rows.map(({ id }) => id)
}
</script>

<template>
  <section ref="containerRoot" class="bill-detail-group bill-container-preview">
    <div class="bill-container-preview__heading">
      <div class="bill-container-preview__title"><h4>箱号列表</h4><div class="bill-container-preview__totals"><span>总箱量：{{ containers.length }}</span><span>总件数：{{ totalPieces }}</span><span>货物总重量：{{ totalWeight }}</span><span>总体积：{{ totalVolume }}</span></div></div>
      <div class="bill-container-preview__view"><LuckyButton size="small" type="primary" disabled>仅集装箱</LuckyButton><LuckyButton size="small" disabled>集装箱&amp;VGM</LuckyButton></div>
    </div>
    <div class="bill-container-preview__alert"><AlertCircle :size="16" /><span>集装箱信息与官网不一致</span><LuckyButton text disabled>查看</LuckyButton></div>
    <div class="bill-container-preview__toolbar"><div><span class="bill-container-preview__yard"><Info :size="16" />暂未获取堆场信息</span><LuckyButton text disabled>堆场获取</LuckyButton></div><div><LuckyButton text disabled>批量导入</LuckyButton><LuckyButton text disabled>按箱拆单</LuckyButton></div></div>
    <LuckyForm class="bill-container-preview__table-wrap" :label-width="0">
      <LuckyTable variant="editable" class="bill-container-table" :data="containers" row-key="id" :expand-row-keys="expandedKeys" @expand-change="onExpandChange">
        <LuckyTableColumn type="expand" width="40">
          <template #header><LuckyButton class="bill-container-preview__expand-all" text :aria-label="allExpanded ? '收起全部货物明细' : '展开全部货物明细'" @click.stop="toggleAll"><component :is="allExpanded ? ChevronDown : ChevronRight" :size="16" /></LuckyButton></template>
          <template #default="{ row }">
            <div class="bill-cargo-table-scroll">
              <LuckyTable :data="[row]" class="bill-cargo-table" variant="editable">
                <LuckyTableColumn min-width="180"><template #header>HS CODE <i>*</i></template><template #default><LuckyTableField :append-to="containerRoot" :error="row.hsCode ? '' : 'HS CODE不能为空'"><LuckyInput v-model="row.hsCode" placeholder="请输入" aria-label="HS CODE" /></LuckyTableField></template></LuckyTableColumn>
                <LuckyTableColumn min-width="240"><template #header>货物描述 <i>*</i></template><template #default><LuckyTableField :append-to="containerRoot" :error="row.description?.trim() ? '' : '货物描述不能为空'"><LuckyInput v-model="row.description" aria-label="货物描述" /></LuckyTableField></template></LuckyTableColumn>
                <LuckyTableColumn prop="pieces" min-width="84"><template #header>件数 <i>*</i></template><template #default><LuckyTableField :append-to="containerRoot" :error="numericError(row.pieces, '件数')"><LuckyInput v-model.number="row.pieces" type="number" :min="0" aria-label="件数" /></LuckyTableField></template></LuckyTableColumn>
                <LuckyTableColumn prop="weight" min-width="100"><template #header>毛重 <i>*</i></template><template #default><LuckyTableField :append-to="containerRoot" :error="numericError(row.weight, '毛重')"><LuckyInput v-model.number="row.weight" type="number" :min="0" aria-label="毛重" /></LuckyTableField></template></LuckyTableColumn>
                <LuckyTableColumn min-width="84"><template #header>体积 <i>*</i></template><template #default><LuckyTableField :append-to="containerRoot" :error="numericError(row.volume, '体积')"><LuckyInput v-model.number="row.volume" type="number" :min="0" aria-label="体积" /></LuckyTableField></template></LuckyTableColumn>
                <LuckyTableColumn min-width="150"><template #header>包装单位 <i>*</i></template><template #default><LuckyTableField :append-to="containerRoot" :error="row.package ? '' : '包装单位不能为空'"><LuckySelect :append-to="containerRoot" v-model="row.package" aria-label="包装单位"><ElOption v-for="value in ['Package', 'Carton', 'Pallet']" :key="value" :label="value" :value="value" /></LuckySelect></LuckyTableField></template></LuckyTableColumn>
                <LuckyTableColumn min-width="180"><template #header>木质包装声明 <i>*</i></template><template #default><LuckyTableField :append-to="containerRoot" :error="row.wood ? '' : '木质包装声明不能为空'"><LuckySelect :append-to="containerRoot" v-model="row.wood" placeholder="请选择" aria-label="木质包装声明"><ElOption v-for="value in ['无木质包装', '已熏蒸', '免熏蒸']" :key="value" :label="value" :value="value" /></LuckySelect></LuckyTableField></template></LuckyTableColumn>
                <LuckyTableColumn min-width="150"><template #header>货物性质 <i>*</i></template><template #default><LuckyTableField :append-to="containerRoot" :error="row.nature ? '' : '货物性质不能为空'"><LuckySelect :append-to="containerRoot" v-model="row.nature" aria-label="货物性质"><ElOption v-for="value in ['General', 'Dangerous', 'Refrigerated']" :key="value" :label="value" :value="value" /></LuckySelect></LuckyTableField></template></LuckyTableColumn>
                <LuckyTableColumn label="操作" width="140" align="center" fixed="right"><template #default><div class="bill-container-preview__row-actions"><LuckyButton text disabled aria-label="添加货物"><CirclePlus :size="16" /></LuckyButton><LuckyButton text disabled aria-label="插入货物"><ListPlus :size="16" /></LuckyButton><LuckyButton text disabled aria-label="复制货物"><Copy :size="16" /></LuckyButton><LuckyButton text disabled aria-label="删除货物"><Trash2 :size="16" /></LuckyButton></div></template></LuckyTableColumn>
              </LuckyTable>
            </div>
          </template>
        </LuckyTableColumn>
        <LuckyTableColumn label="序号" width="76" align="center"><template #default="{ row, $index }"><span class="bill-container-preview__sequence">{{ $index + 1 }}<AlertCircle v-if="!row.boxType || !row.hsCode || !row.wood" :size="14" /></span></template></LuckyTableColumn>
        <LuckyTableColumn prop="number" label="集装箱号" min-width="220"><template #header>集装箱号 <i>*</i></template><template #default="{ row }"><LuckyTableField :append-to="containerRoot" :error="row.number ? '' : '集装箱号不能为空'"><LuckyInput v-model="row.number" aria-label="集装箱号" /></LuckyTableField></template></LuckyTableColumn>
        <LuckyTableColumn label="箱型" width="128"><template #default="{ row }"><LuckyTableField :append-to="containerRoot" :error="row.boxType ? '' : '箱型不能为空'"><LuckySelect :append-to="containerRoot" v-model="row.boxType" placeholder="请选择" aria-label="箱型"><ElOption v-for="value in ['20GP', '40GP', '40HQ']" :key="value" :label="value" :value="value" /></LuckySelect></LuckyTableField></template></LuckyTableColumn>
        <LuckyTableColumn prop="seal" label="铅封号" min-width="180"><template #header>铅封号 <i>*</i></template><template #default="{ row }"><LuckyTableField :append-to="containerRoot" :error="row.seal ? '' : '铅封号不能为空'"><LuckyInput v-model="row.seal" aria-label="铅封号" /></LuckyTableField></template></LuckyTableColumn>
        <LuckyTableColumn label="操作" width="140" align="center" fixed="right"><template #default><div class="bill-container-preview__row-actions"><LuckyButton text disabled aria-label="添加集装箱"><CirclePlus :size="16" /></LuckyButton><LuckyButton text disabled aria-label="插入集装箱"><ListPlus :size="16" /></LuckyButton><LuckyButton text disabled aria-label="复制集装箱"><Copy :size="16" /></LuckyButton><LuckyButton text disabled aria-label="删除集装箱"><Trash2 :size="16" /></LuckyButton></div></template></LuckyTableColumn>
      </LuckyTable>
    </LuckyForm>
  </section>
</template>

<style scoped>
.bill-container-preview { min-width: 0; }
.bill-container-preview__heading, .bill-container-preview__title, .bill-container-preview__totals, .bill-container-preview__view, .bill-container-preview__toolbar, .bill-container-preview__toolbar > div, .bill-container-preview__alert { display: flex; align-items: center; flex-wrap: wrap; }
.bill-container-preview__heading, .bill-container-preview__toolbar { justify-content: space-between; gap: var(--lucky-space-12); }
.bill-container-preview__title, .bill-container-preview__totals { gap: var(--lucky-space-16); }
.bill-container-preview__heading h4 { margin: 0; }
.bill-container-preview__totals { color: var(--lucky-color-neutral-regular); font-size: var(--lucky-font-size-t5); }
.bill-container-preview__view { gap: 0; }
.bill-container-preview__alert { gap: var(--lucky-space-8); margin-top: var(--lucky-space-8); color: var(--lucky-color-status-danger-text); }
.bill-container-preview__toolbar { margin: var(--lucky-space-8) 0; }
.bill-container-preview__toolbar > div { gap: var(--lucky-space-16); }
.bill-container-preview__yard { display: inline-flex; align-items: center; gap: var(--lucky-space-8); color: var(--lucky-color-neutral-secondary); }
.bill-container-preview__table-wrap { min-width: 0; }
.bill-container-preview__expand-all { width: var(--lucky-space-24); height: var(--lucky-space-24); padding: 0; }
.bill-container-preview__sequence { display: inline-flex; align-items: center; gap: var(--lucky-space-4); }
.bill-container-preview__sequence svg { color: var(--lucky-color-status-danger-text); fill: var(--lucky-color-status-danger-text); stroke: var(--lucky-color-neutral-white); }
.bill-container-preview__row-actions { display: flex; align-items: center; justify-content: center; min-height: var(--lucky-control-height-standard); gap: var(--lucky-space-4); }
.bill-cargo-table-scroll { overflow-x: auto; padding: var(--lucky-space-12) var(--lucky-space-16); background: var(--lucky-color-neutral-border-extralight); }
.bill-cargo-table { width: 100%; }
.bill-container-preview i { color: var(--lucky-color-status-danger-text); font-style: normal; }
@container (max-width: 640px) {
  .bill-container-preview__title { align-items: flex-start; flex-direction: column; }
  .bill-container-preview__totals { flex-wrap: wrap; }
}
</style>
