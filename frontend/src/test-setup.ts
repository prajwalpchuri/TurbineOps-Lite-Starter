import { vi } from "vitest"

vi.mock("./cookie-storage", () => ({
  cookieStorage: {
    getItem   : vi.fn(() => null),
    setItem   : vi.fn(),
    removeItem: vi.fn()
  }
}))

vi.mock("js-cookie", () => ({
  default: {
    get   : vi.fn(() => undefined),
    set   : vi.fn(),
    remove: vi.fn()
  }
}))

Object.defineProperty(import.meta, "env", {
  value: {
    VITE_API_BASE: "http://localhost:4000",
    MODE         : "test",
    DEV          : false,
    PROD         : false,
    SSR          : false
  },
  writable: true
})




