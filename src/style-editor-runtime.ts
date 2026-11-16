import type {
  Plugin,
  App as SiYuanApp,
} from "siyuan"
import type { PresetPaletteCollection } from "@/lib/preset-palette-catalog"

import type {
  StyleEditorState,
  StyleTargetChannelRef,
} from "@/lib/style-editor-state"

import type {
  FeatureStyleConfig,
  FeatureStyleId,
} from "@/lib/style-feature-catalog"
import type { StyleTarget } from "@/lib/style-profile"
import type { StyleTransferMetadata } from "@/lib/style-transfer"
import { reactive } from "vue"
import zhCN from "@/i18n/zh_CN.json"
import { createStyleEditorThemeCss } from "@/lib/panel-theme"
import {
  createPresetPaletteColors,

} from "@/lib/preset-palette-catalog"
import {
  loadPersistedEditorState,
  savePersistedEditorState,
} from "@/lib/style-editor-persistence"
import {
  createDefaultEditorState,
  resetEditorStyles,


  swapTargetChannelValues as swapTargetChannelValuesInState,
  updateFeatureConfig,
  updateTargetBackgroundColor,
  updateTargetColor,
  updateTargetEnabled as updateTargetEnabledInState,
} from "@/lib/style-editor-state"
import { createStyleEditorStylesheetController } from "@/lib/style-editor-stylesheet"
import { extractStyleProfileFromDocument } from "@/lib/style-extractor"
import {
  buildFeatureStyleCss,
  createDefaultFeatureProfile,


  normalizeFeatureProfile,
} from "@/lib/style-feature-catalog"
import {
  buildStyleCss,
  normalizeStyleProfile,
} from "@/lib/style-profile"
import {
  STYLE_TARGETS,
} from "@/lib/style-target-catalog"

import {
  countStyledTargets,
  parseImportedStyleTransfer,
  serializeStyleProfileTransfer,

} from "@/lib/style-transfer"

export const STORAGE_KEY = "style-editor.json"
export const CUSTOM_PALETTE_ID_PREFIX = "custom-palette-"
const STYLE_ELEMENT_ID = "siyuan-style-editor-style"

let pluginInstance: Plugin | null = null

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

export function t(key: string, replacements?: Record<string, any>, fallback?: string): string {
  let text = fallback || key
  if (pluginInstance && pluginInstance.i18n && typeof pluginInstance.i18n === "object") {
    text = (pluginInstance.i18n as Record<string, string>)[key] || fallback || key
  }
  else {
    text = (zhCN as Record<string, string>)[key] || fallback || key
  }

  if (replacements) {
    for (const [k, v] of Object.entries(replacements)) {
      const rawVal = (v && typeof v === "object" && "value" in v) ? (v as any).value : v
      const valStr = String(rawVal === undefined || rawVal === null ? "" : rawVal).trim()
      text = text.replace(new RegExp(`\\{${escapeRegExp(k)}\\}`, "g"), valStr)
    }
  }
  return text
}

export type PaintChannel = "color" | "backgroundColor"

interface RuntimeState extends StyleEditorState {
  ready: boolean
  selectedTarget: StyleTarget
  selectedChannel: PaintChannel
}

function createRuntimeState(): RuntimeState {
  return {
    ...createDefaultEditorState(),
    ready: false,
    selectedTarget: "heading1",
    selectedChannel: "color",
  }
}

export const runtimeState = reactive<RuntimeState>(createRuntimeState())

const stylesheet = createStyleEditorStylesheetController(STYLE_ELEMENT_ID)

type UserMutationListener = () => void
const userMutationListeners = new Set<UserMutationListener>()

/**
 * 注册用户样式变更监听（例如事件驱动地清除状态栏消息）；返回取消注册函数。
 * 只有用户交互触发的变更会通知，导入/提取/重置等系统操作不会。
 */
