# 隐式状态机分析报告

- 生成日期：2026-11-17
- 范围：`siyuan-style-editor` 全部有状态代码（runtime、persistence、session composables、组件内部状态）
- 方法：通读 `src/style-editor-runtime.ts`、`src/lib/*` 状态模块、全部 `src/composables/*`、核心组件的脚本段，识别以「多个 ref + watch + 布尔旗标 + 时间戳」拼装、转移逻辑藏在调用顺序里的隐式状态机
- 基线测试：34 个测试文件、240 个测试全部通过（2026-11-17 验证）
- 关联文档：`docs/refactor-plan.md`（上一轮结构性重构，其中部分事项与本轮重叠）

## 1. 状态机清单与状态转移概览

本项目纯函数层（`style-editor-state.ts`、`inline-palette.ts`、`floating-palette.ts`）设计干净可测；交互层状态则分散拼装，真实状态机如下：

| # | 状态机 | 真实状态序列 | 编码方式 | 所在文件 |
| --- | --- | --- | --- | --- |
| SM-1 | 插件生命周期 | 未初始化 → 初始化中 → 就绪 → 已卸载 | `pluginInstance` null 与否 + `ready` 布尔 + `main.ts` 的 `app`/`mountElement` 三处单例 | `style-editor-runtime.ts`、`main.ts`、`index.ts` |
| SM-2 | 提交-持久化管线 | 编辑 → （persist:false 预览 / persist:true 提交） | `commitState` 的 `persist` 布尔隐式切换两种模式 | `style-editor-runtime.ts` |
| SM-3 | 颜色会话 | closed → open(sync) → previewing → applied \| cancelled | `committedColor`/`draftColor` 双槽差值 + `customColorDraft` + HSV 三元组 + `isInlinePaletteVisible` | `use-inline-palette-color-session.ts` |
| SM-4 | Orb 拖拽换色 | idle → pressed → dragging(≥6px) → hovering → swap | 3 个 ref + 1 个时间戳，靠守卫条件组合推断 | `use-target-orb-drag-session.ts` |
| SM-5 | 消息展示 | 统计态 → 消息覆盖态 → 用户操作清除 | `actionMessage \|\| activeStatsCopy` + `isSystemOperation` 旗标 + deep watch | `use-style-transfer-actions.ts` |
| SM-6 | 搜索-折叠 | 浏览 → 搜索(快照+自动展开) → 清空还原 | `isSearchActive` + `savedCollapsedState` 快照 + watch 方向判断 | `use-config-search.ts` |
| SM-7 | 折叠双源 | prop（父）⇄ internal（子）单向同步 | `use-collapsed-model.ts` prop echo 模式 | `use-collapsed-model.ts` |
| SM-8 | 删除确认 | 无 pending → 确认中 → （异步删除） | `pendingDeletePaletteId` 两态 + watch 集合自动取消 | `FloatingPalettePresetSection.vue` |
| SM-9 | 内联表单 ×2 | closed → open → submitted | `isSaveFormVisible`/`isExportFormVisible` + draft 字段各自重置 | `TargetStudio.vue`、`WorkspaceHero.vue` |
| SM-10 | 颜色控件重渲染 | mount/theme 变更 → 强制重算 | `colorControlRenderTick` 计数器 hack | `FeatureSection.vue` |
| SM-11 | 浮层定位 | 估算尺寸 → 渲染后实测重定位 | `FALLBACK_PALETTE_*` + 二次 sync | `use-inline-palette-layout-session.ts` |
| SM-12 | 主题检测 | MutationObserver + matchMedia 两通道并行 | `detectSiyuanThemeAppearance` 内部优先级 | `use-panel-theme-vars.ts` |
| SM-13 | 布局重置归属 | 关闭 → watch(isVisible) 统一重置 | 由 `closeInlinePalettePanel` 注释声明、watch 实现 | `use-inline-palette-layout-session.ts` |

## 2. 隐藏问题明细（按优先级）

### P0 — 真实缺陷

