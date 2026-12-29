<script setup lang="ts">
import { computed, ref, shallowRef, reactive, onBeforeUnmount, onMounted, defineAsyncComponent, watch } from 'vue'
import { ElMessage, ElOption, ElMessageBox } from 'element-plus'
import type { Editor } from '@tiptap/vue-3'
import { Undo2, Redo2, Eraser, Bold, Italic, Underline, List, ListOrdered, AlignLeft, AlignCenter, AlignRight, Link, ImagePlus, X, Paperclip, Eye } from '@lucide/vue'
import { LuckyButton, LuckyDialog, LuckyForm, LuckyFormItem, LuckyInput, LuckyRadio, LuckyRadioGroup, LuckySelect, LuckyTooltip, LuckyTable, LuckyTableColumn } from '../../components'

const props = defineProps<{ bill: string; appendTo?: HTMLElement; issues?: string[]; readonly?: boolean }>()
const recordsRoot = ref<HTMLElement>()
const PatternPdfPreview = defineAsyncComponent(() => import('../../components/PatternPdfPreview.vue'))
const EditorContent = defineAsyncComponent(() => import('@tiptap/vue-3').then(module => module.EditorContent))
const preview = ref<Attachment>()
const previewOpen = ref(false)
const records = [
  { id: 'PRE-1792', type: '草稿件', time: '2026-11-30 12:21:13', file: 'bill-preview.pdf' },
  { id: 'PRE-1692', type: '预览件', time: '2026-11-20 15:44:21', file: 'shipping-instruction.pdf' },
  { id: 'PRE-1691', type: '预览件', time: '2026-11-20 15:35:47', file: 'booking-confirmation.pdf' },
]
const emit = defineEmits<{ count: [value: number] }>()
onMounted(() => emit('count', records.length))
const open = ref(false)
const activeRecord = ref(records[0]!)
const showCc = ref(false)
const fontSize = ref('14px')
const ink = ref('var(--lucky-color-neutral-primary)')
const draft = reactive({ mail: 'original', sender: 'operations@lucky.example', to: ['customer@lucky.example'], cc: [] as string[], template: 'confirmation', subject: '' })
type Attachment = { name: string; url: string; local?: boolean; size?: number }
const attachments = ref<Attachment[]>([])
const upload = ref<HTMLInputElement>()
const errors = reactive<Record<string, string>>({})
const notice = ref('')
let baseline = ''
const editorRevision = ref(0)
const editor = shallowRef<Editor>()
let editorLoading: Promise<void> | undefined
let disposed = false
function ensureEditor() {
  if (editor.value) return Promise.resolve()
  if (!editorLoading) editorLoading = Promise.all([
    import('@tiptap/vue-3'), import('@tiptap/starter-kit'), import('@tiptap/extension-text-style'),
    import('@tiptap/extension-text-align'), import('@tiptap/extension-image'),
  ]).then(([vue, starter, styles, align, image]) => {
    if (disposed) return
    editor.value = new vue.Editor({ extensions: [starter.default, styles.TextStyle, styles.Color, styles.FontSize, align.default.configure({ types: ['heading', 'paragraph'] }), image.default], content: '', onTransaction: () => { editorRevision.value++ }, editorProps: { attributes: { 'aria-label': '回复内容', role: 'textbox', 'aria-multiline': 'true' } } })
  }).catch(error => { editorLoading = undefined; throw error })
  return editorLoading
}
const snapshot = () => { void editorRevision.value; return JSON.stringify({ ...draft, attachments: attachments.value.map(a => a.name), body: editor.value?.getHTML() }) }
const changed = computed(() => snapshot() !== baseline)
watch(snapshot, () => {
  notice.value = ''
  const current = validationErrors()
  Object.keys(errors).forEach(key => { if (!current[key]) delete errors[key] })
}, { flush: 'sync' })
function templateValues() {
  const templates = {
    confirmation: { subject: `【补料信息确认-请尽快处理】${props.bill} 提单补料资料`, body: '<p>Dear Customer,</p><p>附件为该提单草稿件，请确认附件内容是否有误。如内容无误，请直接回复“确认无误”；如有修改，请在回复中注明具体修改内容，我们将同步更新并再次与您确认。谢谢。</p>' },
    missing: { subject: `【补料信息补充-请尽快处理】${props.bill} 提单补料资料`, body: '<p>Dear Customer,</p><p>以下字段缺少信息，请补充后回复此邮件：</p><p>请在回复中注明提单号及对应字段内容，谢谢。</p>' },
    correction: { subject: `【补料信息修正-请尽快处理】${props.bill} 提单补料资料`, body: '<p>Dear Customer,</p><p>以下字段信息有误，暂时无法提交，请核对并提供修正内容：</p><p>请在回复中注明提单号及对应字段内容，谢谢。</p>' },
  }
  const selected = templates[draft.template as keyof typeof templates] ?? templates.confirmation
  draft.subject = selected.subject
  const issues = (props.issues ?? []).map(value => `<li>${value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')}</li>`).join('')
  const body = issues ? `<p>Dear Customer,</p><p>以下提单资料缺失或有误，请核对并补充：</p><ul>${issues}</ul><p>请回复此邮件提供对应字段内容，谢谢。</p>` : selected.body
  editor.value?.commands.setContent(body)
}
async function contact(row: typeof records[number]) {
  try { await ensureEditor() } catch { ElMessage({ message: '邮件编辑器加载失败，请重试', type: 'error', customClass: 'lucky-theme', appendTo: props.appendTo ?? recordsRoot.value }); return }
  if (disposed) return
  activeRecord.value = row
  showCc.value = true
  Object.assign(draft, { mail: 'original', sender: 'operations@lucky.example', to: ['customer@lucky.example'], cc: [], template: 'confirmation' })
  releaseFiles()
  attachments.value = [{ name: `${row.id}-${row.type}.pdf`, url: `/demo-mail/${row.file}` }]
  const attachment = attachments.value[0]!
  void fetch(attachment.url, { method: 'HEAD' }).then(response => {
    const size = Number(response.headers.get('content-length'))
    if (response.ok && size > 0 && attachments.value[0]?.url === attachment.url) attachments.value[0]!.size = size
  }).catch(() => { /* File size is optional when unavailable. */ })
  templateValues()
  Object.keys(errors).forEach(key => delete errors[key]); notice.value = ''
  baseline = snapshot(); open.value = true
}
async function openComposer() {
  await contact(records[0]!)
  if (!editor.value || disposed) return
  releaseFiles(); attachments.value = []
  draft.template = 'missing'
  templateValues()
  baseline = snapshot()
}
defineExpose({ openComposer })
const discardOpen = ref(false)
function close() {
  if (changed.value) { discardOpen.value = true; return }
  open.value = false
}
function discardMail() {
  discardOpen.value = false
  open.value = false
}

