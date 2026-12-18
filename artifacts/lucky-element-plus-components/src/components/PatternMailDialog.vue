<script setup lang="ts">
import { computed, defineAsyncComponent, nextTick, ref, watch } from 'vue'
import { Download, Eye, FileSpreadsheet, FileText, Paperclip } from '@lucide/vue'
import LuckyButton from './LuckyButton.vue'
import LuckyDialog from './LuckyDialog.vue'
import PatternMailHeader from './PatternMailHeader.vue'

const PatternPdfPreview = defineAsyncComponent(() => import('./PatternPdfPreview.vue'))

const open = defineModel<boolean>({ default: false })
const props = defineProps<{
  row: {
    bill: string
    content: string
    customer: string
    customerEmail: string
    carrier: string
    billKind: string
    bookingNo: string
    createdAt: string
  } | null
  showAttachments?: boolean
  embedded?: boolean
  expanded?: boolean
  appendTo?: HTMLElement
  matchExpandedStyle?: boolean
  kind?: 'vc'
  extractionText?: string
}>()
const emit = defineEmits<{ toggle: []; opened: [content: HTMLElement] }>()

// Local sample files are real downloadable documents, shared by the demo records.
const instructionAttachments = [
  { name: '提单补料.pdf', file: 'shipping-instruction.pdf', type: 'PDF' },
  { name: '装箱清单.csv', file: 'packing-list.csv', type: 'CSV' },
  { name: 'VGM申报.csv', file: 'vgm-manifest.csv', type: 'CSV' },
  { name: '订舱确认.pdf', file: 'booking-confirmation.pdf', type: 'PDF' },
  { name: '委托说明.txt', file: 'instructions.txt', type: 'TXT' },
  { name: '提单预览件.pdf', file: 'bill-preview.pdf', type: 'PDF' },
]
const attachments = computed(() => props.kind === 'vc' ? [{ name: 'VC件.pdf', file: 'bill-preview.pdf', type: 'PDF' }] : instructionAttachments)
const mailScroll = ref<HTMLElement | null>(null)
defineExpose({ mailScroll })
const attachmentSection = ref<HTMLElement | null>(null)
const previewOpen = ref(false)
const activeIndex = ref(0)
const previewText = ref('')
const activeAttachment = computed(() => attachments.value[activeIndex.value]!)
const fileUrl = (file: string) => `/demo-mail/${file}`
const subject = computed(() => props.row ? props.kind === 'vc' ? `VC 邮件 · ${props.row.bill}` : `${props.row.content} · ${props.row.billKind}` : '')
watch(() => props.kind, () => { activeIndex.value = 0 })

watch(open, async (value) => {
  if (!value) {
    previewOpen.value = false
    return
  }
  if (props.showAttachments) {
    activeIndex.value = 0
    previewOpen.value = true
    return
  }
  await nextTick()
  if (props.showAttachments) attachmentSection.value?.scrollIntoView({ block: 'start' })
  else mailScroll.value?.scrollTo({ top: 0 })
})

watch(activeAttachment, async (attachment, _, onCleanup) => {
  previewText.value = ''
  if (attachment.type === 'PDF') return
  const controller = new AbortController()
  onCleanup(() => controller.abort())
  try {
    const response = await fetch(fileUrl(attachment.file), { signal: controller.signal })
    if (!response.ok) throw new Error('File unavailable')
    previewText.value = await response.text()
  } catch {
    if (!controller.signal.aborted) previewText.value = '无法加载附件，请下载后查看。'
  }
}, { immediate: true })

const previewAttachment = (index: number) => {
  activeIndex.value = index
  previewOpen.value = true
}
</script>

