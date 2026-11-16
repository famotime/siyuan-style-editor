import type { Plugin } from "siyuan"

import type { PresetPaletteCollection } from "@/lib/preset-palette-catalog"
import type { StyleEditorState } from "@/lib/style-editor-state"
import type { FeatureStyleProfile } from "@/lib/style-feature-catalog"
import type { StyleProfile } from "@/lib/style-profile"
import {
  normalizePresetPaletteCollections,

} from "@/lib/preset-palette-catalog"
import {
  normalizeEditorState,

} from "@/lib/style-editor-state"
import {

  normalizeFeatureProfile,
} from "@/lib/style-feature-catalog"
import { normalizeStyleProfile } from "@/lib/style-profile"

export async function loadPersistedEditorState(
  plugin: Plugin,
  storageKey: string,
): Promise<StyleEditorState> {
  const savedState = await plugin.loadData(storageKey)
  return normalizeEditorState(savedState)
}

export async function savePersistedEditorState(
  plugin: Plugin | null,
  storageKey: string,
  profile: StyleProfile,
  featureProfile: FeatureStyleProfile,
  customPresetPalettes: PresetPaletteCollection[],
): Promise<void> {
  if (!plugin) {
    throw new Error("[style-editor] 插件实例不可用，无法持久化样式状态")
  }

  await plugin.saveData(storageKey, {
    customPresetPalettes: normalizePresetPaletteCollections(customPresetPalettes),
    featureProfile: normalizeFeatureProfile(featureProfile),
    profile: normalizeStyleProfile(profile),
  })
}
