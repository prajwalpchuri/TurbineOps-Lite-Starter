import { createPinia, setActivePinia } from "pinia"
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest"
import { useRepairPlansStore } from "../repairPlans"
import { mockHttpClient } from "../../test-utils/mocks"
import { RepairPlan } from "../../types/repairPlan"

vi.mock("src/api", () => ({
  getHttpClient: vi.fn(() => mockHttpClient)
}))

const pinia = createPinia()
let store: ReturnType<typeof useRepairPlansStore>

const mockRepairPlans: RepairPlan[] = [
  {
    id                : "plan-1",
    inspectionId      : "inspection-1",
    priority          : "HIGH",
    totalEstimatedCost: 5000,
    snapshotJson      : "[]",
    createdAt         : new Date(1706169600000)
  },
  {
    id                : "plan-2",
    inspectionId      : "inspection-2",
    priority          : "MEDIUM",
    totalEstimatedCost: 2000,
    snapshotJson      : "[]",
    createdAt         : new Date(1706256000000)
  }
]

describe("useRepairPlansStore", () => {
  beforeEach(() => {
    setActivePinia(pinia)
    store = useRepairPlansStore()
    store.reset()
    
    // Reset EventSource mock
    delete (global as any).EventSource
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  it("should have initial state", () => {
    expect(store.isLoadingRepairPlans).toBe(false)
    expect(store.isGeneratingPlan).toBe(false)
    expect(store.repairPlans).toHaveLength(0)
  })

  it("should load repair plans", async () => {
    mockHttpClient.post.mockResolvedValue({
      data: { data: { repairPlans: mockRepairPlans } }
    })

    expect(store.isLoadingRepairPlans).toBe(false)
    const promise = store.loadRepairPlans()
    expect(store.isLoadingRepairPlans).toBe(true)

    await promise

    expect(store.isLoadingRepairPlans).toBe(false)
    expect(store.repairPlans).toEqual(mockRepairPlans)
    expect(mockHttpClient.post).toHaveBeenCalledWith("/graphql", expect.objectContaining({
      query: expect.stringContaining("repairPlans")
    }))
  })

  it("should generate repair plan", async () => {
    const newPlan = mockRepairPlans[0]
    mockHttpClient.post.mockResolvedValue({
      data: { data: { generateRepairPlan: newPlan } }
    })

    expect(store.isGeneratingPlan).toBe(false)
    const promise = store.generateRepairPlan("inspection-1")
    expect(store.isGeneratingPlan).toBe(true)

    const result = await promise

    expect(store.isGeneratingPlan).toBe(false)
    expect(result).toEqual(newPlan)
    expect(store.repairPlans).toContainEqual(newPlan)
    expect(mockHttpClient.post).toHaveBeenCalledWith("/graphql", expect.objectContaining({
      query: expect.stringContaining("generateRepairPlan")
    }))
  })

  it("should update existing plan when generating", async () => {
    store._repairPlans = [mockRepairPlans[0]]
    const updatedPlan  = { ...mockRepairPlans[0], totalEstimatedCost: 6000 }

    mockHttpClient.post.mockResolvedValue({
      data: { data: { generateRepairPlan: updatedPlan } }
    })

    await store.generateRepairPlan("inspection-1")

    expect(store.repairPlans).toHaveLength(1)
    expect(store.repairPlans[0].totalEstimatedCost).toBe(6000)
  })

  it("should delete repair plan", async () => {
    store._repairPlans = [...mockRepairPlans]
    mockHttpClient.post.mockResolvedValue({
      data: { data: { deleteRepairPlan: true } }
    })

    expect(store.isDeletingRepairPlan).toBe(false)
    const promise = store.deleteRepairPlan("plan-1")
    expect(store.isDeletingRepairPlan).toBe(true)

    await promise

    expect(store.isDeletingRepairPlan).toBe(false)
    expect(store.repairPlans).toHaveLength(1)
    expect(store.repairPlans.find(p => p.id === "plan-1")).toBeUndefined()
    expect(mockHttpClient.post).toHaveBeenCalledWith("/graphql", expect.objectContaining({
      query: expect.stringContaining("deleteRepairPlan")
    }))
  })

  it("should handle generate failure", async () => {
    mockHttpClient.post.mockRejectedValue(new Error("Generation failed"))

    await expect(store.generateRepairPlan("inspection-1")).rejects.toThrow("Generation failed")

    expect(store.isGeneratingPlan).toBe(false)
  })

  it("should handle delete failure", async () => {
    mockHttpClient.post.mockRejectedValue(new Error("Delete failed"))

    await expect(store.deleteRepairPlan("plan-1")).rejects.toThrow("Delete failed")

    expect(store.isDeletingRepairPlan).toBe(false)
  })

  it("should compute repairPlansForTable", () => {
    store._repairPlans = mockRepairPlans

    const tableData = store.repairPlansForTable

    expect(tableData[0]).toMatchObject({
      id           : "plan-1",
      priority     : "HIGH",
      priorityColor: "error"
    })
    expect(tableData[0].totalEstimatedCost).toContain("$")
    expect(tableData[0].totalEstimatedCost).toContain("5,000")
  })

  it("should assign correct priority colors", () => {
    store._repairPlans = [
      { ...mockRepairPlans[0], priority: "HIGH" } as RepairPlan,
      { ...mockRepairPlans[0], priority: "MEDIUM", id: "plan-m" } as RepairPlan,
      { ...mockRepairPlans[0], priority: "LOW", id: "plan-l" } as RepairPlan
    ]

    const tableData = store.repairPlansForTable

    expect(tableData[0].priorityColor).toBe("error")
    expect(tableData[1].priorityColor).toBe("warning")
    expect(tableData[2].priorityColor).toBe("success")
  })

  it("should subscribe to repair plan updates", () => {
    const mockEventSource = {
      addEventListener: vi.fn(),
      close            : vi.fn(),
      onerror          : null as any
    }

    // Create mock constructor
    class MockEventSource {
      addEventListener = mockEventSource.addEventListener
      close = mockEventSource.close
      onerror = null as any
      
      constructor(public url: string) {}
    }

    global.EventSource = MockEventSource as any

    store.subscribeToRepairPlanUpdates()

    expect(store._eventSource).toBeDefined()
    expect(mockEventSource.addEventListener).toHaveBeenCalledWith("plan", expect.any(Function))
    expect(mockEventSource.addEventListener).toHaveBeenCalledWith("ping", expect.any(Function))
  })

  it("should unsubscribe from repair plan updates", () => {
    const mockEventSource = {
      addEventListener: vi.fn(),
      close            : vi.fn()
    }

    store._eventSource = mockEventSource as any

    store.unsubscribeFromRepairPlanUpdates()

    expect(mockEventSource.close).toHaveBeenCalled()
    expect(store._eventSource).toBe(null)
  })

  it("should reset store", () => {
    const mockEventSource = {
      close: vi.fn()
    }

    store._repairPlans   = mockRepairPlans
    store._generatingPlan = true
    store._eventSource   = mockEventSource as any

    store.reset()

    expect(store.repairPlans).toHaveLength(0)
    expect(store.isGeneratingPlan).toBe(false)
    expect(mockEventSource.close).toHaveBeenCalled()
    expect(store._eventSource).toBe(null)
  })
})

