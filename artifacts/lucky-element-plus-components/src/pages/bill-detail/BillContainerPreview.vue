<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { AlertCircle, Info, ChevronDown, ChevronRight, CirclePlus, Copy, ListPlus, Trash2 } from '@lucide/vue'
import { LuckyTooltip, LuckyPopover, LuckyCheckbox, LuckyRadio, LuckyRadioGroup, LuckyButton, LuckyTag, LuckyForm, LuckyInput, LuckySelect, LuckyTable, LuckyTableField, LuckyTableColumn } from '../../components'

import { ElCheckboxGroup, ElInputNumber, ElOption } from 'element-plus'
import { billTextFieldError, type BillTextEdit } from './bill-text-edit'

const props = defineProps<{ initialSnapshot?: string; mskCargo?: string; savedSnapshot?: string; customerPreview?: boolean; readonly?: boolean }>()
const emit = defineEmits<{ 'edit-text': [edit: BillTextEdit] }>()

type ContainerRow = { id: number; number: string; seal: string; pieces: number; weight: number }
const containerRoot = ref<HTMLElement>()

const initialContainers: ContainerRow[] = [
  { id: 1, number: 'DEMO-BOX-01', seal: 'DEMO-SEAL-01', pieces: 19, weight: 11300 },
  { id: 2, number: 'DEMO-BOX-02', seal: 'DEMO-SEAL-02', pieces: 60, weight: 17810 },
  { id: 3, number: 'DEMO-BOX-03', seal: 'DEMO-SEAL-03', pieces: 29, weight: 17050 },
]
type Cargo = { id: number; hsCode: string; description: string; pieces: number | string; weight: number | string; volume: number | string; package: string; wood: string; nature: string }
type Box = { id: number; number: string; seal: string; boxType: string; vgmWeight: string; cargo: Cargo[] }
const descriptionRules = { label: '箱货货物描述', validationLabel: '货物描述', required: true } as const
function editCargoDescription(row: Cargo) {
  if (props.customerPreview || props.readonly) return
  emit('edit-text', { ...descriptionRules, value: row.description ?? '', apply: value => { row.description = value } })
}
let nextId = 100
const emptyCargo = (): Cargo => ({ id: nextId++, hsCode: '', description: '', pieces: '', weight: '', volume: '', package: '', wood: '', nature: '' })
const emptyBox = (): Box => ({ id: nextId++, number: '', seal: '', boxType: '', vgmWeight: '', cargo: [emptyCargo()] })
function normalize(value: string): Box[] {
  return JSON.parse(value).map((row: Box & Cargo) => ({ ...row, cargo: row.cargo ?? [{ id: row.id, hsCode: row.hsCode, description: row.description, pieces: row.pieces, weight: row.weight, volume: row.volume, package: row.package, wood: row.wood, nature: row.nature }] }))
}
const defaultContainers: Box[] = initialContainers.map(row => ({ id: row.id, number: row.number, seal: row.seal, boxType: row.id === 3 ? '40HQ' : '', vgmWeight: '', cargo: [{ id: row.id, hsCode: row.id === 3 ? '732690' : '', description: 'FMBEDED PALTE', pieces: row.pieces, weight: row.weight, volume: 70, package: 'Package', wood: row.id === 3 ? '无木质包装' : '', nature: 'General' }] }))
const containers = reactive<Box[]>(props.initialSnapshot ? normalize(props.initialSnapshot) : defaultContainers)
const savedBoxes = computed(() => new Map((props.savedSnapshot ? normalize(props.savedSnapshot) : []).map(box => [box.id, box])))
const savedCargo = computed(() => new Map([...savedBoxes.value.values()].flatMap(box => box.cargo.map(cargo => [cargo.id, cargo] as const))))
function boxChanged(row: Box, key: Exclude<keyof Box, 'id' | 'cargo'>) {
  return row.id !== undefined && props.savedSnapshot !== undefined && row[key] !== (savedBoxes.value.get(row.id)?.[key] ?? '')
}
function cargoChanged(row: Cargo, key: Exclude<keyof Cargo, 'id'>) {
  return row.id !== undefined && props.savedSnapshot !== undefined && row[key] !== (savedCargo.value.get(row.id)?.[key] ?? '')
}
const showVgm = ref(!!props.customerPreview && containers.some(row => row.vgmWeight !== ''))
const expandedKeys = ref(props.customerPreview ? containers.map(row => row.id) : [1, 2])
const visitedKeys = reactive(new Set(expandedKeys.value))
const snapshot = () => JSON.stringify(containers)
function syncIds() { nextId = Math.max(nextId, ...containers.flatMap(box => [box.id + 1, ...box.cargo.map(cargo => cargo.id + 1)])) }
const restore = (value: string) => { containers.splice(0, containers.length, ...normalize(value)); expandedKeys.value = containers.map(row => row.id); visitedKeys.clear(); expandedKeys.value.forEach(id => visitedKeys.add(id)); syncIds() }
syncIds()
const cargoError = (row: Cargo) => !row.hsCode.trim() || (!props.mskCargo && (!row.description.trim() || !row.package || !row.nature)) || !row.wood || !!numericError(row.pieces, '件数') || !!numericError(row.weight, '毛重') || !!numericError(row.volume, '体积')
const boxError = (row: Box) => !row.number.trim() || !row.seal.trim() || !row.boxType || row.cargo.some(cargoError) || (row.vgmWeight !== '' && !!numericError(row.vgmWeight, 'VGM 重量'))
const hasErrors = computed(() => containers.some(boxError))
defineExpose({ snapshot, restore, hasErrors })
const hasExpanded = computed(() => expandedKeys.value.length > 0)
const cargoRows = computed(() => containers.flatMap(box => box.cargo))
const totalPieces = computed(() => cargoRows.value.reduce((sum, row) => sum + Number(row.pieces), 0))
const totalWeight = computed(() => cargoRows.value.reduce((sum, row) => sum + Number(row.weight), 0))
const totalVolume = computed(() => cargoRows.value.reduce((sum, row) => sum + Number(row.volume), 0))
const operation = ref<'batch' | 'reference'>()
const operationAnchor = ref<HTMLElement>()
const sourceBox = ref<Box>()
const sourceCargo = ref<Cargo>()
const amount = reactive({ add: 1, copy: 1 })
const selectedFields = ref<string[]>([])
const referenceScope = ref('current')
const cargoFields = [{ key: 'pieces', label: '件数' }, { key: 'weight', label: '毛重' }, { key: 'volume', label: '体积' }, { key: 'hsCode', label: 'HS CODE' }, { key: 'description', label: '货物描述' }, { key: 'wood', label: '木质包装声明' }, { key: 'package', label: '包装单位' }, { key: 'nature', label: '货物性质' }]
const boxFields = [{ key: 'boxType', label: '箱型' }, { key: 'seal', label: '铅封号' }, { key: 'vgmWeight', label: 'VGM 重量' }]
const fieldOptions = computed(() => sourceCargo.value ? cargoFields : boxFields)
function targets(box: Box, cargo?: Cargo, scope = referenceScope.value): (Box | Cargo)[] {
  if (!cargo) return containers.slice(containers.indexOf(box) + 1)
  const index = box.cargo.indexOf(cargo)
  return scope === 'current' ? box.cargo.slice(index + 1) : containers.slice(containers.indexOf(box) + 1).flatMap(item => item.cargo[index] ? [item.cargo[index]!] : [])
}
const targetRows = computed(() => sourceBox.value ? targets(sourceBox.value, sourceCargo.value) : [])
function canReference(box: Box, cargo?: Cargo) { return cargo ? targets(box, cargo, 'current').length + targets(box, cargo, 'following').length > 0 : targets(box).length > 0 }
function startOperation(kind: 'batch' | 'reference', box: Box, cargo?: Cargo, event?: MouseEvent) {
  operationAnchor.value = event?.currentTarget as HTMLElement
  sourceBox.value = box; sourceCargo.value = cargo; amount.add = 1; amount.copy = 1
  selectedFields.value = []; referenceScope.value = cargo && !targets(box, cargo, 'current').length ? 'following' : 'current'; operation.value = kind
}
function insertRows(box: Box, cargo?: Cargo, copy = false, count = 1) {
  if (!Number.isInteger(count) || count < 1) return
  const rows = cargo ? box.cargo : containers
  const source = cargo ?? box
  const index = rows.indexOf(source as never)
  const added = Array.from({ length: count }, () => {
    if (!copy) return cargo ? emptyCargo() : emptyBox()
    const clone = JSON.parse(JSON.stringify(source)); clone.id = nextId++
    if (clone.cargo) clone.cargo.forEach((item: Cargo) => { item.id = nextId++ })
    return clone
  })
  rows.splice(index + 1, 0, ...added as never[])
  if (!cargo) { expandedKeys.value.push(...added.map(row => row.id)); added.forEach(row => visitedKeys.add(row.id)) }
  operation.value = undefined
}
function applyReference(overwrite: boolean) {
  const source = (sourceCargo.value ?? sourceBox.value) as unknown as Record<string, unknown>
  targetRows.value.forEach(target => selectedFields.value.forEach(key => {
    const row = target as unknown as Record<string, unknown>
    if (overwrite || row[key] === '' || row[key] == null) row[key] = source[key]
  }))
  operation.value = undefined
}
function removeRow(box: Box, cargo?: Cargo) {
  if (cargo) { if (box.cargo.length > 1) box.cargo.splice(box.cargo.indexOf(cargo), 1) }
  else if (containers.length > 1) { containers.splice(containers.indexOf(box), 1); visitedKeys.delete(box.id); expandedKeys.value = expandedKeys.value.filter(id => id !== box.id) }
}

