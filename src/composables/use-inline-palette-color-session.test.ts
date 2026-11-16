import {
  computed,
  createApp,
  defineComponent,
  h,
  nextTick,
  ref,
} from "vue"

import { useInlinePaletteColorSession } from "@/composables/use-inline-palette-color-session"
import {
  applyPaletteColor,
  initializeRuntime,
  runtimeState,
  selectChannel,
  selectTarget,
  teardownRuntime,
} from "@/style-editor-runtime"

function createPluginStub() {
  return {
    loadData: vi.fn().mockResolvedValue(undefined),
    saveData: vi.fn().mockResolvedValue(undefined),
  }
}

function mountColorSession() {
  const inlineColorFieldRef = ref<HTMLElement | null>(null)
  const isInlinePaletteVisible = ref(true)
  const selectedSwatch = ref("")
  const scopeElement = document.createElement("div")
  document.body.append(scopeElement)

  let session!: ReturnType<typeof useInlinePaletteColorSession>
  const Harness = defineComponent({
    setup() {
      session = useInlinePaletteColorSession({
        colorResolutionScope: computed(() => scopeElement),
        inlineColorFieldRef,
        isInlinePaletteVisible: computed(() => isInlinePaletteVisible.value),
        selectedSwatch: computed(() => selectedSwatch.value),
      })
      return () => h("div")
    },
  })

  const container = document.createElement("div")
  document.body.append(container)
  const app = createApp(Harness)
  app.mount(container)

  return {
    app,
    isInlinePaletteVisible,
    scopeElement,
    selectedSwatch,
    session,
  }
}

