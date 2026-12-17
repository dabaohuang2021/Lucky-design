# Lucky design 生成合同

> 版本：`1.1.16-spec`  
> 状态：设计稿与 HTML 生成基线，待原型与生产验收  
> 数值事实源：`tokens.json`；视觉语义：`design-spec.html`；交互行为：`interaction-framework.md`。

## 1. 目标与边界

本合同用于让新的业务页面在不重新发明视觉语言的前提下，从同一套结构、Token、状态和交互规则生成设计稿或 HTML 原型。

本合同定义生成约束，不交付业务页原型或生产组件库。`../lucky-element-plus-components` 是规范的视觉与交互验收页，只用于核对组件、Token 和状态，不得把实现偏差反向登记成新规范。

## 2. 事实源与优先级

| 优先级 | 文件 | 约束 |
|---:|---|---|
| 1 | `tokens.json` | 唯一数值事实源；Token、别名、例外和证据以此为准 |
| 2 | `tokens.css` | CSS 变量实现；新代码只使用 `--lucky-*` |
| 3 | `design-spec.html` | 颜色、文字、间距、组件和视觉语义 |
| 4 | `interaction-framework.md` | 筛选、表格、分页、弹窗、状态和键盘行为 |
| 5 | 本合同 | 设计稿、HTML 与 Element Plus 的生成边界 |
| 6 | `token-board.html` | 仅历史审计证据，不作为规范入口 |

当文档与数据冲突时，数值以 `tokens.json` 为准；若发现语义冲突，登记为 pending 或例外，不得静默选择一方。

## 3. 页面结构合同

生成页面必须按以下顺序组织：

1. 应用程序栏。
2. 主导航。
3. 一级 Tab。
4. 筛选区。
5. 状态区与批量操作区。
6. 表格容器：左固定 5 列、中横滚列、右固定操作列。
7. 分页器。
8. 浮层与弹窗。

业务页面通过字段配置、状态矩阵和操作权限体现差异。不得为不同业务复制一套新的导航、筛选、表头或分页骨架。

## 4. Token 引用顺序

按以下顺序选值：

1. 已登记的 Page Exception。
2. Component Token。
3. Semantic Token。
4. Primitive Token 仅用于定义、追溯或确实没有语义层的底层值。

页面不得直接引用 Primitive 色值来绕过语义；不得把 Page Exception 当作全局 Token。所有 Registry Token 必须能追溯到 `cssVar`、`source`、`scope`、`status` 和证据。规范页新提出但尚未落库的值必须标为 `pending Registry`，生成时可按其规范语义预留，但不得伪造 styleId、CSS 变量或宣称已闭环。

## 5. 禁止项

- 禁止裸色值、裸字号、裸行高、裸圆角、裸阴影和裸 Effect 数组。
- 禁止新建未登记的 `#RRGGBB` 或 `rgba()` 作为 UI 状态色。
- 禁止把 12/18、13/20 等中间文字规格当作正文或标签规格；正文 T4 为 14/22，辅助 T5 为 12/20。
- 禁止用同一固定列阴影套左右两侧；左、右分别引用 `--lucky-effect-shadow-sticky-left/right`。
- 禁止用页面级 CSS 深层覆盖 `.el-*` 修复个别页面。
- 禁止为了“更圆一点”新增 10 / 14 / 16 等圆角；已确认档位为 2 / 4 / 8 / 12。
- 产品 UI 与正文统一使用 `font.family.sans`；重要统计数字使用 `font.family.numeric`（Barlow Medium 500 + tabular-nums），不得把 Barlow 或等宽字体用于普通 UI 文案。
- 所有图标使用 Lucide（`icon.library = lucide`），线宽 1.75；禁止以字符符号冒充图标。Element Plus 的可见默认图标必须通过封装组件替换，不得在页面级深层覆盖。
- 禁止在未登记的情况下新增组件变体、状态颜色或列固定策略。
- 禁止把开发实现造成的偏差写成新的视觉基线。

## 6. 状态矩阵

所有可交互页面按以下状态设计、实现和验收；不适用时可标记“不适用”，但不能默认缺失。

| 状态 | 必须表达 | 生成要求 |
|---|---|---|
| default | 可理解、可操作 | 使用已确认组件几何与语义 |
| hover | 指针经过 | 不改变布局，不新增未登记颜色 |
| focus | 键盘焦点 | 可见焦点环或等价边界，颜色非唯一信号 |
| active | 按下或当前项 | 与 hover / selected 可区分 |
| disabled | 不可用 | 降低强调并提供原因或上下文，禁止假装可点击 |
| selected | 选中或当前行 | 同时使用背景、文字或图标，不只靠颜色 |
| loading | 请求进行中 | 保留结构尺寸，避免页面跳动和重复提交 |
| empty | 无数据 | 解释原因，提供重置或调整条件 |
| error | 请求或校验失败 | 显示摘要、具体位置和重试/修复动作 |
| no-permission | 无权限 | 说明权限边界，不展示必然失败的动作 |
| dirty | 未保存修改 | 离开或关闭前提示，保存成功后清理 |

