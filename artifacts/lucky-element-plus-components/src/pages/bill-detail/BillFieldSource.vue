<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { ArrowRightToLine, Clock, FileText, Globe, Link, Mail, PencilLine, Scan, SlidersHorizontal, UserRoundCog } from '@lucide/vue'
import { LuckyButton, LuckyPopover, LuckyTable, LuckyTableColumn, LuckyTooltip } from '../../components'
import type { BillFieldSource, BillSourceKind } from './bill-field-sources'

const props = defineProps<{ label: string; displayLabel?: string; sources: BillFieldSource[]; referenceDisabled?: boolean; referenceHint?: string; syncLabel?: string; defaultKind?: BillSourceKind; compare?: boolean }>()
const emit = defineEmits<{ reference: [BillFieldSource] }>()
const value = defineModel<string>('value', { required: true })
const sourceTypes = {
  file: { name: '文件识别', icon: Scan }, template: { name: '标准模板', icon: FileText },
  history: { name: '历史复用', icon: Clock }, system: { name: '系统默认值', icon: SlidersHorizontal },
  customer: { name: '客户默认值', icon: UserRoundCog }, carrier: { name: '船公司官网', icon: Globe },
  mail: { name: '邮件识别', icon: Mail }, manual: { name: '手动修改', icon: PencilLine },
} satisfies Record<BillSourceKind, { name: string; icon: unknown }>
const visible = ref(false)
const trigger = ref<HTMLElement | null>(null)
const content = ref<HTMLElement | null>(null)
const appendTo = ref<HTMLElement>()
onMounted(() => { appendTo.value = trigger.value?.closest<HTMLElement>('.bill-detail-pattern') ?? undefined })
const selectedId = ref(props.sources.find(record => record.cleaned === value.value)?.id)
const selected = computed(() => props.sources.find(record => record.id === selectedId.value && record.cleaned === value.value)
  ?? props.sources.find(record => record.cleaned === value.value))
const manuallyChanged = ref(false)
let pendingReference: BillFieldSource | undefined
watch([value, () => props.sources[0]], ([newValue, first], [oldValue, previousFirst]) => {
  const upstream = props.referenceDisabled ? props.sources.find(record => record.cleaned === newValue)
    : first !== previousFirst && first?.id.startsWith('adopted-') && first.cleaned === newValue ? first : undefined
  if (upstream) {
    selectedId.value = upstream.id
    manuallyChanged.value = false
  } else if (newValue !== oldValue) {
    manuallyChanged.value = newValue !== pendingReference?.cleaned
  }
  pendingReference = undefined
}, { flush: 'sync' })
const selectedKind = computed<BillSourceKind>(() => manuallyChanged.value ? 'manual' : selected.value?.kind ?? (props.sources.length && value.value !== props.sources[0]?.cleaned ? 'manual' : props.defaultKind ?? 'file'))
const conflict = computed(() => new Set(props.sources.map(record => record.cleaned)).size > 1)

async function close() {
  visible.value = false
  await nextTick()
  trigger.value?.querySelector('button')?.focus({ preventScroll: true })
}
function reference(record: BillFieldSource) {
  if (props.referenceDisabled) return
  if (props.compare) { emit('reference', record); void close(); return }
  selectedId.value = record.id
  manuallyChanged.value = false
  if (value.value !== record.cleaned) {
    // The parent returns the v-model value on its next render.
    pendingReference = record
    value.value = record.cleaned
    void nextTick(() => {
      if (pendingReference === record) pendingReference = undefined
    })
  }
  void close()
}
</script>

