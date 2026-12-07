<script setup lang="ts">
import { ref } from 'vue'
import { Copy } from '@lucide/vue'
import LuckyButton from './LuckyButton.vue'
const props = defineProps<{ title: string; description: string; code: string; codeLabel: string }>()
const copied = ref(false)
const announcement = ref('')
async function copy() {
  try {
    await navigator.clipboard.writeText(props.code)
    copied.value = true
    announcement.value = '示例代码已复制'
  } catch {
    announcement.value = '复制失败，请在代码区选择内容'
  }
}
</script>

<template>
  <details class="showcase-code">
    <summary>{{ title }}</summary>
    <div class="showcase-code__heading">
      <p>{{ description }}</p>
      <LuckyButton :aria-label="`复制代码：${title}`" @click="copy"><Copy :size="16" />{{ copied ? '已复制' : '复制代码' }}</LuckyButton>
    </div>
    <pre tabindex="0" :aria-label="codeLabel"><code>{{ code }}</code></pre>
    <span role="status" aria-live="polite" class="visually-hidden">{{ announcement }}</span>
  </details>
</template>

<style scoped>
.showcase-code { min-width: 0; margin-top: var(--lucky-space-24); padding-inline: var(--lucky-space-16); border: var(--lucky-border-width) solid var(--lucky-color-neutral-border-light); border-radius: var(--lucky-radius-medium); }
summary { cursor: pointer; padding-block: var(--lucky-space-16); font-weight: var(--lucky-font-weight-h7); }
.showcase-code__heading { display: flex; align-items: flex-start; justify-content: space-between; gap: var(--lucky-space-24); margin-bottom: var(--lucky-space-12); }
p { max-width: 760px; color: var(--lucky-color-neutral-regular); }
.el-button { flex-shrink: 0; }
pre { margin-bottom: var(--lucky-space-16); overflow: auto; max-height: 400px; padding: var(--lucky-space-16); background: var(--lucky-color-neutral-border-extralight); font-size: var(--lucky-font-size-caption); line-height: var(--lucky-line-height-caption); }
</style>
