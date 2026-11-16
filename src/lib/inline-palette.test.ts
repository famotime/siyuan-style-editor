import {
  closeInlinePalette,
  isInlinePaletteOpen,
  openInlinePalette,
} from "@/lib/inline-palette"

describe("inline palette state", () => {
  it("opens the clicked target and channel", () => {
    expect(openInlinePalette("heading1", "color")).toEqual({
      channel: "color",
      target: "heading1",
    })
  })

  it("opens a different target or channel when switching", () => {
    expect(openInlinePalette("heading2", "backgroundColor")).toEqual({
      channel: "backgroundColor",
      target: "heading2",
    })
  })

  it("reports visibility only for the active target", () => {
    const state = {
      channel: "color",
      target: "strong",
    } as const

    expect(isInlinePaletteOpen(state, "strong")).toBe(true)
    expect(isInlinePaletteOpen(state, "heading1")).toBe(false)
    expect(isInlinePaletteOpen(closeInlinePalette(), "strong")).toBe(false)
  })
})
