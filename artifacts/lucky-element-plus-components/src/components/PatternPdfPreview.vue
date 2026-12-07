<script setup lang="ts">
import { ref, shallowRef, watch } from 'vue'
import { ChevronLeft, ChevronRight, Minus, Plus } from '@lucide/vue'
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist'
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import LuckyButton from './LuckyButton.vue'

GlobalWorkerOptions.workerSrc = workerUrl
const props = defineProps<{ src: string }>()
const pdf = shallowRef<PDFDocumentProxy | null>(null)
const canvas = ref<HTMLCanvasElement | null>(null)
const viewport = ref<HTMLElement | null>(null)
const viewportWidth = ref(0)
const currentPage = ref(1)
const zoom = ref(1)
const error = ref('')
const loading = ref(true)

watch(viewport, (element, _, onCleanup) => {
  if (!element) return
  const observer = new ResizeObserver(() => { viewportWidth.value = element.clientWidth })
  observer.observe(element)
  onCleanup(() => observer.disconnect())
})

watch(() => props.src, async (src, _, onCleanup) => {
  pdf.value = null
  error.value = ''
  loading.value = true
  currentPage.value = 1
  zoom.value = 1
  const task = getDocument({ url: src })
  let active = true
  onCleanup(() => { active = false; void task.destroy() })
  try {
    const document = await task.promise
    if (active) pdf.value = document
  } catch {
    if (active) { error.value = '无法预览此 PDF，请下载后查看。'; loading.value = false }
  }
}, { immediate: true })

watch([pdf, currentPage, zoom, canvas, viewportWidth], async ([document, pageNumber, scale, , width], _, onCleanup) => {
  if (!document || !canvas.value || !viewport.value || width <= 48) return
  let active = true
  let task: RenderTask | undefined
  onCleanup(() => { active = false; task?.cancel() })
  loading.value = true
  try {
    const page = await document.getPage(pageNumber)
    if (!active || !canvas.value) return
    const base = page.getViewport({ scale: 1 })
    const fit = Math.min(1.4, (width - 48) / base.width)
    const density = window.devicePixelRatio || 1
    const size = page.getViewport({ scale: fit * scale })
    const target = canvas.value
    target.width = Math.round(size.width * density)
    target.height = Math.round(size.height * density)
    target.style.width = `${size.width}px`
    target.style.height = `${size.height}px`
    task = page.render({ canvas: target, viewport: size, transform: [density, 0, 0, density, 0, 0] })
    await task.promise
    if (active) loading.value = false
  } catch {
    if (active) { error.value = '无法预览此 PDF，请下载后查看。'; loading.value = false }
  }
}, { flush: 'post' })
</script>

<template>
  <div class="pattern-pdf-viewer">
    <div class="pattern-pdf-toolbar" aria-label="PDF 阅读工具">
      <LuckyButton text :disabled="!pdf || currentPage <= 1" aria-label="上一页" @click="currentPage--"><ChevronLeft :size="16" /></LuckyButton>
      <span>{{ currentPage }} / {{ pdf?.numPages ?? '—' }}</span>
      <LuckyButton text :disabled="!pdf || currentPage >= pdf.numPages" aria-label="下一页" @click="currentPage++"><ChevronRight :size="16" /></LuckyButton>
      <LuckyButton text :disabled="zoom <= 0.5" aria-label="缩小" @click="zoom = Math.max(0.5, zoom - 0.25)"><Minus :size="16" /></LuckyButton>
      <span>{{ Math.round(zoom * 100) }}%</span>
      <LuckyButton text :disabled="zoom >= 2" aria-label="放大" @click="zoom = Math.min(2, zoom + 0.25)"><Plus :size="16" /></LuckyButton>
      <slot name="toolbar-actions" :reset-zoom="() => { zoom = 1 }" />
    </div>
    <div ref="viewport" class="pattern-pdf-viewport" :aria-busy="loading">
      <p v-if="error" role="alert">{{ error }}</p>
      <p v-else-if="loading" role="status">正在加载附件…</p>
      <canvas ref="canvas" :class="{ 'is-loading': loading }" :aria-label="`PDF 第 ${currentPage} 页`" role="img" />
    </div>
  </div>
</template>
