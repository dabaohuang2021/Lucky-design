# Lucky design · Element Plus 接入合同

> 版本：`1.1.16-spec`  
> Element Plus 基线：`2.14.8`  
> 状态：规范层接入约束；组件工作台（`../lucky-element-plus-components`）用于验收，不构成生产组件库  
> 数值事实源：`tokens.json`；视觉语义：`design-spec.html`；交互行为：`interaction-framework.md`。

## 1. 目标与边界

本合同约束 Lucky design 后续 Vue 3 + Element Plus 界面的主题接入、Token 映射、浮层继承和扩展方式，使 Element Plus 保留其组件结构和交互能力，同时呈现 Lucky design 品牌。

本规范层只定义：

- `tokens.json` / `tokens.css` 的 Lucky design Token。
- `element-plus-theme.css` 的主题适配层。
- `lucky-element-plus-design-variables.md` 的完整映射与使用规范。

验收用组件工作台与薄封装源码位于 `../lucky-element-plus-components`，用于验证公开扩展点和交互；生产共享组件包、主题 npm 包不在本合同范围内。

## 2. 唯一主题入口

每个应用只允许一个 Lucky design 主题入口，负责按顺序加载 Element Plus 样式、`tokens.css` 和 `element-plus-theme.css`。

```html
<link rel="stylesheet" href="element-plus/theme-chalk/index.css">
<link rel="stylesheet" href="tokens.css">
<link rel="stylesheet" href="element-plus-theme.css">
<link rel="stylesheet" href="app.css">
```

```html
<div class="lucky-theme">
  <App />
</div>
```

- 主题入口在应用根部初始化一次；禁止在页面、路由或业务组件重复引入。
- 新页面禁止写裸色值、裸字号、裸圆角、裸阴影或组件尺寸；统一从 `--lucky-*` 读取。
- 业务页面不得直接引用 `--el-*`；`--el-*` 只属于适配层。
- 不使用 `!important` 修补主题，不创建页面私有 Token 文件或第二套主题。

## 3. `.lucky-theme` 作用域

- 应用根节点使用 `.lucky-theme`。
- `tokens.css` 可在 `:root` 定义变量；`element-plus-theme.css` 内所有 `--el-*` 映射必须限定在 `.lucky-theme`。
- Element Plus 的 Dialog、Select 下拉、DatePicker、Message、Notification、Tooltip、Popover 等 Teleport 内容必须显式获得 `.lucky-theme` 或等效变量上下文。
- 不依赖“浮层刚好继承到祖先”；每次新增浮层组件都验证其根节点主题来源。
- 在同一宿主页面嵌入多个设计系统时，不把 Lucky design 覆盖写成无作用域的 `body` / `:root` 主题。

## 4. 品牌映射

Element Plus 需要九档主色，Lucky design 品牌只有五档。只映射有明确设计语义的五档：

```css
--el-color-primary: var(--lucky-color-brand-primary);
--el-color-primary-dark-2: var(--lucky-color-brand-dark);
--el-color-primary-light-3: var(--lucky-color-brand-light);
--el-color-primary-light-7: var(--lucky-color-brand-lighter);
--el-color-primary-light-9: var(--lucky-color-brand-extralight);
```

Element Plus 仍需要 `light-5` / `light-8`。它们由主题适配层计算：

```css
--el-color-primary-light-5:
  color-mix(in srgb, var(--lucky-color-brand-primary) 50%, var(--lucky-color-neutral-white));
--el-color-primary-light-8:
  color-mix(in srgb, var(--lucky-color-brand-primary) 16%, var(--lucky-color-neutral-white));
```

`light-5` / `light-8` 是 **adapter-derived**，不是 Lucky design 品牌第六、七档；不得加入设计稿 Registry，也不得在文档中称为品牌色。

Element Plus 内建状态色按 Lucky design 的 `text / bg / border` 语义映射：

