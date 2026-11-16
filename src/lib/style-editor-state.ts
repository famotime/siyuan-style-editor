import type { PresetPaletteCollection } from "@/lib/preset-palette-catalog"
import type {
  FeatureStyleConfig,
  FeatureStyleId,
  FeatureStyleProfile,
  PartialFeatureStyleProfile,
} from "@/lib/style-feature-catalog"
import type {
  PartialStyleProfile,
  StyleProfile,
  StyleTarget,
} from "@/lib/style-profile"
import {
  normalizePresetPaletteCollections,

} from "@/lib/preset-palette-catalog"
import {
  createDefaultFeatureProfile,



  normalizeFeatureProfile,
} from "@/lib/style-feature-catalog"
import {
  createDefaultStyleProfile,
  normalizeStyleProfile,


} from "@/lib/style-profile"

export interface StyleEditorState {
  customPresetPalettes: PresetPaletteCollection[]
  featureProfile: FeatureStyleProfile
  profile: StyleProfile
}

export interface StyleTargetChannelRef {
  channel: "backgroundColor" | "color"
  target: StyleTarget
}

type PartialState = Partial<{
  customPresetPalettes: unknown
  featureProfile: PartialFeatureStyleProfile
  profile: PartialStyleProfile
}>

export function createDefaultEditorState(): StyleEditorState {
  return {
    customPresetPalettes: [],
    featureProfile: createDefaultFeatureProfile(),
    profile: createDefaultStyleProfile(),
  }
}

export function normalizeEditorState(input?: PartialState | null): StyleEditorState {
  return {
    customPresetPalettes: normalizePresetPaletteCollections(input?.customPresetPalettes),
    featureProfile: normalizeFeatureProfile(input?.featureProfile),
    profile: normalizeStyleProfile(input?.profile),
  }
}

export function updateFeatureConfig(
  state: StyleEditorState,
  featureId: FeatureStyleId,
  config: Partial<FeatureStyleConfig>,
): StyleEditorState {
  const normalizedFeatureProfile = normalizeFeatureProfile({
    ...state.featureProfile,
    [featureId]: {
      ...state.featureProfile[featureId],
      ...config,
      values: {
        ...state.featureProfile[featureId].values,
        ...(config.values ?? {}),
      },
    },
  })

  return {
    ...state,
    featureProfile: normalizedFeatureProfile,
  }
}

export function updateTargetColor(
  state: StyleEditorState,
  target: StyleTarget,
  color: string,
): StyleEditorState {
  return {
    ...state,
    profile: {
      ...state.profile,
      [target]: {
        ...state.profile[target],
        color,
        enabled: true,
      },
    },
  }
}

export function updateTargetBackgroundColor(
  state: StyleEditorState,
  target: StyleTarget,
  backgroundColor: string,
): StyleEditorState {
  return {
    ...state,
    profile: {
      ...state.profile,
      [target]: {
        ...state.profile[target],
        backgroundColor,
        enabled: true,
      },
    },
  }
}

export function updateTargetEnabled(
  state: StyleEditorState,
  target: StyleTarget,
  enabled: boolean,
): StyleEditorState {
  return {
    ...state,
    profile: {
      ...state.profile,
      [target]: {
        ...state.profile[target],
        enabled,
      },
    },
  }
}

export function swapTargetChannelValues(
  state: StyleEditorState,
  source: StyleTargetChannelRef,
  target: StyleTargetChannelRef,
): StyleEditorState {
  if (source.target === target.target && source.channel === target.channel) {
    return state
  }

  const sourceValue = state.profile[source.target][source.channel]
  const targetValue = state.profile[target.target][target.channel]

  // 逐个写入，保证 source.target === target.target（同目标跨通道换位）时两次修改都能生效
  const nextProfile: StyleProfile = { ...state.profile }
  nextProfile[source.target] = {
    ...nextProfile[source.target],
    [source.channel]: targetValue,
    enabled: true,
  }
  nextProfile[target.target] = {
    ...nextProfile[target.target],
    [target.channel]: sourceValue,
    enabled: true,
  }

  return {
    ...state,
    profile: nextProfile,
  }
}

export function resetEditorStyles(state: StyleEditorState): StyleEditorState {
  return {
    ...state,
    featureProfile: createDefaultFeatureProfile(),
    profile: createDefaultStyleProfile(),
  }
}