function numericError(value: string | number, label: string) {
  if (String(value).trim() === '') return `${label}不能为空`
  if (!Number.isFinite(Number(value)) || Number(value) < 0) return `${label}须为非负数`
  if (label === '件数' && !Number.isInteger(Number(value))) return '件数须为整数'
  return ''
}

function toggleAll() {
  expandedKeys.value = hasExpanded.value ? [] : containers.map(({ id }) => id)
  expandedKeys.value.forEach(id => visitedKeys.add(id))
}

function toggleRow(row: Box) {
  visitedKeys.add(row.id)
  expandedKeys.value = expandedKeys.value.includes(row.id)
    ? expandedKeys.value.filter(id => id !== row.id)
    : [...expandedKeys.value, row.id]
}

function rowErrors(row: Box) {
  const errors: string[] = []
  const missingBox = [!row.number.trim() && '集装箱号', !row.seal.trim() && '铅封号', !row.boxType && (props.mskCargo ? '封柜类型' : '箱型')].filter(Boolean)
  if (missingBox.length) errors.push(`箱信息：缺少${missingBox.join('、')}`)
  if (row.vgmWeight !== '' && numericError(row.vgmWeight, 'VGM 重量')) errors.push('箱信息：VGM 重量格式有误')
  const missing = new Set<string>()
  const invalid = new Set<string>()
  let affected = 0
  row.cargo.forEach(cargo => {
    if (!cargoError(cargo)) return
    affected++
    const fields = props.mskCargo
      ? [[cargo.hsCode, '货物信息'], [cargo.wood, '木质包装声明'], [cargo.pieces, '件数'], [cargo.weight, '毛重'], [cargo.volume, '体积']] as const
      : [[cargo.hsCode, 'HS CODE'], [cargo.description, '货物描述'], [cargo.package, '包装单位'], [cargo.wood, '木质包装声明'], [cargo.nature, '货物性质'], [cargo.pieces, '件数'], [cargo.weight, '毛重'], [cargo.volume, '体积']] as const
    fields.forEach(([value, label]) => {
      if (!String(value).trim()) missing.add(label)
      else if (['件数', '毛重', '体积'].includes(label) && numericError(value, label)) invalid.add(label)
    })
  })
  if (affected) {
    const summary = [missing.size && `缺少${[...missing].join('、')}`, invalid.size && `${[...invalid].join('、')}格式有误`].filter(Boolean)
    errors.push(`货物（${affected}条）：${summary.join('；')}`)
  }
  return errors
}

