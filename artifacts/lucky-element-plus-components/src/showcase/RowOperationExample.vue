<script setup lang="ts">
import { computed, ref } from 'vue'
import { Box, Copy, ListPlus, UsersRound } from '@lucide/vue'
import { LuckyButton, LuckyForm, LuckyFormItem, LuckyInput } from '../components'
import BillRowOperationPopover from '../pages/bill-detail/BillRowOperationPopover.vue'
import BillSectionHeading from '../pages/bill-detail/BillSectionHeading.vue'

const fields = [{ key: 'name', label: '名称' }, { key: 'code', label: '代码' }] as const
const rows = ref([{ id: 1, name: '示例货物', code: 'SAMPLE-01' }, { id: 2, name: '', code: '' }])
let nextId = 3
const collapsed = ref<number[]>([])
const root = ref<HTMLElement>()
const operation = ref<'batch' | 'reference'>()
const anchor = ref<HTMLElement>()
const index = ref(0)
const targets = computed(() => rows.value.slice(index.value + 1))
function open(kind: 'batch' | 'reference', i: number, event: MouseEvent) {
  const trigger = event.currentTarget as HTMLElement
  index.value = i
  anchor.value = trigger
  operation.value = kind
}
function batch(copy: boolean, count: number) {
  const row = rows.value[index.value]!
  rows.value.splice(index.value + 1, 0, ...Array.from({ length: count }, () => ({ id: nextId++, name: copy ? row.name : '', code: copy ? row.code : '' })))
  operation.value = undefined
}
function reference(overwrite: boolean, keys: string[]) {
  const source = rows.value[index.value]!
  for (const target of targets.value) for (const { key } of fields) {
    if (keys.includes(key) && (overwrite || !target[key])) target[key] = source[key]
  }
  operation.value = undefined
}
function reset() {
  operation.value = undefined
  collapsed.value = []
  rows.value = [{ id: 1, name: '示例货物', code: 'SAMPLE-01' }, { id: 2, name: '', code: '' }]
}
</script>

<template>
  <article ref="root" class="demo-card row-operation-example">
    <span class="demo-label">分组标题与行操作浮层</span>
    <p class="demo-label__meta">点击图标打开浮层；批量数量可按 Enter 执行。Esc 只关浮层，焦点回到图标；点外部则保留新焦点。组内字段间距为 8px。</p>
    <BillSectionHeading title="静态标题"><template #icon><UsersRound :size="16" /></template><LuckyButton text @click="reset">重置示例</LuckyButton></BillSectionHeading>
    <LuckyForm label-width="60px" class="row-operation-example__form" @submit.prevent>
      <section v-for="(row, i) in rows" :key="row.id">
        <BillSectionHeading :title="'示例分组 ' + (i + 1)" :expanded="!collapsed.includes(row.id)" @toggle="collapsed = collapsed.includes(row.id) ? collapsed.filter(id => id !== row.id) : [...collapsed, row.id]">
          <template #icon><Box :size="16" /></template>
          <div class="row-operation-example__buttons">
            <LuckyButton text class="bill-container-row-action" aria-label="批量新增或复制" title="批量新增或复制" @click="open('batch', i, $event)"><ListPlus :size="16" /></LuckyButton>
            <LuckyButton text class="bill-container-row-action" aria-label="向下引用" title="向下引用" :disabled="i === rows.length - 1" @click="open('reference', i, $event)"><Copy :size="16" /></LuckyButton>
          </div>
        </BillSectionHeading>
        <div v-show="!collapsed.includes(row.id)" class="row-operation-example__fields">
          <LuckyFormItem v-for="field in fields" :key="field.key" :label="field.label"><LuckyInput v-model="row[field.key]" :aria-label="'示例分组 ' + (i + 1) + field.label" /></LuckyFormItem>
        </div>
      </section>
    </LuckyForm>
    <BillRowOperationPopover :operation="operation" :anchor="anchor" :append-to="root" unit="组" :max-amount="5" :fields="[...fields]"
      :target-count="targets.length" reference-label="分组" :target-label="'应用到下方 ' + targets.length + ' 组'"
      @close="operation = undefined" @batch="batch" @reference="reference" />
    <p class="demo-label__meta">复用 BillSectionHeading 与 BillRowOperationPopover；页面只传字段、数量、单位和目标范围。<a href="?review=list&amp;record=row-7#pattern-detail">查看 MSK 范式</a></p>
  </article>
</template>

<style scoped>
.row-operation-example { display: grid; gap: var(--lucky-space-8); }
.row-operation-example__form { display: grid; gap: var(--lucky-space-12); }
.row-operation-example__fields, .row-operation-example__buttons { display: flex; gap: var(--lucky-space-8); }
.row-operation-example__fields { flex-direction: column; }
.row-operation-example__fields :deep(.el-form-item) { margin-bottom: 0; }
.row-operation-example__buttons { gap: var(--lucky-space-4); }
</style>
