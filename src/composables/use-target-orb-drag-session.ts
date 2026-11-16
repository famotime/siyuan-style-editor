import type { StyleTarget } from "@/lib/style-profile"
import type { PaintChannel } from "@/style-editor-runtime"

import {
  onBeforeUnmount,
  ref,
} from "vue"

import { bindWindowListeners } from "@/composables/use-window-listener"

export interface TargetOrbChannelSwatch {
  background: string
  isEmpty: boolean
}

export interface TargetOrbRef {
  channel: PaintChannel
  target: StyleTarget
}

interface DragOrbState extends TargetOrbRef {
  x: number
  y: number
}

export interface FloatingOrbPreview {
  background: string
  isEmpty: boolean
  x: number
  y: number
}

/**
 * 拖拽会话的显式状态：
 * - idle：无交互
 * - pressed：已按下但未超过拖拽阈值（此时松开视为点击）
 * - dragging：已超过阈值、浮球跟随指针（此时松开可触发换色）
 */
export type OrbDragPhase = "idle" | "pressed" | "dragging"

interface UseTargetOrbDragSessionOptions {
  dragThreshold?: number
  getChannelSwatch: (target: StyleTarget, channel: PaintChannel) => TargetOrbChannelSwatch
  onActivateChannel: (payload: { channel: PaintChannel, event: MouseEvent, target: StyleTarget }) => void
  onSwapChannelValue: (source: TargetOrbRef, target: TargetOrbRef) => void
}

const DEFAULT_DRAG_THRESHOLD = 6

export function useTargetOrbDragSession(options: UseTargetOrbDragSessionOptions) {
  const dragPhase = ref<OrbDragPhase>("idle")
  const dragOrbState = ref<DragOrbState | null>(null)
  const dragHoverState = ref<TargetOrbRef | null>(null)
  const floatingOrbPreview = ref<FloatingOrbPreview | null>(null)
  // 一次性点击抑制：换色后的尾随 click 只吞掉来源 orb 的那一次（对比旧实现的全局 250ms 时间窗）
  const suppressClickForOrb = ref<TargetOrbRef | null>(null)
  let stopWindowTrackingListeners: (() => void) | null = null

  function isSameOrb(left: TargetOrbRef | null, right: TargetOrbRef | null) {
    return left?.target === right?.target && left?.channel === right?.channel
  }

  function clearDragInteraction() {
    dragOrbState.value = null
    dragHoverState.value = null
    floatingOrbPreview.value = null
    dragPhase.value = "idle"
  }

  function cancelDragInteraction() {
    // 指针离开窗口或窗口失焦时无法得知落点，安全取消本次拖拽（不触发换色）
    stopWindowTracking()
    clearDragInteraction()
  }

  function handleWindowMouseMove(event: MouseEvent) {
    if (!dragOrbState.value || dragPhase.value !== "pressed") {
      return
    }

    const deltaX = event.clientX - dragOrbState.value.x
    const deltaY = event.clientY - dragOrbState.value.y
    const hasExceededThreshold = Math.hypot(deltaX, deltaY) >= (options.dragThreshold ?? DEFAULT_DRAG_THRESHOLD)

    if (!hasExceededThreshold) {
      return
    }

    const sourceSwatch = options.getChannelSwatch(dragOrbState.value.target, dragOrbState.value.channel)
    floatingOrbPreview.value = {
      background: sourceSwatch.background,
      isEmpty: sourceSwatch.isEmpty,
      x: event.clientX,
      y: event.clientY,
    }
    dragPhase.value = "dragging"
  }

  function handleWindowMouseMoveDragging(event: MouseEvent) {
    if (!floatingOrbPreview.value) {
      return
    }

    floatingOrbPreview.value = {
      ...floatingOrbPreview.value,
      x: event.clientX,
      y: event.clientY,
    }
  }

  function handleWindowPointerMove(event: MouseEvent) {
    if (dragPhase.value === "pressed") {
      handleWindowMouseMove(event)
      return
    }
    if (dragPhase.value === "dragging") {
      handleWindowMouseMoveDragging(event)
    }
  }

  function stopWindowTracking() {
    stopWindowTrackingListeners?.()
    stopWindowTrackingListeners = null
  }

  function handleWindowMouseUp() {
    if (
      dragPhase.value === "dragging"
      && dragOrbState.value
      && dragHoverState.value
      && !isSameOrb(dragOrbState.value, dragHoverState.value)
    ) {
      const sourceRef: TargetOrbRef = {
        channel: dragOrbState.value.channel,
        target: dragOrbState.value.target,
      }
      options.onSwapChannelValue(sourceRef, dragHoverState.value)
      suppressClickForOrb.value = sourceRef
    }

    stopWindowTracking()
    clearDragInteraction()
  }

  function handleWindowMouseOut(event: MouseEvent) {
    if (dragPhase.value !== "idle" && !event.relatedTarget) {
      cancelDragInteraction()
    }
  }

  function handleWindowBlur() {
    if (dragPhase.value !== "idle") {
      cancelDragInteraction()
    }
  }

  function handleOrbMouseDown(target: StyleTarget, channel: PaintChannel, event: MouseEvent) {
    if (event.button !== 0) {
      return
    }

    event.preventDefault()
    stopWindowTracking()
    // 新的按下立即让上一轮遗留的点击抑制过期
    suppressClickForOrb.value = null
    dragOrbState.value = {
      channel,
      target,
      x: event.clientX,
      y: event.clientY,
    }
    dragHoverState.value = null
    floatingOrbPreview.value = null
    dragPhase.value = "pressed"
    stopWindowTrackingListeners = bindWindowListeners([
      {
        handler: handleWindowPointerMove,
        type: "mousemove",
      },
      {
        handler: handleWindowMouseUp,
        type: "mouseup",
      },
      {
        handler: handleWindowMouseOut,
        type: "mouseout",
      },
      {
        handler: handleWindowBlur,
        type: "blur",
      },
    ])
  }

  function handleOrbMouseEnter(target: StyleTarget, channel: PaintChannel) {
    if (dragPhase.value !== "dragging") {
      return
    }

    dragHoverState.value = {
      channel,
      target,
    }
  }

  function handleOrbMouseLeave(target: StyleTarget, channel: PaintChannel) {
    if (isSameOrb(dragHoverState.value, {
      channel,
      target,
    })) {
      dragHoverState.value = null
    }
  }

  function handleOrbClick(target: StyleTarget, channel: PaintChannel, event: MouseEvent) {
    if (isSameOrb(suppressClickForOrb.value, {
      channel,
      target,
    })) {
      suppressClickForOrb.value = null
      return
    }

    options.onActivateChannel({
      channel,
      event,
      target,
    })
  }

  function isDragSourceOrb(target: StyleTarget, channel: PaintChannel) {
    return dragPhase.value === "dragging" && isSameOrb(dragOrbState.value, {
      channel,
      target,
    })
  }

  function isDropTargetOrb(target: StyleTarget, channel: PaintChannel) {
    return dragPhase.value === "dragging"
      && isSameOrb(dragHoverState.value, {
        channel,
        target,
      })
      && !isSameOrb(dragOrbState.value, {
        channel,
        target,
      })
  }

  onBeforeUnmount(() => {
    stopWindowTracking()
  })

  return {
    dragPhase,
    floatingOrbPreview,
    handleOrbClick,
    handleOrbMouseDown,
    handleOrbMouseEnter,
    handleOrbMouseLeave,
    isDragSourceOrb,
    isDropTargetOrb,
  }
}
