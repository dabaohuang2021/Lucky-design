<script setup lang="ts">
import { ChevronDown } from '@lucide/vue'
defineProps<{ subject: string; time: string; direction: 'sent' | 'received'; expanded?: boolean; collapsible?: boolean; excerpt?: string; sender?: string; recipient?: string }>()
defineEmits<{ toggle: [] }>()
</script>

<template>
  <component :is="collapsible ? 'button' : 'div'" :type="collapsible ? 'button' : undefined" class="pattern-mail-heading" :class="{ 'is-expanded': expanded }" :aria-expanded="collapsible ? !!expanded : undefined" @click="collapsible && $emit('toggle')">
    <span class="pattern-mail-heading__avatar" :class="`is-${direction}`" :aria-label="direction === 'sent' ? '发送' : '接收'">{{ direction === 'sent' ? '发' : '接' }}</span>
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
