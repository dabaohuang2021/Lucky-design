<script setup lang="ts">
import { ref } from 'vue'
import { ElOption } from 'element-plus'
import { ArrowRight, ArrowUpRight, Check, Mail, Search, Settings } from '@lucide/vue'
import { LuckyBadge, LuckyButton, LuckySelect, LuckySwitch, LuckyTag } from '../components'

const port = ref('ningbo')
const notify = ref(true)
const ports = [
  { value: 'ningbo', label: '宁波 · NINGBO' },
  { value: 'shanghai', label: '上海 · SHANGHAI' },
  { value: 'singapore', label: '新加坡 · SINGAPORE' },
]
</script>

<template>
  <div class="narrative lucky-theme">
    <header class="narrative-header">
      <div class="narrative-container narrative-header__inner">
        <strong>Lucky design</strong>
        <nav aria-label="预览导航"><a href="#principles">主张</a><a href="#proof">证明</a><a href="#endings">出口</a></nav>
        <a class="narrative-header__cta" href="/#overview">返回主站<ArrowUpRight :size="14" /></a>
      </div>
    </header>

    <main class="narrative-container">
      <section class="narrative-hero" aria-labelledby="narrative-title">
        <p class="narrative-kicker">设计系统 · 叙事版预览 · 1.1.16</p>
        <h1 id="narrative-title">让中后台界面，<br />从第一行 Token 开始就可靠。</h1>
        <p class="narrative-lead">Lucky design 把设计决策沉淀为六档色板、组件默认尺寸和可执行的接入约定。设计与研发看同一份数值，AI 按同一份约束生成。</p>
        <div class="narrative-hero__actions">
          <LuckyButton tag="a" href="/#patterns" type="primary">看业务范式<ArrowRight :size="16" /></LuckyButton>
          <LuckyButton tag="a" href="/#foundation">读执行约束</LuckyButton>
        </div>

        <div class="narrative-canvas" aria-label="实时组件演示">
          <div class="narrative-canvas__stage">
            <div class="demo-panel">
              <LuckySelect v-model="port" filterable clearable placeholder="起运港" aria-label="起运港演示">
                <ElOption v-for="item in ports" :key="item.value" :value="item.value" :label="item.label" />
              </LuckySelect>
              <div class="demo-tags"><LuckyTag status="warning" variant="outline">待处理</LuckyTag><LuckyTag status="success">VC 已出</LuckyTag><LuckyTag status="danger" variant="outline">异常</LuckyTag></div>
              <div class="demo-badge"><LuckyBadge :value="4" shape="small"><LuckyButton text aria-label="邮件消息"><Mail :size="16" /></LuckyButton></LuckyBadge><span>4 条未读</span></div>
            </div>
            <div class="demo-side">
              <label class="demo-switch"><span>船公司变更通知</span><LuckySwitch v-model="notify" aria-label="船公司变更通知" /></label>
              <p class="demo-hint">同一批 Lucky 组件，嵌入任何业务页都保持默认 32px 与品牌语义。</p>
            </div>
          </div>
          <div class="narrative-canvas__meta">
            <span><Check :size="14" />Token 驱动</span><span><Check :size="14" />Element Plus 2.14</span><span><Check :size="14" />中文场景</span>
          </div>
        </div>
      </section>

      <section id="principles" class="narrative-section" aria-labelledby="principles-title">
        <header class="narrative-section__head"><h2 id="principles-title">三条立场</h2><p>先约束，再生成。偏离必须登记为例外。</p></header>
        <div class="narrative-principles">
          <article><span>01</span><h3>数值单一事实源</h3><p>tokens.json 是唯一源头，页面不写魔法值。</p></article>
          <article><span>02</span><h3>组件薄封装</h3><p>保留 Element Plus 的 props、事件与 v-model，只替换语义。</p></article>
          <article><span>03</span><h3>业务范式先行</h3><p>组件按列表、详情的真实缺口补充，不做仓库堆料。</p></article>
        </div>
      </section>

      <section id="proof" class="narrative-section narrative-section--accent" aria-labelledby="proof-title">
        <header class="narrative-section__head"><h2 id="proof-title">从规范到页面</h2><p>同一条链路：Token → 封装 → 列表与详情。</p></header>
        <div class="narrative-proof">
          <a href="/#foundation"><strong>基础规范</strong><span>字号、色板、圆角、间距、阴影的场景化说明</span><ArrowRight :size="16" /></a>
          <a href="/#basic-controls"><strong>组件与变体</strong><span>27 个封装，按钮、选择器、表格、浮层全链路</span><ArrowRight :size="16" /></a>
          <a href="/#patterns"><strong>页面范式</strong><span>提单接单列表与详情，可直接预览与交互</span><ArrowRight :size="16" /></a>
          <a href="/integration-demo.html"><strong>接入演示</strong><span>独立入口，校验、保存与离开保护全流程</span><ArrowRight :size="16" /></a>
        </div>
      </section>

      <section id="endings" class="narrative-section" aria-labelledby="endings-title">
        <header class="narrative-section__head"><h2 id="endings-title">开始使用</h2><p>按你的角色选择入口。</p></header>
        <div class="narrative-exits">
          <a href="/#ai-prompt"><Settings :size="16" /><strong>AI Coding</strong><small>复制生成约束提示词</small><ArrowRight :size="16" /></a>
          <a href="/#foundation"><Search :size="16" /><strong>设计 Token</strong><small>查数值、场景与例外登记</small><ArrowRight :size="16" /></a>
          <a href="/integration-demo.html"><ArrowUpRight :size="16" /><strong>接入验证</strong><small>从空表单到保存的闭环</small><ArrowRight :size="16" /></a>
        </div>
      </section>
    </main>

    <footer class="narrative-footer">
      <div class="narrative-container narrative-footer__inner">
        <span>Lucky design · 叙事版预览</span>
        <nav aria-label="页脚入口"><a href="/#overview">主站</a><a href="/#patterns">页面范式</a><a href="/integration-demo.html">接入演示</a></nav>
        <span>v1.1.16 · Element Plus 2.14.8</span>
      </div>
    </footer>
  </div>