describe("useInlinePaletteColorSession", () => {
  let pluginStub: ReturnType<typeof createPluginStub>

  beforeEach(async () => {
    pluginStub = createPluginStub()
    await initializeRuntime(pluginStub as never)
  })

  afterEach(() => {
    teardownRuntime()
    document.head.innerHTML = ""
    document.body.innerHTML = ""
    vi.restoreAllMocks()
  })

  it("starts a session with the committed color, previews drafts, and rolls back on cancel", async () => {
    selectTarget("mark")
    selectChannel("backgroundColor")
    await applyPaletteColor("#224488")

    const { session } = mountColorSession()

    session.startInlinePaletteColorSession("mark", "backgroundColor")
    expect(session.colorPickerValue.value).toBe("#224488")

    await session.handlePresetColorSelection("#fff2a8")
    expect(session.customColorDraft.value).toBe("#fff2a8")
    expect(runtimeState.profile.mark.backgroundColor).toBe("#fff2a8")

    await session.cancelPreviewIfNeeded()
    expect(runtimeState.profile.mark.backgroundColor).toBe("#224488")
  })

  it("applies a valid custom color draft by persisting it and closing the palette", async () => {
    selectTarget("mark")
    selectChannel("backgroundColor")
    await applyPaletteColor("#224488")

    const { session } = mountColorSession()
    session.startInlinePaletteColorSession("mark", "backgroundColor")

    const closeInlinePalettePanel = vi.fn()
    session.customColorDraft.value = "#abc"
    await session.applyCustomColorDraft(closeInlinePalettePanel)

    expect(closeInlinePalettePanel).toHaveBeenCalledOnce()
    expect(runtimeState.profile.mark.backgroundColor).toBe("#aabbcc")
  })

  it("closes the palette without persisting when the invalid draft matches the committed color", async () => {
    selectTarget("mark")
    selectChannel("backgroundColor")
    await applyPaletteColor("#224488")

    const { session } = mountColorSession()
    session.startInlinePaletteColorSession("mark", "backgroundColor")
    session.customColorDraft.value = "not-a-color"

    const closeInlinePalettePanel = vi.fn()
    await session.applyCustomColorDraft(closeInlinePalettePanel)

    expect(closeInlinePalettePanel).toHaveBeenCalledOnce()
    expect(runtimeState.profile.mark.backgroundColor).toBe("#224488")
  })

  it("keeps the custom color draft invalid while the palette is hidden", async () => {
    const {
      isInlinePaletteVisible,
      session,
    } = mountColorSession()

    isInlinePaletteVisible.value = false
    session.customColorDraft.value = "#abc"
    expect(session.isCustomColorDraftValid.value).toBe(false)

    isInlinePaletteVisible.value = true
    expect(session.isCustomColorDraftValid.value).toBe(true)
  })

  it("clears the selected target color as a preview", async () => {
    selectTarget("mark")
    selectChannel("backgroundColor")
    await applyPaletteColor("#224488")

    const { session } = mountColorSession()
    session.startInlinePaletteColorSession("mark", "backgroundColor")

    await session.handleClearSelectedTargetColor()

    expect(session.customColorDraft.value).toBe("")
    expect(runtimeState.profile.mark.backgroundColor).toBe("")
  })

  it("resets the draft state on close so later cancels no longer roll back", async () => {
    selectTarget("mark")
    selectChannel("backgroundColor")
    await applyPaletteColor("#224488")

    const { session } = mountColorSession()
    session.startInlinePaletteColorSession("mark", "backgroundColor")
    await session.handlePresetColorSelection("#fff2a8")
    expect(runtimeState.profile.mark.backgroundColor).toBe("#fff2a8")

    // 生产时序：cancelInlinePalettePanel 先调用 cancelPreviewIfNeeded 回滚，再 close 重置草稿。
    // 关闭后 committed 与 draft 均为 ""，cancelPreviewIfNeeded 不再产生副作用。
    session.closeInlinePaletteColorSession()

    await session.cancelPreviewIfNeeded()
    expect(runtimeState.profile.mark.backgroundColor).toBe("#fff2a8")
  })

  it("does not close the palette for a replaced session and re-persists the rolled-back state", async () => {
    selectTarget("mark")
    selectChannel("backgroundColor")
    await applyPaletteColor("#224488")

    const { session } = mountColorSession()
    session.startInlinePaletteColorSession("mark", "backgroundColor")
    await session.handlePresetColorSelection("#fff2a8")

    const closeInlinePalettePanel = vi.fn()
    const applyPromise = session.applyCustomColorDraft(closeInlinePalettePanel)
    // 落盘等待期间用户点击另一个 orb：先取消回滚预览，再开启新会话（epoch 递增）
    await session.cancelPreviewIfNeeded()
    session.startInlinePaletteColorSession("heading2", "color")
    await applyPromise

    expect(closeInlinePalettePanel).not.toHaveBeenCalled()
    // 补写让磁盘与回滚后的运行时一致：最后一次 saveData 不再包含被回滚的预览色
    expect(pluginStub.saveData).toHaveBeenCalledTimes(2)
    expect(pluginStub.saveData).toHaveBeenLastCalledWith("style-editor.json", expect.objectContaining({
      profile: expect.objectContaining({
        mark: expect.objectContaining({ backgroundColor: "#224488" }),
      }),
    }))
  })

  it("exposes draft validity and pending preview as orthogonal signals", async () => {
    selectTarget("mark")
    selectChannel("backgroundColor")
    await applyPaletteColor("#224488")

    const { session } = mountColorSession()
    session.startInlinePaletteColorSession("mark", "backgroundColor")

    // 预挂一个预览后把文本改成非法值：文本非法但存在未提交预览，Apply 仍应可用
    await session.handlePresetColorSelection("#fff2a8")
    session.customColorDraft.value = "zzz"

    expect(session.isDraftHexValid.value).toBe(false)
    expect(session.hasPendingPreview.value).toBe(true)
    expect(session.isCustomColorDraftValid.value).toBe(true)

    const closeInlinePalettePanel = vi.fn()
    await session.applyCustomColorDraft(closeInlinePalettePanel)
    expect(runtimeState.profile.mark.backgroundColor).toBe("#fff2a8")
    expect(closeInlinePalettePanel).toHaveBeenCalledOnce()
  })

  it("keeps the cleared draft when the cleared swatch echoes back from the preview", async () => {
    selectTarget("mark")
    selectChannel("color")
    await applyPaletteColor("#224488")

    const { session, selectedSwatch } = mountColorSession()
    session.startInlinePaletteColorSession("mark", "color")
    expect(session.customColorDraft.value).toBe("#224488")

    // 让 swatch 与真实派生值一致，随预览同步变化
    selectedSwatch.value = "#224488"
    await nextTick()

    await session.handleClearSelectedTargetColor()
    expect(session.customColorDraft.value).toBe("")

    // 预览使 runtime swatch 变为 ""，回声到达时不得把草稿回写成默认色（反馈回路）
    selectedSwatch.value = ""
    await nextTick()
    expect(session.customColorDraft.value).toBe("")
  })
})
