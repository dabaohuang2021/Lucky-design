<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import { ArrowRight, CircleCheck, Clock, FileSearch, Mail, Sparkles, X } from '@lucide/vue'
import { LuckyButton } from '../../components'
import BillCutoffCountdown from './BillCutoffCountdown.vue'
import { portReviewAction, preReviewCommands, type PreReviewCommand, type PreReviewResult } from './pre-review-demo'

const props = defineProps<{ open: boolean; dock: HTMLElement | null; command: PreReviewCommand | null; results: PreReviewResult[]; risk: boolean; scopeCount: number; cutoffCount: number; sessionMetrics?: { opened: number; saved: number; reclassified: number } }>()
const emit = defineEmits<{ 'update:open': [boolean]; 'update:command': [PreReviewCommand]; inspect: [PreReviewResult]; apply: [] }>()
const trigger = ref<HTMLElement>()
const panel = ref<HTMLElement>()
const commandIcons = { cutoff: Clock, ready: CircleCheck, judgment: FileSearch, waiting: Mail }
watch(() => props.open, async open => {
  await nextTick()
  if (open && props.open) panel.value?.focus({ preventScroll: true })
})
function close() {
  emit('update:open', false)
  void nextTick(() => trigger.value?.querySelector('button')?.focus({ preventScroll: true }))
}
function startWithCutoff() {
  emit('update:command', 'cutoff')
  void nextTick(() => panel.value?.querySelector<HTMLElement>('.pre-review-assistant__commands [aria-pressed="true"]')?.focus())
}
</script>

