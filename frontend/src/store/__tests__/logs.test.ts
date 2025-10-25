import { createPinia, setActivePinia } from "pinia"
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest"
import { useLogsStore } from "../logs"
import { mockHttpClient } from "../../test-utils/mocks"

vi.mock("src/api", () => ({
  getHttpClient: vi.fn(() => mockHttpClient)
}))

const pinia = createPinia()
let store: ReturnType<typeof useLogsStore>

const mockLogs = [
  {
    _id         : "log-1",
    kind        : "PLAN_GENERATED",
    inspectionId: "inspection-1",
    at          : new Date("2024-01-25T10:00:00Z"),
    total       : 5000,
    priority    : "HIGH"
  },
  {
    _id         : "log-2",
    kind        : "PLAN_GENERATED",
    inspectionId: "inspection-2",
    at          : new Date("2024-01-25T11:00:00Z"),
    total       : 2000,
    priority    : "MEDIUM"
  },
  {
    _id         : "log-3",
    kind        : "PLAN_GENERATED",
    inspectionId: "inspection-3",
    at          : new Date("2024-01-25T12:00:00Z"),
    total       : 1000,
    priority    : "LOW"
  }
]

describe("useLogsStore", () => {
  beforeEach(() => {
    setActivePinia(pinia)
    store = useLogsStore()
    store.reset()
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  it("should have initial state", () => {
    expect(store.isLoadingLogs).toBe(false)
    expect(store.logs).toHaveLength(0)
    expect(store.totalLogs).toBe(0)
    expect(store.currentPage).toBe(1)
    expect(store.itemsPerPage).toBe(25)
  })

  it("should load all logs", async () => {
    mockHttpClient.get.mockResolvedValue({
      data: {
        logs : mockLogs,
        total: mockLogs.length
      }
    })

    expect(store.isLoadingLogs).toBe(false)
    const promise = store.loadAllLogs()
    expect(store.isLoadingLogs).toBe(true)

    await promise

    expect(store.isLoadingLogs).toBe(false)
    expect(store.logs).toEqual(mockLogs)
    expect(store.totalLogs).toBe(mockLogs.length)
    expect(mockHttpClient.get).toHaveBeenCalledWith(
      expect.stringContaining("/api/logs?limit=100&skip=0")
    )
  })

  it("should load logs with kind filter", async () => {
    mockHttpClient.get.mockResolvedValue({
      data: {
        logs : [mockLogs[0]],
        total: 1
      }
    })

    await store.loadAllLogs("PLAN_GENERATED")

    expect(mockHttpClient.get).toHaveBeenCalledWith(
      expect.stringContaining("kind=PLAN_GENERATED")
    )
  })

  it("should load all logs in batches", async () => {
    const batch1 = mockLogs.slice(0, 2)
    const batch2 = mockLogs.slice(2, 3)

    mockHttpClient.get
      .mockResolvedValueOnce({
        data: {
          logs : batch1,
          total: 3
        }
      })
      .mockResolvedValueOnce({
        data: {
          logs : batch2,
          total: 3
        }
      })

    await store.loadAllLogs()

    expect(mockHttpClient.get).toHaveBeenCalledTimes(2)
    expect(store.logs).toHaveLength(3)
    expect(store.totalLogs).toBe(3)
  })

  it("should stop loading when no more logs", async () => {
    mockHttpClient.get.mockResolvedValue({
      data: {
        logs : mockLogs,
        total: mockLogs.length
      }
    })

    await store.loadAllLogs()

    expect(mockHttpClient.get).toHaveBeenCalledTimes(1)
    expect(store.logs).toHaveLength(3)
  })

  it("should handle load failure", async () => {
    mockHttpClient.get.mockRejectedValue(new Error("MongoDB unavailable"))

    await store.loadAllLogs()

    expect(store.logs).toHaveLength(0)
    expect(store.totalLogs).toBe(0)
    expect(store.isLoadingLogs).toBe(false)
  })

  it("should compute logsForTable", () => {
    store._logs = mockLogs

    const tableData = store.logsForTable

    expect(tableData[0]).toMatchObject({
      _id         : "log-1",
      kind        : "PLAN_GENERATED",
      inspectionId: "inspection-1",
      priority    : "HIGH"
    })
    expect(tableData[0].total).toContain("$")
    expect(tableData[0].total).toContain("5,000")
    expect(typeof tableData[0].at).toBe("string")
  })

  it("should handle logs with undefined fields in logsForTable", () => {
    store._logs = [{
      _id         : "log-x",
      kind        : "OTHER",
      inspectionId: "inspection-x",
      at          : new Date("2024-01-25T10:00:00Z")
    }]

    const tableData = store.logsForTable

    expect(tableData[0].total).toBe("N/A")
    expect(tableData[0].priority).toBe("N/A")
  })

  it("should set items per page", () => {
    store._currentPage = 3

    store.setItemsPerPage(50)

    expect(store.itemsPerPage).toBe(50)
    expect(store.currentPage).toBe(1) // Reset to page 1
  })

  it("should reset store", () => {
    store._logs         = mockLogs
    store._loadingLogs  = true
    store._totalLogs    = 100
    store._currentPage  = 3
    store._itemsPerPage = 50

    store.reset()

    expect(store.logs).toHaveLength(0)
    expect(store.isLoadingLogs).toBe(false)
    expect(store.totalLogs).toBe(0)
    expect(store.currentPage).toBe(1)
    expect(store.itemsPerPage).toBe(25)
  })
})

