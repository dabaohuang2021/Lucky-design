<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { ElConfigProvider, ElOption } from 'element-plus'
import type { FormRules } from 'element-plus'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import { ArrowLeft, Plus } from '@lucide/vue'
import { LuckyButton, LuckyDialog, LuckyEmpty, LuckyForm, LuckyFormItem, LuckyInput, LuckySelect, LuckyTable, LuckyTableColumn } from '../components'

type Task = { id: number; name: string; region: string; note: string }
const rows = ref<Task[]>([])
const editing = ref(false)
const editingId = ref<number | null>(null)
const form = ref<InstanceType<typeof LuckyForm>>()
const draft = reactive({ name: '', region: '', note: '' })
const baseline = ref('')
const dirty = computed(() => editing.value && JSON.stringify(draft) !== baseline.value)
const confirmOpen = ref(false)
const leaveOpen = ref(false)
const notice = ref('')
const heading = ref<HTMLElement>()
const newButton = ref<HTMLElement>()
let returnFocus: HTMLElement | null = null
let nextId = 1
const regions: Record<string, string> = { east: '华东区域', south: '华南区域', north: '华北区域' }
const rules: FormRules = {
  name: [{ required: true, whitespace: true, message: '请输入任务名称', trigger: 'blur' }, { max: 40, message: '任务名称最多 40 个字符', trigger: 'blur' }],
  region: [{ required: true, message: '请选择业务区域', trigger: 'change' }],
}
async function openEditor(row?: Task) {
  returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
  editingId.value = row?.id ?? null
  Object.assign(draft, { name: row?.name ?? '', region: row?.region ?? '', note: row?.note ?? '' })
  baseline.value = JSON.stringify(draft)
  notice.value = ''
  editing.value = true
  await nextTick()
  heading.value?.focus()
}
async function showList() {
  editing.value = false
  leaveOpen.value = false
  await nextTick()
  if (returnFocus?.isConnected) returnFocus.focus()
  else newButton.value?.querySelector('button')?.focus()
}
function requestLeave() {
  if (confirmOpen.value || leaveOpen.value) return
  if (dirty.value) leaveOpen.value = true
  else void showList()
}
async function requestSave() {
  const valid = await form.value!.validate().catch(() => false)
  if (valid) confirmOpen.value = true
}
async function save() {
  const value = { id: editingId.value ?? nextId++, name: draft.name.trim(), region: draft.region, note: draft.note.trim() }
  if (editingId.value === null) rows.value.push(value)
  else rows.value = rows.value.map(row => row.id === value.id ? value : row)
  baseline.value = JSON.stringify(draft)
  confirmOpen.value = false
  notice.value = `已保存“${value.name}”，仅在本次演示中保留。`
  await nextTick()
  await showList()
}
function escape(event: KeyboardEvent) {
  if (event.key !== 'Escape' || !editing.value || event.defaultPrevented || event.target instanceof Element && event.target.closest('.el-dialog, .el-popper')) return
  requestLeave()
}
function beforeUnload(event: BeforeUnloadEvent) {
  if (dirty.value) { event.preventDefault(); event.returnValue = '' }
}
onMounted(() => { window.addEventListener('keydown', escape); window.addEventListener('beforeunload', beforeUnload) })
onBeforeUnmount(() => { window.removeEventListener('keydown', escape); window.removeEventListener('beforeunload', beforeUnload) })
</script>

