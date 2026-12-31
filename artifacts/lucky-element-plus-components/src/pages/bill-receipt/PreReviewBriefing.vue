<script setup lang="ts">
import { useId } from 'vue'
import { ArrowRight, Check, CircleAlert, CircleCheck, Mail } from '@lucide/vue'
import { LuckyButton } from '../../components'
import type { PreReviewBriefingItem, PreReviewBriefingModel } from './pre-review-briefing'

defineProps<{ briefing: PreReviewBriefingModel; contextLabel?: string; embedded?: boolean }>()
const emit = defineEmits<{ locate: [item: PreReviewBriefingItem] }>()
const titleId = useId()

function actionLabel(item: PreReviewBriefingItem) {
  if (item.kind === 'waiting') return '查看往来'
  if (item.kind === 'template') return '查看异常'
  return '定位问题'
}
</script>

<template>
  <section class="pre-review-briefing" :class="['pre-review-briefing--' + briefing.state, { 'pre-review-briefing--embedded': embedded }]" :aria-labelledby="titleId">
    <h3 :id="titleId">
      <span>{{ embedded ? '当前单据预审' : 'AGENT 预审简报' }}</span>
      <small v-if="contextLabel">{{ contextLabel }}</small>
    </h3>
    <div class="pre-review-briefing__card">
      <div class="pre-review-briefing__summary">
        <h4>
          <CircleCheck v-if="briefing.state === 'ready' || briefing.state === 'submitted'" :size="16" :stroke-width="1.75" aria-hidden="true" />
          <Mail v-else-if="briefing.state === 'waiting'" :size="16" :stroke-width="1.75" aria-hidden="true" />
          <CircleAlert v-else :size="16" :stroke-width="1.75" aria-hidden="true" />
          <strong aria-live="polite">{{ briefing.headline }}</strong>
        </h4>
        <p v-if="briefing.summary">{{ briefing.summary }}</p>
      </div>

      <ul v-if="briefing.items.length" class="pre-review-briefing__items" aria-label="需要处理的事项">
        <li v-for="item in briefing.items" :key="item.key">
          <span class="pre-review-briefing__item-icon" :class="'pre-review-briefing__item-icon--' + item.kind" aria-hidden="true">
            <Mail v-if="item.kind === 'waiting'" :size="16" :stroke-width="1.75" />
            <CircleAlert v-else :size="16" :stroke-width="1.75" />
          </span>
          <div class="pre-review-briefing__item-copy">
            <h4>{{ item.label }}<small v-if="item.count > 1">{{ item.count }} 项</small></h4>
            <p>{{ item.message }}</p>
          </div>
          <LuckyButton link type="primary" :aria-label="actionLabel(item) + '：' + item.label" @click="emit('locate', item)">
            {{ actionLabel(item) }}<ArrowRight :size="13" aria-hidden="true" />
          </LuckyButton>
        </li>
      </ul>

      <div v-if="briefing.automated.length" class="pre-review-briefing__automated" aria-label="系统已处理">
        <h4><Check :size="16" :stroke-width="1.75" aria-hidden="true" />已完成</h4>
        <ul>
          <li v-for="item in briefing.automated" :key="item">{{ item }}</li>
        </ul>
      </div>
    </div>
  </section>
</template>