| Element Plus 状态 | 主色 | 浅底 `light-9` | 描边 `light-8` | 来源 |
|---|---|---|---|---|
| Success | `color.status.success.text` | `color.status.success.bg` | `color.status.success.border` | direct |
| Warning | `color.status.warning.text` | `color.status.warning.bg` | warning text 混白 32% | derived |
| Danger | `color.status.danger.text` | `color.status.danger.bg` | danger text 混白 32% | derived |
| Error | 复用 danger text | 复用 danger bg | danger text 混白 32% | derived |
| Info | `color.status.info.text` | `color.status.info.bg` | `color.status.info.border` | direct |

`warning / danger / error` 的 `light-8` 只在 adapter 派生，不成为新的 Registry 状态 Token。`error` 复用 danger，不建立第二套错误红。

完整映射矩阵见 `lucky-element-plus-design-variables.md` §4–§5。

## 5. 控件、状态与尺寸

| 变体 | 高度 | Element Plus 变量 | 使用范围 |
|---|---:|---|---|
| 大 | 40 | `--el-component-size-large` | 高点击热区、大控件 |
| 标准 | 32 | `--el-component-size` | 默认；未声明尺寸的常规控件 |
| 紧凑 | 28 | `--el-component-size-small` | 仅在明确声明的紧凑区域使用 |

- 未声明尺寸时使用 32px；40 / 32 / 28 是三个正式 Registry Token，不由页面自行覆盖。
- 控件圆角 r4，复选框 16×16、r2。
- Tag 高度 24、水平 padding 8、r4、T5 `12 / 20 / 400`；Element Plus 2.14.8 无公开高度与水平 padding 变量，使用 `.lucky-theme .el-tag` 受控适配。
- `--el-tag-font-size` 只映射 T5 字号；字重 400 与行高 20 必须由同一个受控选择器锁定，不得使用 `caption-semibold`。
- 多选 Select 的已选值复用中性实心 Tag，并保留 Element Plus 原生快捷删除；删除按钮悬停态使用中性深底与辅助文字色，不使用品牌紫或默认青色。
- 表单错误文案、描边与超限计数使用 Danger Primary `#FF5733`。状态标签、胶囊、Message / Notification / Alert 与数字角标默认引用同组 Dark；`text-strong`（Deep）仅用于明确要求高对比的专项场景。相关 AA 不达标组合由 `EX-012` 管理，不宣称整体 WCAG AA 合规。

## 6. 表格

| 项目 | 规范 | 实现方式 |
|---|---|---|
| 表头 | 32px | `.lucky-theme .el-table__header th.el-table__cell` |
| 数据行 | `auto` | `.lucky-theme .el-table__body td.el-table__cell { height: auto; }` |
| 单行参考 | 64px | 设计稿参考，不写死到 CSS |
| 行间分割线 | 1px | 表格受控适配 |
| 固定列 | 左 5 + 右 1 | `fixed` 列与 sticky Effect |
| 中间滚动 | 是 | 表格容器独立横向滚动 |
| 页面横滚 | 否 | 页面根节点不得溢出 |

Element Plus 2.14.8 没有 `--el-table-row-height`、`--el-table-header-height`。禁止伪造这两个变量，也不得使用：

```css
.el-table__row { height: 64px; }
```

64px 只能作为单行内容参考，不能锁死多行数据。

固定列使用 Element Plus 2.14.8 的左右独立公开变量，分别绑定 Lucky design Effect：

```css
--el-table-fixed-left-column: var(--lucky-effect-shadow-sticky-left);
--el-table-fixed-right-column: var(--lucky-effect-shadow-sticky-right);
```

不得伪造单一 `--el-table-fixed-box-shadow`，也不得把左右阴影互换。

## 7. 允许的扩展方式

按以下顺序实现：

1. Element Plus 公开 props、slots 和公开 CSS 变量。
2. `element-plus-theme.css` 中的全局 `--el-*` 映射。
3. Lucky design wrapper 提供的语义类名和 slot。
4. 确无公开扩展点时，才在主题入口增加受控选择器，并登记选择器、原因和回归范围。
5. 仍无法满足时，才提出自有组件替代，并按变更流程评审。

