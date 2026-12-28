<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import { LuckyFormItem } from '../../components'
import { allowedBillCharacter, billLongTextError, billTextFieldError, normalizeBillText, type BillTextRules } from './bill-text-edit'

const props = withDefaults(defineProps<{
  rules: BillTextRules
  label: string
  rows?: number
  title?: string
  updated?: boolean[]
  readonly?: boolean
  allowAnyCharacter?: boolean
  formLabel?: string
  validationError?: string
}>(), { rows: 9 })
const value = defineModel<string>({ required: true })
const emit = defineEmits<{ expand: [] }>()
const input = ref<HTMLTextAreaElement>()
const mirror = ref<HTMLElement>()
const errorId = useId()
const composing = ref(false)
const text = computed(() => normalizeBillText(value.value))
const characterCount = computed(() => [...text.value].length)
const lines = computed(() => text.value.split('\n'))
const fieldError = computed(() => props.validationError ?? (props.allowAnyCharacter ? billTextFieldError : billLongTextError)(text.value, props.rules))
defineExpose({ composing })

function preview(value: string, start: number) {
  const segments: { tone: string; text: string }[] = []
  let index = start
  for (const character of value) {
    const invalid = !props.allowAnyCharacter && !allowedBillCharacter.test(character)
    const tone = invalid ? 'invalid' : props.updated?.[index] ? 'changed' : ''
    const last = segments.at(-1)
    if (last?.tone === tone) last.text += character
    else segments.push({ tone, text: character })
    index += character.length
  }
  return segments
}

const currentPreview = computed(() => {
  let offset = 0
  return lines.value.map(line => {
    const entry = { length: [...line].length, segments: preview(line, offset) }
    offset += line.length + 1
    return entry
  })
})

function syncScroll() {
  if (input.value && mirror.value) {
    mirror.value.scrollTop = input.value.scrollTop
    mirror.value.scrollLeft = input.value.scrollLeft
  }
}
watch(text, syncScroll, { flush: 'post' })

function onInput(event: Event) {
  const next = (event.target as HTMLTextAreaElement).value
  if (!composing.value && next !== value.value) value.value = next
}

function finishComposition(event: CompositionEvent) {
  composing.value = false
  onInput(event)
}
</script>

<template>
  <LuckyFormItem class="bill-long-text-field" :label="formLabel" :label-width="formLabel ? undefined : 0" :required="formLabel ? rules.required : undefined" :error="fieldError">
    <div class="el-textarea bill-long-text-editor" :style="{ '--bill-text-rows': rows }" :class="{ 'is-composing': composing }">
      <div ref="mirror" class="bill-long-text-mirror" aria-hidden="true">
        <div v-for="(line, index) in currentPreview" :key="index" class="bill-long-text-line">
          <span class="bill-long-text-line-number">{{ index + 1 }}</span>
          <span class="bill-long-text-line-text"><span v-for="(segment, segmentIndex) in line.segments" :key="segmentIndex" :class="segment.tone">{{ segment.text }}</span></span>
          <span class="bill-long-text-line-length">{{ line.length }}</span>
        </div>
      </div>
      <textarea
        ref="input" class="el-textarea__inner" :value="text" :aria-label="label" :title="title" :readonly="props.readonly"
        :aria-invalid="!!fieldError" :aria-describedby="fieldError ? errorId : undefined" spellcheck="false"
        @dblclick="emit('expand')" @input="onInput" @scroll="syncScroll"
        @compositionstart="composing = true" @compositionend="finishComposition"
      />
      <span class="bill-long-text-count">{{ characterCount }}{{ rules.maxLength ? `/${rules.maxLength}` : '' }}</span>
    </div>
    <template #error="{ error }"><div :id="errorId" class="el-form-item__error" role="alert">{{ error }}</div></template>
  </LuckyFormItem>
</template>

<style scoped>
.bill-long-text-field { margin-bottom: 0; }
.bill-long-text-field :deep(.el-form-item__error) { padding-top: 0; text-align: left; }
.bill-long-text-editor { position: relative; width: 100%; min-width: 0; }
.bill-long-text-editor .el-textarea__inner, .bill-long-text-mirror {
  box-sizing: border-box;
  display: block;
  width: 100%;
  height: min(calc(var(--bill-text-rows) * var(--lucky-line-height-t4) + var(--lucky-space-4) + var(--lucky-space-24)), 42vh);
  margin: 0;
  padding: var(--lucky-space-4) var(--lucky-space-32) var(--lucky-space-24) var(--lucky-space-28);
  overflow: auto;
  scrollbar-gutter: stable;
  font: inherit;
  font-size: var(--lucky-font-size-t4);
  line-height: var(--lucky-line-height-t4);
  letter-spacing: inherit;
  white-space: pre-wrap;
  overflow-wrap: break-word;
  tab-size: 4;
}
.bill-long-text-editor .el-textarea__inner { position: relative; background: transparent; resize: none; color: transparent; caret-color: var(--lucky-color-neutral-primary); }
.bill-long-text-editor textarea::selection { color: transparent; background: var(--lucky-color-brand-primary-extralight); }
.bill-long-text-mirror { position: absolute; inset: 0; pointer-events: none; scrollbar-color: transparent transparent; }
.bill-long-text-line { position: relative; min-height: var(--lucky-line-height-t4); }
.bill-long-text-line-number, .bill-long-text-line-length { position: absolute; top: 0; box-sizing: border-box; color: var(--lucky-color-neutral-placeholder); font-size: var(--lucky-font-size-t5); line-height: var(--lucky-line-height-t4); font-variant-numeric: tabular-nums; }
.bill-long-text-line-number { inset-inline-start: calc(var(--lucky-space-8) - var(--lucky-space-28)); }
.bill-long-text-line-length { inset-inline-end: calc(var(--lucky-space-8) - var(--lucky-space-32)); }
.bill-long-text-count { position: absolute; right: var(--lucky-space-8); bottom: var(--lucky-space-4); pointer-events: none; color: var(--lucky-color-neutral-secondary); font-size: var(--lucky-font-size-t5); line-height: var(--lucky-line-height-t5); }
.bill-long-text-editor.is-composing textarea { color: var(--lucky-color-neutral-primary); }
.bill-long-text-editor.is-composing .bill-long-text-line-text { visibility: hidden; }
.invalid { color: var(--lucky-color-palette-danger-primary); background: var(--lucky-color-status-danger-bg); }
.changed { background-color: var(--lucky-color-status-success-bg); }
</style>