<template>
  <ElConfigProvider :locale="zhCn">
    <div class="lucky-theme integration-demo">
      <header class="demo-header"><strong>Lucky design</strong><span>接入演示</span><a v-if="!editing" href="/#overview">返回展示站</a></header>
      <main>
        <header class="demo-title"><div><h1 ref="heading" tabindex="-1">{{ editing ? (editingId === null ? '新建任务' : '编辑任务') : '任务列表' }}</h1><p>本地演示：新建、校验、确认保存、查看与编辑；刷新后恢复为空列表。</p></div><span v-if="!editing" ref="newButton"><LuckyButton type="primary" @click="openEditor()"><Plus :size="16" />新建任务</LuckyButton></span><LuckyButton v-else @click="requestLeave"><ArrowLeft :size="16" />返回列表</LuckyButton></header>
        <p v-if="notice" class="demo-notice" role="status">{{ notice }}</p>
        <section v-if="!editing" aria-label="已保存任务" class="demo-panel">
          <LuckyTable :data="rows" row-key="id">
            <LuckyTableColumn prop="name" label="任务名称" min-width="220" />
            <LuckyTableColumn label="业务区域" width="180"><template #default="{ row }">{{ regions[row.region] }}</template></LuckyTableColumn>
            <LuckyTableColumn prop="note" label="备注" min-width="260" show-overflow-tooltip />
            <LuckyTableColumn label="操作" width="100"><template #default="{ row }"><LuckyButton link type="primary" :aria-label="`编辑任务：${row.name}`" @click="openEditor(row)">编辑</LuckyButton></template></LuckyTableColumn>
            <template #empty><LuckyEmpty description="暂无任务，点击“新建任务”开始演示" /></template>
          </LuckyTable>
        </section>
        <section v-else aria-label="任务编辑" class="demo-panel demo-editor">
          <LuckyForm ref="form" :model="draft" :rules="rules" label-position="top" @submit.prevent="requestSave">
            <LuckyFormItem label="任务名称" prop="name"><LuckyInput v-model="draft.name" placeholder="请输入任务名称" maxlength="40" show-word-limit aria-label="任务名称" /></LuckyFormItem>
            <LuckyFormItem label="业务区域" prop="region"><LuckySelect v-model="draft.region" clearable placeholder="请选择业务区域" aria-label="业务区域"><ElOption v-for="(label, value) in regions" :key="value" :value="value" :label="label" /></LuckySelect></LuckyFormItem>
            <LuckyFormItem label="备注" prop="note"><LuckyInput v-model="draft.note" type="textarea" :rows="4" maxlength="200" show-word-limit placeholder="选填，补充任务说明" aria-label="备注" /></LuckyFormItem>
            <div class="demo-actions"><LuckyButton @click="requestLeave">取消</LuckyButton><LuckyButton type="primary" native-type="submit">保存</LuckyButton></div>
          </LuckyForm>
        </section>
      </main>
      <LuckyDialog v-model="confirmOpen" title="确认保存任务" width="440px" :close-on-click-modal="false">
        <dl class="demo-summary"><dt>任务名称</dt><dd>{{ draft.name.trim() }}</dd><dt>业务区域</dt><dd>{{ regions[draft.region] }}</dd><dt>备注</dt><dd>{{ draft.note.trim() || '未填写' }}</dd></dl>
        <template #footer><div class="demo-actions"><LuckyButton @click="confirmOpen = false">继续编辑</LuckyButton><LuckyButton type="primary" @click="save">确认保存</LuckyButton></div></template>
      </LuckyDialog>
      <LuckyDialog v-model="leaveOpen" title="放弃未保存的修改？" width="440px" :close-on-click-modal="false"><p>离开后本次修改不会保存。</p><template #footer><div class="demo-actions"><LuckyButton @click="leaveOpen = false">继续编辑</LuckyButton><LuckyButton type="primary" @click="showList">放弃修改</LuckyButton></div></template></LuckyDialog>
    </div>
  </ElConfigProvider>
</template>

<style>
body { margin: 0; }
.integration-demo { min-height: 100vh; background: var(--lucky-color-neutral-border-extralight); color: var(--lucky-color-neutral-primary); font: var(--lucky-font-size-body)/var(--lucky-line-height-body) var(--lucky-font-family-sans); }
.integration-demo * { box-sizing: border-box; }
.demo-header { display: flex; align-items: center; gap: var(--lucky-space-16); height: var(--lucky-layout-nav-height); padding-inline: var(--lucky-space-24); background: var(--lucky-color-neutral-white); border-bottom: var(--lucky-border-width) solid var(--lucky-border-color-weak); }
.demo-header span, .demo-title p { color: var(--lucky-color-neutral-regular); }
.demo-header a { margin-left: auto; color: var(--lucky-color-brand-primary); text-decoration: none; }
.integration-demo main { max-width: 1248px; margin-inline: auto; padding: var(--lucky-space-32) var(--lucky-space-24); }
.demo-title { display: flex; align-items: center; justify-content: space-between; gap: var(--lucky-space-24); margin-bottom: var(--lucky-space-24); }
.demo-title h1 { margin: 0; font-size: var(--lucky-font-size-h4); line-height: var(--lucky-line-height-h4); font-weight: var(--lucky-font-weight-h4); }
.demo-title p { margin: var(--lucky-space-8) 0 0; }
.demo-panel { border: var(--lucky-border-width) solid var(--lucky-border-color-weak); border-radius: var(--lucky-radius-medium); background: var(--lucky-color-neutral-white); padding: var(--lucky-space-24); }
.demo-editor form { max-width: 600px; }
.demo-actions { display: flex; justify-content: flex-end; gap: var(--lucky-space-16); }
.demo-editor .demo-actions { margin-top: var(--lucky-space-24); }
.integration-demo .el-button > span { gap: var(--lucky-space-8); }
.integration-demo .el-button + .el-button { margin-left: 0; }
.demo-notice { color: var(--lucky-color-neutral-regular); margin: 0 0 var(--lucky-space-16); }
.demo-summary { display: grid; grid-template-columns: 80px minmax(0, 1fr); gap: var(--lucky-space-12); margin: 0; }
.demo-summary dt { color: var(--lucky-color-neutral-regular); }
.demo-summary dd { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; }
</style>
