<script setup lang="ts">
import { ElMenuItem, ElSubMenu } from 'element-plus'
import { ChevronDown } from '@lucide/vue'
import type { ProductNavigationItem } from './product-navigation'

defineProps<{ item: ProductNavigationItem }>()
</script>

<template>
  <ElSubMenu v-if="item.children?.length" :index="item.key" :class="{ 'is-emphasized': item.emphasized }" :disabled="item.disabled" :aria-disabled="item.disabled || undefined" :expand-close-icon="ChevronDown" :expand-open-icon="ChevronDown" :collapse-close-icon="ChevronDown" :collapse-open-icon="ChevronDown" popper-class="lucky-theme lucky-product-navigation-popper">
    <template #title>{{ item.label }}</template>
    <ProductNavigationItem v-for="child in item.children" :key="child.key" :item="child" />
  </ElSubMenu>
  <ElMenuItem v-else :index="item.key" :class="{ 'is-emphasized': item.emphasized }" :disabled="item.disabled" :aria-disabled="item.disabled || undefined">{{ item.label }}</ElMenuItem>
</template>
