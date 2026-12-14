<script setup lang="ts">
import { ElOption } from 'element-plus'
import LuckyButton from './LuckyButton.vue'
import LuckyDialog from './LuckyDialog.vue'
import LuckyInput from './LuckyInput.vue'
import LuckySelect from './LuckySelect.vue'

defineProps<{ mode: 'tags' | 'note' | 'feedback'; title: string; reference?: string; options?: string[]; appendTo?: HTMLElement }>()
const open = defineModel<boolean>({ required: true })
const text = defineModel<string>('text', { default: '' })
const tags = defineModel<string[]>('tags', { default: () => [] })
const emit = defineEmits<{ save: [] }>()
let trigger: HTMLElement | null = null
let triggerContainer: Element | null = null
function rememberTrigger() {
  trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null
  triggerContainer = trigger?.closest('.cell, .bill-detail-collaboration__item') ?? null
}
function restoreTrigger() {
  const target = trigger?.isConnected ? trigger : triggerContainer?.querySelector<HTMLElement>('button')
  target?.focus({ preventScroll: true })
}
</script>

<template>
  <LuckyDialog v-model="open" :title="title" width="520px" :append-to="appendTo" @open="rememberTrigger" @closed="restoreTrigger" @keydown.esc.stop.prevent="open = false">
    <p class="demo-dialog-copy">{{ reference }}</p>
    <LuckySelect v-if="mode === 'tags'" v-model="tags" :append-to="appendTo" multiple filterable :reserve-keyword="false" aria-label="标签内容" placeholder="选择已有标签" style="width: 100%">
      <ElOption v-for="tag in options" :key="tag" :label="tag" :value="tag" />
    </LuckySelect>
    <LuckyInput v-else v-model="text" type="textarea" :rows="4" :aria-label="`${mode === 'note' ? '备注' : '反馈'}内容`" :placeholder="`输入${mode === 'note' ? '备注' : '反馈'}`" />
    <template #footer>
      <LuckyButton @click="open = false">取消</LuckyButton>
      <LuckyButton type="primary" @click="emit('save')">保存{{ mode === 'tags' ? '标签' : mode === 'note' ? '备注' : '反馈' }}</LuckyButton>
    </template>
  </LuckyDialog>
</template>