<template>
  <span ref="trigger" class="pre-review-trigger">
    <LuckyButton text class="pre-review-trigger__button" aria-label="Agent 助手" aria-controls="receipt-pre-review-assistant" :aria-expanded="open" :title="risk ? 'Agent 助手 · 有临近截单需人工判断的委托' : 'Agent 助手'" @click="open ? close() : emit('update:open', true)"><Sparkles :size="18" aria-hidden="true" /><span v-if="risk" class="pre-review-trigger__risk" role="img" aria-label="有截单风险" /></LuckyButton>
  </span>
  <Teleport v-if="open && dock" :to="dock">
    <aside id="receipt-pre-review-assistant" ref="panel" class="lucky-theme pre-review-assistant" aria-labelledby="pre-review-title" tabindex="-1" @keydown.esc.stop.prevent="close">
      <header class="pre-review-assistant__header"><Sparkles :size="16" aria-hidden="true" /><h3 id="pre-review-title">Agent 助手</h3><LuckyButton text class="pre-review-assistant__close" aria-label="关闭 Agent 助手" @click="close"><X :size="16" /></LuckyButton></header>
      <div class="pre-review-assistant__body">
        <section v-if="!command" class="pre-review-assistant__welcome" :class="{ 'pre-review-assistant__welcome--illustrated': scopeCount }" aria-labelledby="pre-review-welcome-title">
          <svg v-if="scopeCount" class="pre-review-assistant__art" viewBox="0 0 270 120" aria-hidden="true" focusable="false" fill="none">
            <!-- 在委托列表里圈出值得先看的订单，并标出推荐理由。 -->
            <rect x="9" y="11" width="157" height="98" rx="9" fill="var(--lucky-color-neutral-white)" stroke="var(--lucky-color-brand-lighter)" />
            <path d="M9 33h157" stroke="var(--lucky-color-brand-lighter)" />
            <path d="M22 22h32" stroke="var(--lucky-color-brand-primary)" stroke-width="3" stroke-linecap="round" />
            <circle cx="152" cy="22" r="3" fill="var(--lucky-color-brand-lighter)" />
            <rect x="17" y="39" width="141" height="18" rx="4" fill="var(--lucky-color-palette-warning-extralight)" />
            <rect x="17" y="79" width="141" height="18" rx="4" fill="var(--lucky-color-brand-extralight)" />
            <path d="M38 48h55m-55 20h44m-44 20h62m19-40h23m-23 20h23m-23 20h23" stroke="var(--lucky-color-neutral-border-light)" stroke-width="2.5" stroke-linecap="round" />
            <path d="M26 46v4" stroke="var(--lucky-color-palette-warning-deep)" stroke-width="3" stroke-linecap="round" />
            <circle cx="26" cy="68" r="2.5" fill="var(--lucky-color-neutral-border-light)" />
            <path d="M26 84q1 3 4 4-3 1-4 4-1-3-4-4 3-1 4-4Z" fill="var(--lucky-color-brand-primary)" />
            <path d="M158 48h12m-12 40h12" stroke="var(--lucky-color-brand-primary)" stroke-width="1.5" stroke-dasharray="2 3" />
            <g fill="var(--lucky-color-palette-warning-deep)">
              <rect x="170" y="35" width="91" height="26" rx="7" fill="var(--lucky-color-palette-warning-extralight)" stroke="var(--lucky-color-palette-warning-lighter)" />
              <path d="M187 44v4l3 1m2-1a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z" fill="none" stroke="var(--lucky-color-palette-warning-deep)" stroke-linecap="round" />
              <text x="199" y="52" font-size="12">临近截单</text>
            </g>
            <g fill="var(--lucky-color-brand-primary)">
              <rect x="170" y="75" width="91" height="26" rx="7" fill="var(--lucky-color-neutral-white)" stroke="var(--lucky-color-brand-lighter)" />
              <path d="M187 83q1 4 5 5-4 1-5 5-1-4-5-5 4-1 5-5Z" />
              <text x="199" y="92" font-size="12">字段冲突</text>
            </g>
          </svg>
          <h4 id="pre-review-welcome-title">别从头翻，<br>先看最值得打开的那几票</h4>
          <template v-if="scopeCount">
            <p>结合预审结果和委托状态，<br>推荐先看哪票，并告诉你为什么。</p>
            <LuckyButton v-if="cutoffCount" type="primary" class="pre-review-assistant__start" @click="startWithCutoff">先看最急的 {{ cutoffCount }} 票<ArrowRight :size="14" aria-hidden="true" /></LuckyButton>
            <p v-else>当前没有即将截单的委托，可以先看「最新通过预审」。</p>
          </template>
          <p v-else>当前筛选没有委托。调整主列表筛选后，再用快捷指令找单。</p>
        </section>
        <p v-if="!command" class="pre-review-assistant__command-label">快捷指令</p>
        <div class="pre-review-assistant__commands" :class="{ 'pre-review-assistant__commands--welcome': !command }" role="group" aria-label="快捷指令">
          <LuckyButton v-for="item in preReviewCommands" :key="item.key" :type="command === item.key ? 'primary' : undefined" :aria-pressed="command === item.key" :title="item.hint" @click="emit('update:command', item.key)"><component :is="commandIcons[item.key]" v-if="!command" :size="16" aria-hidden="true" />{{ item.label }}</LuckyButton>
        </div>
        <small v-if="!command && scopeCount" class="pre-review-assistant__meta pre-review-assistant__welcome-meta">当前筛选 {{ scopeCount }} 票（不限当前页） · 演示数据，不发消息</small>
        <template v-if="command">
          <div class="pre-review-assistant__results"><strong aria-live="polite">{{ preReviewCommands.find(item => item.key === command)?.label }} · {{ results.length }} 票</strong><LuckyButton v-if="results.length" text type="primary" @click="emit('apply')">在列表中查看结果</LuckyButton></div>
          <p v-if="!results.length" class="pre-review-assistant__empty">当前范围没有符合条件的委托。</p>
          <ul v-else class="pre-review-assistant__list">
            <li v-for="(row, index) in results" :key="row.key">
              <div class="pre-review-assistant__row-title">
                <span class="pre-review-assistant__row-identity">
                  <span v-if="index === 0" class="pre-review-assistant__recommended"><Sparkles :size="12" aria-hidden="true" />建议查看</span>
                  <strong>{{ row.bill }}</strong>
                </span>
                <BillCutoffCountdown v-if="command === 'cutoff'" :text="row.cutoffSecondary" :within5h="row.cutoffWithin5h" /><small v-else-if="row.sample?.awaitingConfirmation" class="pre-review-assistant__meta">待人工确认</small><small v-else-if="row.sample?.checkedAt" class="pre-review-assistant__meta pre-review-assistant__checked-at">{{ row.sample.checkedAt }} 模拟预审通过</small>
              </div>
              <small class="pre-review-assistant__meta pre-review-assistant__customer">{{ row.customer }} · {{ row.carrier }}</small>
              <p v-if="command === 'cutoff'">{{ row.statusLabel }} · {{ row.cutoff }} 截单</p>
              <p v-if="row.sample?.evidence && (command !== 'cutoff' || portReviewAction(row.sample.target))" class="pre-review-assistant__evidence"><small class="pre-review-assistant__meta">{{ row.sample.evidence.source }}</small>{{ row.sample.evidence.text }}</p>
              <small v-if="index === 0" class="pre-review-assistant__priority">{{ row.priorityReason }}</small>
              <LuckyButton link type="primary" class="pre-review-assistant__row-action" :aria-label="(portReviewAction(row.sample?.target) ?? '打开委托') + ' ' + row.bill" @click="emit('inspect', row)">{{ portReviewAction(row.sample?.target) ?? (command === 'cutoff' ? '查看委托' : row.sample?.state === 'judgment' ? '查看问题依据' : row.sample?.state === 'waiting' ? '查看补料往来' : '浏览待提交表单') }}<ArrowRight :size="14" /></LuckyButton>
            </li>
          </ul>
        </template>
        <section v-if="sessionMetrics && (sessionMetrics.opened || sessionMetrics.saved || sessionMetrics.reclassified)" class="pre-review-assistant__session" aria-label="本次会话提效记录">
          <strong>本次会话</strong>
          <dl>
            <div><dt>助手打开</dt><dd>{{ sessionMetrics.opened }} 票</dd></div>
            <div><dt>保存或提交</dt><dd>{{ sessionMetrics.saved }} 票</dd></div>
            <div><dt>重新判定</dt><dd>{{ sessionMetrics.reclassified }} 票</dd></div>
          </dl>
        </section>
      </div>
    </aside>
  </Teleport>
