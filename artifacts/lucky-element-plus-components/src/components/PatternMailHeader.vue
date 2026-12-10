<script setup lang="ts">
import { ChevronDown } from '@lucide/vue'
defineProps<{ subject: string; time: string; direction: 'sent' | 'received'; expanded?: boolean; collapsible?: boolean; excerpt?: string; sender?: string; recipient?: string; unread?: boolean }>()
defineEmits<{ toggle: [] }>()
</script>

<template>
  <component :is="collapsible ? 'button' : 'div'" :type="collapsible ? 'button' : undefined" class="pattern-mail-heading" :class="{ 'is-expanded': expanded }" :aria-expanded="collapsible ? !!expanded : undefined" @click="collapsible && $emit('toggle')">
    <span class="pattern-mail-heading__avatar-wrap"><span class="pattern-mail-heading__avatar" :class="`is-${direction}`" :aria-label="direction === 'sent' ? '发送' : '接收'">{{ direction === 'sent' ? '发' : '接' }}</span><i v-if="unread" class="pattern-mail-heading__unread" aria-label="未读" /></span>
    <span class="pattern-mail-heading__content">
    <span class="pattern-mail-heading__top">
    <strong>{{ subject }}</strong>
    <time>{{ time }}</time>
    <ChevronDown v-if="collapsible" :size="16" class="pattern-mail-heading__chevron" :class="{ 'is-open': expanded }" />
    </span>
    <span v-if="expanded" class="pattern-mail-heading__meta"><span>发件人：{{ sender }}</span><span>收件人：{{ recipient }}</span></span>
    <span v-else-if="excerpt" class="pattern-mail-heading__excerpt">{{ excerpt }}</span>
    </span>
  </component>
</template>

<style scoped>
.pattern-mail-heading__avatar-wrap { position: relative; display: inline-flex; flex: none; }
.pattern-mail-heading__unread { position: absolute; top: -2px; right: -2px; box-sizing: border-box; width: 8px; height: 8px; border-radius: 50%; background: var(--lucky-color-palette-danger-primary); border: 1px solid var(--lucky-color-neutral-white); }
</style>