| ID | 问题 | 位置 | 触发条件与后果 | 状态 |
| --- | --- | --- | --- | --- |
| P0-1 | `event.currentTarget` 在 `await` 之后读取，恒为 null | `use-inline-palette-session.ts` `activateTargetChannel`（读取点 L116，`await cancelInlinePalettePanel()` 在 L99） | 事件派发结束后 DOM 将 `currentTarget` 置 null；「调色板已开 → 点击另一 orb」路径下 `anchorElement` 为 null → `setInlinePaletteAnchor` 提前 return → 保留上一个 orb 的锚点矩形，浮动面板定位到旧位置 | todo |
| P0-2 | 持久化无串行化，连续提交可乱序落盘 | `style-editor-runtime.ts` `commitState → persistState → saveData` | 快速连续操作产生并发 `saveData`，完成顺序无保证 → DOM 新、存储旧、重启回退。**部分缓解**：28480e7 引入 300ms 防抖合并（单 timer，风险窗口大幅缩小），但 timer 触发后的异步 `saveData` 在飞行中时，下一次提交仍可能并发写入 | 部分完成（防抖合并已入库，串行队列待补） |
| P0-3 | Apply 迟到关闭竞态：无会话 epoch | `use-inline-palette-color-session.ts` `applyCustomColorDraft`（`await persistCurrentStyles()` 后无条件 `closeInlinePalettePanel()`） | 等待落盘期间用户切到另一 orb（新会话已开）→ 迟到的 close 把新调色板关掉 | todo |
| P0-4 | `ready` 死标志 + 持久化静默失败 + init/destroy 交错竞态 | `style-editor-runtime.ts`（`ready` 仅写不读）、`style-editor-persistence.ts`（`if (!plugin) return`）、`initializeRuntime`（await 挂起恢复后无世代校验） | ① 幽灵模式：UI 可交互但永不落盘；② `initializeRuntime` 挂起期间插件被禁用 → 恢复执行后重建 style 元素，卸载后残留注入样式 | todo |

### P1 — 状态机显式化

| ID | 问题 | 位置 | 状态 |
| --- | --- | --- | --- |
| P1-5 | 颜色会话 4 个独立信号拼装；`isCustomColorDraftValid` 把「输入合法」与「存在预览差异」两个正交状态 OR 在一起（Apply 在"文本框非法但预览中"时可点击）；watch 反馈回路（拖拽预览改 profile → swatch watch 反向重同步） | `use-inline-palette-color-session.ts` | todo |
| P1-6 | 拖拽会话状态组合不封闭：鼠标移出窗口松开（window 收不到 mouseup）会话卡死，幽灵球残留；`suppressOrbClickUntil` 时间戳抑制吞掉 250ms 内合法第二次点击 | `use-target-orb-drag-session.ts` | todo |
| P1-7 | `isSystemOperation` 旗标不变量只存在于作者脑中（extract 先置旗标再 cancel、reset 相反）；deep watch 全量遍历仅为清一条消息；nextTick 时序耦合脆弱 | `use-style-transfer-actions.ts` | todo |
| P1-8 | `toggleInlinePalette` 相同 target+channel 关闭分支不可达（调用方已 cancel + same-orb 提前 return），toggle 语义重复实现，测试覆盖库函数掩盖分叉 | `inline-palette.ts` + `use-inline-palette-session.ts` | todo |
| P1-9 | 两个内联表单 FSM 重复实现；submit 后立即 close + 清草稿，异步保存失败时输入丢失 | `TargetStudio.vue`、`WorkspaceHero.vue` | done（ed10c47 抽取 `use-inline-form-session`） |

### P2 — 性能与健壮性

| ID | 问题 | 位置 | 状态 |
| --- | --- | --- | --- |
| P2-10 | 主题检测 800ms 轮询 + 每次 sync 无条件写 `documentElement.dataset` | `use-panel-theme-vars.ts` | done（434dbe0 移除轮询；dataset 写入待比较值优化） |
| P2-11 | `colorControlRenderTick` 计数器 hack；每次渲染走 `resolveColorPickerValue` 可能建临时节点做 getComputedStyle 探测 | `FeatureSection.vue` | done（6460787 探测缓存） |
| P2-12 | 搜索期间用户失去折叠控制权（每个按键强制展开匹配分类）；折叠默认值三处重复硬编码 | `use-config-search.ts` | todo |
| P2-13 | 预设区展开/收起改变面板高度后不重新定位，可能溢出视口；自定义调色板 ID 用 `Date.now().toString(36)`，同毫秒连存可撞 ID | `use-inline-palette-layout-session.ts`、`style-editor-runtime.ts` | todo |

## 3. 修复策略与提交划分

- 每项独立提交（Conventional Commit 中文前缀），回归测试先行：修复前红、修复后绿
- P1 显式化重构以「行为不变式 + 回归测试」护航：状态合并以不改变用户可见行为为前提
- 最终统一验证 `pnpm test` + `pnpm run typecheck` 后刷新本报告状态列

## 4. 遗留观察（不在本轮修复范围）

- `showConfirm`（`src/api.ts`）若思源 confirm 对话框被外部销毁，Promise 永远 pending（低概率，需内核侧行为确认）
- `swapTargetChannelValues` 对空值交换也会置 `enabled: true`（`style-editor-state.ts`），属预期语义但依赖 `enabled !== false` 三态布尔约定，建议后续引入 `enabled: boolean` 默认值归一
- `commitState` 拖拽路径每帧全量重建 CSS（theme + profile + features），防抖仅覆盖落盘；如需进一步优化可拆分「注入」与「归一化」粒度