</template>

<style scoped>
.pre-review-trigger { display: inline-flex; position: relative; }
.pre-review-trigger__button.el-button, .pre-review-assistant__close.el-button { width: var(--lucky-space-32); height: var(--lucky-space-32); min-width: var(--lucky-space-32); padding: 0; color: var(--lucky-color-neutral-regular); }
.pre-review-trigger__button.el-button:hover, .pre-review-trigger__button.el-button[aria-expanded='true'], .pre-review-assistant__close.el-button:hover { color: var(--lucky-color-brand-primary); background: var(--lucky-color-brand-extralight); }
.pre-review-trigger__risk { position: absolute; top: var(--lucky-space-4); right: var(--lucky-space-4); width: var(--lucky-space-8); height: var(--lucky-space-8); border-radius: 50%; border: 1px solid var(--lucky-color-neutral-white); background: var(--lucky-color-palette-danger-primary); pointer-events: none; }
.pre-review-assistant { display: flex; flex-direction: column; height: 100%; min-height: 0; background: var(--lucky-color-neutral-border-extralight); outline: none; }
.pre-review-assistant__header, .pre-review-assistant__results, .pre-review-assistant__row-title { display: flex; align-items: center; gap: var(--lucky-space-8); }
.pre-review-assistant__header { padding: var(--lucky-space-12) var(--lucky-space-16); border-bottom: 1px solid var(--lucky-color-neutral-border-lighter); }
.pre-review-assistant__header > svg { color: var(--lucky-color-brand-primary); }
.pre-review-assistant__header h3 { flex: 1; margin: 0; font-size: var(--lucky-font-size-t3); }
.pre-review-assistant__body { min-height: 0; padding: var(--lucky-space-16); overflow: auto; }
.pre-review-assistant__empty, .pre-review-assistant__meta {
  color: color-mix(in srgb, var(--lucky-color-neutral-regular) 88%, var(--lucky-color-neutral-primary));
  font-size: var(--lucky-font-size-t5);
  line-height: var(--lucky-line-height-t5);
}
.pre-review-assistant__welcome { display: grid; gap: var(--lucky-space-8); margin-bottom: var(--lucky-space-24); }
.pre-review-assistant__welcome--illustrated { padding: var(--lucky-space-16) var(--lucky-space-20) var(--lucky-space-20); border-radius: var(--lucky-radius-medium); background: var(--lucky-color-brand-extralight); }
.pre-review-assistant__art { display: block; width: 100%; max-width: 240px; margin: 0 auto var(--lucky-space-4); }
.pre-review-assistant__welcome h4 { margin: 0; font-size: var(--lucky-font-size-t1); line-height: var(--lucky-space-32); font-weight: var(--lucky-font-weight-semibold); }
.pre-review-assistant__welcome p { margin: 0; color: var(--lucky-color-neutral-regular); line-height: var(--lucky-line-height-body); text-wrap: pretty; }
.pre-review-assistant__start.el-button { justify-self: start; margin-top: var(--lucky-space-8); }
.pre-review-assistant__start :deep(svg) { margin-inline-start: var(--lucky-space-8); }
.pre-review-assistant__command-label { margin: 0 0 var(--lucky-space-8); font-weight: var(--lucky-font-weight-body-semibold); }
.pre-review-assistant__commands { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--lucky-space-8); margin-bottom: var(--lucky-space-16); }
.pre-review-assistant__commands .el-button { margin: 0; }
.pre-review-assistant__commands--welcome .el-button { justify-content: flex-start; height: var(--lucky-space-40); }
.pre-review-assistant__commands--welcome :deep(svg) { margin-inline-end: var(--lucky-space-8); color: var(--lucky-color-brand-primary); }
.pre-review-assistant__welcome-meta { display: block; }
.pre-review-assistant__results, .pre-review-assistant__row-title { justify-content: space-between; }
.pre-review-assistant__row-title { flex-wrap: wrap; }
.pre-review-assistant__row-identity { display: inline-flex; align-items: center; gap: var(--lucky-space-8); min-width: 0; }
.pre-review-assistant__recommended { display: inline-flex; flex: none; align-items: center; gap: var(--lucky-space-4); height: var(--lucky-space-20); padding: 0 var(--lucky-space-8); border-radius: var(--lucky-radius-pill); background: var(--lucky-color-brand-primary); color: var(--lucky-color-neutral-white); font-size: var(--lucky-font-size-t5); line-height: var(--lucky-line-height-t5); font-weight: var(--lucky-font-weight-body-semibold); white-space: nowrap; }
.pre-review-assistant__recommended svg { color: currentColor; }
.pre-review-assistant__checked-at { color: var(--lucky-color-neutral-primary); }
.pre-review-assistant__list { margin: var(--lucky-space-4) 0 0; padding: 0; list-style: none; }
.pre-review-assistant__list li { display: grid; gap: var(--lucky-space-4); padding: var(--lucky-space-12) 0; border-top: 1px solid var(--lucky-color-neutral-border-lighter); }
.pre-review-assistant__evidence { color: var(--lucky-color-neutral-primary); overflow-wrap: anywhere; }
.pre-review-assistant__evidence > small { display: block; }
.pre-review-assistant__priority { display: flex; align-items: center; gap: var(--lucky-space-8); color: var(--lucky-color-neutral-regular); font-size: var(--lucky-font-size-t5); line-height: var(--lucky-line-height-t5); }
.pre-review-assistant__row-action.el-button { justify-self: start; margin: 0; }
.pre-review-assistant__session { margin-top: var(--lucky-space-16); padding-top: var(--lucky-space-12); border-top: 1px solid var(--lucky-color-neutral-border-lighter); }
.pre-review-assistant__session > strong { display: block; margin-bottom: var(--lucky-space-8); font-size: var(--lucky-font-size-t5); }
.pre-review-assistant__session dl { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--lucky-space-8); margin: 0; }
.pre-review-assistant__session dl > div { padding: var(--lucky-space-8); border-radius: var(--lucky-radius-small); background: var(--lucky-color-neutral-white); }
.pre-review-assistant__session dt { color: var(--lucky-color-neutral-regular); font-size: var(--lucky-font-size-caption); line-height: var(--lucky-line-height-caption); }
.pre-review-assistant__session dd { margin: var(--lucky-space-2) 0 0; color: var(--lucky-color-neutral-primary); font-size: var(--lucky-font-size-t4); font-weight: var(--lucky-font-weight-body-semibold); }
</style>
