# Lucky design

Lucky design 是面向桌面中后台的设计规范、Vue 3 + Element Plus 品牌化组件工作台，以及可交互的业务页面范式。项目通过列表、详情与独立接入演示，验证组件和规范在真实业务布局中的使用方式。

当前仓库是设计系统工作台与原型，尚不是发布到 npm 的独立组件库；业务接口、持久化和权限能力需要由业务项目接入。

## 快速开始

建议使用 Node.js 22.19 或更新的兼容版本。

日常开发和本地预览统一使用主工作区。启动前用 `git rev-parse --show-toplevel` 确认目录。若端口已被占用，先核对已有服务的工作目录。

```bash
cd artifacts/lucky-element-plus-components
npm ci
npm run dev -- --host 127.0.0.1 --port 4175 --strictPort
```

启动后打开：

- [设计系统展示站](http://127.0.0.1:4175/)：基础规范、组件示例、接入代码及 AI Coding 提示词。
- [列表范式](http://127.0.0.1:4175/#patterns)：筛选、状态导航、表格固定列和视口预览。
- [详情范式](http://127.0.0.1:4175/#pattern-detail)：资料与提单表单对照、字段来源、箱货、邮件及客户协作样例。
- [独立接入演示](http://127.0.0.1:4175/integration-demo.html)：使用 Lucky 主题和组件完成任务的新建、校验、编辑与本地保存流程。

展示站面向 1280px 及以上桌面视口，并覆盖 1920px 以上宽屏。列表和详情可通过页面内的预览入口按浏览器视口查看。

## 当前能力与边界

- **基础规范**：字体、色彩、尺寸、间距、圆角、栅格、阴影及常见交互状态。数值以 [`tokens.json`](artifacts/lucky-homepage/tokens.json) 为事实源。
- **组件工作台**：基于 Element Plus 的 `Lucky*` 封装、品牌主题和可复制接入示例；组件导出入口为 [`src/components/index.ts`](artifacts/lucky-element-plus-components/src/components/index.ts)。
- **列表范式**：支持本地样例的筛选、查询、分页、列设置和列表／详情预览跳转。
- **详情范式**：支持字段编辑、来源值引用、箱货表格、PDF 预览、邮件及客户提交资料样例。客户邮件可按字段选择引用，遇到冲突需要确认。
- **草稿与服务**：详情草稿保存在当前会话内存中，刷新后不保留；客户提交邮件是固定样例。真实客户填写链接及有效期、邮件收发、船公司提交和服务端存储尚未接入。

## 业务接入

当前项目为私有工作台，没有 npm 发布流程。业务项目可参考 [组件工作台接入说明](artifacts/lucky-element-plus-components/README.md) 和 [`src/integration-demo/`](artifacts/lucky-element-plus-components/src/integration-demo/)：引入所需 Lucky 组件，加载品牌主题、运行时 Token 与组件适配样式，并按需配置 Element Plus 中文 locale。接入前应评估源码依赖和业务状态，而不是直接把展示站页面当作生产页面。

新增详情表单字段时，遵循[新增表单字段执行规范](artifacts/lucky-element-plus-components/docs/adding-form-fields.md)。

## 验证

```bash
cd artifacts/lucky-element-plus-components
npm run typecheck
npm run build
npm run check:names
node lucky-page-contract.mjs
```

浏览器验证需要先启动本地服务，并安装 Playwright Chromium：

```bash
npx playwright install chromium
node verification/integration-demo.mjs
node verification/customer-submission-loop.mjs
node verification/customer-form-preview.mjs
node verification/detail-material-pdf.mjs
node verification/detail-draft-verify.mjs
```

检查范围与已知限制见[详情范式审查记录](artifacts/lucky-element-plus-components/verification/detail-audit.md)和[状态验证说明](artifacts/lucky-element-plus-components/verification/README.md)。当前仍有无障碍语义及文字对比度待完善，不宣称整体 WCAG AA 合规。

## 目录

- [`artifacts/lucky-element-plus-components/`](artifacts/lucky-element-plus-components/)：展示站、Lucky 封装、主题、页面范式和验证脚本。
- [`artifacts/lucky-homepage/`](artifacts/lucky-homepage/)：Token 事实源、视觉规范、交互和生成约定。
- [`docs/superpowers/plans/`](docs/superpowers/plans/)：详情范式调研和阶段计划。

请保留上述相对目录结构：展示站会直接读取规范目录中的 `tokens.json`。