</script>

<template>
  <section ref="containerRoot" class="bill-detail-group bill-container-preview" :class="{ 'is-display-only': readonly }">
    <div class="bill-container-preview__heading">
      <div class="bill-container-preview__title"><h4>箱号列表</h4><div class="bill-container-preview__totals"><LuckyTag>总箱量：{{ containers.length }}；总件数：{{ totalPieces }}；货物总重量：{{ totalWeight }}；总体积：{{ totalVolume }}</LuckyTag></div></div>
      <div class="bill-container-preview__view"><LuckyButton size="small" :type="!showVgm ? 'primary' : undefined" :aria-pressed="!showVgm" @click="showVgm = false">仅集装箱</LuckyButton><LuckyButton size="small" :type="showVgm ? 'primary' : undefined" :aria-pressed="showVgm" @click="showVgm = true">集装箱&amp;VGM</LuckyButton></div>
    </div>
    <div v-if="!customerPreview" class="bill-container-preview__alert"><AlertCircle :size="16" /><span>集装箱信息与官网不一致</span><LuckyButton text disabled>查看</LuckyButton></div>
    <div v-if="!customerPreview" class="bill-container-preview__toolbar"><div><span class="bill-container-preview__yard"><Info :size="16" />暂未获取堆场信息</span><LuckyButton text disabled>堆场获取</LuckyButton></div><div><LuckyButton text disabled>批量导入</LuckyButton><LuckyButton text disabled>按箱拆单</LuckyButton></div></div>
    <LuckyForm class="bill-container-preview__table-wrap" :label-width="0">
      <LuckyTable variant="editable" class="bill-container-table" :data="containers" row-key="id" :expand-row-keys="expandedKeys" preserve-expanded-content>
        <LuckyTableColumn width="40" align="center" class-name="bill-expand-cell">
          <template #header><LuckyButton class="bill-container-preview__expand-all" text :aria-expanded="hasExpanded" :aria-label="hasExpanded ? '收起全部货物明细' : '展开全部货物明细'" @click.stop="toggleAll"><component :is="hasExpanded ? ChevronDown : ChevronRight" :size="16" /></LuckyButton></template>
          <template #default="{ row, $index }"><LuckyButton class="bill-container-preview__expand-all" text :aria-expanded="expandedKeys.includes(row.id)" :aria-label="`${expandedKeys.includes(row.id) ? '收起' : '展开'}第${$index + 1}箱货物明细`" @click.stop="toggleRow(row)"><component :is="expandedKeys.includes(row.id) ? ChevronDown : ChevronRight" :size="16" /></LuckyButton></template>
        </LuckyTableColumn>
        <LuckyTableColumn type="expand" width="1" class-name="bill-native-expand">
          <template #default="{ row: box }">
            <div v-if="box && visitedKeys.has(box.id)" class="bill-cargo-table-scroll">
              <LuckyTable :data="box.cargo" row-key="id" class="bill-cargo-table" variant="editable">
                <LuckyTableColumn v-if="mskCargo" label="货物信息" min-width="220"><template #default="{ row }">
                  <LuckyTableField :append-to="containerRoot" :error="row.hsCode ? '' : '请选择货物信息'">
                    <LuckySelect v-model="row.hsCode" :disabled="readonly" :append-to="containerRoot" aria-label="关联货物" clearable filterable><ElOption value="msk-cargo-1" :label="mskCargo" /></LuckySelect>
                  </LuckyTableField>
                </template></LuckyTableColumn>
                <LuckyTableColumn v-else width="104"><template #header>HS CODE <i>*</i></template><template #default="{ row }"><LuckyTableField :append-to="containerRoot" :error="row.hsCode ? '' : 'HS CODE不能为空'"><LuckyInput :readonly="readonly" v-model="row.hsCode" :class="{ 'is-modified': cargoChanged(row, 'hsCode') }" placeholder="请输入" aria-label="HS CODE" /></LuckyTableField></template></LuckyTableColumn>
                <LuckyTableColumn v-if="!mskCargo" min-width="200"><template #header>货物描述 <i>*</i></template><template #default="{ row }"><LuckyTableField :append-to="containerRoot" :error="billTextFieldError(row.description ?? '', descriptionRules)"><LuckyInput v-model="row.description" :class="{ 'is-modified': cargoChanged(row, 'description') }" :readonly="readonly" type="textarea" :rows="1" resize="none" class="bill-cargo-description" aria-label="货物描述" :title="customerPreview || readonly ? undefined : '双击打开文本编辑器'" @dblclick="editCargoDescription(row)" /></LuckyTableField></template></LuckyTableColumn>
                <LuckyTableColumn prop="pieces" width="64"><template #header>件数 <i>*</i></template><template #default="{ row }"><LuckyTableField :append-to="containerRoot" :error="numericError(row.pieces, '件数')"><LuckyInput :readonly="readonly" v-model.number="row.pieces" :class="{ 'is-modified': cargoChanged(row, 'pieces') }" type="number" :min="0" aria-label="件数" /></LuckyTableField></template></LuckyTableColumn>
                <LuckyTableColumn prop="weight" width="88"><template #header>毛重 <i>*</i></template><template #default="{ row }"><LuckyTableField :append-to="containerRoot" :error="numericError(row.weight, '毛重')"><LuckyInput :readonly="readonly" v-model.number="row.weight" :class="{ 'is-modified': cargoChanged(row, 'weight') }" type="number" :min="0" aria-label="毛重" /></LuckyTableField></template></LuckyTableColumn>
                <LuckyTableColumn width="64"><template #header>体积 <i>*</i></template><template #default="{ row }"><LuckyTableField :append-to="containerRoot" :error="numericError(row.volume, '体积')"><LuckyInput :readonly="readonly" v-model.number="row.volume" :class="{ 'is-modified': cargoChanged(row, 'volume') }" type="number" :min="0" aria-label="体积" /></LuckyTableField></template></LuckyTableColumn>
                <LuckyTableColumn v-if="!mskCargo" width="104"><template #header>包装单位 <i>*</i></template><template #default="{ row }"><LuckyTableField :append-to="containerRoot" :error="row.package ? '' : '包装单位不能为空'"><LuckySelect :disabled="readonly" :append-to="containerRoot" v-model="row.package" :class="{ 'is-modified': cargoChanged(row, 'package') }" aria-label="包装单位" filterable clearable><ElOption v-for="value in ['Package', 'Carton', 'Pallet']" :key="value" :label="value" :value="value" /></LuckySelect></LuckyTableField></template></LuckyTableColumn>
                <LuckyTableColumn width="120"><template #header>木质包装声明 <i>*</i></template><template #default="{ row }"><LuckyTableField :append-to="containerRoot" :error="row.wood ? '' : '木质包装声明不能为空'"><LuckySelect :disabled="readonly" :append-to="containerRoot" v-model="row.wood" :class="{ 'is-modified': cargoChanged(row, 'wood') }" placeholder="请选择" aria-label="木质包装声明" filterable clearable><ElOption v-for="value in ['无木质包装', '已熏蒸', '免熏蒸']" :key="value" :label="value" :value="value" /></LuckySelect></LuckyTableField></template></LuckyTableColumn>
                <LuckyTableColumn v-if="!mskCargo" width="136"><template #header>货物性质 <i>*</i></template><template #default="{ row }"><LuckyTableField :append-to="containerRoot" :error="row.nature ? '' : '货物性质不能为空'"><LuckySelect :disabled="readonly" :append-to="containerRoot" v-model="row.nature" :class="{ 'is-modified': cargoChanged(row, 'nature') }" aria-label="货物性质" filterable clearable><ElOption v-for="value in ['General', 'Dangerous', 'Refrigerated']" :key="value" :label="value" :value="value" /></LuckySelect></LuckyTableField></template></LuckyTableColumn>
                <LuckyTableColumn v-if="!customerPreview" label="操作" width="140" align="center" fixed="right"><template #default="{ row }"><div class="bill-container-preview__row-actions"><LuckyButton text class="bill-container-row-action" title="快速添加空货物" aria-label="添加货物" @click="insertRows(box, row)"><CirclePlus :size="16" /></LuckyButton><LuckyButton text class="bill-container-row-action" title="批量新增或复制货物" aria-label="批量货物" @click="startOperation('batch', box, row, $event)"><ListPlus :size="16" /></LuckyButton><LuckyButton text class="bill-container-row-action" title="向下引用货物字段" aria-label="引用货物" :disabled="!canReference(box, row)" @click="startOperation('reference', box, row, $event)"><Copy :size="16" /></LuckyButton><LuckyButton text class="bill-container-row-action" title="删除货物" aria-label="删除货物" :disabled="box.cargo.length === 1" @click="removeRow(box, row)"><Trash2 :size="16" /></LuckyButton></div></template></LuckyTableColumn>