<template>
  <span ref="trigger" class="bill-field-source" @keydown.esc.stop.prevent="close">
    <LuckyPopover v-model:visible="visible" :persistent="false" trigger="click" placement="bottom-start" width="min(760px, calc(100vw - 32px))" :append-to="appendTo" :popper-options="{ modifiers: [{ name: 'preventOverflow', options: { altAxis: true, padding: 16 } }] }" popper-class="bill-source-popover" @after-enter="content?.focus({ preventScroll: true })">
      <template #reference>
        <LuckyButton text class="bill-field-source__trigger" :class="{ 'has-conflict': conflict }" :aria-label="`查看${label}来源`" :data-source="syncLabel ? 'sync' : selectedKind" data-verified="false" :title="syncLabel ?? `来源：${sourceTypes[selectedKind].name}；未核对`" @click.stop.prevent>
          <component :is="syncLabel ? Link : sourceTypes[selectedKind].icon" :size="14" />{{ displayLabel ?? label }}
        </LuckyButton>
      </template>
      <section ref="content" role="dialog" :aria-label="`${label}来源`" tabindex="-1" class="bill-source-content" @keydown.esc.stop.prevent="close">
        <p v-if="referenceDisabled" class="bill-source-content__hint">{{ referenceHint ?? '同收货人详情，取值随收货人详细信息同步。' }}</p>
        <LuckyTable :data="compare ? sources.filter(source => !source.id.startsWith('adopted-')) : sources" row-key="id" row-class-name="bill-source-record" border max-height="min(400px, calc(100vh - 192px))" empty-text="暂无来源记录" class="bill-source-table">
          <LuckyTableColumn label="字段来源" :width="132" :resizable="false" align="left">
            <template #default="{ row }">
              <span class="bill-source-record__source"><component :is="sourceTypes[row.kind as BillSourceKind].icon" :size="16" />{{ row.label ?? sourceTypes[row.kind as BillSourceKind].name }}</span>
            </template>
          </LuckyTableColumn>
          <LuckyTableColumn label="清洗值" :min-width="240" :resizable="false" align="left">
            <template #default="{ row }">
              <div class="bill-source-record__cleaned">
                <LuckyButton text :disabled="referenceDisabled" :aria-label="row.label ? '引用清洗值：' + row.label : '引用清洗值'" title="引用清洗值" @click="reference(row)"><ArrowRightToLine :size="16" /></LuckyButton>
                <LuckyTooltip placement="top" :show-after="300" :append-to="appendTo">
                  <template #content><span class="bill-source-record__full-value">{{ row.cleaned || '（空值）' }}</span></template>
                  <span class="bill-source-record__value" data-source-value="cleaned">{{ row.cleaned || '（空值）' }}</span>
                </LuckyTooltip>
              </div>
            </template>
          </LuckyTableColumn>
          <LuckyTableColumn label="原始值" :min-width="220" :resizable="false" align="left">
            <template #default="{ row }">
              <LuckyTooltip placement="top" :show-after="300" :append-to="appendTo">
                <template #content><span class="bill-source-record__full-value">{{ row.original || '（空值）' }}</span></template>
                <span class="bill-source-record__value bill-source-record__original">{{ row.original || '（空值）' }}</span>
              </LuckyTooltip>
            </template>
          </LuckyTableColumn>
          <LuckyTableColumn label="处理时间" :width="112" :resizable="false" align="left">
            <template #default="{ row }"><span class="bill-source-record__time"><span>{{ row.processedAt.split(' ')[0] }}</span><span>{{ row.processedAt.split(' ')[1] }}</span></span></template>
          </LuckyTableColumn>
        </LuckyTable>
      </section>
    </LuckyPopover>
  </span>
</template>

<style scoped>
.bill-field-source { display: inline-flex; min-width: 0; }
.bill-field-source .bill-field-source__trigger.el-button { justify-content: flex-start; text-align: left; height: var(--lucky-space-24); padding: 0; font-weight: var(--lucky-font-weight-regular); color: var(--lucky-color-neutral-regular); }
.bill-field-source .bill-field-source__trigger.el-button.has-conflict { color: var(--lucky-color-status-warning-text); }
.bill-field-source__trigger :deep(> span) { display: inline-flex; align-items: center; gap: var(--lucky-space-8); }
.bill-field-source__trigger svg { flex: none; color: var(--lucky-color-neutral-secondary); }
.bill-source-content { color: var(--lucky-color-neutral-primary); outline: none; }
.bill-source-record__source, .bill-source-record__cleaned { display: flex; align-items: center; justify-content: flex-start; gap: var(--lucky-space-8); }
.bill-source-record__source svg { flex: none; color: var(--lucky-color-neutral-secondary); }
.bill-source-content__hint { color: var(--lucky-color-neutral-secondary); font-size: var(--lucky-font-size-t5); }
.bill-source-record__time { display: flex; flex-direction: column; line-height: var(--lucky-line-height-t4); white-space: nowrap; }
.bill-source-record__cleaned > .el-button { flex: none; width: var(--lucky-space-24); height: var(--lucky-space-24); padding: 0; color: var(--lucky-color-brand-primary); }
.bill-source-record__cleaned > .el-button.is-disabled { color: var(--lucky-color-neutral-placeholder); }
.bill-source-record__value { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; white-space: pre-wrap; overflow-wrap: anywhere; line-height: var(--lucky-line-height-t4); }
.bill-source-record__original { color: var(--lucky-color-neutral-regular); }
.bill-source-record__full-value { display: block; max-width: min(480px, calc(100vw - 64px)); max-height: 320px; overflow: auto; white-space: pre-wrap; overflow-wrap: anywhere; }
</style>