<template>
  <component :is="embedded ? 'div' : LuckyDialog" v-bind="embedded ? {} : { modelValue: open && !showAttachments, title: '邮件详情', width: 'min(1120px, calc(100vw - 48px))', top: '4vh' }" :class="[embedded ? 'pattern-mail-embedded' : 'pattern-mail-dialog', { 'pattern-mail-expanded-style': !embedded && matchExpandedStyle }]" @update:model-value="open = $event" @opened="mailScroll && emit('opened', mailScroll)">
    <div v-if="row" ref="mailScroll" class="pattern-mail-scroll" :class="{ 'pattern-mail-card': !embedded && matchExpandedStyle }">
      <header class="pattern-mail-header">
        <PatternMailHeader :subject="subject" :time="row.createdAt" direction="received" :collapsible="embedded" :expanded="embedded ? expanded : true" :sender="kind === 'vc' ? `${row.carrier.toLowerCase()}@carrier.example` : row.customerEmail" recipient="operations@lucky.example" @toggle="emit('toggle')" />
      </header>
      <article class="pattern-mail-body" style="position: relative" aria-label="委托正文">
        <slot name="body-actions" />
        <p>{{ row.bill }}<br>{{ row.bookingNo }}</p>
        <p v-if="kind === 'vc'">船公司已发送该提单的 VC 件，请查看附件并核对提单信息。</p>
        <p v-else>{{ row.content }}<br>请按附件资料办理提单补料，核对收发货人、箱号、件毛体及船公司信息。<br>申报按无货代单，船司代申报，提单上显示实际买卖双方。</p>
        <p v-if="extractionText" style="white-space: pre-wrap">{{ extractionText }}</p>
        <div class="pattern-mail-signature">
          <p>{{ kind === 'vc' ? row.carrier : row.customer }}<br>{{ kind === 'vc' ? '客户服务部' : '国际物流业务部' }}</p>
          <p>船公司：{{ row.carrier }}<br>{{ kind === 'vc' ? `${row.carrier.toLowerCase()}@carrier.example` : row.customerEmail }}</p>
        </div>
      </article>
      <section ref="attachmentSection" class="pattern-mail-attachments" aria-label="邮件附件">
        <div class="pattern-mail-attachments-heading">
          <Paperclip :size="14" /><span>{{ attachments.length }} 个附件</span>
          <a :href="fileUrl(kind === 'vc' ? 'bill-preview.pdf' : 'attachments.zip')" :download="kind === 'vc' ? 'VC件.pdf' : '委托邮件附件.zip'">全部下载</a>
        </div>
        <ul>
          <li v-for="(attachment, index) in attachments" :key="attachment.file">
            <span class="pattern-mail-file-type" :class="`pattern-mail-file-type--${attachment.type.toLowerCase()}`" :aria-label="`${attachment.type} 文件`"><FileSpreadsheet v-if="attachment.type === 'CSV'" :size="28" /><FileText v-else :size="28" /><span>{{ attachment.type }}</span></span>
            <button type="button" class="pattern-mail-filename" @click="previewAttachment(index)">{{ attachment.name }}</button>
            <LuckyButton text :aria-label="`预览${attachment.name}`" @click="previewAttachment(index)"><Eye :size="16" /></LuckyButton>
            <a class="pattern-mail-download" :href="fileUrl(attachment.file)" :download="attachment.name" :aria-label="`下载${attachment.name}`"><Download :size="16" /></a>
          </li>
        </ul>
      </section>
    </div>
    <template v-if="!embedded" #footer><LuckyButton @click="open = false">关闭</LuckyButton></template>
  </component>

  <LuckyDialog v-model="previewOpen" title="附件预览" width="calc(100vw - 48px)" top="3vh" class="pattern-attachment-dialog" :append-to="appendTo" :append-to-body="!appendTo" destroy-on-close @closed="showAttachments && (open = false)" @keydown.esc.stop.prevent="previewOpen = false">
    <div class="pattern-attachment-layout">
      <nav class="pattern-attachment-sidebar" aria-label="附件列表">
        <button v-for="(attachment, index) in attachments" :key="attachment.file" type="button" :class="{ 'is-active': activeIndex === index }" :aria-current="activeIndex === index ? 'true' : undefined" @click="activeIndex = index">
          <span>{{ attachment.type }}</span><span>{{ attachment.name }}</span>
        </button>
      </nav>
      <section class="pattern-attachment-main" :aria-label="activeAttachment.name">
        <div class="pattern-attachment-toolbar">
          <span>{{ activeAttachment.name }}</span>
          <a :href="fileUrl(activeAttachment.file)" :download="activeAttachment.name"><Download :size="16" />下载</a>
        </div>
        <PatternPdfPreview v-if="activeAttachment.type === 'PDF'" :key="activeAttachment.file" :src="fileUrl(activeAttachment.file)" />
        <pre v-else class="pattern-attachment-text">{{ previewText }}</pre>
      </section>
    </div>
  </LuckyDialog>
</template>
