import type {
  FeatureStyleId,
  FeatureStyleOption,
} from "@/lib/style-feature-catalog"
import type {
  StyleTarget,
  StyleTargetMeta,
} from "@/lib/style-target-catalog"
import {
  computed,
  ref,
  watch,
} from "vue"
import {
  matchFeatureOption,
  matchTargetOption,
} from "@/lib/config-search"
import { t } from "@/style-editor-runtime"

export interface UseConfigSearchOptions {
  bodySafeFeatureOptions: FeatureStyleOption[]
  editorUiFeatureOptions: FeatureStyleOption[]
  isFeatureActive?: (featureId: FeatureStyleId) => boolean
  isTargetActive?: (target: StyleTarget) => boolean
  styleTargetOptions: StyleTargetMeta[]
}

interface CollapsedState {
  advanced: boolean
  basic: boolean
  editorUi: boolean
}

const DEFAULT_COLLAPSED_STATE: CollapsedState = {
  advanced: true,
  basic: false,
  editorUi: true,
}

export function useConfigSearch(options: UseConfigSearchOptions) {
  const searchQuery = ref("")
  const activeOnly = ref(false)

  const basicCollapsed = ref(DEFAULT_COLLAPSED_STATE.basic)
  const advancedCollapsed = ref(DEFAULT_COLLAPSED_STATE.advanced)
  const editorUiCollapsed = ref(DEFAULT_COLLAPSED_STATE.editorUi)

  let savedCollapsedState: CollapsedState = { ...DEFAULT_COLLAPSED_STATE }

  const isSearchActive = computed(() => Boolean(searchQuery.value.trim()) || activeOnly.value)

  const filteredStyleTargetOptions = computed(() => {
    const query = searchQuery.value
    const onlyActive = activeOnly.value
    if (!query.trim() && !onlyActive) {
      return options.styleTargetOptions
    }
    return options.styleTargetOptions.filter((target) => {
      if (onlyActive && !options.isTargetActive?.(target.value)) {
        return false
      }
      return !query.trim() || matchTargetOption(target, query, t)
    })
  })

  const filteredBodySafeFeatureOptions = computed(() => {
    const query = searchQuery.value
    const onlyActive = activeOnly.value
    if (!query.trim() && !onlyActive) {
      return options.bodySafeFeatureOptions
    }
    return options.bodySafeFeatureOptions.filter((feature) => {
      if (onlyActive && !options.isFeatureActive?.(feature.value)) {
        return false
      }
      return !query.trim() || matchFeatureOption(feature, query, t)
    })
  })

  const filteredEditorUiFeatureOptions = computed(() => {
    const query = searchQuery.value
    const onlyActive = activeOnly.value
    if (!query.trim() && !onlyActive) {
      return options.editorUiFeatureOptions
    }
    return options.editorUiFeatureOptions.filter((feature) => {
      if (onlyActive && !options.isFeatureActive?.(feature.value)) {
        return false
      }
      return !query.trim() || matchFeatureOption(feature, query, t)
    })
  })

  const hasBasicMatches = computed(() => filteredStyleTargetOptions.value.length > 0)
  const hasAdvancedMatches = computed(() => filteredBodySafeFeatureOptions.value.length > 0)
  const hasEditorUiMatches = computed(() => filteredEditorUiFeatureOptions.value.length > 0)

  const hasAnyMatches = computed(() => {
    if (!isSearchActive.value) {
      return true
    }
    return hasBasicMatches.value || hasAdvancedMatches.value || hasEditorUiMatches.value
  })

  watch(isSearchActive, (isNewActive, wasOldActive) => {
    if (isNewActive && !wasOldActive) {
      // 刚进入搜索或筛选：记录用户原有折叠状态，并把有匹配项的分类自动展开。
      // 只在激活瞬间执行一次，期间用户可自由折叠，不会被后续操作覆盖。
      savedCollapsedState = {
        advanced: advancedCollapsed.value,
        basic: basicCollapsed.value,
        editorUi: editorUiCollapsed.value,
      }
      if (hasBasicMatches.value) {
        basicCollapsed.value = false
      }
      if (hasAdvancedMatches.value) {
        advancedCollapsed.value = false
      }
      if (hasEditorUiMatches.value) {
        editorUiCollapsed.value = false
      }
    }
    else if (!isNewActive && wasOldActive) {
      // 清空搜索与筛选：还原进入前记忆的折叠状态
      basicCollapsed.value = savedCollapsedState.basic
      advancedCollapsed.value = savedCollapsedState.advanced
      editorUiCollapsed.value = savedCollapsedState.editorUi
    }
  })

  function clearSearch() {
    searchQuery.value = ""
    activeOnly.value = false
  }

  return {
    activeOnly,
    advancedCollapsed,
    basicCollapsed,
    clearSearch,
    editorUiCollapsed,
    filteredBodySafeFeatureOptions,
    filteredEditorUiFeatureOptions,
    filteredStyleTargetOptions,
    hasAdvancedMatches,
    hasAnyMatches,
    hasBasicMatches,
    hasEditorUiMatches,
    isSearchActive,
    searchQuery,
  }
}
