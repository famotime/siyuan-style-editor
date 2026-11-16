# 隐式状态机分析报告

- 生成日期：2026-11-17（同日完成修复并刷新状态）
- 范围：`siyuan-style-editor` 全部有状态代码（runtime、persistence、session composables、组件内部状态）
- 方法：通读 `src/style-editor-runtime.ts`、`src/lib/*` 状态模块、全部 `src/composables/*`、核心组件的脚本段，识别以「多个 ref + watch + 布尔旗标 + 时间戳」拼装、转移逻辑藏在调用顺序里的隐式状态机
- 最终测试：35 个测试文件、257 个测试全部通过；`pnpm run typecheck` 通过；`pnpm run build` 及 package.zip 产物校验通过（2026-11-17 验证）
- 关联文档：`docs/refactor-plan.md`（上一轮结构性重构，其中部分事项与本轮重叠）

## 1. 状态机清单与状态转移概览

本项目纯函数层（`style-editor-state.ts`、`inline-palette.ts`、`floating-palette.ts`）设计干净可测；交互层状态则分散拼装，真实状态机如下：

| # | 状态机 | 真实状态序列 | 编码方式 | 所在文件 |
| --- | --- | --- | --- | --- |
| SM-1 | 插件生命周期 | 未初始化 → 初始化中 → 就绪 → 已卸载 | `pluginInstance` null 与否 + `ready` 门禁 + 世代号 | `style-editor-runtime.ts`、`main.ts`、`index.ts` |
| SM-2 | 提交-持久化管线 | 编辑 → （persist:false 预览 / persist:true 提交）→ 防抖 300ms → 串行队列落盘 | `commitState` 的 `persist` 布尔 + 队列 | `style-editor-runtime.ts` |
| SM-3 | 颜色会话 | closed → open(sync) → previewing → applied \| cancelled | `committedColor`/`draftColor` 双槽差值 + 会话代数（epoch） | `use-inline-palette-color-session.ts` |
| SM-4 | Orb 拖拽换色 | idle → pressed → dragging(≥6px) → hovering → swap \| cancelled | 显式 `dragPhase` + 一次性点击抑制 | `use-target-orb-drag-session.ts` |
| SM-5 | 消息展示 | 统计态 → 消息覆盖态 → 用户操作清除 | `actionMessage` + `onUserMutation` 事件 | `use-style-transfer-actions.ts` |
| SM-6 | 搜索-折叠 | 浏览 → 搜索(快照+一次性自动展开) → 清空还原 | `isSearchActive` + `savedCollapsedState` 快照 | `use-config-search.ts` |
| SM-7 | 折叠双源 | prop（父）⇄ internal（子）单向同步 | `use-collapsed-model.ts` prop echo 模式 | `use-collapsed-model.ts` |
| SM-8 | 删除确认 | 无 pending → 确认中 → （异步删除） | `pendingDeletePaletteId` 两态 + watch 集合自动取消 | `FloatingPalettePresetSection.vue` |
| SM-9 | 内联表单 ×2 | closed → open → submitted | `use-inline-form-session` 统一生命周期 | `TargetStudio.vue`、`WorkspaceHero.vue` |
| SM-10 | 颜色控件重渲染 | mount/theme 变更 → 强制重算 | `colorControlRenderTick` + var() 探测缓存 | `FeatureSection.vue` |
| SM-11 | 浮层定位 | 估算尺寸 → 渲染后实测重定位 → 内容变化溢出才重定位 | `FALLBACK_PALETTE_*` + 溢出检查 | `use-inline-palette-layout-session.ts` |
| SM-12 | 主题检测 | MutationObserver + matchMedia 双通道 | `detectSiyuanThemeAppearance` 内部优先级 | `use-panel-theme-vars.ts` |
| SM-13 | 布局重置归属 | 关闭 → watch(isVisible) 统一重置 | 由 watch 实现统一归属 | `use-inline-palette-layout-session.ts` |

## 2. 隐藏问题明细与修复结果

### P0 — 真实缺陷

| ID | 问题 | 位置 | 修复方式 | 状态 |
| --- | --- | --- | --- | --- |
| P0-1 | `event.currentTarget` 在 `await` 之后读取，恒为 null → 调色板已开时切换 orb 定位到旧位置 | `use-inline-palette-session.ts` | `activateTargetChannel` 入口同步读取锚点（事件派发结束后 DOM 将 currentTarget 置空） | done（9e7ea30） |
| P0-2 | 持久化无串行化，连续提交可乱序落盘 | `style-editor-runtime.ts` | 在 28480e7 的 300ms 防抖合并基础上补齐串行队列：同一时刻只允许一个 `saveData` 在飞行中；入队时同步物化快照与 plugin 引用（teardown 后卸载刷盘仍可用） | done（9b12025） |
| P0-3 | Apply 迟到关闭竞态：落盘等待期间切换 orb 会把新调色板关掉，且回滚后的磁盘状态与运行时不一致 | `use-inline-palette-color-session.ts` | 会话代数（epoch）校验：会话被替换后迟到关闭不生效，并补写一次持久化使磁盘与回滚后状态一致 | done（cd50fe3） |
| P0-4 | `ready` 死标志 + 持久化静默失败 + init/destroy 交错竞态 | `style-editor-runtime.ts`、`style-editor-persistence.ts` | commitState 入口 ready 门禁（消除幽灵模式）；initializeRuntime/teardownRuntime 引入世代号（挂起加载被卸载时丢弃，不再残留注入样式）；`savePersistedEditorState` 缺插件实例时抛错由队列统一捕获呈现 | done（c4bf8b8） |

