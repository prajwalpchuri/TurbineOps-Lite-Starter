import { createPinia, setActivePinia } from "pinia"
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest"
import { useTurbinesStore } from "../turbines"
import { mockHttpClient } from "../../test-utils/mocks"

vi.mock("src/api", () => ({
  getHttpClient: vi.fn(() => mockHttpClient)
}))

const pinia = createPinia()
let store: ReturnType<typeof useTurbinesStore>

const mockTurbines = [
  {
    id          : "turbine-1",
    name        : "T-100",
    manufacturer: "WindPower Inc",
    mwRating    : 2.5,
    lat         : 40.7128,
    lng         : -74.0060,
    createdAt   : new Date("2024-01-01"),
    updatedAt   : new Date("2024-01-01")
  },
  {
    id          : "turbine-2",
    name        : "T-200",
    manufacturer: "GreenEnergy",
    mwRating    : 3.0,
    lat         : 51.5074,
    lng         : -0.1278,
    createdAt   : new Date("2024-01-02"),
    updatedAt   : new Date("2024-01-02")
  }
]

describe("useTurbinesStore", () => {
  beforeEach(() => {
    setActivePinia(pinia)
    store = useTurbinesStore()
    store.reset()
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  it("should have initial state", () => {
    expect(store.isLoadingTurbines).toBe(false)
    expect(store.turbines).toHaveLength(0)
  })

  it("should load turbines", async () => {
    mockHttpClient.get.mockResolvedValue({ data: mockTurbines })

    expect(store.isLoadingTurbines).toBe(false)
    const promise = store.loadTurbines()
    expect(store.isLoadingTurbines).toBe(true)

    await promise

    expect(store.isLoadingTurbines).toBe(false)
    expect(store.turbines).toEqual(mockTurbines)
    expect(mockHttpClient.get).toHaveBeenCalledWith("/api/turbines")
  })

  it("should create turbine", async () => {
    const newTurbine = mockTurbines[0]
    mockHttpClient.post.mockResolvedValue({ data: newTurbine })

    const result = await store.createTurbine({
      name        : "T-100",
      manufacturer: "WindPower Inc",
      mwRating    : 2.5
    })

    expect(result).toEqual(newTurbine)
    expect(store.turbines).toContainEqual(newTurbine)
    expect(mockHttpClient.post).toHaveBeenCalledWith("/api/turbines", expect.any(Object))
  })

  it("should update turbine", async () => {
    store._turbines                   = [mockTurbines[0]]
    const { id, ...updatedWithoutId } = { ...mockTurbines[0], mwRating: 3.5 }
    mockHttpClient.put.mockResolvedValue({ status: 200, data: updatedWithoutId })

    await store.updateTurbine({ id: "turbine-1", mwRating: 3.5 })

    expect(store.turbines[0].mwRating).toBe(3.5)
    expect(store.turbines[0].id).toBe("turbine-1")
    expect(mockHttpClient.put).toHaveBeenCalledWith("/api/turbines/turbine-1", { mwRating: 3.5 })
  })

  it("should delete turbine", async () => {
    store._turbines = [...mockTurbines]
    mockHttpClient.delete.mockResolvedValue({})

    await store.deleteTurbine("turbine-1")

    expect(store.turbines).toHaveLength(1)
    expect(store.turbines.find(t => t.id === "turbine-1")).toBeUndefined()
    expect(mockHttpClient.delete).toHaveBeenCalledWith("/api/turbines/turbine-1")
  })

  it("should reset store", () => {
    store._turbines        = mockTurbines
    store._loadingTurbines = true

    store.reset()

    expect(store.turbines).toHaveLength(0)
    expect(store.isLoadingTurbines).toBe(false)
  })
})