export function onUserMutation(listener: UserMutationListener): () => void {
  userMutationListeners.add(listener)
  return () => {
    userMutationListeners.delete(listener)
  }
}

function notifyUserMutation() {
  for (const listener of userMutationListeners) {
    listener()
  }
}

export function getPluginApp(): SiYuanApp | null {
  return pluginInstance?.app ?? null
}

function replaceProfile(nextState: StyleEditorState) {
  const normalizedProfile = normalizeStyleProfile(nextState.profile)
  for (const target of STYLE_TARGETS) {
    runtimeState.profile[target] = normalizedProfile[target]
  }
}

function replaceFeatureProfile(nextState: StyleEditorState) {
  const normalizedFeatureProfile = normalizeFeatureProfile(nextState.featureProfile)
  for (const featureId of Object.keys(normalizedFeatureProfile) as FeatureStyleId[]) {
    runtimeState.featureProfile[featureId] = normalizedFeatureProfile[featureId]
  }
}

function replaceCustomPresetPalettes(nextState: StyleEditorState) {
  runtimeState.customPresetPalettes = [...nextState.customPresetPalettes]
}

function snapshotState(): StyleEditorState {
  return {
    customPresetPalettes: [...runtimeState.customPresetPalettes],
    featureProfile: normalizeFeatureProfile(runtimeState.featureProfile),
    profile: normalizeStyleProfile(runtimeState.profile),
  }
}

// 连续输入（打字、拖滑杆）时合并持久化，300ms 内的多次提交只落盘一次
const PERSIST_DEBOUNCE_MS = 300

let persistTimer: ReturnType<typeof setTimeout> | null = null
// 串行化队列：同一时刻只允许一个 saveData 在飞行中，按入队顺序落盘，避免旧快照覆盖新状态
let persistQueueTail: Promise<void> = Promise.resolve()

function enqueuePersistJob() {
  // 入队时同步物化快照与 plugin 引用：卸载（pluginInstance 置空）后队列任务仍能正常落盘
  const plugin = pluginInstance
  const state = snapshotState()
  persistQueueTail = persistQueueTail
    .then(() => savePersistedEditorState(
      plugin,
      STORAGE_KEY,
      state.profile,
      state.featureProfile,
      state.customPresetPalettes,
    ))
    .catch((error) => {
      console.error("[style-editor] 持久化样式状态失败:", error)
    })
}

// 生命周期世代号：initializeRuntime 与 teardownRuntime 都会递增，
// 用于让挂起中的加载结果（await 恢复后）识别出自己所属的世代已被卸载
let runtimeGeneration = 0

function commitState(
  nextState: StyleEditorState,
  options: {
    persist?: boolean
    replaceCustomPresetPalettes?: boolean
  } = {},
) {
  if (!runtimeState.ready) {
    throw new Error("[style-editor] runtime 尚未就绪，拒绝提交状态变更")
  }

  replaceProfile(nextState)
  replaceFeatureProfile(nextState)

  if (options.replaceCustomPresetPalettes ?? false) {
    replaceCustomPresetPalettes(nextState)
  }

  applyInjectedStyles()

  if (options.persist ?? true) {
    schedulePersist()
  }

  return Promise.resolve()
}

function applyInjectedStyles() {
  const css = [
    createStyleEditorThemeCss(),
    buildStyleCss(runtimeState.profile),
    buildFeatureStyleCss(runtimeState.featureProfile),
  ].filter(Boolean).join("\n\n")
  stylesheet.apply(css)
}

function schedulePersist() {
  if (persistTimer !== null) {
    return
  }

  persistTimer = setTimeout(() => {
    persistTimer = null
    enqueuePersistJob()
  }, PERSIST_DEBOUNCE_MS)
}

function cancelPendingPersist() {
  if (persistTimer === null) {
    return
  }
  clearTimeout(persistTimer)
  persistTimer = null
}

