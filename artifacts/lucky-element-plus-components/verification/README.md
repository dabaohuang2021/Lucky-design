# Lucky 隐式状态与第一轮验证

## 边界

本轮只盘点四条高风险流程，不声称覆盖全部项目。TLA+ 文件表达预期合同，不是从 Vue 自动提取的实现，也不证明 DOM、网络、异步事件顺序正确。Node 检查器独立实现同一有限模型，不是 TLC。

## 状态盘点

| 流程 | 实现入口 | 状态与动作 | 需保证的规则 | 当前证据 |
| --- | --- | --- | --- | --- |
| 预览导航 | `src/App.vue` 的 `navigateToBillDetail`、`returnToPatternList`；`BillDetailPattern.vue` | 列表/详情预览、hash、inert、滚动和焦点；打开、返回、关闭、Escape | 不同时激活两套预览；关闭释放背景；返回保留列表分页 | `lucky-bill-navigation-verify.mjs` 覆盖提单跳转、分页保留和关闭清理；快速连续跳转仍未建模 |
| 邮件弹窗 | `BillPreviewRecords.vue` 的 `contact`、`snapshot`、`close`、`previewFile` | 邮件、修改、附件、放弃确认；编辑、预览、取消、继续编辑、放弃 | 子弹窗依附邮件；修改未经确认不能丢失；关闭附件不关闭邮件 | 本轮有限模型和 `lucky-preview-records-verify.mjs`；浏览器覆盖具体路径，不是全部实现路径 |
| 筛选查询 | `src/App.vue` 的 `runPatternQuery`、`discardDraftAndSwitchPatternTab` | 草稿、已应用快照、loading、generation、页码、待切换 Tab | 查询采用点击时快照；旧任务不得覆盖新状态；放弃恢复已应用条件 | 已读代码，未形式化；定时器取消与异步 Promise 的完成关系需专项测试 |
| 固定列 | `src/App.vue` 的 `togglePatternColumnFixed`、`togglePatternColumnVisibility` | 草稿列、可见性、左固定队列、固定上限；固定、取消、隐藏、重置、应用 | 左固定最多 5；隐藏列不固定；满额淘汰最早固定列；右操作列独立 | 已读代码，未形式化；拖动、取消、应用和重置的组合需后续验证 |

## 本轮模型

五个布尔量：`mail`、`dirty`、`attachment`、`confirm`、`lost`。
其中 `dirty` 抽象为内容与打开时快照是否不同，不枚举具体正文；`lost` 是监测未经确认丢弃的辅助变量，不是业务字段。

动作：打开、编辑、预览附件、关闭附件、请求关闭邮件、继续编辑、确认放弃、校验。
关闭附件模型对应附件层 Escape/关闭；请求关闭模型对应邮件取消/Escape。
校验保持弹窗和草稿，因为当前只有本地校验，没有真实发送。

检查安全性：子层必须有父层、附件与确认不同时打开、邮件关闭后不残留修改状态、不能未经确认丢失修改。
模型没有公平性或最终完成断言，不声称验证活性。父预览强制关闭、卸载、重入事件、文件读取失败、弹窗动画、焦点及真实发送均不在该模型内。

## 运行

```sh
node verification/check-reply-model.mjs
node lucky-preview-records-verify.mjs
node lucky-bill-navigation-verify.mjs
```

安装 Java 并取得官方 TLA+ tools jar 后，可运行 TLC：

```sh
java -cp /absolute/path/tla2tools.jar tlc2.TLC -config verification/ReplyLifecycle.cfg verification/ReplyLifecycle.tla
java -cp /absolute/path/tla2tools.jar tlc2.TLC -config verification/ReplyLifecycle-unsafe.cfg verification/ReplyLifecycle.tla
```

第二条是故意破坏关闭保护的反例模型，应失败；预期路径为打开、编辑、直接关闭。它用于证明检查器能发现这类错误，不代表真实页面已存在该漏洞。

## 下一轮顺序

1. 对回复弹窗与父预览关闭的组合补浏览器用例，再决定父层是否需要统一关闭保护。
2. 对筛选 generation 和定时器取消做异步测试，避免仅凭静态代码判错。
3. 将固定列队列缩成 6 个普通字段与上限 5，验证第 6 次固定、隐藏、取消和重置。

未确认问题先保留证据，不在本轮修改业务行为。

## 本轮执行结果

- Node 广度优先搜索：6 个可达状态、15 条动作边，指定安全性规则通过。
- 注入绕过确认的关闭动作：成功找到 `Open → Edit → UnsafeClose` 反例。
- 回复邮件浏览器回归通过，包括修改后 Escape、继续编辑保留正文、附件 Escape 不关闭父邮件、确认放弃及 Tab 隔离。
- 列表与详情导航浏览器回归通过，包括两页提单跳转、分页保留、关闭后的 inert 和 body 状态清理。
- 当前环境缺少 Java，TLC 未执行；TLA+ 文件尚未由 TLC 解析和检查，不能标记为 TLA+ 验证通过。
- 本轮没有确认新的业务逻辑缺陷，也没有修改生产组件行为。
