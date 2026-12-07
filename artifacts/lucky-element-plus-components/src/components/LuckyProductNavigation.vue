<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ElMenu } from 'element-plus'
import { ChevronDown } from '@lucide/vue'
import ProductNavigationItem from './ProductNavigationItem.vue'
import type { ProductNavigationItem as NavigationItem } from './product-navigation'

defineOptions({ inheritAttrs: false })
const activeKey = defineModel<string>({ default: '' })
const props = withDefaults(defineProps<{
  items: NavigationItem[]
  moreKey?: string
  ariaLabel?: string
}>(), { moreKey: 'settings', ariaLabel: '产品导航' })
const emit = defineEmits<{ select: [key: string, path: string[]] }>()
const rail = ref<HTMLElement>()
const brand = ref<HTMLElement>()
const account = ref<HTMLElement>()
const measure = ref<HTMLElement>()
const compactAccount = ref(false)
const visibleCount = ref(props.items.length)
const moreItem = computed(() => props.items.find(item => item.key === props.moreKey))
const mainItems = computed(() => props.items.filter(item => item.key !== props.moreKey))
const displayedItems = computed(() => {
  if (!moreItem.value) return props.items
  const hidden = mainItems.value.slice(visibleCount.value)
  return [...mainItems.value.slice(0, visibleCount.value), {
    ...moreItem.value,
    children: [...hidden, ...(moreItem.value.children ?? [])],
  }]
})
let observer: ResizeObserver | undefined
let frame = 0
let fullAccountWidth = 0
let disposed = false
const select = (key: string, path: string[]) => {
  activeKey.value = key
  emit('select', key, path)
}
const fit = () => {
  if (!rail.value || !brand.value || !measure.value) return
  const widths = Array.from(measure.value.children, el => el.getBoundingClientRect().width)
  const widthOf = (item: NavigationItem) => widths[props.items.indexOf(item)] ?? 0
  const style = getComputedStyle(rail.value)
  const gap = parseFloat(style.columnGap)
  const menuGap = parseFloat(getComputedStyle(measure.value).columnGap)
  const accountWidth = account.value?.getBoundingClientRect().width ?? 0
  if (!compactAccount.value) fullAccountWidth = accountWidth
  const budget = rail.value.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
    - brand.value.getBoundingClientRect().width - gap * (account.value ? 2 : 1)
  const total = widths.reduce((sum, width) => sum + width, 0) + menuGap * Math.max(widths.length - 1, 0)
  const compact = !!account.value && total > budget - fullAccountWidth
  if (compact !== compactAccount.value) {
    compactAccount.value = compact
    nextTick(scheduleFit)
  }
  if (!moreItem.value) return
  let count = mainItems.value.length
  let used = widthOf(moreItem.value)
  for (let i = 0; i < mainItems.value.length; i++) {
    used += widthOf(mainItems.value[i]!) + menuGap
    if (used > budget - accountWidth) { count = i; break }
  }
  visibleCount.value = count
}
function scheduleFit() {
  if (disposed) return
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(fit)
}
onMounted(() => {
  observer = new ResizeObserver(scheduleFit)
  for (const el of [rail.value, brand.value, account.value, measure.value]) if (el) observer.observe(el)
  scheduleFit()
  document.fonts.ready.then(scheduleFit)
})
watch(() => [props.items, props.moreKey, activeKey.value], () => nextTick(scheduleFit), { deep: true })
onBeforeUnmount(() => {
  disposed = true
  observer?.disconnect()
  cancelAnimationFrame(frame)
})
</script>

<template>
  <nav ref="rail" v-bind="$attrs" class="lucky-theme lucky-product-navigation" :aria-label="ariaLabel">
    <div ref="brand" class="lucky-product-navigation__brand">
      <slot name="brand"><img src="/lucky-product-brand-source.png" alt="小沓AI · ONEAIX壹答旗下产品" width="192" height="32" /></slot>
    </div>
    <ElMenu class="lucky-product-navigation__menu" mode="horizontal" :ellipsis="false" :default-active="activeKey" menu-trigger="click" popper-class="lucky-theme lucky-product-navigation-popper" :show-timeout="0" :hide-timeout="100" @select="select">
      <ProductNavigationItem v-for="item in displayedItems" :key="item.key" :item="item" />
    </ElMenu>
    <div v-if="$slots.account" ref="account" class="lucky-product-navigation__account"><slot name="account" :compact="compactAccount" /></div>
    <div ref="measure" class="lucky-product-navigation__measure" aria-hidden="true" inert>
      <span v-for="item in items" :key="item.key" class="lucky-product-navigation__measure-item" :class="{ 'is-emphasized': item.emphasized || item.key === activeKey }">{{ item.label }}<ChevronDown v-if="item.children?.length || item.key === moreKey" :size="16" /></span>
    </div>
  </nav>
</template>
