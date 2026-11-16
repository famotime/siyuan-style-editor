import type {
  ComputedRef,
  Ref,
} from "vue"
import type { StyleTarget } from "@/lib/style-profile"

import type { PaintChannel } from "@/style-editor-runtime"
import {
  computed,

  ref,

  watch,
} from "vue"

import { bindWindowListeners } from "@/composables/use-window-listener"
import {
  createDefaultCustomColor,
  normalizeHexColor,
  resolveColorPickerValue,
} from "@/lib/custom-color"
import {
  buildInlineColorFieldBackground,
  clamp01,
  hexToHsvColor,
  hsvToHexColor,
} from "@/lib/inline-color-picker"
import {
  persistCurrentStyles,
  previewPaletteColor,
  runtimeState,
} from "@/style-editor-runtime"

interface UseInlinePaletteColorSessionOptions {
  colorResolutionScope: ComputedRef<HTMLElement | null>
  inlineColorFieldRef: Ref<HTMLElement | null>
  isInlinePaletteVisible: ComputedRef<boolean>
  selectedSwatch: ComputedRef<string>
}

export function useInlinePaletteColorSession(options: UseInlinePaletteColorSessionOptions) {
  const customColorDraft = ref(createDefaultCustomColor(runtimeState.selectedChannel))
  const inlinePaletteCommittedColor = ref("")
  const inlinePaletteDraftColor = ref("")
  const inlineHue = ref(0)
  const inlineSaturation = ref(0)
  const inlineValue = ref(0)
  // 会话代数：每次 startInlinePaletteColorSession 递增，用于识别落盘等待期间会话已被切换
  let colorSessionEpoch = 0

  let stopInlineColorFieldTrackingListener: (() => void) | null = null

  const colorPickerValue = computed(() => {
    return resolveColorPickerValue(customColorDraft.value, runtimeState.selectedChannel, options.colorResolutionScope.value)
  })

  const customColorPlaceholder = computed(() => {
    return createDefaultCustomColor(runtimeState.selectedChannel)
  })

  // 「输入是合法 hex」与「存在未提交预览」是两个正交状态，分别暴露，Apply 按钮沿用二者的合并语义
  const isDraftHexValid = computed(() => {
    return Boolean(normalizeHexColor(customColorDraft.value))
  })

  const hasPendingPreview = computed(() => {
    return options.isInlinePaletteVisible.value
      && inlinePaletteDraftColor.value !== inlinePaletteCommittedColor.value
  })

  const isCustomColorDraftValid = computed(() => {
    if (!options.isInlinePaletteVisible.value) {
      return false
    }

    return isDraftHexValid.value || hasPendingPreview.value
  })

  const inlineColorFieldStyle = computed(() => {
    return {
      background: buildInlineColorFieldBackground(inlineHue.value),
    }
  })

  const inlineColorThumbStyle = computed(() => {
    return {
      background: colorPickerValue.value,
      left: `${inlineSaturation.value * 100}%`,
      top: `${(1 - inlineValue.value) * 100}%`,
    }
  })

  function resetInlinePaletteDraftState() {
    inlinePaletteCommittedColor.value = ""
    inlinePaletteDraftColor.value = ""
  }

  function stopInlineColorFieldTracking() {
    stopInlineColorFieldTrackingListener?.()
    stopInlineColorFieldTrackingListener = null
  }

  function closeInlinePaletteColorSession() {
    stopInlineColorFieldTracking()
    resetInlinePaletteDraftState()
  }

  async function cancelPreviewIfNeeded() {
    if (
      options.isInlinePaletteVisible.value
      && inlinePaletteDraftColor.value !== inlinePaletteCommittedColor.value
    ) {
      await previewPaletteColor(inlinePaletteCommittedColor.value)
    }
  }

  function syncInlineColorPicker(color: string) {
    const hsvColor = hexToHsvColor(color)
    inlineHue.value = hsvColor.h
    inlineSaturation.value = hsvColor.s
    inlineValue.value = hsvColor.v
  }

  function syncCustomColorDraft(color: string, channel: PaintChannel) {
    const resolvedColor = resolveColorPickerValue(color, channel, options.colorResolutionScope.value)
    customColorDraft.value = resolvedColor
    syncInlineColorPicker(resolvedColor)
  }

  function startInlinePaletteColorSession(target: StyleTarget, channel: PaintChannel) {
    colorSessionEpoch += 1
    const committedColor = runtimeState.profile[target][channel]
    inlinePaletteCommittedColor.value = committedColor
    inlinePaletteDraftColor.value = committedColor
    syncCustomColorDraft(committedColor, channel)
  }

  function syncCurrentRuntimeColor() {
    const currentColor = runtimeState.profile[runtimeState.selectedTarget][runtimeState.selectedChannel]
    inlinePaletteCommittedColor.value = currentColor
    inlinePaletteDraftColor.value = currentColor
    syncCustomColorDraft(currentColor, runtimeState.selectedChannel)
  }

  async function previewInlinePaletteColor(color: string) {
    if (!options.isInlinePaletteVisible.value) {
      return
    }

    inlinePaletteDraftColor.value = color
    await previewPaletteColor(color)
  }

  function updateInlineColorFromPoint(clientX: number, clientY: number) {
    if (!options.inlineColorFieldRef.value) {
      return
    }

    const rect = options.inlineColorFieldRef.value.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) {
      return
    }

    const saturation = clamp01((clientX - rect.left) / rect.width)
    const value = 1 - clamp01((clientY - rect.top) / rect.height)
    const nextColor = hsvToHexColor({
      h: inlineHue.value,
      s: saturation,
      v: value,
    })

    inlineSaturation.value = saturation
    inlineValue.value = value
    customColorDraft.value = nextColor
    void previewInlinePaletteColor(nextColor)
  }

  function handleInlineColorFieldPointerDown(event: PointerEvent) {
    if (event.button !== 0) {
      return
    }

    event.preventDefault()
    updateInlineColorFromPoint(event.clientX, event.clientY)
    stopInlineColorFieldTracking()

    const handlePointerMove = (pointerEvent: PointerEvent) => {
      updateInlineColorFromPoint(pointerEvent.clientX, pointerEvent.clientY)
    }

    const handlePointerUp = () => {
      stopInlineColorFieldTracking()
    }

    if (typeof window !== "undefined") {
      stopInlineColorFieldTrackingListener = bindWindowListeners([
        {
          handler: handlePointerMove,
          type: "pointermove",
        },
        {
          handler: handlePointerUp,
          once: true,
          type: "pointerup",
        },
        {
          handler: handlePointerUp,
          once: true,
          type: "pointercancel",
        },
      ])
    }
  }

  function handleInlineHueInput(event: Event) {
    const nextHue = Number((event.target as HTMLInputElement).value)
    const nextColor = hsvToHexColor({
      h: nextHue,
      s: inlineSaturation.value,
      v: inlineValue.value,
    })

    inlineHue.value = nextHue
    customColorDraft.value = nextColor
    void previewInlinePaletteColor(nextColor)
  }

  async function applyCustomColorDraft(closeInlinePalettePanel: () => void) {
    const epoch = colorSessionEpoch
    const normalizedCustomColor = normalizeHexColor(customColorDraft.value)
    const nextColor = normalizedCustomColor || inlinePaletteDraftColor.value

    if (!normalizedCustomColor && nextColor === inlinePaletteCommittedColor.value) {
      closeInlinePalettePanel()
      return
    }

    if (nextColor !== inlinePaletteDraftColor.value) {
      await previewInlinePaletteColor(nextColor)
    }

    await persistCurrentStyles()

    if (colorSessionEpoch !== epoch) {
      // 落盘等待期间会话已切换：预览色已被取消路径回滚，补写一次让磁盘与回滚后的运行时一致，
      // 且迟到的关闭不得作用于新会话
      await persistCurrentStyles()
      return
    }

    inlinePaletteCommittedColor.value = nextColor
    closeInlinePalettePanel()
  }

  async function handlePresetColorSelection(color: string) {
    customColorDraft.value = resolveColorPickerValue(color, runtimeState.selectedChannel, options.colorResolutionScope.value)
    await previewInlinePaletteColor(color)
  }

  async function handleClearSelectedTargetColor() {
    customColorDraft.value = ""
    await previewInlinePaletteColor("")
  }

  watch(
    [() => runtimeState.selectedTarget, () => runtimeState.selectedChannel, options.selectedSwatch],
    ([, channel, swatch]) => {
      // swatch 与草稿一致说明本次变化由本会话的预览/应用驱动，跳过反向重同步，
      // 打断「预览 → profile → watch → 重同步」的反馈回路
      if (swatch === customColorDraft.value) {
        return
      }
      syncCustomColorDraft(swatch, channel)
    },
    { immediate: true },
  )

  return {
    closeInlinePaletteColorSession,
    colorPickerValue,
    customColorDraft,
    customColorPlaceholder,
    handleClearSelectedTargetColor,
    handleInlineColorFieldPointerDown,
    handleInlineHueInput,
    handlePresetColorSelection,
    inlineColorFieldRef: options.inlineColorFieldRef,
    inlineColorFieldStyle,
    inlineColorThumbStyle,
    inlineHue,
    isDraftHexValid,
    hasPendingPreview,
    isCustomColorDraftValid,
    cancelPreviewIfNeeded,
    applyCustomColorDraft,
    startInlinePaletteColorSession,
    syncCurrentRuntimeColor,
  }
}