/** 立即落盘待写入的状态（若有），并等待飞行中的写入完成；供测试与卸载前刷盘使用 */
export async function flushPendingPersist() {
  const pending = persistTimer !== null
  cancelPendingPersist()
  if (pending) {
    enqueuePersistJob()
  }
  await persistQueueTail
}

function collectActiveProfileColors(): string[] {
  const colors: string[] = []

  for (const target of STYLE_TARGETS) {
    const rule = runtimeState.profile[target]
    if (rule.enabled === false) {
      continue
    }
    if (rule.color) {
      colors.push(rule.color)
    }
    if (rule.backgroundColor) {
      colors.push(rule.backgroundColor)
    }
  }

  return [...new Set(colors)]
}

async function updateSelectedPaletteColor(
  color: string,
  options: {
    persist?: boolean
  } = {},
) {
  const nextState = runtimeState.selectedChannel === "backgroundColor"
    ? updateTargetBackgroundColor(snapshotState(), runtimeState.selectedTarget, color)
    : updateTargetColor(snapshotState(), runtimeState.selectedTarget, color)
  await commitState(nextState, {
    persist: options.persist,
  })
}

export async function initializeRuntime(plugin: Plugin) {
  pluginInstance = plugin
  const generation = ++runtimeGeneration
  const savedState = await loadPersistedEditorState(plugin, STORAGE_KEY)
  if (generation !== runtimeGeneration) {
    // 加载挂起期间插件已被卸载（或重新初始化），丢弃过期结果，避免卸载后残留注入样式
    return
  }
  replaceProfile(savedState)
  replaceFeatureProfile(savedState)
  replaceCustomPresetPalettes(savedState)
  runtimeState.ready = true
  applyInjectedStyles()
}

export function teardownRuntime() {
  runtimeGeneration += 1

  // 卸载前把尚未落盘的更改尽力写入；快照与 plugin 引用由队列在入队时同步物化，取自重置前的状态
  const hasPendingPersist = persistTimer !== null
  cancelPendingPersist()
  if (hasPendingPersist) {
    enqueuePersistJob()
  }

  pluginInstance = null
  runtimeState.ready = false
  runtimeState.selectedTarget = "heading1"
  runtimeState.selectedChannel = "color"
  replaceProfile(createDefaultEditorState())
  replaceFeatureProfile(createDefaultEditorState())
  replaceCustomPresetPalettes(createDefaultEditorState())
  stylesheet.remove()
}

export function selectTarget(target: StyleTarget) {
  runtimeState.selectedTarget = target
}

export function selectChannel(channel: PaintChannel) {
  runtimeState.selectedChannel = channel
}

export async function applyPaletteColor(color: string) {
  notifyUserMutation()
  await updateSelectedPaletteColor(color)
}

export async function swapTargetChannelValues(
  source: StyleTargetChannelRef,
  target: StyleTargetChannelRef,
) {
  notifyUserMutation()
  const nextState = swapTargetChannelValuesInState(snapshotState(), source, target)
  await commitState(nextState)
}

export async function applyPaletteSequenceToTargets(
  targets: StyleTarget[],
  channel: PaintChannel,
  colors: string[],
) {
  notifyUserMutation()
  const appliedTargetCount = Math.min(targets.length, colors.length)
  let nextState = snapshotState()

  for (let index = 0; index < appliedTargetCount; index += 1) {
    const target = targets[index]
    const color = colors[index]
    nextState = channel === "backgroundColor"
      ? updateTargetBackgroundColor(nextState, target, color)
      : updateTargetColor(nextState, target, color)
  }

  await commitState(nextState)

  return {
    appliedTargetCount,
  }
}

export async function previewPaletteColor(color: string) {
  notifyUserMutation()
  await updateSelectedPaletteColor(color, {
    persist: false,
  })
}

export async function persistCurrentStyles() {
  cancelPendingPersist()
  enqueuePersistJob()
  await persistQueueTail
}