### P1 — 状态机显式化

| ID | 问题 | 修复方式 | 状态 |
| --- | --- | --- | --- |
| P1-5 | 颜色会话 4 个独立信号拼装；`isCustomColorDraftValid` 混合「输入合法」与「存在预览差异」；watch 反馈回路（预览 → profile → swatch watch 反向重同步，清空颜色后文本框被回写成默认色） | 拆分 `isDraftHexValid` 与 `hasPendingPreview` 两个正交信号（Apply 合并语义不变）；swatch 回声与草稿一致时跳过重同步 | done（cd50fe3） |
| P1-6 | 拖拽会话状态组合不封闭（鼠标移出窗口松开幽灵球残留）；`suppressOrbClickUntil` 时间窗吞掉合法点击 | 显式 `dragPhase`（idle/pressed/dragging）；window mouseout（relatedTarget 为空）+ blur 兜底安全取消；时间戳抑制改为一次性来源 orb 抑制 | done（4b0f2c8） |
| P1-7 | `isSystemOperation` 旗标不变量只存在于调用顺序中；deep watch 全量遍历仅为清一条消息；nextTick 时序耦合 | runtime 新增 `onUserMutation` 注册器，六个用户变更入口统一通知；composable 移除旗标与 deep watch，事件驱动清空消息 | done（9495868） |
| P1-8 | `toggleInlinePalette` 关闭分支不可达，库测试覆盖该分支掩盖语义分叉 | 库函数改为 `openInlinePalette(target, channel)`，same-orb 关闭判定保留在调用方（取消回滚之前），并补会话层回归测试 | done（fa7058a） |
| P1-9 | 两个内联表单 FSM 重复实现；submit 后立即 close + 清草稿 | 抽取 `use-inline-form-session` 统一生命周期 | done（ed10c47，前一轮已完成） |

### P2 — 性能与健壮性

| ID | 问题 | 修复方式 | 状态 |
| --- | --- | --- | --- |
| P2-10 | 主题检测 800ms 轮询 + 无条件写 `documentElement.dataset` | 移除轮询与 dataset 副作用，仅保留 MutationObserver + matchMedia 双通道 | done（434dbe0，前一轮已完成） |
| P2-11 | `colorControlRenderTick` 计数器 hack + 每次渲染可能建临时节点做 getComputedStyle 探测 | var() 探测结果按 channel+值缓存（挂载/主题切换失效重算），消除渲染路径上的临时节点探测 | done（6460787，前一轮已完成） |
| P2-12 | 搜索期间用户失去折叠控制权（每个按键强制展开）；折叠默认值三处重复硬编码 | 自动展开仅在浏览→搜索转换时执行一次；默认值收敛为 `DEFAULT_COLLAPSED_STATE` 常量 | done（809a834） |
| P2-13 | 预设区收展改变面板高度后不重定位可能溢出视口；调色板 ID 用 `Date.now().toString(36)` 同毫秒可撞 | 收展后检查溢出：仍在视口内保持位置稳定（沿用既有「收起不跳动」决策），溢出才按锚点重定位；ID 追加单调序号 | done（0926c53） |

## 3. 修复过程记录

- 每项独立提交，回归测试先行：所有新增用例均通过「撤回修复跑红 → 恢复修复跑绿」验证鉴别力
- 修复过程中发现 P2-13 与前一轮已固化的「收起预设区保持位置稳定」决策冲突，调整为「仅溢出视口才重定位」，两个目标兼顾
- 提交序列：`564d96f` 文档落盘 → `9e7ea30` P0-1 → `9b12025` P0-2 → `c4bf8b8` P0-4 → `cd50fe3` P0-3/P1-5 → `4b0f2c8` P1-6 → `9495868` P1-7 → `fa7058a` P1-8 → `809a834` P2-12 → `0926c53` P2-13

## 4. 遗留观察（不在本轮范围）

- `showConfirm`（`src/api.ts`）若思源 confirm 对话框被外部销毁，Promise 永远 pending（低概率，需内核侧行为确认）
- `swapTargetChannelValues` 对空值交换也会置 `enabled: true`（`style-editor-state.ts`），属预期语义但依赖 `enabled !== false` 三态布尔约定，建议后续引入 `enabled: boolean` 默认值归一
- `commitState` 拖拽路径每帧全量重建 CSS（theme + profile + features），防抖仅覆盖落盘；如需进一步优化可拆分「注入」与「归一化」粒度
- `pendingDeletePaletteId` 删除确认在异步删除失败后状态已清、无重试入口（低频路径）
