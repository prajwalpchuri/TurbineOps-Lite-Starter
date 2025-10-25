import { createPinia, setActivePinia } from "pinia"
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest"
import { useFindingsStore } from "../findings"
import { mockHttpClient } from "../../test-utils/mocks"
import { Finding } from "../../types/findings"

vi.mock("src/api", () => ({
  getHttpClient: vi.fn(() => mockHttpClient)
}))

const pinia = createPinia()
let store: ReturnType<typeof useFindingsStore>

const mockFindings: Finding[] = [
  {
    id           : "finding-1",
    inspectionId : "inspection-1",
    category     : "BLADE_DAMAGE",
    severity     : 4,
    estimatedCost: 1500,
    notes        : "Crack in blade tip",
    createdAt    : new Date("2024-01-15"),
    inspection   : {
      id     : "inspection-1",
      date   : new Date("2024-01-15"),
      turbine: { id: "turbine-1", name: "T-100" }
    }
  },
  {
    id           : "finding-2",
    inspectionId : "inspection-1",
    category     : "EROSION",
    severity     : 2,
    estimatedCost: 500,
    notes        : "Minor erosion",
    createdAt    : new Date("2024-01-15"),
    inspection   : {
      id     : "inspection-1",
      date   : new Date("2024-01-15"),
      turbine: { id: "turbine-1", name: "T-100" }
    }
  },
  {
    id           : "finding-3",
    inspectionId : "inspection-2",
    category     : "LIGHTNING",
    severity     : 7,
    estimatedCost: 3000,
    notes        : "Lightning strike damage",
    createdAt    : new Date("2024-01-20"),
    inspection   : {
      id     : "inspection-2",
      date   : new Date("2024-01-20"),
      turbine: { id: "turbine-2", name: "T-200" }
    }
  }
]

describe("useFindingsStore", () => {
  beforeEach(() => {
    setActivePinia(pinia)
    store = useFindingsStore()
    store.reset()
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  it("should have initial state", () => {
    expect(store.isLoadingFindings).toBe(false)
    expect(store.findings).toHaveLength(0)
  })

  it("should load findings", async () => {
    mockHttpClient.get.mockResolvedValue({ data: mockFindings })

    expect(store.isLoadingFindings).toBe(false)
    const promise = store.loadFindings()
    expect(store.isLoadingFindings).toBe(true)

    await promise

    expect(store.isLoadingFindings).toBe(false)
    expect(store.findings).toEqual(mockFindings)
    expect(mockHttpClient.get).toHaveBeenCalledWith("/api/findings")
  })

  it("should load findings with filters", async () => {
    mockHttpClient.get.mockResolvedValue({ data: [mockFindings[0]] })

    await store.loadFindings({ inspectionId: "inspection-1", category: "BLADE_DAMAGE" })

    expect(mockHttpClient.get).toHaveBeenCalledWith(
      "/api/findings?inspectionId=inspection-1&category=BLADE_DAMAGE"
    )
  })

  it("should get single finding", async () => {
    mockHttpClient.get.mockResolvedValue({ data: mockFindings[0] })

    const result = await store.getFinding("finding-1")

    expect(result).toEqual(mockFindings[0])
    expect(mockHttpClient.get).toHaveBeenCalledWith("/api/findings/finding-1")
  })

  it("should create finding", async () => {
    const newFinding = mockFindings[0]
    mockHttpClient.post.mockResolvedValue({ data: newFinding })

    const result = await store.createFinding({
      id           : "finding-1",
      inspectionId : "inspection-1",
      category     : "BLADE_DAMAGE",
      severity     : 4,
      estimatedCost: 1500
    })

    expect(result).toEqual(newFinding)
    expect(store.findings).toContainEqual(newFinding)
    expect(mockHttpClient.post).toHaveBeenCalledWith("/api/findings", expect.any(Object))
  })

  it("should update finding", async () => {
    store._findings                   = [mockFindings[0]]
    const { id, ...updatedWithoutId } = { ...mockFindings[0], severity: 5 }
    mockHttpClient.put.mockResolvedValue({ status: 200, data: updatedWithoutId })

    await store.updateFinding({ id: "finding-1", severity: 5 })

    expect(store.findings[0].severity).toBe(5)
    expect(store.findings[0].id).toBe("finding-1")
    expect(mockHttpClient.put).toHaveBeenCalledWith(
      "/api/findings/finding-1",
      { severity: 5 }
    )
  })

  it("should delete finding", async () => {
    store._findings = [...mockFindings]
    mockHttpClient.delete.mockResolvedValue({})

    await store.deleteFinding("finding-1")

    expect(store.findings).toHaveLength(2)
    expect(store.findings.find(f => f.id === "finding-1")).toBeUndefined()
    expect(mockHttpClient.delete).toHaveBeenCalledWith("/api/findings/finding-1")
  })

  it("should search findings", async () => {
    mockHttpClient.get.mockResolvedValue({ data: [mockFindings[0]] })

    await store.searchFindings("crack")

    expect(mockHttpClient.get).toHaveBeenCalledWith("/api/findings?search=crack")
  })

  it("should compute findingsMap", () => {
    store._findings = mockFindings

    const map = store.findingsMap

    expect(map["finding-1"]).toEqual(mockFindings[0])
    expect(map["finding-2"]).toEqual(mockFindings[1])
  })

  it("should compute findingsForTable", () => {
    store._findings = mockFindings

    const tableData = store.findingsForTable

    expect(tableData[0]).toMatchObject({
      id           : "finding-1",
      estimatedCost: "$1,500",
      turbineName  : "T-100"
    })
  })

  it("should filter findings by inspection", () => {
    store._findings = mockFindings

    const filtered = store.findingsByInspection("inspection-1")

    expect(filtered).toHaveLength(2)
    expect(filtered[0].inspectionId).toBe("inspection-1")
    expect(filtered[1].inspectionId).toBe("inspection-1")
  })

  it("should filter findings by category", () => {
    store._findings = mockFindings

    const filtered = store.findingsByCategory("BLADE_DAMAGE")

    expect(filtered).toHaveLength(1)
    expect(filtered[0].category).toBe("BLADE_DAMAGE")
  })

  it("should compute high severity findings", () => {
    store._findings = mockFindings

    const highSeverity = store.highSeverityFindings

    expect(highSeverity).toHaveLength(1)
    expect(highSeverity[0].severity).toBe(7)
  })

  it("should compute total estimated cost", () => {
    store._findings = mockFindings

    const total = store.totalEstimatedCost

    expect(total).toBe(5000) // 1500 + 500 + 3000
  })

  it("should reset store", () => {
    store._findings        = mockFindings
    store._loadingFindings = true

    store.reset()

    expect(store.findings).toHaveLength(0)
    expect(store.isLoadingFindings).toBe(false)
  })
})