export async function updateFeatureStyle(
  featureId: FeatureStyleId,
  config: Partial<FeatureStyleConfig>,
) {
  notifyUserMutation()
  const nextState = updateFeatureConfig(snapshotState(), featureId, config)
  await commitState(nextState)
}

export function getFeatureConfig(featureId: FeatureStyleId): FeatureStyleConfig {
  const normalizedProfile = normalizeFeatureProfile(runtimeState.featureProfile)
  return {
    enabled: normalizedProfile[featureId].enabled,
    values: {
      ...normalizedProfile[featureId].values,
    },
  }
}

export async function resetFeatureStyles() {
  await commitState({
    ...snapshotState(),
    featureProfile: createDefaultFeatureProfile(),
  })
}

export async function resetAllStyles() {
  const nextState = resetEditorStyles(snapshotState())
  await commitState(nextState)
}

export async function extractCurrentStyles() {
  if (typeof document === "undefined") {
    return {
      extractedTargetCount: 0,
      matchedTargetCount: 0,
    }
  }

  const result = extractStyleProfileFromDocument(document)
  if (result.matchedTargetCount === 0) {
    return {
      extractedTargetCount: 0,
      matchedTargetCount: 0,
    }
  }

  await commitState({
    ...snapshotState(),
    profile: result.profile,
  })

  return {
    extractedTargetCount: result.extractedTargetCount,
    matchedTargetCount: result.matchedTargetCount,
  }
}

export function exportCurrentStyles(metadata: StyleTransferMetadata): string {
  const state = snapshotState()
  return serializeStyleProfileTransfer(state.profile, metadata, new Date().toISOString(), state.featureProfile)
}

export async function importStyles(raw: string) {
  const importedTransfer = parseImportedStyleTransfer(raw)
  const importedProfile = importedTransfer.profile

  await commitState({
    ...snapshotState(),
    featureProfile: importedTransfer.featureProfile,
    profile: importedProfile,
  })

  return {
    metadata: importedTransfer.metadata,
    styledTargetCount: countStyledTargets(importedProfile),
  }
}

// 自定义调色板 ID 序号：同毫秒内连续保存也不产生重复 ID
let customPaletteSequence = 0

export async function saveCurrentProfileAsPresetPalette(name: string) {
  const trimmedName = name.trim()
  if (!trimmedName) {
    throw new Error(t("emptyPaletteNameErr"))
  }

  const colors = createPresetPaletteColors(collectActiveProfileColors())
  if (colors.length === 0) {
    throw new Error(t("noColorsErr"))
  }

  const nextPalette: PresetPaletteCollection = {
    colors,
    id: `${CUSTOM_PALETTE_ID_PREFIX}${Date.now().toString(36)}-${(++customPaletteSequence).toString(36)}`,
    label: trimmedName,
  }

  await commitState({
    ...snapshotState(),
    customPresetPalettes: [
      nextPalette,
      ...runtimeState.customPresetPalettes,
    ],
  }, {
    replaceCustomPresetPalettes: true,
  })

  return {
    colorCount: colors.length,
    label: nextPalette.label,
    palette: nextPalette,
  }
}

export async function deleteCustomPresetPalette(paletteId: string) {
  const paletteToDelete = runtimeState.customPresetPalettes.find((palette) => palette.id === paletteId)
  if (!paletteToDelete) {
    throw new Error(t("paletteNotFoundErr"))
  }

  await commitState({
    ...snapshotState(),
    customPresetPalettes: runtimeState.customPresetPalettes.filter(
      (palette) => palette.id !== paletteId,
    ),
  }, {
    replaceCustomPresetPalettes: true,
  })

  return {
    id: paletteToDelete.id,
    label: paletteToDelete.label,
  }
}

export async function updateTargetEnabled(target: StyleTarget, enabled: boolean) {
  notifyUserMutation()
  const nextState = updateTargetEnabledInState(snapshotState(), target, enabled)
  await commitState(nextState)
}
