import { createPinia, setActivePinia } from "pinia"
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest"
import { useAuthStore } from "../auth"
import { mockHttpClient } from "../../test-utils/mocks"

vi.mock("src/api", () => ({
  getHttpClient: vi.fn(() => mockHttpClient)
}))

const pinia = createPinia()
let store: ReturnType<typeof useAuthStore>

const mockLoginResponse = {
  token: "mock-jwt-token-123",
  user : {
    id  : "user-1",
    name: "Admin User",
    role: "ADMIN"
  }
}

describe("useAuthStore", () => {
  beforeEach(() => {
    setActivePinia(pinia)
    store = useAuthStore()
    store.reset()
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  it("should have initial state", () => {
    expect(store.isLoggedIn).toBe(false)
    expect(store.isLoggingIn).toBe(false)
    expect(store.loggedInUserName).toBe(null)
    expect(store.loggedInUserRole).toBe(null)
    expect(store.idToken).toBe(null)
  })

  it("should login successfully", async () => {
    mockHttpClient.post.mockResolvedValue({ data: mockLoginResponse })

    expect(store.isLoggingIn).toBe(false)
    const promise = store.login("admin@example.com", "admin123")
    expect(store.isLoggingIn).toBe(true)

    await promise

    expect(store.isLoggingIn).toBe(false)
    expect(store.isLoggedIn).toBe(true)
    expect(store.loggedInUserName).toBe("Admin User")
    expect(store.loggedInUserRole).toBe("ADMIN")
    expect(store.idToken).toBe("mock-jwt-token-123")
    expect(mockHttpClient.post).toHaveBeenCalledWith(
      "/api/auth/login",
      { email: "admin@example.com", password: "admin123" }
    )
  })

  it("should handle login failure", async () => {
    mockHttpClient.post.mockRejectedValue(new Error("Invalid credentials"))

    await expect(store.login("admin@example.com", "wrong-password")).rejects.toThrow("Invalid credentials")

    expect(store.isLoggingIn).toBe(false)
    expect(store.isLoggedIn).toBe(false)
  })

  it("should set id token", () => {
    store.setIdToken("new-token-123")

    expect(store.idToken).toBe("new-token-123")
  })

  it("should remove tokens", () => {
    store._idToken = "token-to-remove"

    store.removeTokens()

    expect(store.idToken).toBe(null)
  })

  it("should logout and reset state", () => {
    store._loggedIn         = true
    store._loggedInUserName = "Admin User"
    store._loggedInUserRole = "ADMIN"
    store._idToken          = "token-123"

    store.logout()

    expect(store.isLoggedIn).toBe(false)
    expect(store.loggedInUserName).toBe(null)
    expect(store.loggedInUserRole).toBe(null)
    expect(store.idToken).toBe(null)
  })

  it("should reset store", () => {
    store._loggedIn         = true
    store._loggingIn        = true
    store._loggedInUserName = "Admin User"
    store._loggedInUserRole = "ADMIN"
    store._idToken          = "token-123"

    store.reset()

    expect(store.isLoggedIn).toBe(false)
    expect(store.isLoggingIn).toBe(false)
    expect(store.loggedInUserName).toBe(null)
    expect(store.loggedInUserRole).toBe(null)
    expect(store.idToken).toBe(null)
  })
})

