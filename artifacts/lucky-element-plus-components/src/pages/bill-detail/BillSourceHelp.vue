<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { Check, CircleHelp, Clock, FileText, Globe, Mail, PencilLine, Scan, SlidersHorizontal, UserRoundCog } from '@lucide/vue'
import { LuckyButton, LuckyPopover } from '../../components'

const visible = ref(false)
const trigger = ref<HTMLElement>()
const appendTo = ref<HTMLElement>()
onMounted(() => { appendTo.value = trigger.value?.closest<HTMLElement>('.bill-detail-pattern') ?? undefined })
const sources = [
  { name: '文件识别', icon: Scan }, { name: '标准模板', icon: FileText },
  { name: '历史复用', icon: Clock }, { name: '系统默认值', icon: SlidersHorizontal },
  { name: '客户默认值', icon: UserRoundCog }, { name: '船公司官网取值', icon: Globe },
  { name: '邮件内容识别', icon: Mail }, { name: '手动修改', icon: PencilLine },
]
</script>

<template>
  <span ref="trigger" class="bill-source-help-trigger" @keydown.esc.stop.prevent="visible = false">
    <LuckyPopover v-model:visible="visible" :trigger="['hover', 'focus']" placement="bottom-end" width="min(640px, calc(100vw - 32px))" :append-to="appendTo" :show-after="200" :hide-after="150" :popper-options="{ modifiers: [{ name: 'preventOverflow', options: { altAxis: true, padding: 16 } }] }">
      <template #reference><LuckyButton text class="bill-source-help__trigger" aria-label="提示帮助" title="提示帮助"><CircleHelp :size="14" /><span class="bill-detail-tool__label">提示帮助</span></LuckyButton></template>
      <ul class="bill-source-help">
        <li>字段取值有多个来源，可通过字段名前的图标快速辨别：
          <div class="bill-source-help__legend"><span v-for="source in sources" :key="source.name"><component :is="source.icon" :size="16" />{{ source.name }}</span></div>
        </li>
        <li>带勾的来源图标 <span class="bill-source-help__verified"><Scan :size="16" /><Check :size="10" /></span> 表示字段已完成核对；引用取值不会自动标记为已核对。</li>
        <li>点击字段名称查看不同来源的清洗值、原始值和处理时间；点击引用图标回填清洗值。已引用的来源可再次引用，覆盖当前字段值。</li>
        <li>黄色角标 <span class="bill-source-help__confidence" /> 表示 AI 识别置信度较低，请仔细核对。</li>
        <li>黄色字段名称 <span class="bill-source-help__conflict">收货人</span> 表示多源取值不一致，点击可查看并引用。</li>
      </ul>
    </LuckyPopover>
  </span>
</template>

<style scoped>
.bill-source-help-trigger .bill-source-help__trigger.el-button { color: var(--lucky-color-neutral-regular); }
.bill-source-help__trigger svg { color: var(--lucky-color-neutral-secondary); }
.bill-source-help { margin: 0; padding-left: var(--lucky-space-20); color: var(--lucky-color-neutral-primary); font-size: var(--lucky-font-size-t4); line-height: var(--lucky-line-height-t4); }
.bill-source-help > li + li { margin-top: var(--lucky-space-12); }
.bill-source-help__legend { display: flex; flex-wrap: wrap; gap: var(--lucky-space-8) var(--lucky-space-16); margin-top: var(--lucky-space-8); }
.bill-source-help__legend > span { display: inline-flex; align-items: center; gap: var(--lucky-space-8); }
.bill-source-help__legend svg { flex: none; color: var(--lucky-color-neutral-secondary); }
.bill-source-help__verified { position: relative; display: inline-flex; vertical-align: middle; color: var(--lucky-color-palette-success-primary); }
.bill-source-help__verified > svg + svg { position: absolute; right: -4px; bottom: -2px; background: var(--lucky-color-neutral-white); }
.bill-source-help__confidence { display: inline-block; border-top: var(--lucky-space-8) solid var(--lucky-color-palette-warning-primary); border-right: var(--lucky-space-8) solid transparent; }
.bill-source-help__conflict { color: var(--lucky-color-status-warning-text); }
</style>
