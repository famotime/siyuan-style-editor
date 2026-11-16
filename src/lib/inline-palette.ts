import type { StyleTarget } from "@/lib/style-profile"
import type { PaintChannel } from "@/style-editor-runtime"

export interface InlinePaletteState {
  target: StyleTarget | null
  channel: PaintChannel | null
}

export function closeInlinePalette(): InlinePaletteState {
  return {
    channel: null,
    target: null,
  }
}

/**
 * 打开（或切换到）指定目标与通道的调色板。
 * 「再次点击同一 orb 关闭」的 toggle 语义由调用方在取消回滚之前判定，
 * 这里只负责给出打开态。
 */
export function openInlinePalette(
  target: StyleTarget,
  channel: PaintChannel,
): InlinePaletteState {
  return {
    channel,
    target,
  }
}

export function isInlinePaletteOpen(
  currentState: InlinePaletteState,
  target: StyleTarget,
): boolean {
  return currentState.target === target && currentState.channel !== null
}