function releaseFiles() { attachments.value.filter(a => a.local).forEach(a => URL.revokeObjectURL(a.url)) }
onBeforeUnmount(() => { disposed = true; releaseFiles(); editor.value?.destroy() })
function removeFile(index: number) { const file = attachments.value[index]; if (file?.local) URL.revokeObjectURL(file.url); attachments.value.splice(index, 1) }
function previewFile(file: Attachment) { preview.value = file; previewOpen.value = true }
function addFiles(event: Event) {
  const input = event.target as HTMLInputElement
  for (const file of Array.from(input.files || [])) {
    if (file.size > 50 * 1024 * 1024) { notice.value = `${file.name} 超过 50MB，未添加`; continue }
    if (!attachments.value.some(a => a.name === file.name)) attachments.value.push({ name: file.name, url: URL.createObjectURL(file), local: true, size: file.size })
  }
  input.value = ''
}
function validationErrors() {
  const result: Record<string, string> = {}
  const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!draft.to.length || draft.to.some(v => !email.test(v.trim()))) result.to = '请填写有效的收件人邮箱'
  if (draft.cc.some(v => !email.test(v.trim()))) result.cc = '请填写有效的抄送人邮箱'
  if (!draft.subject.trim() || draft.subject.length > 200) result.subject = '邮件主题不能为空且不能超过200字'
  if (!editor.value?.getText().trim()) result.body = '回复内容不能为空'
  if (!draft.mail || !draft.sender || !draft.template) result.mail = '请选择回复邮件、发件人和模板'
  return result
}
function validate() {
  Object.keys(errors).forEach(key => delete errors[key]); notice.value = ''
  draft.to = [...new Set(draft.to.map(v => v.trim()))]; draft.cc = [...new Set(draft.cc.map(v => v.trim()))]
  Object.assign(errors, validationErrors())
  if (!Object.keys(errors).length) notice.value = '校验通过，尚未接入邮件发送。草稿已保留在当前弹窗。'
}
async function insertLink() {
  try { const { value } = await ElMessageBox.prompt('请输入 https:// 或 http:// 链接', '插入链接', { inputPattern: /^https?:\/\//, inputErrorMessage: '请输入有效链接', customClass: 'lucky-theme', appendTo: props.appendTo ?? recordsRoot.value }); editor.value?.chain().focus().extendMarkRange('link').setLink({ href: value }).run() } catch { /* cancelled */ }
}
async function insertImage() {
  try { const { value } = await ElMessageBox.prompt('请输入图片 https:// 地址', '插入图片', { inputPattern: /^https:\/\//, inputErrorMessage: '请输入有效图片地址', customClass: 'lucky-theme', appendTo: props.appendTo ?? recordsRoot.value }); editor.value?.chain().focus().setImage({ src: value }).run() } catch { /* cancelled */ }
}
const tools = [
  { name: '撤销', icon: Undo2, run: () => editor.value?.chain().focus().undo().run() },
  { name: '重做', icon: Redo2, run: () => editor.value?.chain().focus().redo().run() },
  { name: '清除格式', icon: Eraser, run: () => editor.value?.chain().focus().unsetAllMarks().clearNodes().run() },
  { name: '加粗', icon: Bold, run: () => editor.value?.chain().focus().toggleBold().run() },
  { name: '斜体', icon: Italic, run: () => editor.value?.chain().focus().toggleItalic().run() },
  { name: '下划线', icon: Underline, run: () => editor.value?.chain().focus().toggleUnderline().run() },
  { name: '无序列表', icon: List, run: () => editor.value?.chain().focus().toggleBulletList().run() },
  { name: '有序列表', icon: ListOrdered, run: () => editor.value?.chain().focus().toggleOrderedList().run() },
  ...[{ name: '左对齐', icon: AlignLeft, value: 'left' }, { name: '居中', icon: AlignCenter, value: 'center' }, { name: '右对齐', icon: AlignRight, value: 'right' }].map(t => ({ ...t, run: () => editor.value?.chain().focus().setTextAlign(t.value).run() })),
  { name: '插入图片', icon: ImagePlus, run: insertImage }, { name: '插入链接', icon: Link, run: insertLink },
]
const toolGroups = [tools.slice(0, 3), tools.slice(3, 6), tools.slice(6, 11), tools.slice(11)]
const activeMarks: Record<string, string | Record<string, string>> = { 加粗: 'bold', 斜体: 'italic', 下划线: 'underline', 无序列表: 'bulletList', 有序列表: 'orderedList', 左对齐: { textAlign: 'left' }, 居中: { textAlign: 'center' }, 右对齐: { textAlign: 'right' } }
function toolActive(name: string) { void editorRevision.value; const mark = activeMarks[name]; return mark ? !!editor.value?.isActive(mark) : false }
const colors = [
  { name: '正文', token: '--lucky-color-neutral-primary' }, { name: '辅助', token: '--lucky-color-neutral-regular' },
  { name: '品牌', token: '--lucky-color-brand-primary' }, { name: '危险', token: '--lucky-color-palette-danger-primary' },
  { name: '成功', token: '--lucky-color-status-success-text' },
]
function setInk(token: string) {
  const value = getComputedStyle(document.documentElement).getPropertyValue(token).trim()
  ink.value = `var(${token})`
  editor.value?.chain().focus().setColor(value).run()
}
</script>

<template>
  <div ref="recordsRoot" class="bill-preview-records">
    <LuckyTable :data="records" stripe row-key="id" row-class-name="bill-preview-record" class="bill-preview-records__table">
      <LuckyTableColumn prop="id" label="流水号" width="108" />
      <LuckyTableColumn prop="type" label="文件类型" width="88" />
      <LuckyTableColumn prop="time" label="提交时间" width="164"><template #default="{ row }"><time class="bill-preview-record__time">{{ row.time }}</time></template></LuckyTableColumn>
      <LuckyTableColumn label="状态" width="64"><template #default>正常</template></LuckyTableColumn>
      <LuckyTableColumn label="异常原因" min-width="88"><template #default>—</template></LuckyTableColumn>
      <LuckyTableColumn label="比对状态" min-width="88"><template #default>—</template></LuckyTableColumn>
      <LuckyTableColumn label="操作" width="144" fixed="right" align="center"><template #default="{ row }"><div class="bill-preview-records__actions"><a :href="`/demo-mail/${row.file}`" :download="`${row.id}-${row.type}.pdf`">下载</a><LuckyButton v-if="!readonly" link type="primary" @click="contact(row)">联系客户</LuckyButton></div></template></LuckyTableColumn>
    </LuckyTable>
  </div>
  <LuckyDialog v-model="open" title="回复邮件" width="min(880px, calc(100vw - 32px))" top="4vh" :append-to="props.appendTo ?? recordsRoot" :close-on-click-modal="false" :close-on-press-escape="false" :before-close="close" class="bill-reply-dialog" @keydown.esc.stop.prevent="close()">
    <LuckyForm label-width="96px" class="bill-reply-form">
      <LuckyFormItem label="回复邮件" :error="errors.mail"><LuckySelect value-on-clear="" clearable filterable v-model="draft.mail" :append-to="props.appendTo ?? recordsRoot" aria-label="选择回复邮件"><ElOption value="original" :label="`${bill} · 提单补料资料`" /><ElOption value="accepted" label="【工单受理】提单补料资料" /><ElOption value="received" label="【工单已接收】提单补料资料" /></LuckySelect></LuckyFormItem>
      <LuckyFormItem label="发件人"><LuckyRadioGroup v-model="draft.sender" aria-label="发件人账号"><LuckyRadio value="operations@lucky.example">公共账号：operations@lucky.example</LuckyRadio></LuckyRadioGroup></LuckyFormItem>
      <LuckyFormItem label="收件人" :error="errors.to"><div class="bill-reply-address"><LuckySelect clearable :append-to="props.appendTo ?? recordsRoot" v-model="draft.to" multiple filterable allow-create default-first-option placeholder="输入邮箱并回车添加"><ElOption value="customer@lucky.example" label="customer@lucky.example" /></LuckySelect><LuckyButton v-if="!showCc" link @click="showCc = true">抄送</LuckyButton></div></LuckyFormItem>
      <LuckyFormItem v-if="showCc || draft.cc.length" label="抄送人" :error="errors.cc"><LuckySelect clearable :append-to="props.appendTo ?? recordsRoot" v-model="draft.cc" multiple filterable allow-create default-first-option placeholder="输入邮箱并回车添加" /></LuckyFormItem>
      <LuckyFormItem label="回复模板" :error="errors.template"><LuckySelect value-on-clear="" clearable filterable v-model="draft.template" :append-to="props.appendTo ?? recordsRoot" aria-label="回复模板" @change="templateValues"><ElOption value="confirmation" label="补料信息确认" /><ElOption value="missing" label="缺失信息补充" /><ElOption value="correction" label="错误信息修正" /></LuckySelect></LuckyFormItem>
      <LuckyFormItem label="主题" :error="errors.subject"><LuckyInput v-model="draft.subject" maxlength="200" show-word-limit /></LuckyFormItem>
      <LuckyFormItem label="附件"><div class="bill-reply-files"><div v-for="(file, index) in attachments" :key="file.url" class="bill-reply-file"><span class="bill-reply-file__type">{{ file.name.split('.').pop()?.toUpperCase() }}</span><a :href="file.url" :download="file.name">{{ file.name }}</a><small v-if="file.size">{{ (file.size / 1024).toFixed(1) }} KB</small><LuckyButton text :title="`预览${file.name}`" :aria-label="`预览${file.name}`" @click="previewFile(file)"><Eye :size="16" /></LuckyButton><LuckyButton text :title="`移除${file.name}`" :aria-label="`移除${file.name}`" @click="removeFile(index)"><X :size="16" /></LuckyButton></div><div class="bill-reply-files__heading"><LuckyButton link type="primary" @click="upload?.click()"><Paperclip :size="16" />添加附件</LuckyButton><span>单个文件 ≤ 50MB</span><input ref="upload" type="file" multiple hidden @change="addFiles"></div></div></LuckyFormItem>
      <LuckyFormItem label="正文" :error="errors.body"><div class="bill-reply-editor"><div class="bill-reply-editor__toolbar"><div v-for="(group, index) in toolGroups" :key="index" class="bill-reply-editor__group"><LuckyTooltip v-for="tool in group" :key="tool.name" :content="tool.name" :append-to="props.appendTo ?? recordsRoot"><LuckyButton text :class="{ 'is-active': toolActive(tool.name) }" :aria-pressed="activeMarks[tool.name] ? toolActive(tool.name) : undefined" :aria-label="tool.name" @mousedown.prevent @click="tool.run"><component :is="tool.icon" :size="16" /></LuckyButton></LuckyTooltip></div><LuckySelect value-on-clear="" clearable filterable v-model="fontSize" class="bill-reply-font-size" :append-to="props.appendTo ?? recordsRoot" aria-label="字号" @change="editor?.chain().focus().setFontSize(fontSize).run()"><ElOption v-for="size in ['12px','14px','16px','20px']" :key="size" :value="size" :label="size" /></LuckySelect><details class="bill-reply-ink"><summary aria-label="文字颜色" :style="{ color: ink }">A</summary><div><button v-for="color in colors" :key="color.token" type="button" :title="color.name" :aria-label="`${color.name}文字色`" :style="{ background: `var(${color.token})` }" @mousedown.prevent @click="setInk(color.token)"></button></div></details></div><EditorContent :editor="editor" /></div></LuckyFormItem>
    </LuckyForm>
    <p v-if="notice" role="status" class="bill-reply-notice">{{ notice }}</p>
    <template #footer><span class="bill-reply-footer-note">本地预览 · 未接入邮件发送</span><LuckyButton @click="close()">取消</LuckyButton><LuckyButton type="primary" @click="validate">发送邮件</LuckyButton></template>
  </LuckyDialog>
  <LuckyDialog v-model="discardOpen" title="放弃修改？" width="440px" :append-to="props.appendTo ?? recordsRoot" :close-on-click-modal="false" @keydown.esc.stop.prevent="discardOpen = false">
    <p>关闭后将放弃本次邮件修改。</p>
    <template #footer><LuckyButton @click="discardOpen = false">继续编辑</LuckyButton><LuckyButton type="danger" @click="discardMail">放弃修改</LuckyButton></template>
  </LuckyDialog>
  <LuckyDialog v-model="previewOpen" title="附件预览" width="min(960px, calc(100vw - 32px))" top="4vh" :append-to="props.appendTo ?? recordsRoot" destroy-on-close @keydown.esc.stop.prevent="previewOpen = false">
    <div v-if="preview" class="bill-reply-preview"><PatternPdfPreview v-if="preview.name.toLowerCase().endsWith('.pdf')" :src="preview.url" /><div v-else><p>此文件暂不支持在线预览，请下载后查看。</p><a :href="preview.url" :download="preview.name">下载 {{ preview.name }}</a></div></div>
  </LuckyDialog>
</template>

<style scoped>
.bill-preview-records { flex: 1; min-height: 0; overflow: auto; padding: var(--lucky-space-16); }
.bill-preview-records__table { width: 100%; border: var(--lucky-border-width) solid var(--lucky-border-color-weak); border-radius: var(--lucky-radius-small); overflow: hidden; }
.bill-preview-records__table :deep(.el-table__cell) { height: 44px; padding: var(--lucky-space-8) 0; }
.bill-preview-records__table :deep(.cell) { padding: 0 var(--lucky-space-12); white-space: nowrap; }
.bill-preview-record__time { font-size: var(--lucky-font-size-caption); }
.bill-preview-records__actions { display: flex; justify-content: center; align-items: center; gap: var(--lucky-space-16); }
.bill-preview-records__actions a, .bill-reply-file a { color: var(--lucky-color-brand-primary); text-decoration: none; }
.bill-preview-records__actions a { display: inline-flex; align-items: center; gap: var(--lucky-space-8); }
.bill-reply-context { display: flex; align-items: center; gap: var(--lucky-space-8); padding: var(--lucky-space-12) var(--lucky-space-16); margin-bottom: var(--lucky-space-16); background: var(--lucky-color-neutral-border-extralight); border-radius: var(--lucky-radius-small); font-size: var(--lucky-font-size-caption); color: var(--lucky-color-neutral-regular); }
.bill-reply-context strong { color: var(--lucky-color-neutral-primary); font-weight: 500; }
.bill-reply-context__subject { margin-left: auto; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.bill-reply-address { display: flex; align-items: center; gap: var(--lucky-space-12); width: 100%; }
.bill-reply-template { display: flex; justify-content: space-between; margin: var(--lucky-space-4) 0 var(--lucky-space-8) 64px; color: var(--lucky-color-neutral-regular); font-size: var(--lucky-font-size-caption); }
.bill-reply-template > span:last-child { color: var(--lucky-color-neutral-secondary); }
.bill-reply-form { max-height: 68vh; overflow: auto; padding-right: var(--lucky-space-8); }
.bill-reply-form :deep(.el-select) { width: 100%; }
.bill-reply-files, .bill-reply-editor { width: 100%; min-width: 0; }
.bill-reply-files__heading, .bill-reply-file { display: flex; align-items: center; gap: var(--lucky-space-8); }
.bill-reply-files__heading > span { color: var(--lucky-color-neutral-regular); font-size: var(--lucky-font-size-caption); }
.bill-reply-file { justify-content: space-between; margin-bottom: var(--lucky-space-8); padding: var(--lucky-space-4) var(--lucky-space-12); border: var(--lucky-border-width) solid var(--lucky-border-color-weak); border-radius: var(--lucky-radius-small); }
.bill-reply-file__type { color: var(--lucky-color-palette-danger-primary); font-size: var(--lucky-font-size-caption); font-weight: 500; }
.bill-reply-file small { white-space: nowrap; color: var(--lucky-color-neutral-regular); }
.bill-reply-file a { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.bill-reply-preview { height: 65vh; display: flex; flex-direction: column; }
.bill-reply-editor { border: var(--lucky-border-width) solid var(--lucky-border-color-control); border-radius: var(--lucky-radius-small); }
.bill-reply-editor:focus-within { border-color: var(--lucky-color-brand-primary); }
.bill-reply-form :deep(.el-form-item.is-error) .bill-reply-editor { border-color: var(--el-color-error); }
.bill-reply-editor__toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: var(--lucky-space-4); padding: var(--lucky-space-8); border-bottom: var(--lucky-border-width) solid var(--lucky-border-color-control); background: var(--lucky-color-neutral-border-extralight); }
.bill-reply-editor__group { display: flex; gap: var(--lucky-space-4); padding-right: var(--lucky-space-4); border-right: var(--lucky-border-width) solid var(--lucky-border-color-control); }
.bill-reply-editor__toolbar :deep(.el-button.is-active) { color: var(--lucky-color-brand-primary); background: var(--lucky-color-brand-extralight); }
.bill-reply-editor__toolbar :deep(.bill-reply-font-size.el-select) { width: 80px; }
.bill-reply-ink { position: relative; }
.bill-reply-ink summary { display: grid; place-items: center; width: 24px; height: 24px; font-weight: 600; text-decoration: underline; cursor: pointer; list-style: none; }
.bill-reply-ink > div { position: absolute; z-index: 2; right: 0; top: 100%; display: flex; gap: var(--lucky-space-8); padding: var(--lucky-space-12); border: var(--lucky-border-width) solid var(--lucky-border-color-weak); border-radius: var(--lucky-radius-small); background: var(--lucky-color-neutral-white); box-shadow: var(--lucky-effect-shadow-popover); }
.bill-reply-ink button { width: 20px; height: 20px; border: 1px solid var(--lucky-border-color-control); border-radius: var(--lucky-radius-small); cursor: pointer; }
.bill-reply-editor__toolbar :deep(.el-button) { width: 28px; height: 28px; padding: 0; margin: 0; }
.bill-reply-editor :deep(.tiptap) { min-height: 220px; padding: var(--lucky-space-16); outline: none; color: var(--lucky-color-neutral-primary); }
.bill-reply-editor :deep(.tiptap img) { max-width: 100%; }
.bill-reply-editor :deep(.tiptap p) { margin: 0 0 var(--lucky-space-12); }
.bill-reply-notice { font-size: var(--lucky-font-size-caption); color: var(--lucky-color-neutral-regular); }
.bill-reply-footer-note { float: left; line-height: 32px; font-size: var(--lucky-font-size-caption); color: var(--lucky-color-neutral-secondary); }
</style>