状态组合必须显式定义。例如 `loading + selected` 不得让用户误以为已保存；`dirty + error` 不得把失败输入清空。

## 7. 设计稿生成合同

设计稿必须使用 Lucky design 已有的文字、颜色、描边与 Effect Style，并保留 `styleId` 证据。生成时：

1. 先确认业务区块与字段。
2. 选择既有页面骨架。
3. 建立或复用语义 Token。
4. 绑定组件变体和状态。
5. 回读样式引用与尺寸。
6. 登记例外和 pending。
7. 通过交付自检后再交付。

设计稿中的表格必须保留 32px 表头、内容自适应数据行（64px 仅为单行参考）、24px 状态标签、1px 横向分割线、控件默认 32 / 大 40 / 紧凑 28 三档，以及左 5 右 1 固定列结构。未声明尺寸的控件使用标准 32 与 T4 正文；页面范式筛选 Select 使用标准 32；40 与 28 只在明确变体中使用。

## 8. HTML 生成合同

HTML 原型必须：

- 引入当前 `tokens.css`，新页面只使用 `--lucky-*`。
- 以 `.lucky-theme` 作为主题作用域，浮层与 Teleport 节点也继承该主题。
- 使用语义化 HTML，保持键盘顺序和焦点可见。
- 表格使用独立滚动容器；页面根节点不得产生横向滚动。
- 状态标签、按钮、Select、分页与弹窗使用统一变体，不在页面内写一次性样式。
- 对 loading、empty、error、no-permission 和 dirty 做可视状态。
- 保留查询快照与草稿分离，不能只画“成功态”。

HTML 原型不等于生产组件。生产实现仍需按 `element-plus-adapter.md` 接入。

## 9. Element Plus 映射边界

- 设计 Token → Element Plus CSS 变量：允许。
- 设计组件几何 → Element Plus 公开 props / tokens：优先。
- 复杂视觉语义 → 主题入口、组件 wrapper、slot：按适配合同。
- 页面级 `.el-*` 深层覆盖：禁止。
- 第二套主题或页面私有 Element Plus 变量：禁止。
- Element Plus 基线：`2.14.8`；主题适配层：`element-plus-theme.css`。Vue 版本、命名空间与生产包结构仍为 `pending`。

## 10. 交付自检

### 结构与视觉

- [ ] 页面骨架与业务差异已登记。
- [ ] 所有已落库的颜色、文字、圆角、描边和 Effect 均可追溯到 Token；规范新增但尚未落库的值明确标为 `pending Registry`。
- [ ] 表格左 5 右 1 固定，只有中间容器横向滚动。
- [ ] 控件未声明尺寸时默认标准 32；大 40、紧凑 28 均为 Registry Token，且只在明确场景使用。
- [ ] 状态标签 24 / r4 / T5，状态色按 Primary / Dark / Extralight / Lighter / Light 五档检查。
- [ ] 徽标按大圆角 r12、小圆角 r4 使用。
- [ ] 表头 32、数据行 Auto；64px 仅单行参考；行间使用 1px 横向分割线。
- [ ] 页面最小宽度 1280，标准画板 1920×1080，内容区不设固定最大宽度。

### 状态与交互

- [ ] default / hover / focus / active / disabled / selected / loading / empty / error / no-permission / dirty 已覆盖。
- [ ] 查询快照与草稿分离。
- [ ] 查询、状态、排序和页大小变化后回第 1 页。
- [ ] 行操作阻断冒泡，不可用动作不伪装成可用。
- [ ] 弹窗焦点进入、限制、关闭和恢复成立。
- [ ] 返回详情可恢复页码、排序、横滚位置和触发行。

### 数据与文档

- [ ] `tokens.json` 可解析，Registry / A2UI / 别名 / 例外统计与文档一致。
- [ ] `element-plus-theme.css` 的 `--el-*` 均存在于 Element Plus 2.14.8；不存在伪造的表格/标签尺寸变量。
- [ ] 新增值已登记 Registry 与例外。
- [ ] pending 与已关闭项没有混写。
- [ ] `token-board.html` 未被改写为第二事实源。
- [ ] 表单错误文案、描边与超限计数使用 Danger Primary `#FF5733`。状态标签、胶囊、消息与数字角标使用已登记的状态 Dark；`text-strong` 只用于专项高对比，颜色对比度例外由 `EX-012` 管理，axe-core 非颜色结果不得替代业务页面验收。