禁止顺序反转：不得先在页面写深层覆盖，再倒推成规范。

## 8. 受控适配清单

以下规则只允许出现在 `element-plus-theme.css`：

```css
.lucky-theme .el-tag {
  height: var(--lucky-status-tag-height);
  padding-inline: var(--lucky-status-tag-padding-x);
  font-weight: var(--lucky-font-weight-regular);
  line-height: var(--lucky-line-height-caption);
}

.lucky-theme .el-table__header th.el-table__cell {
  height: var(--lucky-table-header-height);
  padding-block: 0;
}

.lucky-theme .el-table__body td.el-table__cell {
  height: auto;
  border-bottom: var(--lucky-border-width) solid var(--lucky-border-color-weak);
}
```

受控适配的原因：

| 目标 | Element Plus 2.14.8 能力 | 结论 |
|---|---|---|
| Tag 24px | 无原生高度变量 | controlled-adapter |
| Tag 水平 padding 8 | 无完整公开变量 | controlled-adapter |
| 表头 32px | 无原生表头高度变量 | controlled-adapter |
| 数据行 auto | 无行高变量；默认由内容决定 | controlled-adapter 确保不锁死 |
| 固定列左右阴影 | `--el-table-fixed-left-column` / `--el-table-fixed-right-column` | 公开变量 direct 映射 |

### 详情范式适配登记（2026-12-03）

以下适配集中在 `element-plus-theme.css`，只影响列出的上下文，不在业务页面覆盖 Element Plus 内部结构：

| 上下文 | 原因与边界 | 回归范围 |
|---|---|---|
| `.lucky-tabs--document` | `LuckyTabs variant="document"` 明确声明 49px 资料页头；清零 header 外距并隐藏内部基线，二级 Tab 仍为 32px | 基础枚举、页头对齐、Tab、红色未读气泡 |
| `.bill-detail-document`、`.bill-detail-summary__tools`、`.bill-detail-file-info`、`.bill-container-preview__row-actions` | 在指定工具条适配原生按钮尺寸、颜色及相邻外距，不影响全站按钮 | PDF、工具条、箱货行操作及普通 32px 按钮 |
| `.bill-detail-fields`、`.bill-detail-display-options` | 原生 FormItem 内容最小宽度、Label 对齐与窄容器纵排；Checkbox 外距适配 flex gap | 1440 / 1200 / 900px、固定 Label、必填星号与错误提示 |
| `.bill-party-preview`、`.bill-text-preview__input`、`.bill-detail-long-link` | Textarea 预留行号、逐行计数和总字数空间，正文仍为 T4 14/22 | 多行文本、计数、长行内部滚动 |
| `.bill-source-table`、`.bill-cargo-table` | 来源行随内容自适应、表格 Select 填满单元格 | 来源引用、3 行截断与 Tooltip、箱货展开表格 |
| 全局 `.el-form-item`；详情 grid 清零外距 | 统一默认 8px 项间距，错误进入正常流；详情 grid 自带 8px gap，不叠加 FormItem 外距 | 基础表单、空值错误、多行错误、编辑后错误消失 |
| `.lucky-table--editable`、`.lucky-table-field` | `LuckyTable variant="editable"` 与 `LuckyTableField` 统一主子表线框、融合控件和红框悬停原因；不改变默认列表表格 | 基础编辑网格、所有必填箱货列、编辑消错 |
| 全局横向 `.el-form-item__label` | 横向 Label 按当前组件尺寸垂直居中；顶部 Label 保持独立布局 | 基础与详情的左/右标签、港地、单选与多选 |
| `.bill-detail-summary__tools` | 图标与文字间距 8px；摘要信息与工具文字的实际总宽度超过容器可用宽度时仅显示图标，保留 aria-label 与 title | 宽窄屏、键盘、工具弹窗 |