</LuckyTable>
            </div>
          </template>
        </LuckyTableColumn>
        <LuckyTableColumn label="序号" width="64" :resizable="false" align="center"><template #default="{ row, $index }"><span class="bill-container-preview__sequence">{{ $index + 1 }}<LuckyTooltip v-if="boxError(row)" :append-to="containerRoot" placement="top" :show-after="200"><template #content><div class="bill-box-errors"><div v-for="error in rowErrors(row)" :key="error">{{ error }}</div></div></template><span class="bill-container-preview__error" tabindex="0" :aria-label="`第${$index + 1}箱信息有误`"><AlertCircle :size="16" /></span></LuckyTooltip></span></template></LuckyTableColumn>
        <LuckyTableColumn prop="number" label="集装箱号" min-width="220"><template #header>集装箱号 <i>*</i></template><template #default="{ row }"><LuckyTableField :append-to="containerRoot" :error="row.number ? '' : '集装箱号不能为空'"><LuckyInput :readonly="readonly" v-model="row.number" :class="{ 'is-modified': boxChanged(row, 'number') }" aria-label="集装箱号" /></LuckyTableField></template></LuckyTableColumn>
        <LuckyTableColumn :label="mskCargo ? '封柜类型' : '箱型'" width="128"><template #default="{ row }"><LuckyTableField :append-to="containerRoot" :error="row.boxType ? '' : (mskCargo ? '封柜类型不能为空' : '箱型不能为空')"><LuckySelect :disabled="readonly" :append-to="containerRoot" v-model="row.boxType" :class="{ 'is-modified': boxChanged(row, 'boxType') }" placeholder="请选择" :aria-label="mskCargo ? '封柜类型' : '箱型'" filterable clearable><ElOption v-for="value in (mskCargo ? ['承运人封条', '托运人封条'] : ['20GP', '40GP', '40HQ'])" :key="value" :label="value" :value="value" /></LuckySelect></LuckyTableField></template></LuckyTableColumn>
        <LuckyTableColumn prop="seal" label="铅封号" min-width="180"><template #header>铅封号 <i>*</i></template><template #default="{ row }"><LuckyTableField :append-to="containerRoot" :error="row.seal ? '' : '铅封号不能为空'"><LuckyInput :readonly="readonly" v-model="row.seal" :class="{ 'is-modified': boxChanged(row, 'seal') }" aria-label="铅封号" /></LuckyTableField></template></LuckyTableColumn>
        <LuckyTableColumn v-if="showVgm" label="VGM 重量（kg）" min-width="180"><template #default="{ row }"><LuckyTableField :append-to="containerRoot" :error="row.vgmWeight === '' ? '' : numericError(row.vgmWeight, 'VGM 重量')"><LuckyInput :readonly="readonly" v-model="row.vgmWeight" :class="{ 'is-modified': boxChanged(row, 'vgmWeight') }" type="number" :min="0" placeholder="请输入" aria-label="VGM 重量（kg）" /></LuckyTableField></template></LuckyTableColumn>
        <LuckyTableColumn v-if="!customerPreview" label="操作" width="140" align="center" fixed="right"><template #default="{ row }"><div class="bill-container-preview__row-actions"><LuckyButton text class="bill-container-row-action" title="快速添加空集装箱" aria-label="添加集装箱" @click="insertRows(row)"><CirclePlus :size="16" /></LuckyButton><LuckyButton text class="bill-container-row-action" title="批量新增或复制集装箱" aria-label="批量集装箱" @click="startOperation('batch', row, undefined, $event)"><ListPlus :size="16" /></LuckyButton><LuckyButton text class="bill-container-row-action" title="向下引用集装箱字段" aria-label="引用集装箱" :disabled="!canReference(row)" @click="startOperation('reference', row, undefined, $event)"><Copy :size="16" /></LuckyButton><LuckyButton text class="bill-container-row-action" title="删除集装箱" aria-label="删除集装箱" :disabled="containers.length === 1" @click="removeRow(row)"><Trash2 :size="16" /></LuckyButton></div></template></LuckyTableColumn>
      </LuckyTable>
    </LuckyForm>
    <LuckyPopover :visible="!!operation" :virtual-ref="operationAnchor" virtual-triggering trigger="manual" placement="bottom-end" :width="operation === 'batch' ? 280 : 320" :append-to="containerRoot" popper-class="bill-container-operation" @update:visible="(value: boolean) => { if (!value) operation = undefined }" @keydown.esc.stop.prevent="operation = undefined">
      <template v-if="operation === 'batch' && sourceBox">
        <div v-for="kind in (['add', 'copy'] as const)" :key="kind" class="bill-batch-row" @click="insertRows(sourceBox, sourceCargo, kind === 'copy', amount[kind])">
          <LuckyButton text @click.stop="insertRows(sourceBox, sourceCargo, kind === 'copy', amount[kind])">{{ kind === 'add' ? '新增' : '复制' }}</LuckyButton>
          <ElInputNumber size="small" v-model="amount[kind]" :min="1" :step="1" :precision="0" :aria-label="kind === 'add' ? '新增数量' : '复制数量'" @click.stop @keydown.enter.stop.prevent="insertRows(sourceBox, sourceCargo, kind === 'copy', amount[kind])" />
          <span class="bill-batch-unit">{{ sourceCargo ? '条货物明细' : '箱' }}</span>
        </div>
      </template>
      <template v-else>
        <p class="bill-reference-description">选择要引用的{{ sourceCargo ? '货物' : '箱' }}字段</p>
        <ElCheckboxGroup v-model="selectedFields" class="bill-reference-fields"><LuckyCheckbox v-for="field in fieldOptions" :key="field.key" :value="field.key">{{ field.label }}</LuckyCheckbox></ElCheckboxGroup>
        <LuckyRadioGroup v-if="sourceCargo && sourceBox" v-model="referenceScope" class="bill-reference-scope">
          <LuckyRadio value="current" :disabled="!targets(sourceBox, sourceCargo, 'current').length">当前箱内下方货物 <span class="bill-reference-count">{{ targets(sourceBox, sourceCargo, 'current').length }} 条</span></LuckyRadio>
          <LuckyRadio value="following" :disabled="!targets(sourceBox, sourceCargo, 'following').length">后续箱对应货物（同序号） <span class="bill-reference-count">{{ targets(sourceBox, sourceCargo, 'following').length }} 条</span></LuckyRadio>
        </LuckyRadioGroup>
        <p v-else class="bill-reference-description">应用到后续 {{ targetRows.length }} 箱</p>
      </template>
      <div v-if="operation === 'reference'" class="bill-reference-actions"><LuckyButton :disabled="!selectedFields.length || !targetRows.length" @click="applyReference(true)">覆盖已有值</LuckyButton><LuckyButton type="primary" :disabled="!selectedFields.length || !targetRows.length" @click="applyReference(false)">仅填充空值</LuckyButton></div>
    </LuckyPopover>
  </section>
