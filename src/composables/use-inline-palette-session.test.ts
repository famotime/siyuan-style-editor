import {
  createApp,
  defineComponent,
  h,
} from "vue"

import { useInlinePaletteSession } from "@/composables/use-inline-palette-session"
import { resolveFloatingPalettePosition } from "@/lib/floating-palette"
import type { StyleTarget } from "@/lib/style-profile"
import type { PaintChannel } from "@/style-editor-runtime"

interface DispatchScopedEvent {
  event: MouseEvent
  endDispatch: () => void
}

// 模拟 DOM 行为：事件派发进行中 currentTarget 指向目标元素，派发结束后被置为 null
function createDispatchScopedEvent(orb: HTMLElement): DispatchScopedEvent {
  let dispatchDone = false
  const event = {
    get currentTarget() {
      return dispatchDone ? null : orb
    },
  } as unknown as MouseEvent

  return {
    endDispatch: () => {
      dispatchDone = true
    },
    event,
  }
}

function createOrb(rect: { height: number, left: number, top: number, width: number }) {
  const orb = document.createElement("button")
  document.body.append(orb)
  Object.defineProperty(orb, "getBoundingClientRect", {
    configurable: true,
    value: () => ({
      bottom: rect.top + rect.height,
      height: rect.height,
      left: rect.left,
      right: rect.left + rect.width,
      top: rect.top,
      width: rect.width,
      x: rect.left,
      y: rect.top,
    }),
  })
  return orb
}

function mountPaletteSession() {
  let session!: ReturnType<typeof useInlinePaletteSession>
  const Harness = defineComponent({
    setup() {
      session = useInlinePaletteSession()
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

describe("useInlinePaletteSession activateTargetChannel anchor", () => {
  afterEach(() => {
    document.body.innerHTML = ""
    vi.restoreAllMocks()
  })

  it("keeps the anchor of a freshly opened palette", async () => {
    const {
      app,
      session,
    } = mountPaletteSession()

    const orbA = createOrb({ height: 40, left: 100, top: 100, width: 40 })
    const {
      endDispatch,
      event,
    } = createDispatchScopedEvent(orbA)

    const activation = session.activateTargetChannel("heading1" as StyleTarget, "color" as PaintChannel, event)
    endDispatch()
    await activation

    const expected = resolveFloatingPalettePosition(
      orbA.getBoundingClientRect(),
      { height: 320, width: 296 },
      { height: window.innerHeight, width: window.innerWidth },
    )
    expect(session.floatingPaletteStyle.value).toEqual({
      left: `${expected.left}px`,
      top: `${expected.top}px`,
      transformOrigin: expected.transformOrigin,
    })

    app.unmount()
  })

  it("re-anchors to the newly clicked orb when switching targets while the palette is open", async () => {
    const {
      app,
      session,
    } = mountPaletteSession()

    const orbA = createOrb({ height: 40, left: 100, top: 100, width: 40 })
    const {
      endDispatch: endDispatchA,
      event: eventA,
    } = createDispatchScopedEvent(orbA)

    const firstActivation = session.activateTargetChannel("heading1" as StyleTarget, "color" as PaintChannel, eventA)
    endDispatchA()
    await firstActivation

    // 调色板已打开时切换到另一个 orb：真实场景中事件派发在 activateTargetChannel
    // 的第一个 await 之前就已结束，currentTarget 读取必须发生在入口同步段
    const orbB = createOrb({ height: 40, left: 600, top: 200, width: 40 })
    const {
      endDispatch: endDispatchB,
      event: eventB,
    } = createDispatchScopedEvent(orbB)

    const secondActivation = session.activateTargetChannel("heading2" as StyleTarget, "backgroundColor" as PaintChannel, eventB)
    endDispatchB()
    await secondActivation

    const expected = resolveFloatingPalettePosition(
      orbB.getBoundingClientRect(),
      { height: 320, width: 296 },
      { height: window.innerHeight, width: window.innerWidth },
    )
    expect(session.floatingPaletteStyle.value).toEqual({
      left: `${expected.left}px`,
      top: `${expected.top}px`,
      transformOrigin: expected.transformOrigin,
    })

    app.unmount()
  })

  it("closes the palette when the same orb is activated again", async () => {
    const {
      app,
      session,
    } = mountPaletteSession()

    const orbA = createOrb({ height: 40, left: 100, top: 100, width: 40 })
    const first = createDispatchScopedEvent(orbA)

    const openActivation = session.activateTargetChannel("heading1" as StyleTarget, "color" as PaintChannel, first.event)
    first.endDispatch()
    await openActivation
    expect(session.isInlinePaletteVisible.value).toBe(true)

    // 再次点击同一 orb：取消后直接关闭，不再重新打开
    const second = createDispatchScopedEvent(orbA)
    const closeActivation = session.activateTargetChannel("heading1" as StyleTarget, "color" as PaintChannel, second.event)
    second.endDispatch()
    await closeActivation

    expect(session.isInlinePaletteVisible.value).toBe(false)
    expect(session.floatingPaletteStyle.value).toEqual({})

    app.unmount()
  })
})
