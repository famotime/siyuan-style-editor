import {
  createApp,
  defineComponent,
  h,
  nextTick,
  ref,
} from "vue"

import { useInlineFormSession } from "@/composables/use-inline-form-session"

function createHost(selectOnOpen = false) {
  const calls: string[] = []
  const inputRef = ref<HTMLInputElement | null>(null)

  const Host = defineComponent({
    setup() {
      const session = useInlineFormSession({
        inputRef,
        selectOnOpen,
        onClose: () => calls.push("close-callback"),
        onOpen: () => calls.push("open-callback"),
      })
      return { session }
    },
    render() {
      return h("div", [
        this.session.isVisible.value
          ? h("input", {
              "ref": inputRef,
              "data-testid": "field",
              "onFocus": () => calls.push("focus"),
            })
          : null,
        h("button", {
          onClick: () => void this.session.open(),
        }, "open"),
        h("button", {
          onClick: () => this.session.close(),
        }, "close"),
      ])
    },
  })

  const container = document.createElement("div")
  document.body.append(container)
  const app = createApp(Host)
  app.mount(container)

  function teardown() {
    app.unmount()
    container.remove()
  }

  return {
    calls,
    inputRef,
    teardown,
  }
}

describe("useInlineFormSession", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  it("opens, focuses the input after nextTick, and runs the onOpen callback", async () => {
    const {
      calls,
      teardown,
    } = createHost()

    const openButton = [...document.querySelectorAll("button")][0]
    openButton!.dispatchEvent(new MouseEvent("click"))
    await nextTick()
    await nextTick()

    expect(calls).toEqual(["open-callback", "focus"])
    expect(document.querySelector("[data-testid='field']")).not.toBeNull()
    expect(document.activeElement).toBe(document.querySelector("[data-testid='field']"))
    teardown()
  })

  it("selects the input content when selectOnOpen is enabled", async () => {
    const selectSpy = vi.spyOn(HTMLInputElement.prototype, "select").mockImplementation(() => {})
    try {
      const { teardown } = createHost(true)

      const openButton = [...document.querySelectorAll("button")][0]
      openButton!.dispatchEvent(new MouseEvent("click"))
      await nextTick()
      await nextTick()

      expect(selectSpy).toHaveBeenCalled()
      teardown()
    }
    finally {
      selectSpy.mockRestore()
    }
  })

  it("close hides the form and runs the onClose callback", async () => {
    const {
      calls,
      teardown,
    } = createHost()

    const buttons = [...document.querySelectorAll("button")]
    buttons[0]!.dispatchEvent(new MouseEvent("click"))
    await nextTick()
    await nextTick()
    expect(document.querySelector("[data-testid='field']")).not.toBeNull()

    buttons[1]!.dispatchEvent(new MouseEvent("click"))
    expect(calls).toContain("close-callback")
    await nextTick()
    expect(document.querySelector("[data-testid='field']")).toBeNull()
    teardown()
  })
})
