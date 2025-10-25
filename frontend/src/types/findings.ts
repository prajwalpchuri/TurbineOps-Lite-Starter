export type FindingCategory = "BLADE_DAMAGE" | "LIGHTNING" | "EROSION" | "UNKNOWN"

export interface Finding {
  id: string
  category: FindingCategory
  severity: number
  estimatedCost: number
  notes?: string
  inspectionId: string
  inspection?: {
    id: string
    date: Date
    turbine: {
      id: string
      name: string
    }
  }
  createdAt: Date
}

export interface CreateFindingInput {
  inspectionId: string
  category: FindingCategory
  severity: number
  estimatedCost: number
  notes?: string
}

export interface UpdateFindingInput {
  category?: FindingCategory
  severity?: number
  estimatedCost?: number
  notes?: string
}

export interface FindingFilters {
  inspectionId?: string
  category?: FindingCategory
  search?: string
}