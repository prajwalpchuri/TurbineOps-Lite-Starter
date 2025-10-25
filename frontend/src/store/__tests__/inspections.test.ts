import { createPinia, setActivePinia } from "pinia"
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest"
import { useInspectionsStore } from "../inspections"
import { mockHttpClient } from "../../test-utils/mocks"
import { Inspection } from "../../types/inspections"

vi.mock("src/api", () => ({
  getHttpClient: vi.fn(() => mockHttpClient)
}))

const pinia = createPinia()
let store: ReturnType<typeof useInspectionsStore>

const mockInspections: Inspection[] = [
  {
    id           : "inspection-1",
    turbineId    : "turbine-1",
    date         : new Date("2024-01-15"),
    inspectorName: "John Doe",
    dataSource   : "DRONE",
    rawPackageUrl: "https://example.com/data1.zip",
    createdAt    : new Date("2024-01-15"),
    turbine      : { id: "turbine-1", name: "T-100" },
    findings     : [],
    repairPlan   : null
  },
  {
    id           : "inspection-2",
    turbineId    : "turbine-2",
    date         : new Date("2024-01-20"),
    inspectorName: "Jane Smith",
    dataSource   : "MANUAL",
    rawPackageUrl: "https://example.com/data2.zip",
    createdAt    : new Date("2024-01-20"),
    turbine      : { id: "turbine-2", name: "T-200" },
    findings     : [],
    repairPlan   : { id: "plan-1", priority: "HIGH" }
  }
]

describe("useInspectionsStore", () => {
  beforeEach(() => {
    setActivePinia(pinia)
    store = useInspectionsStore()
    store.reset()
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  it("should have initial state", () => {
    expect(store.isLoadingInspections).toBe(false)
    expect(store.inspections).toHaveLength(0)
  })

  it("should load inspections", async () => {
    mockHttpClient.get.mockResolvedValue({ data: mockInspections })

    expect(store.isLoadingInspections).toBe(false)
    const promise = store.loadInspections()
    expect(store.isLoadingInspections).toBe(true)

    await promise

    expect(store.isLoadingInspections).toBe(false)
    expect(store.inspections).toEqual(mockInspections)
    expect(mockHttpClient.get).toHaveBeenCalledWith("/api/inspections")
  })

  it("should load inspections with filters", async () => {
    mockHttpClient.get.mockResolvedValue({ data: [mockInspections[0]] })

    await store.loadInspections({ turbineId: "turbine-1" })

    expect(mockHttpClient.get).toHaveBeenCalledWith(
      "/api/inspections?turbineId=turbine-1"
    )
  })

  it("should get single inspection", async () => {
    mockHttpClient.get.mockResolvedValue({ data: mockInspections[0] })

    const result = await store.getInspection("inspection-1")

    expect(result).toEqual(mockInspections[0])
    expect(mockHttpClient.get).toHaveBeenCalledWith("/api/inspections/inspection-1")
  })

  it("should create inspection", async () => {
    const newInspection = mockInspections[0]
    mockHttpClient.post.mockResolvedValue({ data: newInspection })

    const result = await store.createInspection({
      id        : "inspection-1",
      turbineId : "turbine-1",
      date      : new Date("2024-01-15"),
      dataSource: "DRONE"
    })

    expect(result).toEqual(newInspection)
    expect(store.inspections).toContainEqual(newInspection)
    expect(mockHttpClient.post).toHaveBeenCalledWith("/api/inspections", expect.any(Object))
  })

  it("should update inspection", async () => {
    store._inspections                = [mockInspections[0]]
    const { id, ...updatedWithoutId } = { ...mockInspections[0], inspectorName: "Updated Name" }
    mockHttpClient.put.mockResolvedValue({ status: 200, data: updatedWithoutId })

    await store.updateInspection({ id: "inspection-1", inspectorName: "Updated Name" })

    expect(store.inspections[0].inspectorName).toBe("Updated Name")
    expect(store.inspections[0].id).toBe("inspection-1")
    expect(mockHttpClient.put).toHaveBeenCalledWith(
      "/api/inspections/inspection-1",
      { inspectorName: "Updated Name" }
    )
  })

  it("should delete inspection", async () => {
    store._inspections = [...mockInspections]
    mockHttpClient.delete.mockResolvedValue({})

    await store.deleteInspection("inspection-1")

    expect(store.inspections).toHaveLength(1)
    expect(store.inspections.find(i => i.id === "inspection-1")).toBeUndefined()
    expect(mockHttpClient.delete).toHaveBeenCalledWith("/api/inspections/inspection-1")
  })

  it("should compute inspectionsMap", () => {
    store._inspections = mockInspections

    const map = store.inspectionsMap

    expect(map["inspection-1"]).toEqual(mockInspections[0])
    expect(map["inspection-2"]).toEqual(mockInspections[1])
  })

  it("should compute inspectionsForTable", () => {
    store._inspections = mockInspections

    const tableData = store.inspectionsForTable

    expect(tableData[0]).toMatchObject({
      id           : "inspection-1",
      turbineName  : "T-100",
      inspectorName: "John Doe",
      findingsCount: 0,
      hasPlan      : false
    })
    expect(tableData[1].hasPlan).toBe(true)
  })

  it("should filter inspections by turbine", () => {
    store._inspections = mockInspections

    const filtered = store.inspectionsByTurbine("turbine-1")

    expect(filtered).toHaveLength(1)
    expect(filtered[0].turbineId).toBe("turbine-1")
  })

  it("should reset store", () => {
    store._inspections        = mockInspections
    store._loadingInspections = true

    store.reset()

    expect(store.inspections).toHaveLength(0)
    expect(store.isLoadingInspections).toBe(false)
  })
})