<style scoped>
.pre-review-briefing { margin: 0 0 var(--lucky-space-16); color: var(--lucky-color-neutral-primary); font-size: var(--lucky-font-size-t4); line-height: var(--lucky-line-height-t4); }
.pre-review-briefing > h3 { display: flex; align-items: center; gap: var(--lucky-space-8); margin: 0 0 var(--lucky-space-12); padding: var(--lucky-space-2) 0 var(--lucky-space-2) var(--lucky-space-12); border-inline-start: var(--lucky-space-4) solid var(--lucky-color-brand-primary); font-size: var(--lucky-font-size-h7); line-height: var(--lucky-line-height-h7); font-weight: var(--lucky-font-weight-h7); }
.pre-review-briefing > h3 small { color: var(--lucky-color-neutral-regular); font-size: var(--lucky-font-size-t5); line-height: var(--lucky-line-height-t5); font-weight: var(--lucky-font-weight-regular); }
.pre-review-briefing__card { padding: var(--lucky-space-12); border: var(--lucky-border-width) solid var(--lucky-color-neutral-border-lighter); border-radius: var(--lucky-radius-small); background: var(--lucky-color-neutral-border-extralight); overflow-wrap: anywhere; }
.pre-review-briefing__summary h4, .pre-review-briefing__items h4, .pre-review-briefing__automated h4 { display: flex; align-items: center; gap: var(--lucky-space-4); margin: 0; font-size: var(--lucky-font-size-h7); line-height: var(--lucky-line-height-h7); font-weight: var(--lucky-font-weight-h7); }
.pre-review-briefing__summary h4 svg, .pre-review-briefing__automated h4 svg { flex: none; color: var(--lucky-color-palette-warning-primary); }
.pre-review-briefing--ready .pre-review-briefing__summary h4 svg, .pre-review-briefing--submitted .pre-review-briefing__summary h4 svg { color: var(--lucky-color-palette-success-primary); }
.pre-review-briefing__automated h4 svg { color: var(--lucky-color-palette-success-primary); }
.pre-review-briefing--waiting .pre-review-briefing__summary h4 svg { color: var(--lucky-color-palette-warning-deep); }
.pre-review-briefing__summary p, .pre-review-briefing__item-copy p { margin: var(--lucky-space-4) 0 0; color: var(--lucky-color-neutral-regular); font-size: var(--lucky-font-size-t5); line-height: var(--lucky-line-height-t5); }
.pre-review-briefing__items { margin: var(--lucky-space-12) 0 0; padding: 0; border-top: var(--lucky-border-width) solid var(--lucky-color-neutral-border-base); list-style: none; }
.pre-review-briefing__items > li { display: grid; grid-template-columns: var(--lucky-space-20) minmax(0, 1fr) auto; align-items: start; gap: var(--lucky-space-8); padding: var(--lucky-space-12) 0 0; }
.pre-review-briefing__items > li + li { margin-top: var(--lucky-space-12); border-top: var(--lucky-border-width) solid var(--lucky-color-neutral-border-base); }
.pre-review-briefing__item-icon { display: inline-flex; padding-top: var(--lucky-space-2); color: var(--lucky-color-palette-warning-primary); }
.pre-review-briefing__item-icon--waiting { color: var(--lucky-color-palette-warning-deep); }
.pre-review-briefing__item-copy { min-width: 0; }
.pre-review-briefing__item-copy h4 small { color: var(--lucky-color-neutral-regular); font-size: var(--lucky-font-size-t5); font-weight: var(--lucky-font-weight-regular); }
.pre-review-briefing__items :deep(.el-button) { margin: 0; }
.pre-review-briefing__automated { margin-top: var(--lucky-space-12); padding-top: var(--lucky-space-12); border-top: var(--lucky-border-width) solid var(--lucky-color-neutral-border-base); }
.pre-review-briefing__automated h4 { color: var(--lucky-color-palette-success-deep); }
.pre-review-briefing__automated ul { display: flex; flex-wrap: wrap; gap: var(--lucky-space-4) var(--lucky-space-12); margin: var(--lucky-space-8) 0 0; padding: 0; list-style: none; color: var(--lucky-color-neutral-regular); font-size: var(--lucky-font-size-t5); line-height: var(--lucky-line-height-t5); }
.pre-review-briefing__automated li { display: inline-flex; align-items: center; }
@container (max-width: 560px) {
  .pre-review-briefing__items > li { grid-template-columns: var(--lucky-space-20) minmax(0, 1fr); }
  .pre-review-briefing__items :deep(.el-button) { grid-column: 2; justify-self: start; }
}
</style>