自适应 Label 使用 Form 公开 `label-width` 属性和局部布局变量 `--bill-detail-label-width`：默认回退 128px，内容容器小于 520px 时为 auto；该变量不是新的全局设计 Token。不使用 `!important` 覆盖行内宽度。

16px 图标与 T4 14px 文字的水平间距统一为 8px（`--lucky-space-8`）；按钮 slot、原生 icon 属性、菜单项和业务提示均遵循该约定。纯图标按钮之间的间距与小尺寸徽标不受此规则影响。

Lucide SVG 默认线宽统一绑定 `--lucky-icon-stroke-width`（1.75）。来源值、处理时间和帮助正文使用 `--lucky-line-height-t4`；普通箱货操作组间距为 16px，紧凑行内图标按钮仍为 4px 例外。

自动检查：`lucky-detail-consistency-verify.mjs`；同时回归详情来源、字段复用、视口预览、列表标签及行操作。提交与保存接口仍不在本次范围内。

## 9. 禁止项

- 页面级 `.el-*` 深层覆盖，例如 `.el-select__wrapper`、`.el-dialog__body`、`.el-table__cell`。
- 页面内 `!important`。
- 第二套 Element Plus 主题、私有命名空间或独立 Token 文件。
- 依赖 DOM 层级、内部类名或未公开 slot 来稳定视觉。
- Teleport 浮层退回 Element Plus 默认色、圆角或阴影。
- 直接使用 Element Plus 默认 `#409EFF`。
- 把 `light-5` / `light-8` 当作 Lucky design 品牌档位。
- 把 64px 单行参考写成固定数据行高。
- 把尚未登记的值写成已存在 CSS 变量。

## 10. 回归范围

每次 Token 或主题变更至少回归：

1. Button、Input、Select 的 default / hover / focus / disabled。
2. 页面范式的一级 / 二级 Tab 首项左对齐；一级 Tab 标题到选中描边 12px，二级 Tab 与 8 个状态单选过滤项为 10px；二级 Tab 使用 32 / T4 14/22，状态组间距 40px、名称与徽标间距 8px，选中下划线覆盖整项；筛选区与二级 Tab 之间无上分割线，二级 Tab 组底部使用 1px 分割线。
3. Tag 的实心与空心状态。
4. Table 表头、数据行、固定列、横向滚动与分页。
5. Dialog、Select 下拉、DatePicker、Message、Notification、Tooltip；验证已选 Select / DatePicker 悬停清空、清空后名称与箭头恢复，以及日期箭头和清空图标互斥显示。
6. loading、empty、error、no-permission、dirty。
7. 1200px 下页面无横向溢出。
8. 对比度按 `tokens.json#accessibility` 与 `design-spec.html` 复核；工作台通过不代表业务页面通过。

## 11. 验证

- `tokens.json` 可解析，Registry 239 项、别名 73 项、例外 11 项。
- `tokens.css` 中所有 `var(--lucky-*)` 可解析。
- `element-plus-theme.css` 中所有 `--el-*` 均存在于 Element Plus 2.14.8 声明变量。
- 不存在 `#409EFF`。
- 不存在 `--el-table-row-height`、`--el-table-header-height`、`--el-tag-height`、`--el-tag-padding`。
- 不存在页面级 `.el-*` 深层覆盖或 `!important`。
- Teleport 浮层获得 `.lucky-theme` 上下文。
- 保留 5 个权威 pending：`EX-008`、`EX-009`、`EX-010`、`EX-011`、`layout.table.middle-width.home`（`EX-005` 已随字体栈冻结关闭）。

## 12. 未决事项

- Vue 3 具体版本范围：`pending`。
- 包命名空间、主题包导出路径和共享组件包结构：`pending`。
- 字体资产与生产字体映射：`pending`。
- Element Plus 全部组件的公开扩展点清单：在共享组件开发阶段补充。
- 业务页面可访问性验收：`pending`，当前工作台的 axe-core 结果不替代业务页面验收。
