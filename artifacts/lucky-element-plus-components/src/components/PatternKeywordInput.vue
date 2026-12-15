<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import { Search, X } from '@lucide/vue'
import { LuckyButton, LuckyCapsule } from './index'

const props = withDefaults(defineProps<{
  modelValue: string
  placeholder?: string
  ariaLabel?: string
}>(), {
  placeholder: '',
  ariaLabel: '关键词',
})

const emit = defineEmits<{
  'update:modelValue': [value: string]
  'draft-change': [drafting: boolean]
  enter: []
}>()

const draft = ref('')
const input = ref<HTMLInputElement | null>(null)
const parse = (value: string) => value
  .split(/[\s\n\r\t,，;；]+/)
  .map(item => item.trim())
  .filter(Boolean)
const toTokens = (value: string) => [...new Set(parse(value))]
const serialize = (tokens: string[]) => tokens.join(' ')
const tokens = ref<string[]>(toTokens(props.modelValue))

watch(draft, value => {
  emit('draft-change', value.trim().length > 0)
})

watch(() => props.modelValue, value => {
  const next = toTokens(value)
  if (serialize(next) !== serialize(tokens.value)) tokens.value = next
  if (!next.length) draft.value = ''
})

const commit = (values: string[]) => {
  const next = [...new Set([...tokens.value, ...values.flatMap(parse)])]
  tokens.value = next
  emit('update:modelValue', serialize(next))
}

const removeToken = (token: string) => {
  tokens.value = tokens.value.filter(item => item !== token)
  emit('update:modelValue', serialize(tokens.value))
}

const clearAll = () => {
  tokens.value = []
  draft.value = ''
  emit('update:modelValue', '')
}

const addDraft = () => {
  if (!draft.value.trim()) return
  commit([draft.value])
  draft.value = ''
}
defineExpose({ addDraft, clearAll })

const handleKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Enter') {
    event.preventDefault()
    addDraft()
    emit('enter')
  } else if (event.key === 'Backspace' && !draft.value && tokens.value.length) {
    removeToken(tokens.value.at(-1)!)
  }
}

const handlePaste = (event: ClipboardEvent) => {
  const text = event.clipboardData?.getData('text') ?? ''
  if (!/[\n\r\t,，;；]/.test(text)) return
  event.preventDefault()
  commit([text])
  nextTick(() => input.value?.focus())
}
</script>

<template>
  <div class="pattern-keyword-input" :class="{ 'is-active': tokens.length }">
    <Search :size="14" :stroke-width="1.75" aria-hidden="true" />
    <LuckyCapsule v-for="token in tokens" :key="token" shape="small" class="pattern-keyword-input__token" :aria-label="`删除关键词 ${token}`" @click="removeToken(token)">
      {{ token }}<X :size="12" :stroke-width="1.75" aria-hidden="true" />
    </LuckyCapsule>
    <input
      ref="input"
      v-model="draft"
      class="pattern-keyword-input__field"
      :placeholder="tokens.length ? '' : placeholder"
      :aria-label="ariaLabel"
      @keydown="handleKeydown"
      @paste="handlePaste"
    >
    <LuckyButton v-if="tokens.length" text class="pattern-keyword-input__clear" aria-label="清空全部关键词" @click="clearAll">
      <X :size="14" :stroke-width="1.75" />
    </LuckyButton>
  </div>
</template>
