<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { ElOption } from 'element-plus'
import { RotateCcw } from '@lucide/vue'
import { LuckyButton, LuckyFormItem, LuckySelect } from './index'
import ShowcaseCode from './ShowcaseCode.vue'

const options = [
  { value: 'ningbo', label: '宁波 · NINGBO' },
  { value: 'shanghai', label: '上海 · SHANGHAI' },
  { value: 'singapore', label: '新加坡 · SINGAPORE' },
  { value: 'unavailable', label: '暂不可用港口', disabled: true },
]
const state = reactive({ single: '', multiple: [] as string[], large: '', compact: '', required: '', disabled: 'ningbo' })
const validated = ref(false)
const announcement = ref('')
const formPort = ref('')
const filterPort = ref('')
const filterDisplay = computed(() => filterPort.value ? `起运港：${options.find(item => item.value === filterPort.value)?.label ?? filterPort.value}` : '起运港')
const filterCode = `<script setup lang="ts">
import { computed, ref } from 'vue'
import { ElOption } from 'element-plus'
import { LuckySelect } from './components'
const port = ref('')
const ports = [
  { value: 'ningbo', label: '宁波 · NINGBO' },
  { value: 'shanghai', label: '上海 · SHANGHAI' },
]
const display = computed(() => port.value
  ? '起运港：' + ports.find(item => item.value === port.value)?.label
  : '起运港')
<` + `/script>

<template>
  <LuckySelect v-model="port" clearable placeholder="起运港"
    aria-label="起运港筛选" :data-display="display"
    class="pattern-filter-select" :class="{ 'pattern-filter--active': port }">
    <template #label="{ label }">起运港：{{ label }}</template>
    <ElOption v-for="item in ports" :key="item.value" v-bind="item" />
  </LuckySelect>
</template>`
const code = `<script setup lang="ts">
import { ref } from 'vue'
import { ElOption } from 'element-plus'
import { LuckySelect } from './components'
const port = ref('')
const ports = [
  { value: 'ningbo', label: '宁波 · NINGBO' },
  { value: 'shanghai', label: '上海 · SHANGHAI' },
]
<` + `/script>

<template>
  <LuckySelect v-model="port" clearable filterable
    aria-label="起运港" placeholder="请选择起运港" style="width: 320px">
    <ElOption v-for="item in ports" :key="item.value"
      :value="item.value" :label="item.label" />
  </LuckySelect>
</template>`
function reset() {
  Object.assign(state, { single: '', multiple: [], large: '', compact: '', required: '', disabled: 'ningbo' })
  validated.value = false
  formPort.value = ''
  filterPort.value = ''
  announcement.value = '选择器示例已重置'
}

</script>