## 11. 验收问题

一个新页面如果只看以下文件即可完成设计稿与 HTML 生成，视为合同满足阶段一目标：

1. `tokens.json` 提供唯一数值。
2. `tokens.css` 提供可引用实现。
3. `design-spec.html` 解释视觉语义。
4. `interaction-framework.md` 解释行为。
5. 本合同解释边界与自检。

若生成者仍需在页面内自行决定颜色、字号、圆角、表格分区或错误状态，则合同不完整，必须更新规范而不是在页面里临时发明。

## 12. 协作约定与 AI Coding 提示词

以下条款是设计、研发与 AI 编码共同执行的基础约定；组件工作台概览同步展示，二者不一致时以本节为准。

| 条款 | 约定 |
|---|---|
| 字体范围 | UI、标题与正文使用 `--lucky-font-family-sans`；默认正文 T4 `14 / 22 / 400`，辅助 T5 `12 / 20`；标题 H1–H8、正文 T1–T5，不新增字级 |
| 数字字体 | 重要统计数字使用 Barlow Medium 500 + `tabular-nums`；不用于普通 UI 文案 |
| 图标 | 唯一图标库 Lucide，线宽 `1.75`，尺寸 `14 / 16 / 20`；禁用字符符号；颜色继承文字色 |
| 组件默认值 | 未声明尺寸时标准 `32px` + T4 `14 / 22`；大 `40px` / T3 `16 / 24` 用于主操作；紧凑 `28px` / T5 `12 / 20` 仅明确声明时使用 |
| 页面范式 | 筛选 Select 使用标准 `32`，不默认套用紧凑态 |
| Token 纪律 | 页面只引用 Semantic / Component Token；不写裸值、不建第二套主题、不做页面级 `.el-*` 深层覆盖或 `!important` |

### 12.1 通用提示词模板

复制以下内容，与 `tokens.json`、`tokens.css` 一并交给 AI 编码工具：

```text
你是 Lucky design 的前端交付工程师。请基于 Lucky design 规范与 Vue 3 + Element Plus 2.14.8 技术栈，生成可运行的页面或组件代码。

必须遵守：
1. 数值只引用 tokens.json / tokens.css 中已登记的 Token；禁止裸色值、裸字号、裸圆角、裸阴影和页面私有变量。
2. UI、标题与正文使用产品字体栈 --lucky-font-family-sans；默认正文为 T4 14/22/400。
3. 重要统计数字使用 Barlow Medium 500 与 tabular-nums；Barlow 不得用于普通 UI 文案。
4. 图标只使用 Lucide，线宽 1.75，尺寸 14/16/20；禁止用字符符号代替图标，图标颜色继承文字色。
5. 未显式声明尺寸时，控件使用标准 32px 高 + T4 14/22；大 40px（T3 16/24）与紧凑 28px（T5 12/20）仅在明确场景声明。Select 展开或聚焦时使用悬停边框色，不使用品牌色边框。
6. 一级 Tab 标题到选中描边 12px；二级 Tab 与一级状态单选过滤项统一为 32px / T4 14/22、标题到选中描边 10px；状态项由文字 + 数量徽标组成，选中下划线覆盖整项，不是 Select；待处理、系统处理中、出单异常等含下级状态的分组，在选中后以 12px 间距展开 28px / T5 12/20 紧凑单选行，项间距 16px、内边距 4/8、r4；页面范式中筛选区与二级 Tab 之间不画上分割线，一级状态行底部使用与一级 Tab 相同的 1px 分割线，下级项在固定分割线下方展开。
7. 通过 Lucky* 封装组件消费 Element Plus；不在页面级深层覆盖 .el-*，不使用 !important。
8. 列表页用 Element Plus Table 实现固定列与横向滚动；左侧固定业务列、中间滚动、右侧固定操作列，选中行使用品牌浅底。
9. 覆盖 default / hover / focus / active / disabled / selected / loading / empty / error / dirty 状态；不适用项写明原因。
10. 输出可直接运行的代码，并列出使用的 Token 与例外；规范缺失时标记 pending，不自行发明样式。
```

### 12.2 产出要求

- 提示词中的技术栈、Token 路径与组件契约必须与 `element-plus-adapter.md` 一致；升级 Element Plus 或更换技术栈时同步修订本节。
- AI 生成物必须通过 §10 交付自检；不能因为提示词命中就跳过状态矩阵、固定列与溢出检查。
- 规范缺失时输出 `pending` 与建议值，不得把推测值写入 Token 或页面样式的既成事实。