</template>

<style scoped>
.bill-cargo-description :deep(.el-textarea__inner) {
  height: calc(var(--lucky-control-height-standard) - var(--lucky-border-width));
  min-height: 0 !important;
  padding: var(--lucky-space-4) var(--lucky-space-8);
  box-shadow: none;
  background: transparent;
}
.bill-container-preview { min-width: 0; }
/* Menu density is local; border, radius and shadow still inherit Lucky. */
:global(.bill-container-operation.el-popover) { padding: var(--lucky-space-8) !important; }
.bill-batch-row { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: var(--lucky-space-8); padding: var(--lucky-space-4) var(--lucky-space-8); cursor: pointer; border-radius: var(--lucky-radius-small); }
.bill-batch-row + .bill-batch-row { margin-top: 0; }
.bill-batch-row:hover { background: var(--lucky-color-neutral-border-extralight); }
.bill-batch-row > .el-button { margin: 0; padding: 0; justify-content: flex-start; color: var(--lucky-color-neutral-primary); }
.bill-batch-row :deep(.el-input-number) { width: 100%; min-width: 0; height: var(--lucky-control-height-compact); line-height: var(--lucky-control-height-compact); }
.bill-batch-row :deep(.el-input-number .el-input), .bill-batch-row :deep(.el-input-number .el-input__wrapper) { height: var(--lucky-control-height-compact); min-height: var(--lucky-control-height-compact); }
.bill-batch-row :deep(.el-input-number__decrease), .bill-batch-row :deep(.el-input-number__increase) { height: calc(var(--lucky-control-height-compact) - 2px); line-height: calc(var(--lucky-control-height-compact) - 2px); }
.bill-batch-row :deep(.el-input-number__decrease), .bill-batch-row :deep(.el-input-number__increase) { color: var(--lucky-color-neutral-regular); background: var(--lucky-color-neutral-border-extralight); }
.bill-batch-unit { color: var(--lucky-color-neutral-regular); white-space: nowrap; }
.bill-reference-description { margin: 0 0 var(--lucky-space-4); color: var(--lucky-color-neutral-regular); font-size: var(--lucky-font-size-t5); line-height: var(--lucky-line-height-t5); }
.bill-reference-actions { display: flex; justify-content: flex-end; gap: var(--lucky-space-16); margin-top: var(--lucky-space-8); padding-top: var(--lucky-space-8); border-top: 1px solid var(--lucky-color-neutral-border-lighter); }
.bill-reference-actions :deep(.el-button + .el-button) { margin-left: 0; }
.bill-reference-fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 var(--lucky-space-8); }
.bill-reference-fields :deep(.el-checkbox) { margin: 0; min-width: 0; height: auto; min-height: 0; padding: var(--lucky-space-4) var(--lucky-space-8); line-height: var(--lucky-line-height-t4); border-radius: var(--lucky-radius-small); }
.bill-reference-fields :deep(.el-checkbox:hover), .bill-reference-scope :deep(.el-radio:hover) { background: var(--lucky-color-neutral-border-extralight); }
.bill-reference-scope { display: flex; flex-direction: column; align-items: stretch; gap: 0; margin-top: var(--lucky-space-4); padding-top: var(--lucky-space-4); border-top: 1px solid var(--lucky-color-neutral-border-lighter); }
.bill-reference-scope :deep(.el-radio) { display: flex; align-items: center; margin: 0; height: auto; min-height: 0; padding: var(--lucky-space-4) var(--lucky-space-8); line-height: var(--lucky-line-height-t4); border-radius: var(--lucky-radius-small); }
.bill-reference-count { margin-left: var(--lucky-space-8); color: var(--lucky-color-neutral-regular); font-size: var(--lucky-font-size-t5); }
.bill-container-preview__heading, .bill-container-preview__title, .bill-container-preview__totals, .bill-container-preview__view, .bill-container-preview__toolbar, .bill-container-preview__toolbar > div, .bill-container-preview__alert { display: flex; align-items: center; flex-wrap: wrap; }
.bill-container-preview__heading, .bill-container-preview__toolbar { justify-content: space-between; gap: var(--lucky-space-12); }
.bill-container-preview__title, .bill-container-preview__totals { gap: var(--lucky-space-16); }
.bill-container-preview__heading { min-height: var(--lucky-space-24); margin-bottom: var(--lucky-space-8); }
.bill-container-preview__heading h4 { margin: 0; color: var(--lucky-color-neutral-primary); font-size: var(--lucky-font-size-t4); line-height: var(--lucky-line-height-t4); font-weight: var(--lucky-font-weight-h6); }
.bill-container-preview__totals { color: var(--lucky-color-neutral-regular); font-size: var(--lucky-font-size-t5); }
.bill-container-preview__totals :deep(.el-tag) { border-radius: var(--lucky-radius-pill); }
.bill-container-preview__view { gap: 0; }
.bill-container-preview__alert { gap: var(--lucky-space-8); margin-top: var(--lucky-space-8); color: var(--lucky-color-status-danger-text); }
.bill-container-preview__toolbar { margin: var(--lucky-space-8) 0; }
.bill-container-preview__toolbar > div { gap: var(--lucky-space-16); }
.bill-container-preview__yard { display: inline-flex; align-items: center; gap: var(--lucky-space-8); color: var(--lucky-color-neutral-secondary); }
.bill-container-preview__table-wrap { min-width: 0; }
.bill-container-preview__expand-all { width: var(--lucky-space-24); height: var(--lucky-space-24); padding: 0; }
.bill-container-preview__sequence { display: inline-flex; align-items: center; gap: var(--lucky-space-4); }
.bill-container-preview__error { display: inline-flex; align-items: center; color: var(--lucky-color-palette-danger-primary); cursor: help; }
.bill-box-errors { max-width: 360px; line-height: var(--lucky-line-height-t5); }
.bill-box-errors > div + div { margin-top: var(--lucky-space-4); }
.bill-container-table :deep(.bill-native-expand .cell) { display: none; }
.bill-container-table :deep(.bill-expand-cell .cell) { display: flex; align-items: center; justify-content: center; padding: 0; }
.bill-container-preview__expand-all { display: inline-flex; align-items: center; justify-content: center; color: var(--lucky-color-neutral-regular); }
.bill-container-preview__row-actions { display: flex; align-items: center; justify-content: center; min-height: var(--lucky-control-height-standard); gap: var(--lucky-space-4); }
.bill-container-row-action.el-button { width: var(--lucky-space-24); min-width: var(--lucky-space-24); height: var(--lucky-space-24); padding: 0; }
.bill-container-row-action.el-button :deep(svg) { color: var(--lucky-color-neutral-secondary); }
.bill-container-row-action.el-button.is-text:not(.is-disabled):hover { background-color: var(--lucky-color-brand-extralight); }
.bill-container-row-action.el-button:not(.is-disabled):hover :deep(svg) { color: var(--lucky-color-brand-primary); }
.bill-container-row-action.el-button.is-disabled :deep(svg) { color: var(--el-disabled-text-color); }
.bill-cargo-table-scroll { overflow-x: auto; padding: var(--lucky-space-12) var(--lucky-space-16); background: var(--lucky-color-neutral-border-extralight); }
.bill-cargo-table { width: 100%; --el-table-header-bg-color: var(--lucky-color-neutral-white); }
.bill-cargo-table :deep(.el-table__header .cell) { font-size: var(--lucky-font-size-t5); line-height: var(--lucky-line-height-t5); }
.bill-container-preview i { color: var(--lucky-color-status-danger-text); font-style: normal; }
@container (max-width: 640px) {
  .bill-container-preview__title { align-items: flex-start; flex-direction: column; }
  .bill-container-preview__totals { flex-wrap: wrap; }
}
</style>