<template>
  <section id="component-select" class="select-showcase" aria-labelledby="select-title">
    <header class="select-showcase__heading">
      <div><p class="section-kicker">04 / COMPONENTS</p><h2 id="select-title">选择器</h2><p>从已知选项中选择值。默认使用标准 32px；多选用于可同时成立的选项。</p></div>
      <LuckyButton text aria-label="重置选择器示例" @click="reset"><RotateCcw :size="16" />重置</LuckyButton>
    </header>
    <div class="select-showcase__examples">
      <div><h3>单选</h3><label for="select-demo-single">起运港</label><LuckySelect id="select-demo-single" v-model="state.single" clearable filterable aria-label="标准选择器" placeholder="请选择起运港"><ElOption v-for="item in options" :key="item.value" v-bind="item" /></LuckySelect></div>
      <div><h3>多选</h3><label for="select-demo-multiple">适用港口</label><LuckySelect id="select-demo-multiple" v-model="state.multiple" multiple clearable filterable aria-label="标准多选选择器" placeholder="请选择适用港口"><ElOption v-for="item in options" :key="item.value" v-bind="item" /></LuckySelect></div>
    </div>
    <div class="select-showcase__context"><strong>表单选择与列表筛选</strong>
      <div class="select-showcase__examples">
        <div><h3>填写字段</h3><label for="select-context-form">起运港</label><LuckySelect id="select-context-form" v-model="formPort" clearable filterable aria-label="表单对照选择器" placeholder="请选择起运港"><ElOption v-for="item in options" :key="item.value" v-bind="item" /></LuckySelect><p>固定控件宽度，未填写时显示占位提示。</p></div>
        <div><h3>缩小列表范围</h3><div class="select-showcase__filter-stage"><LuckySelect v-model="filterPort" clearable aria-label="筛选对照选择器" placeholder="起运港" :data-display="filterDisplay" class="pattern-filter-select" :class="{ 'pattern-filter--active': filterPort }"><template #label="{ label }">起运港：{{ label }}</template><ElOption v-for="item in options" :key="item.value" v-bind="item" /></LuckySelect></div><p>名称使用正文字色；选中后展示名称与值，宽度随内容变化。</p></div>
      </div>
      <a href="#patterns">查看列表筛选组合 →</a>
    </div>
    <details><summary>尺寸与边界状态</summary>
      <div class="select-showcase__examples select-showcase__boundaries">
        <div><h3>大尺寸 · 40px</h3><LuckySelect v-model="state.large" size="large" aria-label="大尺寸选择器" placeholder="请选择起运港"><ElOption v-for="item in options" :key="item.value" v-bind="item" /></LuckySelect></div>
        <div><h3>紧凑尺寸 · 28px</h3><LuckySelect v-model="state.compact" size="small" aria-label="紧凑选择器" placeholder="请选择起运港"><ElOption v-for="item in options" :key="item.value" v-bind="item" /></LuckySelect></div>
        <div><h3>禁用 · 固定状态示例</h3><LuckySelect v-model="state.disabled" disabled aria-label="禁用选择器"><ElOption v-for="item in options" :key="item.value" v-bind="item" /></LuckySelect></div>
        <div><h3>必填 · 可恢复的错误</h3><LuckyFormItem :error="validated && !state.required ? '请选择起运港' : ''"><LuckySelect v-model="state.required" clearable filterable aria-label="必填选择器" placeholder="请选择起运港"><ElOption v-for="item in options" :key="item.value" v-bind="item" /></LuckySelect></LuckyFormItem><LuckyButton @click="validated = true">校验</LuckyButton></div>
      </div>
      <p class="select-showcase__note">下拉选项固定 32px，左右内边距 16px；基础选择器点击边框沿用悬停色。仅在明确的高密度区域使用紧凑尺寸。</p>
    </details>
    <ShowcaseCode title="接入代码" description="需先加载 Lucky 主题与 Token；搜索和清空分别用 filterable 和 clearable 显式开启；单选清空默认写入空字符串，多选清空写入空数组。" :code="code" code-label="选择器 Vue 示例代码" />
    <ShowcaseCode title="筛选组合代码" description="这是页面组合，不是 LuckySelect 的内置变体。除主题与 Token 外，需复用 src/styles/app.css 中的 pattern-filter-select 与 pattern-filter--active 规则；仅复制模板不会获得筛选外观。" :code="filterCode" code-label="筛选组合 Vue 示例代码" />
    <span role="status" aria-live="polite" class="visually-hidden">{{ announcement }}</span>
  </section>
</template>

<style scoped>
.select-showcase { margin-top: var(--lucky-space-24); padding-block: var(--lucky-space-24); border-top: var(--lucky-border-width) solid var(--lucky-border-color-weak); }
.select-showcase__heading { display: flex; align-items: flex-start; justify-content: space-between; gap: var(--lucky-space-24); }
h2 { margin-top: var(--lucky-space-2); font-size: var(--lucky-font-size-h3); line-height: var(--lucky-line-height-h3); font-weight: var(--lucky-font-weight-h3); }
.select-showcase__heading > div > p:last-child { margin-top: var(--lucky-space-8); }
h2 code { margin-left: var(--lucky-space-8); font-size: var(--lucky-font-size-caption); font-weight: normal; color: var(--lucky-color-neutral-regular); }
p { max-width: 760px; color: var(--lucky-color-neutral-regular); }
.select-showcase__examples { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--lucky-space-16); padding-block: var(--lucky-space-24); }
.select-showcase__examples > div { min-width: 0; padding: var(--lucky-space-24); border: var(--lucky-border-width) solid var(--lucky-color-neutral-border-light); border-radius: var(--lucky-radius-medium); }
h3 { margin-bottom: var(--lucky-space-12); font-size: var(--lucky-font-size-h6); line-height: var(--lucky-line-height-h6); font-weight: var(--lucky-font-weight-h6); }
label { display: block; margin-bottom: var(--lucky-space-8); color: var(--lucky-color-neutral-regular); }
.el-select { width: 100%; max-width: 360px; }
.select-showcase__filter-stage { min-height: calc(var(--lucky-control-height-standard) + var(--lucky-line-height-t4) + var(--lucky-space-8)); display: flex; align-items: flex-end; }
.select-showcase__filter-stage .pattern-filter-select { width: max-content; max-width: 100%; }
.select-showcase__context { padding-block: 0 var(--lucky-space-16); }
.select-showcase__context p { margin-block: var(--lucky-space-8); }
a { color: var(--lucky-color-brand-primary); }
details:not(.showcase-code) { padding-inline: var(--lucky-space-16); border: var(--lucky-border-width) solid var(--lucky-color-neutral-border-light); border-radius: var(--lucky-radius-medium); }
summary { cursor: pointer; padding-block: var(--lucky-space-16); font-weight: 500; }
.select-showcase__note { margin-bottom: var(--lucky-space-16); }
</style>
