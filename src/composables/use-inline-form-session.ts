import type { Ref } from "vue"

import {
  nextTick,
  ref,
} from "vue"

interface InlineFormSessionOptions {
  /** 打开时聚焦的输入框 */
  inputRef: Ref<HTMLInputElement | null>
  /** 关闭时回调（一般用于重置草稿值） */
  onClose?: () => void
  /** 打开时回调（在显示与聚焦之前执行，一般用于重置默认值） */
  onOpen?: () => void
  /** 打开时是否全选输入框内容 */
  selectOnOpen?: boolean
}

/**
 * 面板内联小表单（保存色卡、导出样式等）的公共生命周期：
 * 显示 → 聚焦输入框 → 关闭时回收。字段校验与提交由调用方自行处理。
 */
export function useInlineFormSession(options: InlineFormSessionOptions) {
  const isVisible = ref(false)

  async function open() {
    options.onOpen?.()
    isVisible.value = true
    await nextTick()
    options.inputRef.value?.focus()
    if (options.selectOnOpen) {
      options.inputRef.value?.select()
    }
  }

  function close() {
    options.onClose?.()
    isVisible.value = false
  }

  return {
    close,
    isVisible,
    open,
  }
}
