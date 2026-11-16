import {
  createApp,
  defineComponent,
  h,
} from "vue"

import { useTargetOrbDragSession } from "@/composables/use-target-orb-drag-session"

function createMouseOptions(x: number, y: number, button = 0) {
  return {
    button,
    clientX: x,
    clientY: y,
  }
}

function mountOrbDragSession(overrides?: Partial<Parameters<typeof useTargetOrbDragSession>[0]>) {
  let session!: ReturnType<typeof useTargetOrbDragSession>
  const Harness = defineComponent({
    setup() {
      session = useTargetOrbDragSession({
        getChannelSwatch: () => ({
          background: "#224488",
          isEmpty: false,
        }),
        onActivateChannel: vi.fn(),
        onSwapChannelValue: vi.fn(),
        ...overrides,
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
    session,
  }
}

describe("useTargetOrbDragSession", () => {
  afterEach(() => {
    document.body.innerHTML = ""
    vi.restoreAllMocks()
  })

  it("does not create a floating preview below the drag threshold and follows the pointer beyond it", () => {
    const { session } = mountOrbDragSession()

    session.handleOrbMouseDown("mark", "color", new MouseEvent("mousedown", createMouseOptions(100, 100)))
    expect(session.dragPhase.value).toBe("pressed")

    window.dispatchEvent(new MouseEvent("mousemove", createMouseOptions(103, 103)))
    expect(session.floatingOrbPreview.value).toBeNull()
    expect(session.dragPhase.value).toBe("pressed")

    window.dispatchEvent(new MouseEvent("mousemove", createMouseOptions(110, 110)))
    expect(session.floatingOrbPreview.value).toEqual({
      background: "#224488",
      isEmpty: false,
      x: 110,
      y: 110,
    })
    expect(session.dragPhase.value).toBe("dragging")

    window.dispatchEvent(new MouseEvent("mousemove", createMouseOptions(120, 115)))
    expect(session.floatingOrbPreview.value).toMatchObject({
      x: 120,
      y: 115,
    })

    window.dispatchEvent(new MouseEvent("mouseup"))
    expect(session.dragPhase.value).toBe("idle")
    expect(session.floatingOrbPreview.value).toBeNull()
  })

  it("swaps channels on drop over another orb and suppresses the trailing click once", () => {
    const onActivateChannel = vi.fn()
    const onSwapChannelValue = vi.fn()
    const { session } = mountOrbDragSession({
      onActivateChannel,
      onSwapChannelValue,
    })

    session.handleOrbMouseDown("mark", "color", new MouseEvent("mousedown", createMouseOptions(0, 0)))
    window.dispatchEvent(new MouseEvent("mousemove", createMouseOptions(50, 0)))
    session.handleOrbMouseEnter("heading1", "backgroundColor")
    window.dispatchEvent(new MouseEvent("mouseup"))

    expect(onSwapChannelValue).toHaveBeenCalledOnce()
    expect(onSwapChannelValue).toHaveBeenCalledWith(
      {
        channel: "color",
        target: "mark",
      },
      {
        channel: "backgroundColor",
        target: "heading1",
      },
    )
    expect(session.floatingOrbPreview.value).toBeNull()

    // 换色后的尾随 click 只吞掉来源 orb 的那一次
    session.handleOrbClick("mark", "color", new MouseEvent("click", createMouseOptions(0, 0)))
    expect(onActivateChannel).not.toHaveBeenCalled()

    session.handleOrbClick("mark", "color", new MouseEvent("click", createMouseOptions(0, 0)))
    expect(onActivateChannel).toHaveBeenCalledOnce()
    expect(onActivateChannel).toHaveBeenCalledWith(expect.objectContaining({
      channel: "color",
      target: "mark",
    }))
  })

  it("does not suppress clicks on other orbs right after a swap", () => {
    const onActivateChannel = vi.fn()
    const { session } = mountOrbDragSession({
      onActivateChannel,
    })

    session.handleOrbMouseDown("mark", "color", new MouseEvent("mousedown", createMouseOptions(0, 0)))
    window.dispatchEvent(new MouseEvent("mousemove", createMouseOptions(50, 0)))
    session.handleOrbMouseEnter("heading1", "backgroundColor")
    window.dispatchEvent(new MouseEvent("mouseup"))

    session.handleOrbClick("heading2", "color", new MouseEvent("click", createMouseOptions(0, 0)))
    expect(onActivateChannel).toHaveBeenCalledOnce()
    expect(onActivateChannel).toHaveBeenCalledWith(expect.objectContaining({
      channel: "color",
      target: "heading2",
    }))
  })

  it("cancels the drag when the pointer leaves the window", () => {
    const onSwapChannelValue = vi.fn()
    const { session } = mountOrbDragSession({ onSwapChannelValue })

    session.handleOrbMouseDown("mark", "color", new MouseEvent("mousedown", createMouseOptions(0, 0)))
    window.dispatchEvent(new MouseEvent("mousemove", createMouseOptions(50, 0)))
    expect(session.floatingOrbPreview.value).not.toBeNull()

    // mouseout 冒泡到 window 且 relatedTarget 为空 = 指针移出窗口
    window.dispatchEvent(new MouseEvent("mouseout"))
    expect(session.dragPhase.value).toBe("idle")
    expect(session.floatingOrbPreview.value).toBeNull()

    // 窗口外松开不会触发任何换色
    window.dispatchEvent(new MouseEvent("mouseup"))
    expect(onSwapChannelValue).not.toHaveBeenCalled()
  })

  it("cancels the drag when the window loses focus", () => {
    const onSwapChannelValue = vi.fn()
    const { session } = mountOrbDragSession({ onSwapChannelValue })

    session.handleOrbMouseDown("mark", "color", new MouseEvent("mousedown", createMouseOptions(0, 0)))
    window.dispatchEvent(new MouseEvent("mousemove", createMouseOptions(50, 0)))
    session.handleOrbMouseEnter("heading1", "backgroundColor")
    expect(session.floatingOrbPreview.value).not.toBeNull()

    window.dispatchEvent(new Event("blur"))
    expect(session.dragPhase.value).toBe("idle")
    expect(session.floatingOrbPreview.value).toBeNull()

    window.dispatchEvent(new MouseEvent("mouseup"))
    expect(onSwapChannelValue).not.toHaveBeenCalled()
  })

  it("does not swap when released in place and lets the click activate the channel", () => {
    const onActivateChannel = vi.fn()
    const onSwapChannelValue = vi.fn()
    const { session } = mountOrbDragSession({
      onActivateChannel,
      onSwapChannelValue,
    })

    session.handleOrbMouseDown("mark", "color", new MouseEvent("mousedown", createMouseOptions(0, 0)))
    window.dispatchEvent(new MouseEvent("mouseup"))

    expect(onSwapChannelValue).not.toHaveBeenCalled()
    expect(session.floatingOrbPreview.value).toBeNull()

    session.handleOrbClick("mark", "color", new MouseEvent("click", createMouseOptions(0, 0)))
    expect(onActivateChannel).toHaveBeenCalledOnce()
  })

  it("clears the drop target on mouse leave and skips swapping onto the source orb", () => {
    const onSwapChannelValue = vi.fn()
    const { session } = mountOrbDragSession({ onSwapChannelValue })

    session.handleOrbMouseDown("mark", "color", new MouseEvent("mousedown", createMouseOptions(0, 0)))
    window.dispatchEvent(new MouseEvent("mousemove", createMouseOptions(50, 0)))
    session.handleOrbMouseEnter("heading1", "backgroundColor")
    session.handleOrbMouseLeave("heading1", "backgroundColor")
    window.dispatchEvent(new MouseEvent("mouseup"))
    expect(onSwapChannelValue).not.toHaveBeenCalled()

    session.handleOrbMouseDown("mark", "color", new MouseEvent("mousedown", createMouseOptions(0, 0)))
    window.dispatchEvent(new MouseEvent("mousemove", createMouseOptions(50, 0)))
    session.handleOrbMouseEnter("mark", "color")
    window.dispatchEvent(new MouseEvent("mouseup"))
    expect(onSwapChannelValue).not.toHaveBeenCalled()
  })

  it("ignores non-primary button presses", () => {
    const { session } = mountOrbDragSession()

    session.handleOrbMouseDown("mark", "color", new MouseEvent("mousedown", createMouseOptions(0, 0, 2)))

    window.dispatchEvent(new MouseEvent("mousemove", createMouseOptions(200, 200)))
    expect(session.floatingOrbPreview.value).toBeNull()
  })
})