</template>

<style>
body { margin: 0; }
.narrative { min-height: 100vh; background: var(--lucky-color-neutral-white); color: var(--lucky-color-neutral-primary); font: var(--lucky-font-size-body)/var(--lucky-line-height-body) var(--lucky-font-family-sans); }
.narrative *, .narrative *::before, .narrative *::after { box-sizing: border-box; }
.narrative-container { max-width: 1248px; margin-inline: auto; padding-inline: var(--lucky-space-24); }
.narrative-header { position: sticky; top: 0; z-index: 20; background: rgba(255, 255, 255, .92); backdrop-filter: blur(8px); border-bottom: var(--lucky-border-width) solid var(--lucky-color-neutral-border-lighter); }
.narrative-header__inner { display: flex; align-items: center; gap: var(--lucky-space-32); height: var(--lucky-layout-nav-height); }
.narrative-header__inner strong { font-size: var(--lucky-font-size-h7); font-weight: var(--lucky-font-weight-h7); }
.narrative-header__inner nav { display: flex; gap: var(--lucky-space-24); margin-inline: auto; }
.narrative-header__inner nav a, .narrative-header__cta { color: var(--lucky-color-neutral-regular); text-decoration: none; font-size: var(--lucky-font-size-t5); }
.narrative-header__inner nav a:hover, .narrative-header__inner nav a:focus-visible { color: var(--lucky-color-brand-primary); }
.narrative-header__cta { display: inline-flex; align-items: center; gap: var(--lucky-space-8); }
.narrative-hero { padding: var(--lucky-space-64) 0 var(--lucky-space-48); }
.narrative-kicker { margin: 0 0 var(--lucky-space-16); color: var(--lucky-color-neutral-regular); font-size: var(--lucky-font-size-t5); letter-spacing: .04em; text-transform: uppercase; }
.narrative-hero h1 { max-width: 880px; margin: 0; font-size: var(--lucky-font-size-h2); line-height: var(--lucky-line-height-h2); font-weight: var(--lucky-font-weight-h2); letter-spacing: -.01em; }
.narrative-lead { max-width: 720px; margin: var(--lucky-space-24) 0 0; color: var(--lucky-color-neutral-regular); font-size: var(--lucky-font-size-t2); line-height: var(--lucky-line-height-t2); }
.narrative-hero__actions { display: flex; gap: var(--lucky-space-16); margin-top: var(--lucky-space-32); }
.narrative-canvas { margin-top: var(--lucky-space-48); border: var(--lucky-border-width) solid var(--lucky-color-neutral-border-lighter); border-radius: var(--lucky-radius-medium); background: var(--lucky-color-neutral-border-extralight); padding: var(--lucky-space-48); display: grid; gap: var(--lucky-space-32); }
.narrative-canvas__stage { display: grid; grid-template-columns: minmax(0, 1fr) 280px; gap: var(--lucky-space-24); align-items: start; }
.demo-panel { display: grid; gap: var(--lucky-space-16); justify-items: start; border-radius: var(--lucky-radius-medium); background: var(--lucky-color-neutral-white); padding: var(--lucky-space-32); box-shadow: var(--lucky-effect-shadow-popover); }
.demo-panel .el-select { width: 320px; }
.demo-tags { display: flex; gap: var(--lucky-space-8); }
.demo-badge { display: flex; align-items: center; gap: var(--lucky-space-12); color: var(--lucky-color-neutral-regular); font-size: var(--lucky-font-size-t5); }
.demo-side { display: grid; gap: var(--lucky-space-16); border-radius: var(--lucky-radius-medium); background: var(--lucky-color-palette-brand-extralight); padding: var(--lucky-space-24); }
.demo-switch { display: flex; align-items: center; justify-content: space-between; gap: var(--lucky-space-16); font-size: var(--lucky-font-size-t4); }
.demo-hint { margin: 0; color: var(--lucky-color-palette-brand-dark); font-size: var(--lucky-font-size-t5); line-height: var(--lucky-line-height-t5); }
.narrative-canvas__meta { display: flex; flex-wrap: wrap; gap: var(--lucky-space-24); color: var(--lucky-color-neutral-regular); font-size: var(--lucky-font-size-t5); }
.narrative-canvas__meta span { display: inline-flex; align-items: center; gap: var(--lucky-space-8); }
.narrative-section { padding: var(--lucky-space-56) 0; border-top: var(--lucky-border-width) solid var(--lucky-color-neutral-border-lighter); }
.narrative-section--accent { background: var(--lucky-color-neutral-border-extralight); }
.narrative-section__head { margin-bottom: var(--lucky-space-32); }
.narrative-section__head h2 { margin: 0; font-size: var(--lucky-font-size-h3); line-height: var(--lucky-line-height-h3); font-weight: var(--lucky-font-weight-h3); }
.narrative-section__head p { margin: var(--lucky-space-8) 0 0; color: var(--lucky-color-neutral-regular); font-size: var(--lucky-font-size-t4); }
.narrative-principles { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--lucky-space-24); }
.narrative-principles article { display: grid; gap: var(--lucky-space-8); padding-top: var(--lucky-space-16); border-top: 2px solid var(--lucky-color-brand-primary); }
.narrative-principles article span { color: var(--lucky-color-neutral-regular); font-size: var(--lucky-font-size-t5); }
.narrative-principles article h3 { margin: 0; font-size: var(--lucky-font-size-h6); font-weight: var(--lucky-font-weight-h6); }
.narrative-principles article p { margin: 0; color: var(--lucky-color-neutral-regular); font-size: var(--lucky-font-size-t5); line-height: var(--lucky-line-height-t5); }
.narrative-proof { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--lucky-space-24); }
.narrative-proof a { display: grid; grid-template-columns: 1fr auto; grid-template-rows: auto auto; column-gap: var(--lucky-space-16); row-gap: var(--lucky-space-4); padding: var(--lucky-space-24); background: var(--lucky-color-neutral-white); border: var(--lucky-border-width) solid var(--lucky-color-neutral-border-light); border-radius: var(--lucky-radius-medium); text-decoration: none; color: var(--lucky-color-neutral-primary); transition: border-color var(--lucky-motion-duration-fast) var(--lucky-motion-ease-standard), box-shadow var(--lucky-motion-duration-fast) var(--lucky-motion-ease-standard); }
.narrative-proof a:hover, .narrative-proof a:focus-visible { border-color: var(--lucky-color-palette-brand-lighter); box-shadow: var(--lucky-effect-shadow-popover); }
.narrative-proof a strong { font-size: var(--lucky-font-size-h6); font-weight: var(--lucky-font-weight-h6); }
.narrative-proof a span { grid-row: 2; color: var(--lucky-color-neutral-regular); font-size: var(--lucky-font-size-t5); }
.narrative-proof a svg { grid-row: 1 / 3; align-self: center; color: var(--lucky-color-neutral-regular); }
.narrative-exits { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--lucky-space-24); }
.narrative-exits a { display: flex; align-items: center; gap: var(--lucky-space-12); padding: var(--lucky-space-16) var(--lucky-space-24); border: var(--lucky-border-width) solid var(--lucky-color-neutral-border-light); border-radius: var(--lucky-radius-medium); text-decoration: none; color: var(--lucky-color-neutral-primary); }
.narrative-exits a > svg:first-child { color: var(--lucky-color-brand-primary); }
.narrative-exits strong { font-size: var(--lucky-font-size-t4); font-weight: var(--lucky-font-weight-t4); }
.narrative-exits small { color: var(--lucky-color-neutral-regular); font-size: var(--lucky-font-size-t5); margin-left: auto; }
.narrative-exits a:last-child svg:last-child { color: var(--lucky-color-neutral-regular); }
.narrative-footer { border-top: var(--lucky-border-width) solid var(--lucky-color-neutral-border-lighter); padding: var(--lucky-space-32) 0; }
.narrative-footer__inner { display: flex; align-items: center; gap: var(--lucky-space-32); color: var(--lucky-color-neutral-regular); font-size: var(--lucky-font-size-t5); }
.narrative-footer__inner nav { display: flex; gap: var(--lucky-space-24); margin-inline: auto; }
.narrative-footer__inner a { color: inherit; text-decoration: none; }
.narrative-footer__inner a:hover { color: var(--lucky-color-brand-primary); }
@media (max-width: 1024px) {
  .narrative-canvas__stage, .narrative-principles, .narrative-proof, .narrative-exits { grid-template-columns: 1fr; }
  .narrative-hero h1 { font-size: var(--lucky-font-size-h3); line-height: var(--lucky-line-height-h3); }
  .narrative-hero__actions { flex-wrap: wrap; }
}
</style>
